// Package exports holds the validation and rendering rules for durable,
// owner-scoped learner exports. Raw privacy access stays synchronous and free;
// formatted study reports are created asynchronously by jobs and expire.
package exports

import (
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"encoding/csv"
	"encoding/hex"
	"errors"
	"fmt"
	"sort"
	"strings"
	"time"
)

const (
	KindStudyReport   = "study_report"
	KindTranscriptCSV = "transcript_csv"
	KindObsidianVault = "obsidian_vault"
	KindMarkdownVault = "markdown_vault"
	KindLogseqVault   = "logseq_vault"
	KindAnkiTSV       = "anki_tsv"
)

// JobKind is the durable job kind used to build formatted exports.
const JobKind = "data_export"

const (
	FormatJSON = "json"
	FormatCSV  = "csv"
	FormatZIP  = "zip"
	FormatTSV  = "tsv"
)

const (
	StatusQueued  = "queued"
	StatusRunning = "running"
	StatusReady   = "ready"
	StatusFailed  = "failed"
	StatusExpired = "expired"
)

const (
	DefaultTTL      = 24 * time.Hour
	MaxPayloadBytes = 8 << 20
	MaxIdempotency  = 128
	MaxErrorRunes   = 500
)

var (
	ErrNotFound = errors.New("exports: not found")
	ErrExpired  = errors.New("exports: expired")
	ErrInvalid  = errors.New("exports: invalid")
	ErrConflict = errors.New("exports: conflict")
	ErrNotReady = errors.New("exports: not ready")
)

// Export is one durable formatted export. StudentID and Payload are private
// and never appear in public JSON.
type Export struct {
	ID             string    `json:"id"`
	StudentID      string    `json:"-"`
	Kind           string    `json:"kind"`
	Format         string    `json:"format"`
	Status         string    `json:"status"`
	IdempotencyKey string    `json:"idempotency_key,omitempty"`
	JobID          string    `json:"job_id,omitempty"`
	Filename       string    `json:"filename,omitempty"`
	ContentType    string    `json:"content_type,omitempty"`
	Payload        []byte    `json:"-"`
	ByteSize       int64     `json:"byte_size"`
	SHA256         string    `json:"sha256,omitempty"`
	LastError      string    `json:"last_error,omitempty"`
	ExpiresAt      time.Time `json:"expires_at,omitempty"`
	CreatedAt      time.Time `json:"created_at"`
	UpdatedAt      time.Time `json:"updated_at"`
	CompletedAt    time.Time `json:"completed_at,omitempty"`

	CloudProvider   string    `json:"cloud_provider,omitempty"`
	CloudAccountID  string    `json:"cloud_account_id,omitempty"`
	CloudFileID     string    `json:"cloud_file_id,omitempty"`
	CloudFileName   string    `json:"cloud_file_name,omitempty"`
	CloudFileURL    string    `json:"cloud_file_url,omitempty"`
	CloudUploadedAt time.Time `json:"cloud_uploaded_at,omitempty"`
}

// ExportUpload is the remote metadata stored after a successful cloud upload.
type ExportUpload struct {
	Provider  string
	AccountID string
	FileID    string
	FileName  string
	FileURL   string
}

// TranscriptRow is one course row in the transcript CSV.
type TranscriptRow struct {
	Course        string  `json:"course"`
	Grade         string  `json:"grade,omitempty"`
	Total         int     `json:"total"`
	Mastered      int     `json:"mastered"`
	Pct           float64 `json:"pct"`
	DaysRemaining int     `json:"days_remaining"`
	Status        string  `json:"status"`
}

// ProgressRow is one concept's progress in a study report.
type ProgressRow struct {
	ConceptID       string     `json:"concept_id"`
	Status          string     `json:"status"`
	Streak          int        `json:"streak"`
	BestStreak      int        `json:"best_streak"`
	Attempts        int        `json:"attempts"`
	AvgResponseTime float64    `json:"avg_response_time"`
	LastAttempted   *time.Time `json:"last_attempted,omitempty"`
	LastReviewed    *time.Time `json:"last_reviewed,omitempty"`
	NextReviewDue   *time.Time `json:"next_review_due,omitempty"`
	MasteredAt      *time.Time `json:"mastered_at,omitempty"`
	WeaknessScore   float64    `json:"weakness_score,omitempty"`
	PlacementSeeded bool       `json:"placement_seeded,omitempty"`
	IsProvisional   bool       `json:"is_provisional,omitempty"`
}

