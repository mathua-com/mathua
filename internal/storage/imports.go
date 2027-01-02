package storage

import (
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/chuma-beep/mathua/internal/imports"
)

// ImportStore persists validated import previews and idempotent commit
// receipts. A commit applies the precomputed course document, map and topics
// in one transaction, so a failed map insert cannot leave a visible document
// behind.
type ImportStore interface {
	CreateImportPreview(p imports.Preview) (*imports.Preview, bool, error)
	GetImportPreview(studentID, id string) (*imports.Preview, error)
	GetImportCommitByKey(studentID, kind, key string) (*imports.Commit, error)
	CommitCourseImport(studentID, previewID, idempotencyKey string, now time.Time) (*imports.Commit, bool, error)
	CommitImportReceipt(studentID, previewID, idempotencyKey, expectedKind, resultJSON string, now time.Time) (*imports.Commit, bool, error)
	DeleteExpiredImportPreviews(now time.Time) (int64, error)
}

type importAccess struct {
	db       *sql.DB
	rebind   func(string) string
	postgres bool
}

func (s *SQLiteStore) Imports() ImportStore {
	return importAccess{db: s.db, rebind: func(q string) string { return q }}
}

func (s *PostgresStore) Imports() ImportStore {
	return importAccess{db: s.db, rebind: rebindDollars, postgres: true}
}

const importPreviewColumns = "id, student_id, kind, scope, idempotency_key, checksum, status, payload_json, issues_json, source, expires_at, created_at, updated_at"

type importPreviewScanner interface {
	Scan(dest ...any) error
}

func scanImportPreview(row importPreviewScanner) (*imports.Preview, error) {
	var p imports.Preview
	var expires, created, updated int64
	if err := row.Scan(&p.ID, &p.StudentID, &p.Kind, &p.Scope, &p.IdempotencyKey, &p.Checksum,
		&p.Status, &p.PayloadJSON, &p.IssuesJSON, &p.Source, &expires, &created, &updated); err != nil {
		return nil, err
	}
	p.Source = append([]byte(nil), p.Source...)
	p.ExpiresAt = timeFromNano(expires)
	p.CreatedAt = timeFromNano(created)
	p.UpdatedAt = timeFromNano(updated)
	return &p, nil
}

func importPreviewByKey(ctx context.Context, tx *sql.Tx, rebind func(string) string, studentID, kind, key string) (*imports.Preview, error) {
	row := tx.QueryRowContext(ctx, rebind(
		"SELECT "+importPreviewColumns+" FROM import_previews WHERE student_id = ? AND kind = ? AND idempotency_key = ?"),
		studentID, kind, key)
	p, err := scanImportPreview(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("import preview: get by key: %w", err)
	}
	return p, nil
}

func (a importAccess) CreateImportPreview(p imports.Preview) (*imports.Preview, bool, error) {
	if p.PayloadJSON == "" {
		p.PayloadJSON = "{}"
	}
	if p.IssuesJSON == "" {
		p.IssuesJSON = "[]"
	}
	now := p.CreatedAt
	if now.IsZero() {
		now = time.Now().UTC()
	}
	p.CreatedAt = now.UTC()
	if p.UpdatedAt.IsZero() {
		p.UpdatedAt = p.CreatedAt
	} else {
		p.UpdatedAt = p.UpdatedAt.UTC()
	}
	if p.ExpiresAt.IsZero() {
		p.ExpiresAt = p.CreatedAt.Add(imports.DefaultPreviewTTL)
	}
	p.ExpiresAt = p.ExpiresAt.UTC()
	if p.ID == "" {
		id, err := imports.NewID("imp_")
		if err != nil {
			return nil, false, err
		}
		p.ID = id
	}
	if err := imports.ValidatePreview(p); err != nil {
		return nil, false, err
	}
	ctx := context.Background()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, false, err
	}
	defer tx.Rollback()
	source := p.Source
	if source == nil {
		source = []byte{}
	}
	res, err := tx.ExecContext(ctx, a.rebind(`
		INSERT INTO import_previews
			(id, student_id, kind, scope, idempotency_key, checksum, status, payload_json, issues_json, source, expires_at, created_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT DO NOTHING
	`), p.ID, p.StudentID, p.Kind, p.Scope, p.IdempotencyKey, p.Checksum, p.Status, p.PayloadJSON, p.IssuesJSON,
		source, p.ExpiresAt.UnixNano(), p.CreatedAt.UnixNano(), p.UpdatedAt.UnixNano())
	if err != nil {
		return nil, false, fmt.Errorf("import preview: create: %w", err)
	}
	if p.IdempotencyKey != "" {
		existing, err := importPreviewByKey(ctx, tx, a.rebind, p.StudentID, p.Kind, p.IdempotencyKey)
		if err != nil {
			return nil, false, err
		}
		if existing != nil {
			if err := tx.Commit(); err != nil {
				return nil, false, err
			}
			if existing.Checksum != p.Checksum {
				return nil, false, imports.ErrConflict
			}
			if existing.ID != p.ID {
				return existing, false, nil
			}
			// The insert won the race and the lookup returned our own row.
			return existing, true, nil
		}
	}
	affected, _ := res.RowsAffected()
	if affected == 0 {
		return nil, false, imports.ErrConflict
	}
	if err := tx.Commit(); err != nil {
		return nil, false, err
	}
	copyPreview := p
	copyPreview.Source = append([]byte(nil), p.Source...)
	return &copyPreview, true, nil
}

