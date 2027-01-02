package storage

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/exports"
)

// DataExportStore persists formatted export jobs, their status and short-lived
// payloads. Payload bytes are only readable through the owner-scoped GetExport.
type DataExportStore interface {
	CreateExport(ctx context.Context, e exports.Export, at time.Time) (*exports.Export, bool, error)
	GetExport(ctx context.Context, studentID, id string, includePayload bool) (*exports.Export, error)
	GetExportByIdempotencyKey(ctx context.Context, studentID, key string) (*exports.Export, error)
	ListExports(ctx context.Context, studentID string) ([]exports.Export, error)
	AttachExportJob(ctx context.Context, studentID, id, jobID string) error
	MarkExportReady(ctx context.Context, studentID, id string, payload []byte, filename, contentType string, expiresAt, at time.Time) (*exports.Export, error)
	MarkExportFailed(ctx context.Context, studentID, id, message string, at time.Time) (*exports.Export, error)
	DeleteExport(ctx context.Context, studentID, id string) (bool, error)
	ExpireExports(ctx context.Context, now time.Time) (int, error)
	MarkExportUploaded(ctx context.Context, studentID, id string, upload exports.ExportUpload, at time.Time) (*exports.Export, error)
}

type exportAccess struct {
	db       *sql.DB
	rebind   func(string) string
	postgres bool
}

func (s *SQLiteStore) DataExports() DataExportStore {
	return exportAccess{db: s.db, rebind: func(q string) string { return q }}
}

func (s *PostgresStore) DataExports() DataExportStore {
	return exportAccess{db: s.db, rebind: rebindDollars, postgres: true}
}

const exportColumns = "id, student_id, kind, format, status, idempotency_key, job_id, filename, content_type, payload, byte_size, sha256, last_error, expires_at, created_at, updated_at, completed_at, cloud_provider, cloud_account_id, cloud_file_id, cloud_file_name, cloud_file_url, cloud_uploaded_at"

type exportRowScanner interface {
	Scan(dest ...any) error
}

func scanExport(row exportRowScanner, includePayload bool) (*exports.Export, error) {
	var e exports.Export
	var payload []byte
	var expires, completed int64
	var created, updated int64
	var cloudProvider, cloudAccountID, cloudFileID, cloudFileName, cloudFileURL string
	var cloudUploadedAt int64
	err := row.Scan(&e.ID, &e.StudentID, &e.Kind, &e.Format, &e.Status, &e.IdempotencyKey, &e.JobID,
		&e.Filename, &e.ContentType, &payload, &e.ByteSize, &e.SHA256, &e.LastError,
		&expires, &created, &updated, &completed, &cloudProvider, &cloudAccountID, &cloudFileID, &cloudFileName, &cloudFileURL, &cloudUploadedAt)
	if err != nil {
		return nil, err
	}
	if includePayload {
		e.Payload = append([]byte(nil), payload...)
	}
	e.ExpiresAt = timeFromNano(expires)
	e.CreatedAt = timeFromNano(created)
	e.UpdatedAt = timeFromNano(updated)
	e.CompletedAt = timeFromNano(completed)
	e.CloudProvider = cloudProvider
	e.CloudAccountID = cloudAccountID
	e.CloudFileID = cloudFileID
	e.CloudFileName = cloudFileName
	e.CloudFileURL = cloudFileURL
	if cloudUploadedAt > 0 {
		e.CloudUploadedAt = time.Unix(0, cloudUploadedAt).UTC()
	}
	return &e, nil
}

