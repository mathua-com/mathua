package storage

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"
)

// EntitlementRecord is Mathua's server-side subscription state for one learner.
//
// It carries no provider customer id, card detail or receipt. A future billing
// integration may write Source and ValidUntil after its own webhook has been
// verified, but reads never call the provider: a provider outage must not
// change what a learner can open.
type EntitlementRecord struct {
	StudentID  string
	Plan       string
	Status     string
	Source     string
	ValidUntil time.Time
	GraceUntil time.Time
	UpdatedAt  time.Time
	Revision   int64
}

// ProductEvent is one first-party analytics fact.
//
// The shape is the privacy control. There is no answer, expected-answer,
// question, response or free-form property field, so an answer key cannot be
// stored here even by a caller that wants to. ConceptID is a curriculum id,
// Source names the surface, and Value is a small integer such as XP earned.
type ProductEvent struct {
	ID         int64
	StudentID  string
	Name       string
	DedupKey   string
	OccurredAt time.Time
	ConceptID  string
	Source     string
	Value      int64
}

// EntitlementStore is the subscription read and write surface. It is separate
// from Repository so an embedded or wrapped repository in a test degrades to
// Free rather than failing to compile, and so a store that cannot answer the
// question never accidentally answers "premium".
type EntitlementStore interface {
	// GetEntitlement returns nil and no error when the learner has no row.
	GetEntitlement(studentID string) (*EntitlementRecord, error)
	// SetEntitlement upserts one learner's plan. Repeating an identical write
	// is a no-op: one row remains and Revision does not move.
	SetEntitlement(record EntitlementRecord) (EntitlementRecord, error)
}

// ProductEventStore is the first-party analytics surface.
type ProductEventStore interface {
	// RecordProductEvent inserts one event and reports whether it was new.
	// A repeated (student_id, dedup_key) returns false and writes nothing.
	RecordProductEvent(event ProductEvent) (bool, error)
	// ListProductEvents returns one learner's events, newest first. It is an
	// internal query helper; no route exposes another learner's stream.
	ListProductEvents(studentID string, limit int) ([]ProductEvent, error)
}

// AssistantFeedback is one learner's mutable rating of one assistant turn.
//
// There is one row per (student_id, turn_id). Changing a rating overwrites the
// same row, and clearing it deletes the row. Provider and model are optional
// attribution labels bounded to 64 printable characters; no message text is
// stored here.
type AssistantFeedback struct {
	StudentID string
	TurnID    string
	Rating    string
	Provider  string
	Model     string
	UpdatedAt time.Time
}

// AssistantFeedbackStore is the assistant feedback persistence surface.
type AssistantFeedbackStore interface {
	// UpsertAssistantFeedback inserts or replaces the rating for one turn.
	UpsertAssistantFeedback(feedback AssistantFeedback) error
	// ClearAssistantFeedback deletes the rating for one turn. Missing rows are
	// not an error.
	ClearAssistantFeedback(studentID, turnID string) error
	// GetAssistantFeedback returns nil and no error when no rating exists.
	GetAssistantFeedback(studentID, turnID string) (*AssistantFeedback, error)
}

type entitlementAccess struct {
	db     *sql.DB
	rebind func(string) string
}

func (s *SQLiteStore) entitlements() entitlementAccess {
	return entitlementAccess{db: s.db, rebind: func(q string) string { return q }}
}

func (s *PostgresStore) entitlements() entitlementAccess {
	return entitlementAccess{db: s.db, rebind: rebindDollars}
}

var _ EntitlementStore = (*SQLiteStore)(nil)
var _ EntitlementStore = (*PostgresStore)(nil)
var _ ProductEventStore = (*SQLiteStore)(nil)
var _ ProductEventStore = (*PostgresStore)(nil)
var _ AssistantFeedbackStore = (*SQLiteStore)(nil)
var _ AssistantFeedbackStore = (*PostgresStore)(nil)

const maxAssistantFeedbackLabelLen = 64

func validAssistantFeedbackTurnID(s string) bool {
	if s == "" || len(s) > 128 {
		return false
	}
	for _, r := range s {
		if r < 0x21 || r > 0x7e {
			return false
		}
	}
	return true
}

