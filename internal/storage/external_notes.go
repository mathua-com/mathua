package storage

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/externalnotes"
)

const externalNotePublishStaleAfter = 5 * time.Minute

// ExternalNoteStore owns publication mappings to external note tools. Tokens
// remain in the credential vault; this store only keeps the remote page link.
type ExternalNoteStore interface {
	BeginExternalNotePublish(ctx context.Context, candidate externalnotes.Mapping, now time.Time) (*externalnotes.Mapping, error)
	ClaimExternalNotePublish(ctx context.Context, studentID, id, runToken string, now time.Time) (*externalnotes.Mapping, bool, error)
	MarkExternalNotePublished(ctx context.Context, studentID, id, runToken, remotePageID, remoteURL, checksum string, now time.Time) (bool, error)
	MarkExternalNoteFailed(ctx context.Context, studentID, id, runToken, message string, now time.Time) (bool, error)
	GetExternalNoteMapping(ctx context.Context, studentID, id string) (*externalnotes.Mapping, error)
	ListExternalNoteMappings(ctx context.Context, studentID string) ([]externalnotes.Mapping, error)
	DeleteExternalNoteMapping(ctx context.Context, studentID, id string) (bool, error)
	DeleteExternalNoteMappingsForAccount(ctx context.Context, studentID, provider, externalAccountID string) (int64, error)
}

type externalNoteAccess struct {
	db       *sql.DB
	rebind   func(string) string
	postgres bool
}

func (s *SQLiteStore) ExternalNotes() ExternalNoteStore {
	return externalNoteAccess{db: s.db, rebind: func(q string) string { return q }}
}

func (s *PostgresStore) ExternalNotes() ExternalNoteStore {
	return externalNoteAccess{db: s.db, rebind: rebindDollars, postgres: true}
}

const externalNoteMappingColumns = "id, student_id, provider, external_account_id, destination_id, resource_kind, resource_id, remote_page_id, remote_url, checksum, status, last_error, run_token, created_at, updated_at"

type externalNoteMappingScanner interface {
	Scan(dest ...any) error
}

func scanExternalNoteMapping(row externalNoteMappingScanner) (*externalnotes.Mapping, error) {
	var mapping externalnotes.Mapping
	var created, updated int64
	if err := row.Scan(
		&mapping.ID,
		&mapping.StudentID,
		&mapping.Provider,
		&mapping.ExternalAccountID,
		&mapping.DestinationID,
		&mapping.ResourceKind,
		&mapping.ResourceID,
		&mapping.RemotePageID,
		&mapping.RemoteURL,
		&mapping.Checksum,
		&mapping.Status,
		&mapping.LastError,
		&mapping.RunToken,
		&created,
		&updated,
	); err != nil {
		return nil, err
	}
	mapping.CreatedAt = timeFromNano(created)
	mapping.UpdatedAt = timeFromNano(updated)
	return &mapping, nil
}

func validateExternalNoteMapping(mapping externalnotes.Mapping) error {
	if strings.TrimSpace(mapping.StudentID) == "" ||
		strings.TrimSpace(mapping.Provider) == "" ||
		strings.TrimSpace(mapping.ExternalAccountID) == "" ||
		strings.TrimSpace(mapping.DestinationID) == "" ||
		strings.TrimSpace(mapping.ResourceKind) == "" ||
		strings.TrimSpace(mapping.ResourceID) == "" ||
		strings.TrimSpace(mapping.RunToken) == "" {
		return fmt.Errorf("%w: student, provider, account, destination, resource and run token are required", externalnotes.ErrMappingInvalid)
	}
	return nil
}

func (a externalNoteAccess) lockSuffix() string {
	if a.postgres {
		return " FOR UPDATE"
	}
	return ""
}

