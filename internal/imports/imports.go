// Package imports defines the shared preview, validation and idempotent commit
// contract for imports. A preview is validated before any visible record is
// created, stored with a checksum and an expiry, and committed once under an
// idempotency key. Storage adapters own the transaction that applies a commit.
package imports

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"
)

const (
	KindCourseUpload  = "course_upload"
	KindCourseLibrary = "course_library"
	KindObsidianVault = "obsidian_vault"
	KindNotionImport  = "notion_import"

	StatusReady     = "ready"
	StatusInvalid   = "invalid"
	StatusCommitted = "committed"

	DefaultPreviewTTL = 24 * time.Hour

	maxIDLen           = 128
	maxKindLen         = 64
	maxScopeLen        = 64
	maxIdempotencyLen  = 128
	maxChecksumLen     = 128
	maxIssueCodeLen    = 64
	maxIssueMessageLen = 500
	maxIssueFieldLen   = 128
	maxIssues          = 200
	maxPayloadBytes    = 64 << 20
	maxErrorsBytes     = 256 << 10
)

var (
	ErrNotFound      = errors.New("import preview not found")
	ErrExpired       = errors.New("import preview expired")
	ErrConflict      = errors.New("import idempotency conflict")
	ErrInvalid       = errors.New("invalid import request")
	ErrNotReady      = errors.New("import preview is not ready to commit")
	ErrAlreadyCommit = errors.New("import preview was already committed")
)

// Issue is one validation finding. Blocking issues prevent a commit; the
// non-blocking ones are warnings the learner can see before confirming.
type Issue struct {
	Row      int    `json:"row,omitempty"`
	Page     int    `json:"page,omitempty"`
	Field    string `json:"field,omitempty"`
	Code     string `json:"code"`
	Message  string `json:"message"`
	Blocking bool   `json:"blocking,omitempty"`
}

// Preview is one persisted, owner-scoped import candidate.
type Preview struct {
	ID             string
	StudentID      string
	Kind           string
	Scope          string
	IdempotencyKey string
	Checksum       string
	Status         string
	PayloadJSON    string
	IssuesJSON     string
	Source         []byte
	ExpiresAt      time.Time
	CreatedAt      time.Time
	UpdatedAt      time.Time
}

// Commit is the receipt for one idempotent commit.
type Commit struct {
	ID             string
	StudentID      string
	PreviewID      string
	Kind           string
	IdempotencyKey string
	ResultJSON     string
	CreatedAt      time.Time
}

// CourseDocument is the precomputed course_documents row in a course import
// payload.
type CourseDocument struct {
	ID            string    `json:"id"`
	StudentID     string    `json:"student_id"`
	Filename      string    `json:"filename"`
	ContentType   string    `json:"content_type"`
	SizeBytes     int64     `json:"size_bytes"`
	SHA256        string    `json:"sha256"`
	PageCount     int       `json:"page_count"`
	Status        string    `json:"status"`
	Error         string    `json:"error,omitempty"`
	ExtractedJSON string    `json:"extracted_json"`
	CreatedAt     time.Time `json:"created_at"`
	UpdatedAt     time.Time `json:"updated_at"`
}

// CourseMap is the precomputed course_maps header in a course import payload.
type CourseMap struct {
	ID           string     `json:"id"`
	StudentID    string     `json:"student_id"`
	DocumentID   string     `json:"document_id"`
	MetaJSON     string     `json:"meta_json"`
	DailyMinutes int        `json:"daily_minutes"`
	Status       string     `json:"status"`
	CreatedAt    time.Time  `json:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at"`
	ConfirmedAt  *time.Time `json:"confirmed_at,omitempty"`
}