func validAssistantFeedbackLabel(s string) bool {
	if len(s) > maxAssistantFeedbackLabelLen {
		return false
	}
	for _, r := range s {
		if r < 0x20 || r > 0x7e {
			return false
		}
	}
	return true
}

func normalizedEntitlement(record EntitlementRecord) EntitlementRecord {
	record.StudentID = strings.TrimSpace(record.StudentID)
	record.Plan = strings.ToLower(strings.TrimSpace(record.Plan))
	if record.Plan == "" {
		record.Plan = "free"
	}
	record.Status = strings.ToLower(strings.TrimSpace(record.Status))
	if record.Status == "" {
		record.Status = "unknown"
	}
	record.Source = strings.TrimSpace(record.Source)
	record.ValidUntil = record.ValidUntil.UTC()
	record.GraceUntil = record.GraceUntil.UTC()
	record.UpdatedAt = record.UpdatedAt.UTC()
	if record.UpdatedAt.IsZero() {
		record.UpdatedAt = time.Now().UTC()
	}
	return record
}

func (a entitlementAccess) get(studentID string) (*EntitlementRecord, error) {
	var (
		out        EntitlementRecord
		validUntil int64
		graceUntil int64
		updatedAt  int64
	)
	err := a.db.QueryRowContext(context.Background(), a.rebind(`
		SELECT student_id, plan, status, source, valid_until, grace_until, updated_at, revision
		FROM entitlements WHERE student_id = ?
	`), studentID).Scan(
		&out.StudentID, &out.Plan, &out.Status, &out.Source,
		&validUntil, &graceUntil, &updatedAt, &out.Revision,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("entitlement: read: %w", err)
	}
	if validUntil != 0 {
		out.ValidUntil = time.Unix(0, validUntil).UTC()
	}
	if graceUntil != 0 {
		out.GraceUntil = time.Unix(0, graceUntil).UTC()
	}
	out.UpdatedAt = time.Unix(0, updatedAt).UTC()
	return &out, nil
}

func (a entitlementAccess) set(record EntitlementRecord) (EntitlementRecord, error) {
	record = normalizedEntitlement(record)
	if record.StudentID == "" {
		return EntitlementRecord{}, fmt.Errorf("entitlement: student_id is required")
	}
	var validUntil, graceUntil int64
	if !record.ValidUntil.IsZero() {
		validUntil = record.ValidUntil.UnixNano()
	}
	if !record.GraceUntil.IsZero() {
		graceUntil = record.GraceUntil.UnixNano()
	}

	var (
		revision  int64
		updatedAt int64
	)
	err := a.db.QueryRowContext(context.Background(), a.rebind(`
		INSERT INTO entitlements (student_id, plan, status, source, valid_until, grace_until, updated_at, revision)
		VALUES (?, ?, ?, ?, ?, ?, ?, 1)
		ON CONFLICT(student_id) DO UPDATE SET
			plan = excluded.plan,
			status = excluded.status,
			source = excluded.source,
			valid_until = excluded.valid_until,
			grace_until = excluded.grace_until,
			updated_at = excluded.updated_at,
			revision = entitlements.revision + 1
		WHERE entitlements.plan <> excluded.plan
		   OR entitlements.status <> excluded.status
		   OR entitlements.source <> excluded.source
		   OR entitlements.valid_until <> excluded.valid_until
		   OR entitlements.grace_until <> excluded.grace_until
		RETURNING revision, updated_at
	`), record.StudentID, record.Plan, record.Status, record.Source,
		validUntil, graceUntil, record.UpdatedAt.UnixNano()).Scan(&revision, &updatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		// The write was an exact repeat. Return the stored row rather than the
		// caller's clock so a retry cannot make an unchanged grant look new.
		existing, getErr := a.get(record.StudentID)
		if getErr != nil {
			return EntitlementRecord{}, getErr
		}
		if existing == nil {
			return EntitlementRecord{}, fmt.Errorf("entitlement: write reported no change but no row exists")
		}
		return *existing, nil
	}
	if err != nil {
		return EntitlementRecord{}, fmt.Errorf("entitlement: write: %w", err)
	}
	record.Revision = revision
	record.UpdatedAt = time.Unix(0, updatedAt).UTC()
	return record, nil
}