func (a exportAccess) CreateExport(ctx context.Context, e exports.Export, at time.Time) (*exports.Export, bool, error) {
	if strings.TrimSpace(e.StudentID) == "" {
		return nil, false, fmt.Errorf("export: student is required: %w", exports.ErrInvalid)
	}
	kind, format, err := exports.ValidateKindFormat(e.Kind, e.Format)
	if err != nil {
		return nil, false, err
	}
	key, err := exports.ValidateIdempotencyKey(e.IdempotencyKey)
	if err != nil {
		return nil, false, err
	}
	if at.IsZero() {
		at = time.Now()
	}
	at = at.UTC()
	if key != "" {
		existing, err := a.GetExportByIdempotencyKey(ctx, e.StudentID, key)
		if err != nil {
			return nil, false, err
		}
		if existing != nil {
			if existing.Kind != kind || existing.Format != format {
				return nil, false, exports.ErrConflict
			}
			return existing, false, nil
		}
	}
	id := strings.TrimSpace(e.ID)
	if id == "" {
		id = exports.NewID()
	}
	_, err = a.db.ExecContext(ctx, a.rebind(`
		INSERT INTO data_exports
			(id, student_id, kind, format, status, idempotency_key, job_id, filename, content_type, payload, byte_size, sha256, last_error, expires_at, created_at, updated_at, completed_at)
		VALUES (?, ?, ?, ?, ?, ?, '', '', '', ?, 0, '', '', 0, ?, ?, 0)
	`), id, e.StudentID, kind, format, exports.StatusQueued, key, []byte{}, at.UnixNano(), at.UnixNano())
	if err != nil {
		if key != "" {
			if existing, getErr := a.GetExportByIdempotencyKey(ctx, e.StudentID, key); getErr == nil && existing != nil {
				if existing.Kind == kind && existing.Format == format {
					return existing, false, nil
				}
				return nil, false, exports.ErrConflict
			}
		}
		return nil, false, fmt.Errorf("export: create: %w", err)
	}
	created, err := a.GetExport(ctx, e.StudentID, id, true)
	if err != nil {
		return nil, false, err
	}
	return created, true, nil
}

func (a exportAccess) GetExport(ctx context.Context, studentID, id string, includePayload bool) (*exports.Export, error) {
	row := a.db.QueryRowContext(ctx, a.rebind("SELECT "+exportColumns+" FROM data_exports WHERE id = ? AND student_id = ?"), id, studentID)
	e, err := scanExport(row, includePayload)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("export: get: %w", err)
	}
	return e, nil
}

func (a exportAccess) GetExportByIdempotencyKey(ctx context.Context, studentID, key string) (*exports.Export, error) {
	row := a.db.QueryRowContext(ctx, a.rebind("SELECT "+exportColumns+" FROM data_exports WHERE student_id = ? AND idempotency_key = ?"), studentID, key)
	e, err := scanExport(row, false)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("export: get key: %w", err)
	}
	return e, nil
}

func (a exportAccess) ListExports(ctx context.Context, studentID string) ([]exports.Export, error) {
	rows, err := a.db.QueryContext(ctx, a.rebind("SELECT "+exportColumns+" FROM data_exports WHERE student_id = ? ORDER BY created_at DESC, id DESC"), studentID)
	if err != nil {
		return nil, fmt.Errorf("export: list: %w", err)
	}
	defer rows.Close()
	out := make([]exports.Export, 0)
	for rows.Next() {
		e, err := scanExport(rows, false)
		if err != nil {
			return nil, err
		}
		out = append(out, *e)
	}
	return out, rows.Err()
}

