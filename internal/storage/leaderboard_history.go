package storage

import (
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"time"
)

const (
	// LeaderboardRecordInstrumentationStart marks the UTC moment forward-looking
	// periodic leaderboard snapshot recording began. Never backfilled.
	LeaderboardRecordInstrumentationStart = "instrumentation:started_at"
)

// LeaderboardSnapshotRow is one point-in-time rank observation for a student
// on one board (weekly, monthly or all_time) for a given UTC snapshot_date.
type LeaderboardSnapshotRow struct {
	ID           int64     `json:"id,omitempty"`
	BoardKind    string    `json:"board_kind"`
	PeriodKey    string    `json:"period_key"`
	SnapshotDate string    `json:"snapshot_date"` // YYYY-MM-DD UTC
	StudentID    string    `json:"student_id"`
	Rank         int       `json:"rank"`       // standard competition rank (1, 1, 3)
	XP           int       `json:"xp"`
	TiedCount    int       `json:"tied_count"` // how many accounts share this rank
	CapturedAt   time.Time `json:"captured_at"`
}

// LeaderboardTitleRow is one permanently earned competitive title. Ties at #1
// share the title explicitly (SharedTie = true) rather than dropping co-leaders.
// Soft-revoked titles set RevokedAt/RevokedBy/RevokeReason and are hidden from
// learner recaps while remaining auditable.
type LeaderboardTitleRow struct {
	ID           string    `json:"id"`
	StudentID    string    `json:"student_id"`
	TitleKey     string    `json:"title_key"`
	Label        string    `json:"label"`
	BoardKind    string    `json:"board_kind"`
	PeriodKey    string    `json:"period_key"`
	Rank         int       `json:"rank"`
	XP           int       `json:"xp"`
	SharedTie    bool      `json:"shared_tie"`
	AwardedAt    time.Time `json:"awarded_at"`
	RevokedAt    time.Time `json:"revoked_at,omitempty"`
	RevokedBy    string    `json:"revoked_by,omitempty"`
	RevokeReason string    `json:"revoke_reason,omitempty"`
}

// LeaderboardCorrectionRow records an audited historical leaderboard correction
// (disqualifying a fraudulent account or correcting a published record) while
// explicitly preserving original_json alongside corrected_json.
type LeaderboardCorrectionRow struct {
	ID             string    `json:"id"`
	CorrectionType string    `json:"correction_type"` // disqualify_account | record_correction | ranking_note
	BoardKind      string    `json:"board_kind,omitempty"`
	PeriodKey      string    `json:"period_key,omitempty"`
	StudentID      string    `json:"student_id,omitempty"`
	RecordKey      string    `json:"record_key,omitempty"`
	OriginalJSON   string    `json:"original_json"`
	CorrectedJSON  string    `json:"corrected_json"`
	Reason         string    `json:"reason"`
	CreatedBy      string    `json:"created_by"`
	CreatedAt      time.Time `json:"created_at"`
	Active         bool      `json:"active"`
}