// AttemptRow is one answer attempt in a study report.
type AttemptRow struct {
	ID             int64     `json:"id,omitempty"`
	ConceptID      string    `json:"concept_id"`
	Answer         string    `json:"answer"`
	Expected       string    `json:"expected,omitempty"`
	Correct        bool      `json:"correct"`
	ElapsedSeconds float64   `json:"elapsed_seconds"`
	Timestamp      time.Time `json:"timestamp"`
	Question       string    `json:"question,omitempty"`
	Source         string    `json:"source,omitempty"`
	Explanation    string    `json:"explanation,omitempty"`
}

// StudyReport is the formatted study report payload.
type StudyReport struct {
	GeneratedAt   time.Time       `json:"generated_at"`
	Learner       StudyLearner    `json:"learner"`
	Courses       []TranscriptRow `json:"courses"`
	Progress      []ProgressRow   `json:"progress"`
	Attempts      []AttemptRow    `json:"attempts"`
	AttemptCount  int             `json:"attempt_count"`
	MasteredCount int             `json:"mastered_count"`
}

// StudyLearner is the non-secret profile summary in a study report.
type StudyLearner struct {
	Name           string    `json:"name,omitempty"`
	Username       string    `json:"username,omitempty"`
	XPTotal        int       `json:"xp_total"`
	DailyXPGoal    int       `json:"daily_xp_goal"`
	DiagnosticDone bool      `json:"diagnostic_completed"`
	CreatedAt      time.Time `json:"created_at,omitempty"`
}