func (a entitlementAccess) recordEvent(event ProductEvent) (bool, error) {
	event.StudentID = strings.TrimSpace(event.StudentID)
	event.Name = strings.TrimSpace(event.Name)
	event.DedupKey = strings.TrimSpace(event.DedupKey)
	event.ConceptID = strings.TrimSpace(event.ConceptID)
	event.Source = strings.TrimSpace(event.Source)
	if event.StudentID == "" {
		return false, fmt.Errorf("product event: student_id is required")
	}
	if event.Name == "" {
		return false, fmt.Errorf("product event: name is required")
	}
	if event.DedupKey == "" {
		return false, fmt.Errorf("product event: dedup_key is required")
	}
	occurredAt := event.OccurredAt.UTC()
	if occurredAt.IsZero() {
		occurredAt = time.Now().UTC()
	}
	result, err := a.db.ExecContext(context.Background(), a.rebind(`
		INSERT INTO product_events (student_id, event_name, dedup_key, occurred_at, concept_id, source, value)
		VALUES (?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(student_id, dedup_key) DO NOTHING
	`), event.StudentID, event.Name, event.DedupKey, occurredAt.UnixNano(),
		event.ConceptID, event.Source, event.Value)
	if err != nil {
		return false, fmt.Errorf("product event: write: %w", err)
	}
	inserted, err := result.RowsAffected()
	if err != nil {
		return false, fmt.Errorf("product event: rows affected: %w", err)
	}
	return inserted == 1, nil
}

func (a entitlementAccess) listEvents(studentID string, limit int) ([]ProductEvent, error) {
	if limit <= 0 {
		limit = 100
	}
	if limit > 1000 {
		limit = 1000
	}
	rows, err := a.db.QueryContext(context.Background(), a.rebind(`
		SELECT id, student_id, event_name, dedup_key, occurred_at, concept_id, source, value
		FROM product_events
		WHERE student_id = ?
		ORDER BY occurred_at DESC, id DESC
		LIMIT ?
	`), studentID, limit)
	if err != nil {
		return nil, fmt.Errorf("product event: list: %w", err)
	}
	defer rows.Close()
	out := make([]ProductEvent, 0)
	for rows.Next() {
		var (
			event      ProductEvent
			occurredAt int64
		)
		if err := rows.Scan(&event.ID, &event.StudentID, &event.Name, &event.DedupKey,
			&occurredAt, &event.ConceptID, &event.Source, &event.Value); err != nil {
			return nil, fmt.Errorf("product event: scan: %w", err)
		}
		event.OccurredAt = time.Unix(0, occurredAt).UTC()
		out = append(out, event)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("product event: list: %w", err)
	}
	return out, nil
}

func (a entitlementAccess) upsertAssistantFeedback(feedback AssistantFeedback) error {
	feedback.StudentID = strings.TrimSpace(feedback.StudentID)
	feedback.TurnID = strings.TrimSpace(feedback.TurnID)
	feedback.Rating = strings.TrimSpace(feedback.Rating)
	feedback.Provider = strings.TrimSpace(feedback.Provider)
	feedback.Model = strings.TrimSpace(feedback.Model)
	if feedback.StudentID == "" {
		return fmt.Errorf("assistant feedback: student_id is required")
	}
	if !validAssistantFeedbackTurnID(feedback.TurnID) {
		return fmt.Errorf("assistant feedback: invalid turn_id")
	}
	if feedback.Rating != "up" && feedback.Rating != "down" {
		return fmt.Errorf("assistant feedback: rating must be up or down")
	}
	if !validAssistantFeedbackLabel(feedback.Provider) {
		return fmt.Errorf("assistant feedback: invalid provider")
	}
	if !validAssistantFeedbackLabel(feedback.Model) {
		return fmt.Errorf("assistant feedback: invalid model")
	}
	updatedAt := feedback.UpdatedAt.UTC()
	if updatedAt.IsZero() {
		updatedAt = time.Now().UTC()
	}
	_, err := a.db.ExecContext(context.Background(), a.rebind(`
		INSERT INTO assistant_feedback (student_id, turn_id, rating, provider, model, updated_at)
		VALUES (?, ?, ?, ?, ?, ?)
		ON CONFLICT(student_id, turn_id) DO UPDATE SET
			rating = excluded.rating,
			provider = excluded.provider,
			model = excluded.model,
			updated_at = excluded.updated_at
	`), feedback.StudentID, feedback.TurnID, feedback.Rating,
		feedback.Provider, feedback.Model, updatedAt.UnixNano())
	if err != nil {
		return fmt.Errorf("assistant feedback: write: %w", err)
	}
	return nil
}