// CourseTopic is one precomputed course_topics row in a course import payload.
type CourseTopic struct {
	ID                string    `json:"id"`
	MapID             string    `json:"map_id"`
	Ordinal           int       `json:"ordinal"`
	OriginalName      string    `json:"original_name"`
	Name              string    `json:"name"`
	SourceLocation    string    `json:"source_location"`
	Parent            string    `json:"parent"`
	Level             int       `json:"level"`
	ConceptID         string    `json:"concept_id"`
	ConceptLabel      string    `json:"concept_label"`
	KPOrdinals        string    `json:"kp_ordinals"`
	Confidence        string    `json:"confidence"`
	Rationale         string    `json:"rationale"`
	Status            string    `json:"status"`
	StudentConfirmed  bool      `json:"student_confirmed"`
	DirectPrereqs     string    `json:"direct_prereqs"`
	TransitivePrereqs string    `json:"transitive_prereqs"`
	Supporting        string    `json:"supporting"`
	Mentions          int       `json:"mentions"`
	Evidence          string    `json:"evidence"`
	SuggestedJSON     string    `json:"suggested_json"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

// CourseCommitPayload is the precomputed source extraction and map stored on a
// course preview and applied atomically at commit.
type CourseCommitPayload struct {
	Mode     string         `json:"mode,omitempty"`
	Document CourseDocument `json:"document"`
	Map      CourseMap      `json:"map"`
	Topics   []CourseTopic  `json:"topics"`
}

// CourseCommitResult is the stable receipt stored when a course preview commits.
type CourseCommitResult struct {
	PreviewID string         `json:"preview_id"`
	Document  CourseDocument `json:"document"`
	Map       CourseMap      `json:"map"`
	Topics    []CourseTopic  `json:"topics"`
}

// NewID returns a random identifier with the given prefix.
func NewID(prefix string) (string, error) {
	var buf [16]byte
	if _, err := rand.Read(buf[:]); err != nil {
		return "", fmt.Errorf("imports: id: %w", err)
	}
	return prefix + hex.EncodeToString(buf[:]), nil
}

// Checksum returns the lowercase SHA-256 hex digest of data.
func Checksum(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// NormalizeIssues validates and cleans issues. It returns the normalized list
// and whether any issue blocks a commit.
func NormalizeIssues(in []Issue) ([]Issue, bool, error) {
	if len(in) > maxIssues {
		return nil, false, fmt.Errorf("%w: too many issues", ErrInvalid)
	}
	out := make([]Issue, 0, len(in))
	blocked := false
	for _, issue := range in {
		issue.Field = strings.TrimSpace(issue.Field)
		issue.Code = strings.TrimSpace(issue.Code)
		issue.Message = strings.TrimSpace(issue.Message)
		if issue.Code == "" || issue.Message == "" {
			return nil, false, fmt.Errorf("%w: issue code and message are required", ErrInvalid)
		}
		if len(issue.Code) > maxIssueCodeLen || len(issue.Message) > maxIssueMessageLen || len(issue.Field) > maxIssueFieldLen {
			return nil, false, fmt.Errorf("%w: issue is too long", ErrInvalid)
		}
		if issue.Row < 0 || issue.Page < 0 {
			return nil, false, fmt.Errorf("%w: issue row and page must be non-negative", ErrInvalid)
		}
		if issue.Blocking {
			blocked = true
		}
		out = append(out, issue)
	}
	return out, blocked, nil
}

// IsExpired reports whether a preview has reached its expiry at now.
func IsExpired(p *Preview, now time.Time) bool {
	if p == nil || p.ExpiresAt.IsZero() {
		return true
	}
	return !p.ExpiresAt.After(now)
}

// EffectiveStatus returns committed once a preview is committed, expired for
// an uncommitted preview past its expiry, and the stored status otherwise.
func EffectiveStatus(p *Preview, now time.Time) string {
	if p == nil {
		return ""
	}
	if p.Status == StatusCommitted {
		return StatusCommitted
	}
	if IsExpired(p, now) {
		return "expired"
	}
	return p.Status
}

// ValidatePreview checks the storage-level invariants of a new preview.
func ValidatePreview(p Preview) error {
	if p.StudentID == "" || len(p.StudentID) > maxIDLen {
		return fmt.Errorf("%w: student is required", ErrInvalid)
	}
	if p.Kind == "" || len(p.Kind) > maxKindLen {
		return fmt.Errorf("%w: kind is required", ErrInvalid)
	}
	if len(p.Scope) > maxScopeLen {
		return fmt.Errorf("%w: scope is too long", ErrInvalid)
	}
	if len(p.IdempotencyKey) > maxIdempotencyLen {
		return fmt.Errorf("%w: idempotency key is too long", ErrInvalid)
	}
	if p.Checksum == "" || len(p.Checksum) > maxChecksumLen {
		return fmt.Errorf("%w: checksum is required", ErrInvalid)
	}
	switch p.Status {
	case StatusReady, StatusInvalid:
	default:
		return fmt.Errorf("%w: preview status must be ready or invalid", ErrInvalid)
	}
	if p.PayloadJSON == "" {
		p.PayloadJSON = "{}"
	}
	if len(p.PayloadJSON) > maxPayloadBytes {
		return fmt.Errorf("%w: preview payload is too large", ErrInvalid)
	}
	var payload map[string]any
	if err := json.Unmarshal([]byte(p.PayloadJSON), &payload); err != nil || payload == nil {
		return fmt.Errorf("%w: preview payload must be a JSON object", ErrInvalid)
	}
	if p.IssuesJSON == "" {
		p.IssuesJSON = "[]"
	}
	if len(p.IssuesJSON) > maxErrorsBytes {
		return fmt.Errorf("%w: preview issues are too large", ErrInvalid)
	}
	var issues []Issue
	if err := json.Unmarshal([]byte(p.IssuesJSON), &issues); err != nil {
		return fmt.Errorf("%w: preview issues must be a JSON list", ErrInvalid)
	}
	if p.ExpiresAt.IsZero() || !p.ExpiresAt.After(p.CreatedAt) {
		return fmt.Errorf("%w: expiry must be after creation", ErrInvalid)
	}
	return nil
}

// ValidateIdempotencyKey checks a commit or preview idempotency key.
func ValidateIdempotencyKey(key string) (string, error) {
	key = strings.TrimSpace(key)
	if key == "" {
		return "", fmt.Errorf("%w: idempotency key is required", ErrInvalid)
	}
	if len(key) > maxIdempotencyLen || strings.ContainsAny(key, "\r\n\t") {
		return "", fmt.Errorf("%w: idempotency key is invalid", ErrInvalid)
	}
	return key, nil
}

// ValidateCoursePayload checks the payload before a course commit is applied.
func ValidateCoursePayload(payload CourseCommitPayload, studentID string, source []byte) error {
	if payload.Document.ID == "" || payload.Document.StudentID != studentID {
		return fmt.Errorf("%w: document identity does not match the learner", ErrInvalid)
	}
	if payload.Map.ID == "" || payload.Map.StudentID != studentID || payload.Map.DocumentID != payload.Document.ID {
		return fmt.Errorf("%w: map identity does not match the document", ErrInvalid)
	}
	if len(payload.Topics) > 5000 {
		return fmt.Errorf("%w: too many topics", ErrInvalid)
	}
	if len(source) > 0 && payload.Document.SHA256 != "" && Checksum(source) != payload.Document.SHA256 {
		return fmt.Errorf("%w: source checksum mismatch", ErrInvalid)
	}
	if payload.Document.Status == "imported" && len(source) != 0 {
		return fmt.Errorf("%w: imported library documents do not carry upload bytes", ErrInvalid)
	}
	return nil
}