// PublicExport is the allowlisted public projection of an export.
type PublicExport struct {
	ID          string    `json:"id"`
	Kind        string    `json:"kind"`
	Format      string    `json:"format"`
	Status      string    `json:"status"`
	JobID       string    `json:"job_id,omitempty"`
	Filename    string    `json:"filename,omitempty"`
	ContentType string    `json:"content_type,omitempty"`
	ByteSize    int64     `json:"byte_size"`
	SHA256      string    `json:"sha256,omitempty"`
	LastError   string    `json:"last_error,omitempty"`
	ExpiresAt   time.Time `json:"expires_at,omitempty"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
	CompletedAt time.Time `json:"completed_at,omitempty"`

	CloudProvider   string    `json:"cloud_provider,omitempty"`
	CloudAccountID  string    `json:"cloud_account_id,omitempty"`
	CloudFileID     string    `json:"cloud_file_id,omitempty"`
	CloudFileName   string    `json:"cloud_file_name,omitempty"`
	CloudFileURL    string    `json:"cloud_file_url,omitempty"`
	CloudUploadedAt time.Time `json:"cloud_uploaded_at,omitempty"`
}

// Public projects an export without its private payload or owner.
func Public(e *Export) PublicExport {
	if e == nil {
		return PublicExport{}
	}
	return PublicExport{
		ID:              e.ID,
		Kind:            e.Kind,
		Format:          e.Format,
		Status:          e.Status,
		JobID:           e.JobID,
		Filename:        e.Filename,
		ContentType:     e.ContentType,
		ByteSize:        e.ByteSize,
		SHA256:          e.SHA256,
		LastError:       e.LastError,
		ExpiresAt:       e.ExpiresAt,
		CreatedAt:       e.CreatedAt,
		UpdatedAt:       e.UpdatedAt,
		CompletedAt:     e.CompletedAt,
		CloudProvider:   e.CloudProvider,
		CloudAccountID:  e.CloudAccountID,
		CloudFileID:     e.CloudFileID,
		CloudFileName:   e.CloudFileName,
		CloudFileURL:    e.CloudFileURL,
		CloudUploadedAt: e.CloudUploadedAt,
	}
}

// NewID returns a random export identifier.
func NewID() string {
	var b [12]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "exp_" + time.Now().UTC().Format("150405.000000000")
	}
	return "exp_" + hex.EncodeToString(b[:])
}

// Checksum returns the hex SHA-256 of data.
func Checksum(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// ValidateKindFormat normalizes and checks an export kind/format pair.
func ValidateKindFormat(kind, format string) (string, string, error) {
	kind = strings.TrimSpace(kind)
	format = strings.ToLower(strings.TrimSpace(format))
	switch kind {
	case KindStudyReport:
		if format == "" {
			format = FormatJSON
		}
		if format != FormatJSON {
			return "", "", ErrInvalid
		}
	case KindTranscriptCSV:
		if format == "" {
			format = FormatCSV
		}
		if format != FormatCSV {
			return "", "", ErrInvalid
		}
	case KindObsidianVault, KindMarkdownVault, KindLogseqVault:
		if format == "" {
			format = FormatZIP
		}
		if format != FormatZIP {
			return "", "", ErrInvalid
		}
	case KindAnkiTSV:
		if format == "" {
			format = FormatTSV
		}
		if format != FormatTSV {
			return "", "", ErrInvalid
		}
	default:
		return "", "", ErrInvalid
	}
	return kind, format, nil
}

// DefaultFilename and ContentType return download metadata for a kind.
func DefaultFilename(kind string) string {
	switch kind {
	case KindTranscriptCSV:
		return "mathua-transcript.csv"
	case KindObsidianVault:
		return "mathua-obsidian-vault.zip"
	case KindMarkdownVault:
		return "mathua-markdown-vault.zip"
	case KindLogseqVault:
		return "mathua-logseq-vault.zip"
	case KindAnkiTSV:
		return "mathua-anki.tsv"
	default:
		return "mathua-study-report.json"
	}
}

func ContentType(kind string) string {
	switch kind {
	case KindTranscriptCSV:
		return "text/csv; charset=utf-8"
	case KindObsidianVault, KindMarkdownVault, KindLogseqVault:
		return "application/zip"
	case KindAnkiTSV:
		return "text/tab-separated-values; charset=utf-8"
	default:
		return "application/json; charset=utf-8"
	}
}

// AnkiRow is one static note for Anki text import. It is not a schedule or a
// due-review record.
type AnkiRow struct {
	Front string
	Back  string
	Tags  string
}

// RenderAnkiTSV renders Anki-importable tab-separated notes. Fields are
// single-line so embedded tabs or newlines cannot shift columns.
func RenderAnkiTSV(rows []AnkiRow) []byte {
	var b strings.Builder
	clean := func(value string) string {
		return strings.Join(strings.Fields(strings.NewReplacer("\t", " ", "\r", " ", "\n", " ").Replace(value)), " ")
	}
	for _, row := range rows {
		b.WriteString(clean(row.Front))
		b.WriteByte('\t')
		b.WriteString(clean(row.Back))
		b.WriteByte('\t')
		b.WriteString(clean(row.Tags))
		b.WriteByte('\n')
	}
	return []byte(b.String())
}

// ValidateIdempotencyKey checks an optional idempotency key.
func ValidateIdempotencyKey(key string) (string, error) {
	key = strings.TrimSpace(key)
	if key == "" {
		return "", nil
	}
	if len(key) > MaxIdempotency || strings.ContainsAny(key, "\r\n\t") {
		return "", ErrInvalid
	}
	return key, nil
}

// CleanError bounds an error message recorded on an export.
func CleanError(message string) string {
	message = strings.Join(strings.Fields(strings.TrimSpace(message)), " ")
	runes := []rune(message)
	if len(runes) > MaxErrorRunes {
		message = string(runes[:MaxErrorRunes])
	}
	return message
}

// Expired reports whether a ready export has passed its download expiry.
func Expired(e *Export, now time.Time) bool {
	return e != nil && !e.ExpiresAt.IsZero() && !now.Before(e.ExpiresAt)
}

// RenderTranscriptCSV renders course rows with the same columns as the
// synchronous transcript download.
func RenderTranscriptCSV(rows []TranscriptRow) []byte {
	var buf bytes.Buffer
	w := csv.NewWriter(&buf)
	_ = w.Write([]string{"course", "grade", "total", "mastered", "pct", "days_remaining", "status"})
	for _, row := range rows {
		status := row.Status
		if status == "" {
			switch {
			case row.Mastered > 0 && row.Mastered < row.Total:
				status = "in_progress"
			case row.Total > 0 && row.Mastered == row.Total:
				status = "complete"
			default:
				status = "not_started"
			}
		}
		_ = w.Write([]string{
			row.Course,
			row.Grade,
			fmt.Sprintf("%d", row.Total),
			fmt.Sprintf("%d", row.Mastered),
			fmt.Sprintf("%.0f", row.Pct*100),
			fmt.Sprintf("%d", row.DaysRemaining),
			status,
		})
	}
	w.Flush()
	return buf.Bytes()
}

// SortProgress sorts progress rows by concept id for deterministic exports.
func SortProgress(rows []ProgressRow) {
	sort.Slice(rows, func(i, j int) bool { return rows[i].ConceptID < rows[j].ConceptID })
}