func (a importAccess) GetImportPreview(studentID, id string) (*imports.Preview, error) {
	if studentID == "" || id == "" {
		return nil, nil
	}
	row := a.db.QueryRowContext(context.Background(), a.rebind(
		"SELECT "+importPreviewColumns+" FROM import_previews WHERE id = ? AND student_id = ?"), id, studentID)
	p, err := scanImportPreview(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("import preview: get: %w", err)
	}
	return p, nil
}

const importCommitColumns = "id, student_id, preview_id, kind, idempotency_key, result_json, created_at"

func scanImportCommit(row importPreviewScanner) (*imports.Commit, error) {
	var c imports.Commit
	var created int64
	if err := row.Scan(&c.ID, &c.StudentID, &c.PreviewID, &c.Kind, &c.IdempotencyKey, &c.ResultJSON, &created); err != nil {
		return nil, err
	}
	c.CreatedAt = timeFromNano(created)
	return &c, nil
}

func importCommitByKey(ctx context.Context, q interface {
	QueryRowContext(context.Context, string, ...any) *sql.Row
}, rebind func(string) string, studentID, kind, key string) (*imports.Commit, error) {
	row := q.QueryRowContext(ctx, rebind(
		"SELECT "+importCommitColumns+" FROM import_commits WHERE student_id = ? AND kind = ? AND idempotency_key = ?"),
		studentID, kind, key)
	c, err := scanImportCommit(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("import commit: get by key: %w", err)
	}
	return c, nil
}

func (a importAccess) GetImportCommitByKey(studentID, kind, key string) (*imports.Commit, error) {
	if studentID == "" || kind == "" || key == "" {
		return nil, nil
	}
	return importCommitByKey(context.Background(), a.db, a.rebind, studentID, kind, key)
}