func (a entitlementAccess) clearAssistantFeedback(studentID, turnID string) error {
	studentID = strings.TrimSpace(studentID)
	turnID = strings.TrimSpace(turnID)
	if studentID == "" || turnID == "" {
		return nil
	}
	if _, err := a.db.ExecContext(context.Background(), a.rebind(`
		DELETE FROM assistant_feedback WHERE student_id = ? AND turn_id = ?
	`), studentID, turnID); err != nil {
		return fmt.Errorf("assistant feedback: clear: %w", err)
	}
	return nil
}

func (a entitlementAccess) getAssistantFeedback(studentID, turnID string) (*AssistantFeedback, error) {
	studentID = strings.TrimSpace(studentID)
	turnID = strings.TrimSpace(turnID)
	if studentID == "" || turnID == "" {
		return nil, nil
	}
	var (
		feedback  AssistantFeedback
		updatedAt int64
	)
	err := a.db.QueryRowContext(context.Background(), a.rebind(`
		SELECT student_id, turn_id, rating, provider, model, updated_at
		FROM assistant_feedback
		WHERE student_id = ? AND turn_id = ?
	`), studentID, turnID).Scan(
		&feedback.StudentID, &feedback.TurnID, &feedback.Rating,
		&feedback.Provider, &feedback.Model, &updatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("assistant feedback: read: %w", err)
	}
	feedback.UpdatedAt = time.Unix(0, updatedAt).UTC()
	return &feedback, nil
}

func (s *SQLiteStore) GetEntitlement(studentID string) (*EntitlementRecord, error) {
	return s.entitlements().get(studentID)
}

func (s *SQLiteStore) SetEntitlement(record EntitlementRecord) (EntitlementRecord, error) {
	return s.entitlements().set(record)
}

func (s *SQLiteStore) RecordProductEvent(event ProductEvent) (bool, error) {
	return s.entitlements().recordEvent(event)
}

func (s *SQLiteStore) ListProductEvents(studentID string, limit int) ([]ProductEvent, error) {
	return s.entitlements().listEvents(studentID, limit)
}

func (s *SQLiteStore) UpsertAssistantFeedback(feedback AssistantFeedback) error {
	return s.entitlements().upsertAssistantFeedback(feedback)
}

func (s *SQLiteStore) ClearAssistantFeedback(studentID, turnID string) error {
	return s.entitlements().clearAssistantFeedback(studentID, turnID)
}

func (s *SQLiteStore) GetAssistantFeedback(studentID, turnID string) (*AssistantFeedback, error) {
	return s.entitlements().getAssistantFeedback(studentID, turnID)
}

func (s *PostgresStore) GetEntitlement(studentID string) (*EntitlementRecord, error) {
	return s.entitlements().get(studentID)
}

func (s *PostgresStore) SetEntitlement(record EntitlementRecord) (EntitlementRecord, error) {
	return s.entitlements().set(record)
}

func (s *PostgresStore) RecordProductEvent(event ProductEvent) (bool, error) {
	return s.entitlements().recordEvent(event)
}

func (s *PostgresStore) ListProductEvents(studentID string, limit int) ([]ProductEvent, error) {
	return s.entitlements().listEvents(studentID, limit)
}

func (s *PostgresStore) UpsertAssistantFeedback(feedback AssistantFeedback) error {
	return s.entitlements().upsertAssistantFeedback(feedback)
}

func (s *PostgresStore) ClearAssistantFeedback(studentID, turnID string) error {
	return s.entitlements().clearAssistantFeedback(studentID, turnID)
}

func (s *PostgresStore) GetAssistantFeedback(studentID, turnID string) (*AssistantFeedback, error) {
	return s.entitlements().getAssistantFeedback(studentID, turnID)
}