func (a externalNoteAccess) BeginExternalNotePublish(ctx context.Context, candidate externalnotes.Mapping, now time.Time) (*externalnotes.Mapping, error) {
	if err := validateExternalNoteMapping(candidate); err != nil {
		return nil, err
	}
	if now.IsZero() {
		now = time.Now().UTC()
	}
	now = now.UTC()

	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback()

	row := tx.QueryRowContext(ctx, a.rebind(
		"SELECT "+externalNoteMappingColumns+" FROM external_note_mappings WHERE student_id = ? AND provider = ? AND destination_id = ? AND resource_kind = ? AND resource_id = ?"+a.lockSuffix(),
	), candidate.StudentID, candidate.Provider, candidate.DestinationID, candidate.ResourceKind, candidate.ResourceID)
	existing, err := scanExternalNoteMapping(row)
	if err == nil {
		if (existing.Status == externalnotes.MappingStatusPending || existing.Status == externalnotes.MappingStatusRunning) &&
			now.Sub(existing.UpdatedAt) < externalNotePublishStaleAfter {
			return nil, fmt.Errorf("%w: publication is already in progress", externalnotes.ErrMappingConflict)
		}
		existing.ExternalAccountID = candidate.ExternalAccountID
		existing.Status = externalnotes.MappingStatusPending
		existing.LastError = ""
		existing.RunToken = candidate.RunToken
		existing.UpdatedAt = now
		if _, err := tx.ExecContext(ctx, a.rebind(
			"UPDATE external_note_mappings SET external_account_id = ?, status = ?, last_error = ?, run_token = ?, updated_at = ? WHERE id = ? AND student_id = ?",
		), existing.ExternalAccountID, existing.Status, existing.LastError, existing.RunToken, now.UnixNano(), existing.ID, existing.StudentID); err != nil {
			return nil, fmt.Errorf("external note mapping: begin: %w", err)
		}
		if err := tx.Commit(); err != nil {
			return nil, err
		}
		return existing, nil
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return nil, fmt.Errorf("external note mapping: lock: %w", err)
	}

	if strings.TrimSpace(candidate.ID) == "" {
		id, err := externalnotes.NewMappingID()
		if err != nil {
			return nil, err
		}
		candidate.ID = id
	}
	candidate.Status = externalnotes.MappingStatusPending
	candidate.LastError = ""
	candidate.RemotePageID = ""
	candidate.RemoteURL = ""
	candidate.Checksum = ""
	candidate.CreatedAt = now
	candidate.UpdatedAt = now

	if _, err := tx.ExecContext(ctx, a.rebind(
		"INSERT INTO external_note_mappings ("+externalNoteMappingColumns+") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
	), candidate.ID, candidate.StudentID, candidate.Provider, candidate.ExternalAccountID, candidate.DestinationID,
		candidate.ResourceKind, candidate.ResourceID, candidate.RemotePageID, candidate.RemoteURL, candidate.Checksum,
		candidate.Status, candidate.LastError, candidate.RunToken, now.UnixNano(), now.UnixNano()); err != nil {
		if isUniqueViolation(err) {
			return nil, fmt.Errorf("%w: publication is already in progress", externalnotes.ErrMappingConflict)
		}
		return nil, fmt.Errorf("external note mapping: create: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return nil, err
	}
	return &candidate, nil
}

func (a externalNoteAccess) ClaimExternalNotePublish(ctx context.Context, studentID, id, runToken string, now time.Time) (*externalnotes.Mapping, bool, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(id) == "" || strings.TrimSpace(runToken) == "" {
		return nil, false, fmt.Errorf("%w: student, mapping and run token are required", externalnotes.ErrMappingInvalid)
	}
	if now.IsZero() {
		now = time.Now().UTC()
	}
	now = now.UTC()

	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, false, err
	}
	defer tx.Rollback()

	row := tx.QueryRowContext(ctx, a.rebind(
		"SELECT "+externalNoteMappingColumns+" FROM external_note_mappings WHERE id = ? AND student_id = ?"+a.lockSuffix(),
	), id, studentID)
	mapping, err := scanExternalNoteMapping(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, false, nil
	}
	if err != nil {
		return nil, false, fmt.Errorf("external note mapping: claim: %w", err)
	}
	if mapping.RunToken != runToken || mapping.Status == externalnotes.MappingStatusPublished {
		return nil, false, nil
	}
	if mapping.Status != externalnotes.MappingStatusPending &&
		mapping.Status != externalnotes.MappingStatusRunning &&
		mapping.Status != externalnotes.MappingStatusFailed {
		return nil, false, nil
	}
	if _, err := tx.ExecContext(ctx, a.rebind(
		"UPDATE external_note_mappings SET status = ?, updated_at = ? WHERE id = ? AND student_id = ? AND run_token = ?",
	), externalnotes.MappingStatusRunning, now.UnixNano(), id, studentID, runToken); err != nil {
		return nil, false, fmt.Errorf("external note mapping: claim: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return nil, false, err
	}
	mapping.Status = externalnotes.MappingStatusRunning
	mapping.UpdatedAt = now
	return mapping, true, nil
}

func (a externalNoteAccess) MarkExternalNotePublished(ctx context.Context, studentID, id, runToken, remotePageID, remoteURL, checksum string, now time.Time) (bool, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(id) == "" || strings.TrimSpace(runToken) == "" {
		return false, fmt.Errorf("%w: student, mapping and run token are required", externalnotes.ErrMappingInvalid)
	}
	if now.IsZero() {
		now = time.Now().UTC()
	}
	result, err := a.db.ExecContext(ctx, a.rebind(
		"UPDATE external_note_mappings SET status = ?, remote_page_id = ?, remote_url = ?, checksum = ?, last_error = '', updated_at = ? WHERE id = ? AND student_id = ? AND run_token = ?",
	), externalnotes.MappingStatusPublished, remotePageID, remoteURL, checksum, now.UTC().UnixNano(), id, studentID, runToken)
	if err != nil {
		return false, fmt.Errorf("external note mapping: publish: %w", err)
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return false, err
	}
	return rows > 0, nil
}

func (a externalNoteAccess) MarkExternalNoteFailed(ctx context.Context, studentID, id, runToken, message string, now time.Time) (bool, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(id) == "" || strings.TrimSpace(runToken) == "" {
		return false, fmt.Errorf("%w: student, mapping and run token are required", externalnotes.ErrMappingInvalid)
	}
	if now.IsZero() {
		now = time.Now().UTC()
	}
	result, err := a.db.ExecContext(ctx, a.rebind(
		"UPDATE external_note_mappings SET status = ?, last_error = ?, updated_at = ? WHERE id = ? AND student_id = ? AND run_token = ? AND status <> ?",
	), externalnotes.MappingStatusFailed, message, now.UTC().UnixNano(), id, studentID, runToken, externalnotes.MappingStatusPublished)
	if err != nil {
		return false, fmt.Errorf("external note mapping: fail: %w", err)
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return false, err
	}
	return rows > 0, nil
}

func (a externalNoteAccess) GetExternalNoteMapping(ctx context.Context, studentID, id string) (*externalnotes.Mapping, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(id) == "" {
		return nil, fmt.Errorf("%w: student and mapping are required", externalnotes.ErrMappingInvalid)
	}
	row := a.db.QueryRowContext(ctx, a.rebind(
		"SELECT "+externalNoteMappingColumns+" FROM external_note_mappings WHERE id = ? AND student_id = ?",
	), id, studentID)
	mapping, err := scanExternalNoteMapping(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("external note mapping: get: %w", err)
	}
	return mapping, nil
}

func (a externalNoteAccess) ListExternalNoteMappings(ctx context.Context, studentID string) ([]externalnotes.Mapping, error) {
	if strings.TrimSpace(studentID) == "" {
		return nil, fmt.Errorf("%w: student is required", externalnotes.ErrMappingInvalid)
	}
	rows, err := a.db.QueryContext(ctx, a.rebind(
		"SELECT "+externalNoteMappingColumns+" FROM external_note_mappings WHERE student_id = ? ORDER BY updated_at DESC, created_at DESC, id DESC",
	), studentID)
	if err != nil {
		return nil, fmt.Errorf("external note mapping: list: %w", err)
	}
	defer rows.Close()
	out := make([]externalnotes.Mapping, 0)
	for rows.Next() {
		mapping, err := scanExternalNoteMapping(rows)
		if err != nil {
			return nil, fmt.Errorf("external note mapping: scan: %w", err)
		}
		out = append(out, *mapping)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return out, nil
}

func (a externalNoteAccess) DeleteExternalNoteMapping(ctx context.Context, studentID, id string) (bool, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(id) == "" {
		return false, fmt.Errorf("%w: student and mapping are required", externalnotes.ErrMappingInvalid)
	}
	result, err := a.db.ExecContext(ctx, a.rebind(
		"DELETE FROM external_note_mappings WHERE id = ? AND student_id = ?",
	), id, studentID)
	if err != nil {
		return false, fmt.Errorf("external note mapping: delete: %w", err)
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return false, err
	}
	return rows > 0, nil
}

func (a externalNoteAccess) DeleteExternalNoteMappingsForAccount(ctx context.Context, studentID, provider, externalAccountID string) (int64, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(provider) == "" || strings.TrimSpace(externalAccountID) == "" {
		return 0, fmt.Errorf("%w: student, provider and external account are required", externalnotes.ErrMappingInvalid)
	}
	result, err := a.db.ExecContext(ctx, a.rebind(
		"DELETE FROM external_note_mappings WHERE student_id = ? AND provider = ? AND external_account_id = ?",
	), studentID, provider, externalAccountID)
	if err != nil {
		return 0, fmt.Errorf("external note mapping: delete account mappings: %w", err)
	}
	rows, err := result.RowsAffected()
	if err != nil {
		return 0, err
	}
	return rows, nil
}