func (a importAccess) CommitCourseImport(studentID, previewID, idempotencyKey string, now time.Time) (*imports.Commit, bool, error) {
	if studentID == "" || previewID == "" {
		return nil, false, fmt.Errorf("%w: student and preview are required", imports.ErrInvalid)
	}
	key, err := imports.ValidateIdempotencyKey(idempotencyKey)
	if err != nil {
		return nil, false, err
	}
	if now.IsZero() {
		now = time.Now().UTC()
	}
	now = now.UTC()
	ctx := context.Background()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, false, err
	}
	defer tx.Rollback()

	previewRow := tx.QueryRowContext(ctx, a.rebind(
		"SELECT "+importPreviewColumns+" FROM import_previews WHERE id = ? AND student_id = ?"+
			func() string {
				if a.postgres {
					return " FOR UPDATE"
				}
				return ""
			}()), previewID, studentID)
	preview, err := scanImportPreview(previewRow)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, false, imports.ErrNotFound
	}
	if err != nil {
		return nil, false, fmt.Errorf("import preview: lock: %w", err)
	}
	if preview.Kind != imports.KindCourseUpload && preview.Kind != imports.KindCourseLibrary {
		return nil, false, fmt.Errorf("%w: unsupported preview kind", imports.ErrInvalid)
	}
	// A retry with the same key returns the stored receipt even after expiry.
	existing, err := importCommitByKey(ctx, tx, a.rebind, studentID, preview.Kind, key)
	if err != nil {
		return nil, false, err
	}
	if existing != nil {
		if existing.PreviewID != preview.ID {
			return nil, false, imports.ErrConflict
		}
		if err := tx.Commit(); err != nil {
			return nil, false, err
		}
		return existing, false, nil
	}
	if preview.Status == imports.StatusCommitted {
		return nil, false, imports.ErrAlreadyCommit
	}
	if imports.IsExpired(preview, now) {
		return nil, false, imports.ErrExpired
	}
	if preview.Status != imports.StatusReady {
		return nil, false, imports.ErrNotReady
	}
	var payload imports.CourseCommitPayload
	if err := json.Unmarshal([]byte(preview.PayloadJSON), &payload); err != nil {
		return nil, false, fmt.Errorf("%w: invalid course payload", imports.ErrInvalid)
	}
	if err := imports.ValidateCoursePayload(payload, studentID, preview.Source); err != nil {
		return nil, false, err
	}
	if payload.Document.CreatedAt.IsZero() {
		payload.Document.CreatedAt = now
	}
	if payload.Document.UpdatedAt.IsZero() {
		payload.Document.UpdatedAt = payload.Document.CreatedAt
	}
	if payload.Map.CreatedAt.IsZero() {
		payload.Map.CreatedAt = now
	}
	if payload.Map.UpdatedAt.IsZero() {
		payload.Map.UpdatedAt = payload.Map.CreatedAt
	}
	if payload.Map.DailyMinutes <= 0 {
		payload.Map.DailyMinutes = 30
	}

	if payload.Document.StudentID != studentID || payload.Map.StudentID != studentID {
		return nil, false, imports.ErrInvalid
	}
	existingMap, err := importMapByDocument(ctx, tx, a.rebind, payload.Document.ID)
	if err != nil {
		return nil, false, err
	}
	if existingMap {
		return nil, false, imports.ErrConflict
	}
	original := append([]byte(nil), preview.Source...)
	if payload.Document.Status == CourseDocumentImported {
		original = []byte{}
	}
	if original == nil {
		original = []byte{}
	}
	var existingOwner string
	docQuery := "SELECT student_id FROM course_documents WHERE id = ?"
	if a.postgres {
		docQuery += " FOR UPDATE"
	}
	docErr := tx.QueryRowContext(ctx, a.rebind(docQuery), payload.Document.ID).Scan(&existingOwner)
	switch {
	case errors.Is(docErr, sql.ErrNoRows):
		if _, err := tx.ExecContext(ctx, a.rebind(`
			INSERT INTO course_documents
				(id, student_id, filename, content_type, size_bytes, sha256, page_count, status, error, original, extracted_json, created_at, updated_at)
			VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		`), payload.Document.ID, payload.Document.StudentID, payload.Document.Filename, payload.Document.ContentType,
			payload.Document.SizeBytes, payload.Document.SHA256, payload.Document.PageCount, payload.Document.Status,
			payload.Document.Error, original, payload.Document.ExtractedJSON,
			payload.Document.CreatedAt.UnixNano(), payload.Document.UpdatedAt.UnixNano()); err != nil {
			if isUniqueViolation(err) {
				return nil, false, imports.ErrConflict
			}
			return nil, false, fmt.Errorf("import commit: document: %w", err)
		}
	case docErr != nil:
		return nil, false, fmt.Errorf("import commit: document check: %w", docErr)
	default:
		if existingOwner != studentID {
			return nil, false, imports.ErrConflict
		}
		// Deleting a map keeps its source document. Re-importing that document
		// replaces the un-mapped document row in the same transaction instead of
		// failing on the primary key.
		if _, err := tx.ExecContext(ctx, a.rebind(`
			UPDATE course_documents SET filename = ?, content_type = ?, size_bytes = ?, sha256 = ?,
				page_count = ?, status = ?, error = ?, original = ?, extracted_json = ?, created_at = ?, updated_at = ?
			WHERE id = ? AND student_id = ?
		`), payload.Document.Filename, payload.Document.ContentType, payload.Document.SizeBytes, payload.Document.SHA256,
			payload.Document.PageCount, payload.Document.Status, payload.Document.Error, original, payload.Document.ExtractedJSON,
			payload.Document.CreatedAt.UnixNano(), payload.Document.UpdatedAt.UnixNano(), payload.Document.ID, studentID); err != nil {
			return nil, false, fmt.Errorf("import commit: document update: %w", err)
		}
	}
	if _, err := tx.ExecContext(ctx, a.rebind(`
		INSERT INTO course_maps (id, student_id, document_id, meta_json, daily_minutes, status, created_at, updated_at, confirmed_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
	`), payload.Map.ID, payload.Map.StudentID, payload.Map.DocumentID, payload.Map.MetaJSON,
		payload.Map.DailyMinutes, payload.Map.Status, payload.Map.CreatedAt.UnixNano(), payload.Map.UpdatedAt.UnixNano(),
		nullableTime(payload.Map.ConfirmedAt)); err != nil {
		if isUniqueViolation(err) {
			return nil, false, imports.ErrConflict
		}
		return nil, false, fmt.Errorf("import commit: map: %w", err)
	}
	topics := make([]CourseTopicRecord, 0, len(payload.Topics))
	for _, t := range payload.Topics {
		topics = append(topics, CourseTopicRecord{
			ID:                t.ID,
			MapID:             payload.Map.ID,
			Ordinal:           t.Ordinal,
			OriginalName:      t.OriginalName,
			Name:              t.Name,
			SourceLocation:    t.SourceLocation,
			Parent:            t.Parent,
			Level:             t.Level,
			ConceptID:         t.ConceptID,
			ConceptLabel:      t.ConceptLabel,
			KPOrdinals:        t.KPOrdinals,
			Confidence:        t.Confidence,
			Rationale:         t.Rationale,
			Status:            t.Status,
			StudentConfirmed:  t.StudentConfirmed,
			DirectPrereqs:     t.DirectPrereqs,
			TransitivePrereqs: t.TransitivePrereqs,
			Supporting:        t.Supporting,
			Mentions:          t.Mentions,
			Evidence:          t.Evidence,
			SuggestedJSON:     t.SuggestedJSON,
			CreatedAt:         t.CreatedAt,
			UpdatedAt:         t.UpdatedAt,
		})
	}
	if err := insertTopics(tx, a.rebind, topics); err != nil {
		if isUniqueViolation(err) {
			return nil, false, imports.ErrConflict
		}
		return nil, false, fmt.Errorf("import commit: %w", err)
	}
	resultJSON, err := json.Marshal(imports.CourseCommitResult{
		PreviewID: preview.ID,
		Document:  payload.Document,
		Map:       payload.Map,
		Topics:    payload.Topics,
	})
	if err != nil {
		return nil, false, err
	}
	commitID, err := imports.NewID("imc_")
	if err != nil {
		return nil, false, err
	}
	if _, err := tx.ExecContext(ctx, a.rebind(`
		INSERT INTO import_commits (id, student_id, preview_id, kind, idempotency_key, result_json, created_at)
		VALUES (?, ?, ?, ?, ?, ?, ?)
	`), commitID, studentID, preview.ID, preview.Kind, key, string(resultJSON), now.UnixNano()); err != nil {
		if isUniqueViolation(err) {
			return nil, false, imports.ErrConflict
		}
		return nil, false, fmt.Errorf("import commit: receipt: %w", err)
	}
	if _, err := tx.ExecContext(ctx, a.rebind(
		"UPDATE import_previews SET status = ?, updated_at = ? WHERE id = ? AND student_id = ?"),
		imports.StatusCommitted, now.UnixNano(), preview.ID, studentID); err != nil {
		return nil, false, fmt.Errorf("import commit: preview: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return nil, false, err
	}
	return &imports.Commit{
		ID:             commitID,
		StudentID:      studentID,
		PreviewID:      preview.ID,
		Kind:           preview.Kind,
		IdempotencyKey: key,
		ResultJSON:     string(resultJSON),
		CreatedAt:      now,
	}, true, nil
}