func (a exportAccess) AttachExportJob(ctx context.Context, studentID, id, jobID string) error {
	res, err := a.db.ExecContext(ctx, a.rebind("UPDATE data_exports SET job_id = ?, updated_at = ? WHERE id = ? AND student_id = ?"), jobID, time.Now().UTC().UnixNano(), id, studentID)
	if err != nil {
		return fmt.Errorf("export: attach job: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return exports.ErrNotFound
	}
	return nil
}

func (a exportAccess) MarkExportReady(ctx context.Context, studentID, id string, payload []byte, filename, contentType string, expiresAt, at time.Time) (*exports.Export, error) {
	if len(payload) > exports.MaxPayloadBytes {
		return nil, exports.ErrInvalid
	}
	if at.IsZero() {
		at = time.Now()
	}
	at = at.UTC()
	sha := exports.Checksum(payload)
	res, err := a.db.ExecContext(ctx, a.rebind(`
		UPDATE data_exports
		SET status = ?, filename = ?, content_type = ?, payload = ?, byte_size = ?, sha256 = ?, last_error = '', expires_at = ?, updated_at = ?, completed_at = ?
		WHERE id = ? AND student_id = ?
	`), exports.StatusReady, filename, contentType, payload, int64(len(payload)), sha, expiresAt.UTC().UnixNano(), at.UnixNano(), at.UnixNano(), id, studentID)
	if err != nil {
		return nil, fmt.Errorf("export: ready: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, exports.ErrNotFound
	}
	return a.GetExport(ctx, studentID, id, false)
}

func (a exportAccess) MarkExportUploaded(ctx context.Context, studentID, id string, upload exports.ExportUpload, at time.Time) (*exports.Export, error) {
	if strings.TrimSpace(studentID) == "" || strings.TrimSpace(id) == "" {
		return nil, exports.ErrInvalid
	}
	if at.IsZero() {
		at = time.Now().UTC()
	}
	at = at.UTC()
	query := a.rebind(`UPDATE data_exports
		SET cloud_provider = ?, cloud_account_id = ?, cloud_file_id = ?, cloud_file_name = ?, cloud_file_url = ?,
			cloud_uploaded_at = ?, updated_at = ?
		WHERE id = ? AND student_id = ?`)
	res, err := a.db.ExecContext(ctx, query, upload.Provider, upload.AccountID, upload.FileID, upload.FileName, upload.FileURL, at.UnixNano(), at.UnixNano(), id, studentID)
	if err != nil {
		return nil, fmt.Errorf("storage: mark export uploaded: %w", err)
	}
	rows, err := res.RowsAffected()
	if err != nil {
		return nil, fmt.Errorf("storage: mark export uploaded rows: %w", err)
	}
	if rows == 0 {
		return nil, exports.ErrNotFound
	}
	return a.GetExport(ctx, studentID, id, false)
}

func (a exportAccess) MarkExportFailed(ctx context.Context, studentID, id, message string, at time.Time) (*exports.Export, error) {
	if at.IsZero() {
		at = time.Now()
	}
	at = at.UTC()
	res, err := a.db.ExecContext(ctx, a.rebind(`
		UPDATE data_exports SET status = ?, last_error = ?, updated_at = ?, completed_at = ?
		WHERE id = ? AND student_id = ?
	`), exports.StatusFailed, exports.CleanError(message), at.UnixNano(), at.UnixNano(), id, studentID)
	if err != nil {
		return nil, fmt.Errorf("export: failed: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, exports.ErrNotFound
	}
	return a.GetExport(ctx, studentID, id, false)
}

func (a exportAccess) DeleteExport(ctx context.Context, studentID, id string) (bool, error) {
	res, err := a.db.ExecContext(ctx, a.rebind("DELETE FROM data_exports WHERE id = ? AND student_id = ?"), id, studentID)
	if err != nil {
		return false, fmt.Errorf("export: delete: %w", err)
	}
	n, _ := res.RowsAffected()
	return n > 0, nil
}

func (a exportAccess) ExpireExports(ctx context.Context, now time.Time) (int, error) {
	if now.IsZero() {
		now = time.Now()
	}
	res, err := a.db.ExecContext(ctx, a.rebind(`
		UPDATE data_exports
		SET status = ?, filename = '', content_type = '', payload = ?, byte_size = 0, sha256 = '', updated_at = ?
		WHERE status = ? AND expires_at > 0 AND expires_at < ?
	`), exports.StatusExpired, []byte{}, now.UTC().UnixNano(), exports.StatusReady, now.UTC().UnixNano())
	if err != nil {
		return 0, fmt.Errorf("export: expire: %w", err)
	}
	n, _ := res.RowsAffected()
	return int(n), nil
}