// LeaderboardRecordRow holds a global or per-student record or instrumentation
// marker (e.g. instrumentation:started_at, best_weekly_xp).
type LeaderboardRecordRow struct {
	RecordKey   string    `json:"record_key"`
	Scope       string    `json:"scope"` // global | student
	StudentID   string    `json:"student_id,omitempty"`
	BoardKind   string    `json:"board_kind,omitempty"`
	PeriodKey   string    `json:"period_key,omitempty"`
	MetricValue int64     `json:"metric_value"`
	DetailJSON  string    `json:"detail_json"`
	RecordedAt  time.Time `json:"recorded_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}

// BoardStandingRow is one live standing line computed with standard competition
// ranking (1, 1, 3) and explicit tie cardinality.
type BoardStandingRow struct {
	StudentID string
	Name      string
	Username  string
	XP        int
	Rank      int
	TiedCount int
}

// LeaderboardHistoryStore persists forward-looking leaderboard snapshots,
// permanent titles and instrumentation records across SQLite and Postgres.
type LeaderboardHistoryStore interface {
	RecordLeaderboardSnapshots(rows []LeaderboardSnapshotRow) (int, error)
	AwardLeaderboardTitle(title LeaderboardTitleRow) (bool, error)
	UpsertLeaderboardRecord(rec LeaderboardRecordRow) error
	UpsertBestLeaderboardRecord(rec LeaderboardRecordRow) (bool, error)
	EnsureLeaderboardRecord(rec LeaderboardRecordRow) (bool, error)
	GetLeaderboardRecord(recordKey string) (*LeaderboardRecordRow, error)
	ListGlobalLeaderboardRecords() ([]LeaderboardRecordRow, error)
	ListStudentLeaderboardTitles(studentID string) ([]LeaderboardTitleRow, error)
	ListAllLeaderboardTitles(limit int) ([]LeaderboardTitleRow, error)
	RevokeLeaderboardTitle(titleID, actorID, reason string, revokedAt time.Time) (*LeaderboardTitleRow, error)
	RecordLeaderboardCorrection(c LeaderboardCorrectionRow) (*LeaderboardCorrectionRow, error)
	ListLeaderboardCorrections(limit int) ([]LeaderboardCorrectionRow, error)
	ListStudentLeaderboardSnapshots(studentID, boardKind string, since, until time.Time) ([]LeaderboardSnapshotRow, error)
	ListTop10DayCountsByStudent(boardKind string) (map[string]int, error)
	ListRank1DatesByStudent(boardKind string) (map[string][]string, error)
	ComputeBoardStandings(boardKind string, start, end time.Time, limit int) ([]BoardStandingRow, error)
}

type leaderboardHistoryAccess struct {
	db       *sql.DB
	readDB   *sql.DB
	rebind   func(string) string
	postgres bool
}

func (s *SQLiteStore) LeaderboardHistory() LeaderboardHistoryStore {
	return leaderboardHistoryAccess{db: s.db, readDB: s.db, rebind: rebindQuestion}
}

func (s *PostgresStore) LeaderboardHistory() LeaderboardHistoryStore {
	return leaderboardHistoryAccess{db: s.db, readDB: s.readPool(), rebind: rebindDollars, postgres: true}
}

func (s *SQLiteStore) RecordLeaderboardSnapshots(rows []LeaderboardSnapshotRow) (int, error) {
	return s.LeaderboardHistory().RecordLeaderboardSnapshots(rows)
}
func (s *PostgresStore) RecordLeaderboardSnapshots(rows []LeaderboardSnapshotRow) (int, error) {
	return s.LeaderboardHistory().RecordLeaderboardSnapshots(rows)
}
func (s *SQLiteStore) AwardLeaderboardTitle(title LeaderboardTitleRow) (bool, error) {
	return s.LeaderboardHistory().AwardLeaderboardTitle(title)
}
func (s *PostgresStore) AwardLeaderboardTitle(title LeaderboardTitleRow) (bool, error) {
	return s.LeaderboardHistory().AwardLeaderboardTitle(title)
}
func (s *SQLiteStore) UpsertLeaderboardRecord(rec LeaderboardRecordRow) error {
	return s.LeaderboardHistory().UpsertLeaderboardRecord(rec)
}
func (s *PostgresStore) UpsertLeaderboardRecord(rec LeaderboardRecordRow) error {
	return s.LeaderboardHistory().UpsertLeaderboardRecord(rec)
}
func (s *SQLiteStore) UpsertBestLeaderboardRecord(rec LeaderboardRecordRow) (bool, error) {
	return s.LeaderboardHistory().UpsertBestLeaderboardRecord(rec)
}
func (s *PostgresStore) UpsertBestLeaderboardRecord(rec LeaderboardRecordRow) (bool, error) {
	return s.LeaderboardHistory().UpsertBestLeaderboardRecord(rec)
}
func (s *SQLiteStore) EnsureLeaderboardRecord(rec LeaderboardRecordRow) (bool, error) {
	return s.LeaderboardHistory().EnsureLeaderboardRecord(rec)
}
func (s *PostgresStore) EnsureLeaderboardRecord(rec LeaderboardRecordRow) (bool, error) {
	return s.LeaderboardHistory().EnsureLeaderboardRecord(rec)
}
func (s *SQLiteStore) GetLeaderboardRecord(recordKey string) (*LeaderboardRecordRow, error) {
	return s.LeaderboardHistory().GetLeaderboardRecord(recordKey)
}
func (s *PostgresStore) GetLeaderboardRecord(recordKey string) (*LeaderboardRecordRow, error) {
	return s.LeaderboardHistory().GetLeaderboardRecord(recordKey)
}
func (s *SQLiteStore) ListGlobalLeaderboardRecords() ([]LeaderboardRecordRow, error) {
	return s.LeaderboardHistory().ListGlobalLeaderboardRecords()
}
func (s *PostgresStore) ListGlobalLeaderboardRecords() ([]LeaderboardRecordRow, error) {
	return s.LeaderboardHistory().ListGlobalLeaderboardRecords()
}
func (s *SQLiteStore) ListStudentLeaderboardTitles(studentID string) ([]LeaderboardTitleRow, error) {
	return s.LeaderboardHistory().ListStudentLeaderboardTitles(studentID)
}
func (s *PostgresStore) ListStudentLeaderboardTitles(studentID string) ([]LeaderboardTitleRow, error) {
	return s.LeaderboardHistory().ListStudentLeaderboardTitles(studentID)
}
func (s *SQLiteStore) ListAllLeaderboardTitles(limit int) ([]LeaderboardTitleRow, error) {
	return s.LeaderboardHistory().ListAllLeaderboardTitles(limit)
}
func (s *PostgresStore) ListAllLeaderboardTitles(limit int) ([]LeaderboardTitleRow, error) {
	return s.LeaderboardHistory().ListAllLeaderboardTitles(limit)
}
func (s *SQLiteStore) RevokeLeaderboardTitle(titleID, actorID, reason string, revokedAt time.Time) (*LeaderboardTitleRow, error) {
	return s.LeaderboardHistory().RevokeLeaderboardTitle(titleID, actorID, reason, revokedAt)
}
func (s *PostgresStore) RevokeLeaderboardTitle(titleID, actorID, reason string, revokedAt time.Time) (*LeaderboardTitleRow, error) {
	return s.LeaderboardHistory().RevokeLeaderboardTitle(titleID, actorID, reason, revokedAt)
}
func (s *SQLiteStore) RecordLeaderboardCorrection(c LeaderboardCorrectionRow) (*LeaderboardCorrectionRow, error) {
	return s.LeaderboardHistory().RecordLeaderboardCorrection(c)
}
func (s *PostgresStore) RecordLeaderboardCorrection(c LeaderboardCorrectionRow) (*LeaderboardCorrectionRow, error) {
	return s.LeaderboardHistory().RecordLeaderboardCorrection(c)
}
func (s *SQLiteStore) ListLeaderboardCorrections(limit int) ([]LeaderboardCorrectionRow, error) {
	return s.LeaderboardHistory().ListLeaderboardCorrections(limit)
}
func (s *PostgresStore) ListLeaderboardCorrections(limit int) ([]LeaderboardCorrectionRow, error) {
	return s.LeaderboardHistory().ListLeaderboardCorrections(limit)
}
func (s *SQLiteStore) ListStudentLeaderboardSnapshots(studentID, boardKind string, since, until time.Time) ([]LeaderboardSnapshotRow, error) {
	return s.LeaderboardHistory().ListStudentLeaderboardSnapshots(studentID, boardKind, since, until)
}
func (s *PostgresStore) ListStudentLeaderboardSnapshots(studentID, boardKind string, since, until time.Time) ([]LeaderboardSnapshotRow, error) {
	return s.LeaderboardHistory().ListStudentLeaderboardSnapshots(studentID, boardKind, since, until)
}
func (s *SQLiteStore) ListTop10DayCountsByStudent(boardKind string) (map[string]int, error) {
	return s.LeaderboardHistory().ListTop10DayCountsByStudent(boardKind)
}
func (s *PostgresStore) ListTop10DayCountsByStudent(boardKind string) (map[string]int, error) {
	return s.LeaderboardHistory().ListTop10DayCountsByStudent(boardKind)
}
func (s *SQLiteStore) ListRank1DatesByStudent(boardKind string) (map[string][]string, error) {
	return s.LeaderboardHistory().ListRank1DatesByStudent(boardKind)
}
func (s *PostgresStore) ListRank1DatesByStudent(boardKind string) (map[string][]string, error) {
	return s.LeaderboardHistory().ListRank1DatesByStudent(boardKind)
}
func (s *SQLiteStore) ComputeBoardStandings(boardKind string, start, end time.Time, limit int) ([]BoardStandingRow, error) {
	return s.LeaderboardHistory().ComputeBoardStandings(boardKind, start, end, limit)
}
func (s *PostgresStore) ComputeBoardStandings(boardKind string, start, end time.Time, limit int) ([]BoardStandingRow, error) {
	return s.LeaderboardHistory().ComputeBoardStandings(boardKind, start, end, limit)
}

var (
	_ LeaderboardHistoryStore = (*SQLiteStore)(nil)
	_ LeaderboardHistoryStore = (*PostgresStore)(nil)
)

func (a leaderboardHistoryAccess) RecordLeaderboardSnapshots(rows []LeaderboardSnapshotRow) (int, error) {
	if len(rows) == 0 {
		return 0, nil
	}
	tx, err := a.db.Begin()
	if err != nil {
		return 0, fmt.Errorf("begin leaderboard snapshots: %w", err)
	}
	defer tx.Rollback()

	stmt := a.rebind(`
		INSERT INTO leaderboard_snapshots
			(board_kind, period_key, snapshot_date, student_id, rank, xp, tied_count, captured_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(board_kind, period_key, snapshot_date, student_id) DO NOTHING
	`)
	inserted := 0
	for _, r := range rows {
		if r.BoardKind == "" || r.PeriodKey == "" || r.SnapshotDate == "" || r.StudentID == "" {
			continue
		}
		if r.TiedCount <= 0 {
			r.TiedCount = 1
		}
		captured := r.CapturedAt
		if captured.IsZero() {
			captured = time.Now().UTC()
		}
		res, err := tx.Exec(stmt, r.BoardKind, r.PeriodKey, r.SnapshotDate, r.StudentID,
			r.Rank, r.XP, r.TiedCount, captured.UTC().UnixNano())
		if err != nil {
			return inserted, fmt.Errorf("insert leaderboard snapshot: %w", err)
		}
		if n, _ := res.RowsAffected(); n > 0 {
			inserted++
		}
	}
	if err := tx.Commit(); err != nil {
		return inserted, fmt.Errorf("commit leaderboard snapshots: %w", err)
	}
	return inserted, nil
}

func (a leaderboardHistoryAccess) AwardLeaderboardTitle(t LeaderboardTitleRow) (bool, error) {
	if t.StudentID == "" || t.TitleKey == "" || t.PeriodKey == "" {
		return false, fmt.Errorf("award leaderboard title: student_id, title_key and period_key are required")
	}
	if t.ID == "" {
		t.ID = fmt.Sprintf("%s:%s:%s", t.TitleKey, t.PeriodKey, t.StudentID)
	}
	if t.AwardedAt.IsZero() {
		t.AwardedAt = time.Now().UTC()
	}
	res, err := a.db.Exec(a.rebind(`
		INSERT INTO leaderboard_titles
			(id, student_id, title_key, label, board_kind, period_key, rank, xp, shared_tie, awarded_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(student_id, title_key, period_key) DO NOTHING
	`), t.ID, t.StudentID, t.TitleKey, t.Label, t.BoardKind, t.PeriodKey,
		t.Rank, t.XP, boolToInt(t.SharedTie), t.AwardedAt.UTC().UnixNano())
	if err != nil {
		return false, fmt.Errorf("award leaderboard title: %w", err)
	}
	n, _ := res.RowsAffected()
	return n > 0, nil
}

func (a leaderboardHistoryAccess) UpsertLeaderboardRecord(rec LeaderboardRecordRow) error {
	if strings.TrimSpace(rec.RecordKey) == "" {
		return fmt.Errorf("upsert leaderboard record: record_key is required")
	}
	now := time.Now().UTC()
	if rec.Scope == "" {
		rec.Scope = "global"
	}
	if strings.TrimSpace(rec.DetailJSON) == "" {
		rec.DetailJSON = "{}"
	}
	if rec.RecordedAt.IsZero() {
		rec.RecordedAt = now
	}
	if rec.UpdatedAt.IsZero() {
		rec.UpdatedAt = now
	}
	_, err := a.db.Exec(a.rebind(`
		INSERT INTO leaderboard_records
			(record_key, scope, student_id, board_kind, period_key, metric_value, detail_json, recorded_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(record_key) DO UPDATE SET
			scope = EXCLUDED.scope,
			student_id = EXCLUDED.student_id,
			board_kind = EXCLUDED.board_kind,
			period_key = EXCLUDED.period_key,
			metric_value = EXCLUDED.metric_value,
			detail_json = EXCLUDED.detail_json,
			updated_at = EXCLUDED.updated_at
	`), rec.RecordKey, rec.Scope, rec.StudentID, rec.BoardKind, rec.PeriodKey,
		rec.MetricValue, rec.DetailJSON, rec.RecordedAt.UTC().UnixNano(), rec.UpdatedAt.UTC().UnixNano())
	if err != nil {
		return fmt.Errorf("upsert leaderboard record %q: %w", rec.RecordKey, err)
	}
	return nil
}

// UpsertBestLeaderboardRecord atomically inserts or advances a global record
// only when the incoming metric_value strictly exceeds the persisted value.
// Safe under concurrent multi-instance runners on both SQLite and PostgreSQL.
func (a leaderboardHistoryAccess) UpsertBestLeaderboardRecord(rec LeaderboardRecordRow) (bool, error) {
	if strings.TrimSpace(rec.RecordKey) == "" {
		return false, fmt.Errorf("upsert best leaderboard record: record_key is required")
	}
	now := time.Now().UTC()
	if rec.Scope == "" {
		rec.Scope = "global"
	}
	if strings.TrimSpace(rec.DetailJSON) == "" {
		rec.DetailJSON = "{}"
	}
	if rec.RecordedAt.IsZero() {
		rec.RecordedAt = now
	}
	if rec.UpdatedAt.IsZero() {
		rec.UpdatedAt = now
	}
	res, err := a.db.Exec(a.rebind(`
		INSERT INTO leaderboard_records
			(record_key, scope, student_id, board_kind, period_key, metric_value, detail_json, recorded_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(record_key) DO UPDATE SET
			scope = EXCLUDED.scope,
			student_id = EXCLUDED.student_id,
			board_kind = EXCLUDED.board_kind,
			period_key = EXCLUDED.period_key,
			metric_value = EXCLUDED.metric_value,
			detail_json = EXCLUDED.detail_json,
			updated_at = EXCLUDED.updated_at
		WHERE EXCLUDED.metric_value > leaderboard_records.metric_value
	`), rec.RecordKey, rec.Scope, rec.StudentID, rec.BoardKind, rec.PeriodKey,
		rec.MetricValue, rec.DetailJSON, rec.RecordedAt.UTC().UnixNano(), rec.UpdatedAt.UTC().UnixNano())
	if err != nil {
		return false, fmt.Errorf("upsert best leaderboard record %q: %w", rec.RecordKey, err)
	}
	n, _ := res.RowsAffected()
	return n > 0, nil
}

// EnsureLeaderboardRecord inserts rec only if record_key does not already exist.
// Used to stamp instrumentation:started_at once without overwriting it later.
func (a leaderboardHistoryAccess) EnsureLeaderboardRecord(rec LeaderboardRecordRow) (bool, error) {
	if strings.TrimSpace(rec.RecordKey) == "" {
		return false, fmt.Errorf("ensure leaderboard record: record_key is required")
	}
	now := time.Now().UTC()
	if rec.Scope == "" {
		rec.Scope = "global"
	}
	if strings.TrimSpace(rec.DetailJSON) == "" {
		rec.DetailJSON = "{}"
	}
	if rec.RecordedAt.IsZero() {
		rec.RecordedAt = now
	}
	if rec.UpdatedAt.IsZero() {
		rec.UpdatedAt = now
	}
	res, err := a.db.Exec(a.rebind(`
		INSERT INTO leaderboard_records
			(record_key, scope, student_id, board_kind, period_key, metric_value, detail_json, recorded_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(record_key) DO NOTHING
	`), rec.RecordKey, rec.Scope, rec.StudentID, rec.BoardKind, rec.PeriodKey,
		rec.MetricValue, rec.DetailJSON, rec.RecordedAt.UTC().UnixNano(), rec.UpdatedAt.UTC().UnixNano())
	if err != nil {
		return false, fmt.Errorf("ensure leaderboard record %q: %w", rec.RecordKey, err)
	}
	n, _ := res.RowsAffected()
	return n > 0, nil
}

func (a leaderboardHistoryAccess) GetLeaderboardRecord(recordKey string) (*LeaderboardRecordRow, error) {
	var (
		r          LeaderboardRecordRow
		recAt, uAt int64
	)
	err := a.readDB.QueryRow(a.rebind(`
		SELECT record_key, scope, student_id, board_kind, period_key, metric_value, detail_json, recorded_at, updated_at
		FROM leaderboard_records
		WHERE record_key = ?
	`), recordKey).Scan(&r.RecordKey, &r.Scope, &r.StudentID, &r.BoardKind, &r.PeriodKey,
		&r.MetricValue, &r.DetailJSON, &recAt, &uAt)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("get leaderboard record %q: %w", recordKey, err)
	}
	r.RecordedAt = unixNanoToTime(recAt)
	r.UpdatedAt = unixNanoToTime(uAt)
	return &r, nil
}

func (a leaderboardHistoryAccess) ListGlobalLeaderboardRecords() ([]LeaderboardRecordRow, error) {
	rows, err := a.readDB.Query(`
		SELECT record_key, scope, student_id, board_kind, period_key, metric_value, detail_json, recorded_at, updated_at
		FROM leaderboard_records
		WHERE scope = 'global'
		ORDER BY record_key ASC
	`)
	if err != nil {
		return nil, fmt.Errorf("list global leaderboard records: %w", err)
	}
	defer rows.Close()
	out := make([]LeaderboardRecordRow, 0)
	for rows.Next() {
		var (
			r          LeaderboardRecordRow
			recAt, uAt int64
		)
		if err := rows.Scan(&r.RecordKey, &r.Scope, &r.StudentID, &r.BoardKind, &r.PeriodKey,
			&r.MetricValue, &r.DetailJSON, &recAt, &uAt); err != nil {
			return nil, fmt.Errorf("scan leaderboard record: %w", err)
		}
		r.RecordedAt = unixNanoToTime(recAt)
		r.UpdatedAt = unixNanoToTime(uAt)
		out = append(out, r)
	}
	return out, rows.Err()
}

func (a leaderboardHistoryAccess) ListStudentLeaderboardTitles(studentID string) ([]LeaderboardTitleRow, error) {
	rows, err := a.readDB.Query(a.rebind(`
		SELECT lt.id, lt.student_id, lt.title_key, lt.label, lt.board_kind, lt.period_key,
		       lt.rank, lt.xp, lt.shared_tie, lt.awarded_at,
		       lt.revoked_at, lt.revoked_by, lt.revoke_reason
		FROM leaderboard_titles lt
		WHERE lt.student_id = ? AND lt.revoked_at = 0
		  AND NOT EXISTS (
			  SELECT 1 FROM leaderboard_corrections lc
			  WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
			    AND lc.student_id = lt.student_id
			    AND (lc.board_kind = '' OR lc.board_kind = lt.board_kind)
		  )
		ORDER BY lt.awarded_at DESC, lt.period_key DESC, lt.id ASC
	`), studentID)
	if err != nil {
		return nil, fmt.Errorf("list student leaderboard titles: %w", err)
	}
	defer rows.Close()
	return scanLeaderboardTitles(rows)
}

func (a leaderboardHistoryAccess) ListAllLeaderboardTitles(limit int) ([]LeaderboardTitleRow, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	rows, err := a.readDB.Query(a.rebind(`
		SELECT id, student_id, title_key, label, board_kind, period_key, rank, xp, shared_tie, awarded_at,
		       revoked_at, revoked_by, revoke_reason
		FROM leaderboard_titles
		ORDER BY awarded_at DESC, id ASC
		LIMIT ?
	`), limit)
	if err != nil {
		return nil, fmt.Errorf("list all leaderboard titles: %w", err)
	}
	defer rows.Close()
	return scanLeaderboardTitles(rows)
}

func scanLeaderboardTitles(rows *sql.Rows) ([]LeaderboardTitleRow, error) {
	out := make([]LeaderboardTitleRow, 0)
	for rows.Next() {
		var (
			t                    LeaderboardTitleRow
			sharedInt            int
			awardedNS, revokedNS int64
		)
		if err := rows.Scan(&t.ID, &t.StudentID, &t.TitleKey, &t.Label, &t.BoardKind,
			&t.PeriodKey, &t.Rank, &t.XP, &sharedInt, &awardedNS,
			&revokedNS, &t.RevokedBy, &t.RevokeReason); err != nil {
			return nil, fmt.Errorf("scan leaderboard title: %w", err)
		}
		t.SharedTie = sharedInt != 0
		t.AwardedAt = unixNanoToTime(awardedNS)
		if revokedNS > 0 {
			t.RevokedAt = unixNanoToTime(revokedNS)
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (a leaderboardHistoryAccess) RevokeLeaderboardTitle(titleID, actorID, reason string, revokedAt time.Time) (*LeaderboardTitleRow, error) {
	titleID = strings.TrimSpace(titleID)
	if titleID == "" {
		return nil, fmt.Errorf("revoke leaderboard title: title_id is required")
	}
	if revokedAt.IsZero() {
		revokedAt = time.Now().UTC()
	}
	res, err := a.db.Exec(a.rebind(`
		UPDATE leaderboard_titles
		SET revoked_at = ?, revoked_by = ?, revoke_reason = ?
		WHERE id = ?
	`), revokedAt.UTC().UnixNano(), strings.TrimSpace(actorID), strings.TrimSpace(reason), titleID)
	if err != nil {
		return nil, fmt.Errorf("revoke leaderboard title %q: %w", titleID, err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, sql.ErrNoRows
	}
	rows, err := a.readDB.Query(a.rebind(`
		SELECT id, student_id, title_key, label, board_kind, period_key, rank, xp, shared_tie, awarded_at,
		       revoked_at, revoked_by, revoke_reason
		FROM leaderboard_titles
		WHERE id = ?
	`), titleID)
	if err != nil {
		return nil, fmt.Errorf("reload revoked title: %w", err)
	}
	defer rows.Close()
	items, err := scanLeaderboardTitles(rows)
	if err != nil || len(items) == 0 {
		return nil, err
	}
	return &items[0], nil
}

func (a leaderboardHistoryAccess) RecordLeaderboardCorrection(c LeaderboardCorrectionRow) (*LeaderboardCorrectionRow, error) {
	if strings.TrimSpace(c.CorrectionType) == "" || strings.TrimSpace(c.Reason) == "" {
		return nil, fmt.Errorf("record leaderboard correction: correction_type and reason are required")
	}
	if c.CreatedAt.IsZero() {
		c.CreatedAt = time.Now().UTC()
	}
	if strings.TrimSpace(c.ID) == "" {
		c.ID = fmt.Sprintf("lbc_%d_%s", c.CreatedAt.UTC().UnixNano(), c.CorrectionType)
	}
	if strings.TrimSpace(c.OriginalJSON) == "" {
		c.OriginalJSON = "{}"
	}
	if strings.TrimSpace(c.CorrectedJSON) == "" {
		c.CorrectedJSON = "{}"
	}
	_, err := a.db.Exec(a.rebind(`
		INSERT INTO leaderboard_corrections
			(id, correction_type, board_kind, period_key, student_id, record_key,
			 original_json, corrected_json, reason, created_by, created_at, active)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
	`), c.ID, c.CorrectionType, c.BoardKind, c.PeriodKey, c.StudentID, c.RecordKey,
		c.OriginalJSON, c.CorrectedJSON, c.Reason, c.CreatedBy, c.CreatedAt.UTC().UnixNano(), boolToInt(c.Active))
	if err != nil {
		return nil, fmt.Errorf("record leaderboard correction: %w", err)
	}
	out := c
	return &out, nil
}

func (a leaderboardHistoryAccess) ListLeaderboardCorrections(limit int) ([]LeaderboardCorrectionRow, error) {
	if limit <= 0 || limit > 200 {
		limit = 50
	}
	rows, err := a.readDB.Query(a.rebind(`
		SELECT id, correction_type, board_kind, period_key, student_id, record_key,
		       original_json, corrected_json, reason, created_by, created_at, active
		FROM leaderboard_corrections
		ORDER BY created_at DESC, id ASC
		LIMIT ?
	`), limit)
	if err != nil {
		return nil, fmt.Errorf("list leaderboard corrections: %w", err)
	}
	defer rows.Close()
	out := make([]LeaderboardCorrectionRow, 0)
	for rows.Next() {
		var (
			c         LeaderboardCorrectionRow
			createdNS int64
			activeInt int
		)
		if err := rows.Scan(&c.ID, &c.CorrectionType, &c.BoardKind, &c.PeriodKey,
			&c.StudentID, &c.RecordKey, &c.OriginalJSON, &c.CorrectedJSON,
			&c.Reason, &c.CreatedBy, &createdNS, &activeInt); err != nil {
			return nil, fmt.Errorf("scan leaderboard correction: %w", err)
		}
		c.CreatedAt = unixNanoToTime(createdNS)
		c.Active = activeInt != 0
		out = append(out, c)
	}
	return out, rows.Err()
}

func (a leaderboardHistoryAccess) ListStudentLeaderboardSnapshots(studentID, boardKind string, since, until time.Time) ([]LeaderboardSnapshotRow, error) {
	var (
		clauses = []string{"student_id = ?"}
		args    = []any{studentID}
	)
	if strings.TrimSpace(boardKind) != "" {
		clauses = append(clauses, "board_kind = ?")
		args = append(args, boardKind)
	}
	if !since.IsZero() {
		clauses = append(clauses, "snapshot_date >= ?")
		args = append(args, since.UTC().Format("2006-01-02"))
	}
	if !until.IsZero() {
		clauses = append(clauses, "snapshot_date < ?")
		args = append(args, until.UTC().Format("2006-01-02"))
	}
	q := `SELECT ls.id, ls.board_kind, ls.period_key, ls.snapshot_date, ls.student_id, ls.rank, ls.xp, ls.tied_count, ls.captured_at
		  FROM leaderboard_snapshots ls
		  WHERE ` + strings.Join(clauses, " AND ") + `
		    AND NOT EXISTS (
				SELECT 1 FROM leaderboard_corrections lc
				WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
				  AND lc.student_id = ls.student_id
				  AND (lc.board_kind = '' OR lc.board_kind = ls.board_kind)
			)
		  ORDER BY ls.snapshot_date ASC, ls.board_kind ASC`
	rows, err := a.readDB.Query(a.rebind(q), args...)
	if err != nil {
		return nil, fmt.Errorf("list student leaderboard snapshots: %w", err)
	}
	defer rows.Close()
	out := make([]LeaderboardSnapshotRow, 0)
	for rows.Next() {
		var (
			s   LeaderboardSnapshotRow
			cap int64
		)
		if err := rows.Scan(&s.ID, &s.BoardKind, &s.PeriodKey, &s.SnapshotDate,
			&s.StudentID, &s.Rank, &s.XP, &s.TiedCount, &cap); err != nil {
			return nil, fmt.Errorf("scan leaderboard snapshot: %w", err)
		}
		s.CapturedAt = unixNanoToTime(cap)
		out = append(out, s)
	}
	return out, rows.Err()
}

func (a leaderboardHistoryAccess) ListTop10DayCountsByStudent(boardKind string) (map[string]int, error) {
	var (
		q    string
		args []any
	)
	disqFilter := `AND NOT EXISTS (
		SELECT 1 FROM leaderboard_corrections lc
		WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
		  AND lc.student_id = ls.student_id
		  AND (lc.board_kind = '' OR lc.board_kind = ls.board_kind)
	)`
	if strings.TrimSpace(boardKind) != "" {
		q = `SELECT ls.student_id, COUNT(DISTINCT ls.snapshot_date) FROM leaderboard_snapshots ls WHERE ls.rank > 0 AND ls.rank <= 10 AND ls.board_kind = ? ` + disqFilter + ` GROUP BY ls.student_id`
		args = []any{boardKind}
	} else {
		q = `SELECT ls.student_id, COUNT(DISTINCT ls.snapshot_date) FROM leaderboard_snapshots ls WHERE ls.rank > 0 AND ls.rank <= 10 ` + disqFilter + ` GROUP BY ls.student_id`
	}
	rows, err := a.readDB.Query(a.rebind(q), args...)
	if err != nil {
		return nil, fmt.Errorf("list top 10 day counts: %w", err)
	}
	defer rows.Close()
	out := map[string]int{}
	for rows.Next() {
		var sid string
		var cnt int
		if err := rows.Scan(&sid, &cnt); err != nil {
			return nil, fmt.Errorf("scan top 10 day count: %w", err)
		}
		out[sid] = cnt
	}
	return out, rows.Err()
}

func (a leaderboardHistoryAccess) ListRank1DatesByStudent(boardKind string) (map[string][]string, error) {
	var (
		q    string
		args []any
	)
	disqFilter := `AND NOT EXISTS (
		SELECT 1 FROM leaderboard_corrections lc
		WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
		  AND lc.student_id = ls.student_id
		  AND (lc.board_kind = '' OR lc.board_kind = ls.board_kind)
	)`
	if strings.TrimSpace(boardKind) != "" {
		q = `SELECT DISTINCT ls.student_id, ls.snapshot_date FROM leaderboard_snapshots ls WHERE ls.rank = 1 AND ls.board_kind = ? ` + disqFilter + ` ORDER BY ls.student_id ASC, ls.snapshot_date ASC`
		args = []any{boardKind}
	} else {
		q = `SELECT DISTINCT ls.student_id, ls.snapshot_date FROM leaderboard_snapshots ls WHERE ls.rank = 1 ` + disqFilter + ` ORDER BY ls.student_id ASC, ls.snapshot_date ASC`
	}
	rows, err := a.readDB.Query(a.rebind(q), args...)
	if err != nil {
		return nil, fmt.Errorf("list rank 1 dates: %w", err)
	}
	defer rows.Close()
	out := map[string][]string{}
	for rows.Next() {
		var sid, d string
		if err := rows.Scan(&sid, &d); err != nil {
			return nil, fmt.Errorf("scan rank 1 date: %w", err)
		}
		out[sid] = append(out[sid], d)
	}
	return out, rows.Err()
}
// standard competition ranks (1, 1, 3) with explicit TiedCount. When multiple
// accounts tie at the limit boundary, every tied account at that rank is kept
// so no co-leader is silently dropped.
func (a leaderboardHistoryAccess) ComputeBoardStandings(boardKind string, start, end time.Time, limit int) ([]BoardStandingRow, error) {
	if limit <= 0 {
		limit = 25
	}
	var (
		rows *sql.Rows
		err  error
	)
	switch boardKind {
	case "weekly", "monthly", "annual":
		if end.IsZero() || !end.After(start) {
			return nil, fmt.Errorf("compute standings %q: bounded window required", boardKind)
		}
		rows, err = a.readDB.Query(a.rebind(`
			SELECT s.id, s.name, COALESCE(s.username, ''), SUM(e.amount) AS xp
			FROM students s
			JOIN xp_events e ON e.student_id = s.id AND e.created_at >= ? AND e.created_at < ?
			WHERE `+rankedStudentWhere+`
			  AND COALESCE(s.role, 'student') = 'student'
			  AND NOT EXISTS (
				  SELECT 1 FROM leaderboard_corrections lc
				  WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
				    AND lc.student_id = s.id
				    AND (lc.board_kind = '' OR lc.board_kind = ?)
			  )
			GROUP BY s.id, s.name, s.username, s.xp_total, s.created_at
			HAVING SUM(e.amount) > 0
			ORDER BY xp DESC, s.xp_total DESC, s.created_at ASC, s.id ASC
		`), start.UTC().UnixNano(), end.UTC().UnixNano(), boardKind)
	case "all_time":
		rows, err = a.readDB.Query(a.rebind(`
			SELECT s.id, s.name, COALESCE(s.username, ''), s.xp_total AS xp
			FROM students s
			WHERE s.xp_total > 0 AND `+rankedStudentWhere+`
			  AND COALESCE(s.role, 'student') = 'student'
			  AND NOT EXISTS (
				  SELECT 1 FROM leaderboard_corrections lc
				  WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
				    AND lc.student_id = s.id
				    AND (lc.board_kind = '' OR lc.board_kind = ?)
			  )
			ORDER BY s.xp_total DESC, s.created_at ASC, s.id ASC
		`), boardKind)
	default:
		return nil, fmt.Errorf("compute standings: unsupported board_kind %q", boardKind)
	}
	if err != nil {
		return nil, fmt.Errorf("compute standings %q: %w", boardKind, err)
	}
	defer rows.Close()

	all := make([]BoardStandingRow, 0)
	for rows.Next() {
		var r BoardStandingRow
		if err := rows.Scan(&r.StudentID, &r.Name, &r.Username, &r.XP); err != nil {
			return nil, fmt.Errorf("scan standing: %w", err)
		}
		all = append(all, r)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("standings rows: %w", err)
	}

	AssignCompetitionRanks(all)

	if len(all) <= limit {
		return all, nil
	}
	// Preserve every account tied at the cutoff rank so shared ranks are never split.
	cutoffRank := all[limit-1].Rank
	cut := limit
	for cut < len(all) && all[cut].Rank == cutoffRank {
		cut++
	}
	return all[:cut], nil
}

// AssignCompetitionRanks applies standard competition ranking (1, 1, 3) and
// populates TiedCount on a slice already sorted by XP descending.
func AssignCompetitionRanks(rows []BoardStandingRow) {
	for i := 0; i < len(rows); {
		j := i + 1
		for j < len(rows) && rows[j].XP == rows[i].XP {
			j++
		}
		rank := i + 1
		tied := j - i
		for k := i; k < j; k++ {
			rows[k].Rank = rank
			rows[k].TiedCount = tied
		}
		i = j
	}
}