// CommitImportReceipt records the commit receipt for a preview whose
// non-receipt work has already completed. The preview must belong to the
// caller and match expectedKind. Retrying the same idempotency key returns the
// original receipt.
func (a importAccess) CommitImportReceipt(studentID, previewID, idempotencyKey, expectedKind, resultJSON string, now time.Time) (*imports.Commit, bool, error) {
	if studentID == "" || previewID == "" || expectedKind == "" {
		return nil, false, fmt.Errorf("%w: student, preview and kind are required", imports.ErrInvalid)
	}
	key, err := imports.ValidateIdempotencyKey(idempotencyKey)
	if err != nil {
		return nil, false, err
	}
	if !json.Valid([]byte(resultJSON)) {
		return nil, false, fmt.Errorf("%w: result must be valid JSON", imports.ErrInvalid)
	}
	if now.IsZero() {
		now = time.Now().UTC()
	}
	now = now.UTC()

	ctx := context.Background()
	tx, err := a.db.BeginTx(ctx, nil)
	if err != nil {
		return nil, false, err
	}
	defer tx.Rollback()

	lock := ""
	if a.postgres {
		lock = " FOR UPDATE"
	}
	row := tx.QueryRowContext(ctx, a.rebind("SELECT "+importPreviewColumns+" FROM import_previews WHERE id = ? AND student_id = ?"+lock), previewID, studentID)
	preview, err := scanImportPreview(row)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, false, imports.ErrNotFound
	}
	if err != nil {
		return nil, false, fmt.Errorf("import preview: lock: %w", err)
	}
	if preview.Kind != expectedKind {
		return nil, false, fmt.Errorf("%w: unsupported preview kind", imports.ErrInvalid)
	}

	existing, err := importCommitByKey(ctx, tx, a.rebind, studentID, preview.Kind, key)
	if err != nil {
		return nil, false, err
	}
	if existing != nil {
		if existing.PreviewID != preview.ID {
			return nil, false, imports.ErrConflict
		}
		if err := tx.Commit(); err != nil {
			return nil, false, err
		}
		return existing, false, nil
	}
	if preview.Status == imports.StatusCommitted {
		return nil, false, imports.ErrAlreadyCommit
	}
	if imports.IsExpired(preview, now) {
		return nil, false, imports.ErrExpired
	}
	if preview.Status != imports.StatusReady {
		return nil, false, imports.ErrNotReady
	}

	commitID, err := imports.NewID("imc_")
	if err != nil {
		return nil, false, err
	}
	_, err = tx.ExecContext(ctx, a.rebind("INSERT INTO import_commits (id, student_id, preview_id, kind, idempotency_key, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"), commitID, studentID, preview.ID, preview.Kind, key, resultJSON, now.UnixNano())
	if err != nil {
		if isUniqueViolation(err) {
			return nil, false, imports.ErrConflict
		}
		return nil, false, fmt.Errorf("import commit: receipt: %w", err)
	}
	_, err = tx.ExecContext(ctx, a.rebind("UPDATE import_previews SET status = ?, updated_at = ? WHERE id = ? AND student_id = ?"), imports.StatusCommitted, now.UnixNano(), preview.ID, studentID)
	if err != nil {
		return nil, false, fmt.Errorf("import commit: preview: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return nil, false, err
	}
	return &imports.Commit{
		ID:             commitID,
		StudentID:      studentID,
		PreviewID:      preview.ID,
		Kind:           preview.Kind,
		IdempotencyKey: key,
		ResultJSON:     resultJSON,
		CreatedAt:      now,
	}, true, nil
}

func importMapByDocument(ctx context.Context, tx *sql.Tx, rebind func(string) string, documentID string) (bool, error) {
	row := tx.QueryRowContext(ctx, rebind("SELECT id FROM course_maps WHERE document_id = ? LIMIT 1"), documentID)
	var id string
	err := row.Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, fmt.Errorf("import commit: map check: %w", err)
	}
	return true, nil
}

func (a importAccess) DeleteExpiredImportPreviews(now time.Time) (int64, error) {
	if now.IsZero() {
		now = time.Now().UTC()
	}
	res, err := a.db.ExecContext(context.Background(), a.rebind(
		"DELETE FROM import_previews WHERE expires_at <= ? AND status <> ?"),
		now.UTC().UnixNano(), imports.StatusCommitted)
	if err != nil {
		return 0, fmt.Errorf("import preview: delete expired: %w", err)
	}
	return res.RowsAffected()
}
