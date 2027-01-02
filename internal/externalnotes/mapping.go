package externalnotes

import (
	"crypto/rand"
	"encoding/hex"
	"errors"
	"time"
)

const (
	// StudyReportResourceID is the stable resource id for the current study report.
	StudyReportResourceID = "latest"

	MappingStatusPending   = "pending"
	MappingStatusRunning   = "running"
	MappingStatusPublished = "published"
	MappingStatusFailed    = "failed"
)

var (
	ErrMappingInvalid  = errors.New("external note mapping is invalid")
	ErrMappingConflict = errors.New("external note mapping is already in progress")
)

// Mapping is one owner-scoped destination page for a published resource.
// Teacher notes, tokens and run tokens never leave the server.
type Mapping struct {
	ID                string    `json:"id"`
	StudentID         string    `json:"-"`
	Provider          string    `json:"provider"`
	ExternalAccountID string    `json:"external_account_id"`
	DestinationID     string    `json:"destination_id"`
	ResourceKind      string    `json:"resource_kind"`
	ResourceID        string    `json:"resource_id"`
	RemotePageID      string    `json:"remote_page_id,omitempty"`
	RemoteURL         string    `json:"remote_url,omitempty"`
	Checksum          string    `json:"checksum,omitempty"`
	Status            string    `json:"status"`
	LastError         string    `json:"last_error,omitempty"`
	RunToken          string    `json:"-"`
	CreatedAt         time.Time `json:"created_at"`
	UpdatedAt         time.Time `json:"updated_at"`
}

// NewMappingID returns an opaque identifier for a publication mapping.
func NewMappingID() (string, error) { return newID("enm_") }

// NewRunToken returns an opaque token that fences one publication attempt.
func NewRunToken() (string, error) { return newID("run_") }

func newID(prefix string) (string, error) {
	var raw [16]byte
	if _, err := rand.Read(raw[:]); err != nil {
		return "", err
	}
	return prefix + hex.EncodeToString(raw[:]), nil
}
