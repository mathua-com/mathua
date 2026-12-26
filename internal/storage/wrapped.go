package storage

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"
)

// WrappedCampaign records one calendar-year Wrapped campaign, its reporting
// window, freeze/publish audit state and frozen cohort benchmark JSON.
type WrappedCampaign struct {
	Year               int       `json:"year"`
	Status             string    `json:"status"` // draft | published | archived
	CalculationVersion int       `json:"calculation_version"`
	WindowStart        time.Time `json:"window_start"`
	WindowEnd          time.Time `json:"window_end"`
	FrozenAt           time.Time `json:"frozen_at,omitempty"`
	FrozenBy           string    `json:"frozen_by,omitempty"`
	PublishedAt        time.Time `json:"published_at,omitempty"`
	PublishedBy        string    `json:"published_by,omitempty"`
	FeaturedInNav      bool      `json:"featured_in_nav"`
	CohortStatsJSON    string    `json:"cohort_stats_json"`
	UpdatedAt          time.Time `json:"updated_at"`
}

// WrappedSnapshot is one persisted per-learner Wrapped recap. Frozen snapshots
// survive ResetProgress and are removed only on DeleteAccount.
type WrappedSnapshot struct {
	Year                  int       `json:"year"`
	StudentID             string    `json:"student_id"`
	CalculationVersion    int       `json:"calculation_version"`
	Eligibility           string    `json:"eligibility"` // full | light | ineligible
	IsGuest               bool      `json:"is_guest"`
	AnnualXP              int       `json:"annual_xp"`
	AnnualRank            int       `json:"annual_rank"`
	CohortSize            int       `json:"cohort_size"`
	PayloadJSON           string    `json:"payload_json"`
	ShareToken            string    `json:"share_token,omitempty"`
	ShareEnabled          bool      `json:"share_enabled"`
	ShareApprovedSections []string  `json:"share_approved_sections"`
	ComputedAt            time.Time `json:"computed_at"`
	UpdatedAt             time.Time `json:"updated_at"`
}

// WrappedCampaignCoverage summarizes stored Wrapped snapshots for admin monitoring.
type WrappedCampaignCoverage struct {
	Year             int `json:"year"`
	TotalSnapshots   int `json:"total_snapshots"`
	FullCount        int `json:"full_count"`
	LightCount       int `json:"light_count"`
	IneligibleCount  int `json:"ineligible_count"`
	GuestCount       int `json:"guest_count"`
	SharedCount      int `json:"shared_count"`
	CurrentVersion   int `json:"current_version"`
	StaleVersionRows int `json:"stale_version_rows"`
}

// WrappedConceptProgress captures a learner's persisted concept_progress row
// for DAG frontier readiness, baseline transformation and mastery depth.
type WrappedConceptProgress struct {
	ConceptID       string
	Status          string
	MasteredAt      time.Time
	PlacementSeeded bool
	FSRSStability   *float64
	FSRSDifficulty  *float64
	Attempts        int
	BestStreak      int
	LastAttempted   time.Time
}

// WrappedMasteredConcept is one demonstrated mastery row for Wrapped computation.
type WrappedMasteredConcept struct {
	ConceptID       string
	MasteredAt      time.Time
	PlacementSeeded bool
	FSRSStability   *float64
	Attempts        int
	BestStreak      int
}

// WrappedLeagueWeek is one weekly league seat row from league_members.
type WrappedLeagueWeek struct {
	Week     string
	Tier     string
	LeagueNo int
	XP       int
	Rank     int
	Movement string
	FromTier string
}

// WrappedSocraticSummary is one persisted Socratic Tutor session in the window.
type WrappedSocraticSummary struct {
	ID         string
	TopicTitle string
	Phase      string
	TurnCount  int
	CreatedAt  time.Time
}

// WrappedRawActivity collects all verified source records for one learner
// inside [windowStart, windowEnd). Unrecorded historical signals are never
// synthesized here.
type WrappedRawActivity struct {
	Student                  Student
	Role                     Role
	IsRegistered             bool
	DiagnosticCompletedAt    *time.Time
	GoalConceptID            string
	Attempts                 []AttemptEntry
	PreWindowAttempts        int
	PreWindowCorrect         int
	XPEvents                 []XPEvent
	AllConceptProgress       []WrappedConceptProgress
	MasteredInWindow         []WrappedMasteredConcept
	PreWindowMastered        int
	PreWindowMasteredDomains []string
	TotalMasteredAllTime     int
	ReviewEvents             []ReviewEvent
	ReviewRuns               []ReviewRun
	TimedQuizRuns            []TimedQuizRun
	QuizCompletions          []QuizCompletion
	ReasoningAttempts        []ReasoningAttempt
	SocraticSessions         []WrappedSocraticSummary
	LeagueWeeks              []WrappedLeagueWeek
	DiagnosticEvents         []time.Time
	LeaderboardSnapshots     []LeaderboardSnapshotRow
	LeaderboardTitles        []LeaderboardTitleRow
	SnapshotStartedAt        *time.Time
	IsDisqualifiedAnnual     bool
}

// WrappedCohortRow is one non-guest, non-staff registered learner's annual XP
// and activity summary used when freezing cohort benchmarks.
type WrappedCohortRow struct {
	StudentID  string
	AnnualXP   int
	XPTotal    int
	CreatedAt  string
	Attempts   int
	ActiveDays int
	Mastered   int
}

// WrappedStore is the persistence contract for Mathua Wrapped. Kept separate
// from Repository so minimal test doubles keep compiling.
type WrappedStore interface {
	GetWrappedCampaign(year int) (*WrappedCampaign, error)
	ListWrappedCampaigns() ([]WrappedCampaign, error)
	UpsertWrappedCampaign(c WrappedCampaign) (*WrappedCampaign, error)
	GetWrappedSnapshot(year int, studentID string) (*WrappedSnapshot, error)
	GetWrappedSnapshotByShareToken(token string) (*WrappedSnapshot, error)
	SaveWrappedSnapshot(s WrappedSnapshot) (*WrappedSnapshot, error)
	UpdateWrappedShare(year int, studentID string, enabled bool, shareToken string, approvedSections []string) (*WrappedSnapshot, error)
	WrappedCampaignCoverage(year, currentVersion int) (*WrappedCampaignCoverage, error)
	CountCorruptWrappedPayloads(year int) (int, error)
	LoadWrappedRawActivity(studentID string, windowStart, windowEnd time.Time) (*WrappedRawActivity, error)
	LoadWrappedCohort(windowStart, windowEnd time.Time) ([]WrappedCohortRow, error)
}

type wrappedAccess struct {
	db       *sql.DB
	readDB   *sql.DB
	rebind   func(string) string
	postgres bool
}

func (s *SQLiteStore) Wrapped() WrappedStore {
	return wrappedAccess{db: s.db, readDB: s.db, rebind: rebindQuestion}
}

func (s *PostgresStore) Wrapped() WrappedStore {
	return wrappedAccess{db: s.db, readDB: s.readPool(), rebind: rebindDollars, postgres: true}
}

func (s *SQLiteStore) GetWrappedCampaign(year int) (*WrappedCampaign, error) {
	return s.Wrapped().GetWrappedCampaign(year)
}
func (s *PostgresStore) GetWrappedCampaign(year int) (*WrappedCampaign, error) {
	return s.Wrapped().GetWrappedCampaign(year)
}
func (s *SQLiteStore) ListWrappedCampaigns() ([]WrappedCampaign, error) {
	return s.Wrapped().ListWrappedCampaigns()
}
func (s *PostgresStore) ListWrappedCampaigns() ([]WrappedCampaign, error) {
	return s.Wrapped().ListWrappedCampaigns()
}
func (s *SQLiteStore) UpsertWrappedCampaign(c WrappedCampaign) (*WrappedCampaign, error) {
	return s.Wrapped().UpsertWrappedCampaign(c)
}
func (s *PostgresStore) UpsertWrappedCampaign(c WrappedCampaign) (*WrappedCampaign, error) {
	return s.Wrapped().UpsertWrappedCampaign(c)
}
func (s *SQLiteStore) GetWrappedSnapshot(year int, studentID string) (*WrappedSnapshot, error) {
	return s.Wrapped().GetWrappedSnapshot(year, studentID)
}
func (s *PostgresStore) GetWrappedSnapshot(year int, studentID string) (*WrappedSnapshot, error) {
	return s.Wrapped().GetWrappedSnapshot(year, studentID)
}
func (s *SQLiteStore) GetWrappedSnapshotByShareToken(token string) (*WrappedSnapshot, error) {
	return s.Wrapped().GetWrappedSnapshotByShareToken(token)
}
func (s *PostgresStore) GetWrappedSnapshotByShareToken(token string) (*WrappedSnapshot, error) {
	return s.Wrapped().GetWrappedSnapshotByShareToken(token)
}
func (s *SQLiteStore) SaveWrappedSnapshot(snap WrappedSnapshot) (*WrappedSnapshot, error) {
	return s.Wrapped().SaveWrappedSnapshot(snap)
}
func (s *PostgresStore) SaveWrappedSnapshot(snap WrappedSnapshot) (*WrappedSnapshot, error) {
	return s.Wrapped().SaveWrappedSnapshot(snap)
}
func (s *SQLiteStore) UpdateWrappedShare(year int, studentID string, enabled bool, shareToken string, approvedSections []string) (*WrappedSnapshot, error) {
	return s.Wrapped().UpdateWrappedShare(year, studentID, enabled, shareToken, approvedSections)
}
func (s *PostgresStore) UpdateWrappedShare(year int, studentID string, enabled bool, shareToken string, approvedSections []string) (*WrappedSnapshot, error) {
	return s.Wrapped().UpdateWrappedShare(year, studentID, enabled, shareToken, approvedSections)
}
func (s *SQLiteStore) WrappedCampaignCoverage(year, currentVersion int) (*WrappedCampaignCoverage, error) {
	return s.Wrapped().WrappedCampaignCoverage(year, currentVersion)
}
func (s *PostgresStore) WrappedCampaignCoverage(year, currentVersion int) (*WrappedCampaignCoverage, error) {
	return s.Wrapped().WrappedCampaignCoverage(year, currentVersion)
}
func (s *SQLiteStore) CountCorruptWrappedPayloads(year int) (int, error) {
	return s.Wrapped().CountCorruptWrappedPayloads(year)
}
func (s *PostgresStore) CountCorruptWrappedPayloads(year int) (int, error) {
	return s.Wrapped().CountCorruptWrappedPayloads(year)
}
func (s *SQLiteStore) LoadWrappedRawActivity(studentID string, windowStart, windowEnd time.Time) (*WrappedRawActivity, error) {
	return s.Wrapped().LoadWrappedRawActivity(studentID, windowStart, windowEnd)
}
func (s *PostgresStore) LoadWrappedRawActivity(studentID string, windowStart, windowEnd time.Time) (*WrappedRawActivity, error) {
	return s.Wrapped().LoadWrappedRawActivity(studentID, windowStart, windowEnd)
}
func (s *SQLiteStore) LoadWrappedCohort(windowStart, windowEnd time.Time) ([]WrappedCohortRow, error) {
	return s.Wrapped().LoadWrappedCohort(windowStart, windowEnd)
}
func (s *PostgresStore) LoadWrappedCohort(windowStart, windowEnd time.Time) ([]WrappedCohortRow, error) {
	return s.Wrapped().LoadWrappedCohort(windowStart, windowEnd)
}

var (
	_ WrappedStore = (*SQLiteStore)(nil)
	_ WrappedStore = (*PostgresStore)(nil)
)

func unixNanoToTime(ns int64) time.Time {
	if ns <= 0 {
		return time.Time{}
	}
	return time.Unix(0, ns).UTC()
}

func timeToUnixNano(t time.Time) int64 {
	if t.IsZero() {
		return 0
	}
	return t.UTC().UnixNano()
}

func scanWrappedCampaign(row interface{ Scan(...any) error }) (*WrappedCampaign, error) {
	var (
		c                          WrappedCampaign
		winStart, winEnd           int64
		frozenAt, pubAt, updatedAt int64
		featuredInt                int
	)
	err := row.Scan(
		&c.Year, &c.Status, &c.CalculationVersion,
		&winStart, &winEnd, &frozenAt, &c.FrozenBy,
		&pubAt, &c.PublishedBy, &featuredInt, &c.CohortStatsJSON, &updatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	c.WindowStart = unixNanoToTime(winStart)
	c.WindowEnd = unixNanoToTime(winEnd)
	c.FrozenAt = unixNanoToTime(frozenAt)
	c.PublishedAt = unixNanoToTime(pubAt)
	c.FeaturedInNav = featuredInt != 0
	c.UpdatedAt = unixNanoToTime(updatedAt)
	return &c, nil
}

func (a wrappedAccess) GetWrappedCampaign(year int) (*WrappedCampaign, error) {
	row := a.readDB.QueryRow(a.rebind(`
		SELECT year, status, calculation_version, window_start, window_end,
		       frozen_at, frozen_by, published_at, published_by, featured_in_nav, cohort_stats_json, updated_at
		FROM wrapped_campaigns
		WHERE year = ?
	`), year)
	c, err := scanWrappedCampaign(row)
	if err != nil {
		return nil, fmt.Errorf("get wrapped campaign %d: %w", year, err)
	}
	return c, nil
}

func (a wrappedAccess) ListWrappedCampaigns() ([]WrappedCampaign, error) {
	rows, err := a.readDB.Query(`
		SELECT year, status, calculation_version, window_start, window_end,
		       frozen_at, frozen_by, published_at, published_by, featured_in_nav, cohort_stats_json, updated_at
		FROM wrapped_campaigns
		ORDER BY year DESC
	`)
	if err != nil {
		return nil, fmt.Errorf("list wrapped campaigns: %w", err)
	}
	defer rows.Close()
	out := make([]WrappedCampaign, 0)
	for rows.Next() {
		c, err := scanWrappedCampaign(rows)
		if err != nil {
			return nil, fmt.Errorf("scan wrapped campaign: %w", err)
		}
		if c != nil {
			out = append(out, *c)
		}
	}
	return out, rows.Err()
}

func (a wrappedAccess) UpsertWrappedCampaign(c WrappedCampaign) (*WrappedCampaign, error) {
	if c.Year < 2020 || c.Year > 2100 {
		return nil, fmt.Errorf("wrapped campaign: invalid year %d", c.Year)
	}
	if c.Status == "" {
		c.Status = "draft"
	}
	if c.CalculationVersion <= 0 {
		c.CalculationVersion = 1
	}
	if strings.TrimSpace(c.CohortStatsJSON) == "" {
		c.CohortStatsJSON = "{}"
	}
	if c.UpdatedAt.IsZero() {
		c.UpdatedAt = time.Now().UTC()
	}
	featuredInt := 0
	if c.FeaturedInNav {
		featuredInt = 1
	}
	_, err := a.db.Exec(a.rebind(`
		INSERT INTO wrapped_campaigns
			(year, status, calculation_version, window_start, window_end,
			 frozen_at, frozen_by, published_at, published_by, featured_in_nav, cohort_stats_json, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(year) DO UPDATE SET
			status = EXCLUDED.status,
			calculation_version = EXCLUDED.calculation_version,
			window_start = EXCLUDED.window_start,
			window_end = EXCLUDED.window_end,
			frozen_at = EXCLUDED.frozen_at,
			frozen_by = EXCLUDED.frozen_by,
			published_at = EXCLUDED.published_at,
			published_by = EXCLUDED.published_by,
			featured_in_nav = EXCLUDED.featured_in_nav,
			cohort_stats_json = EXCLUDED.cohort_stats_json,
			updated_at = EXCLUDED.updated_at
	`), c.Year, c.Status, c.CalculationVersion,
		timeToUnixNano(c.WindowStart), timeToUnixNano(c.WindowEnd),
		timeToUnixNano(c.FrozenAt), c.FrozenBy,
		timeToUnixNano(c.PublishedAt), c.PublishedBy, featuredInt,
		c.CohortStatsJSON, timeToUnixNano(c.UpdatedAt))
	if err != nil {
		return nil, fmt.Errorf("upsert wrapped campaign %d: %w", c.Year, err)
	}
	return a.GetWrappedCampaign(c.Year)
}

func scanWrappedSnapshot(row interface{ Scan(...any) error }) (*WrappedSnapshot, error) {
	var (
		s                     WrappedSnapshot
		isGuest, shareEnabled int
		approvedRaw           string
		computedAt, updatedAt int64
	)
	err := row.Scan(
		&s.Year, &s.StudentID, &s.CalculationVersion, &s.Eligibility,
		&isGuest, &s.AnnualXP, &s.AnnualRank, &s.CohortSize,
		&s.PayloadJSON, &s.ShareToken, &shareEnabled, &approvedRaw,
		&computedAt, &updatedAt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	s.IsGuest = isGuest != 0
	s.ShareEnabled = shareEnabled != 0
	s.ComputedAt = unixNanoToTime(computedAt)
	s.UpdatedAt = unixNanoToTime(updatedAt)
	if strings.TrimSpace(approvedRaw) != "" {
		_ = json.Unmarshal([]byte(approvedRaw), &s.ShareApprovedSections)
	}
	if s.ShareApprovedSections == nil {
		s.ShareApprovedSections = []string{}
	}
	return &s, nil
}

func (a wrappedAccess) GetWrappedSnapshot(year int, studentID string) (*WrappedSnapshot, error) {
	row := a.readDB.QueryRow(a.rebind(`
		SELECT year, student_id, calculation_version, eligibility,
		       is_guest, annual_xp, annual_rank, cohort_size,
		       payload_json, share_token, share_enabled, share_approved_sections,
		       computed_at, updated_at
		FROM wrapped_snapshots
		WHERE year = ? AND student_id = ?
	`), year, studentID)
	s, err := scanWrappedSnapshot(row)
	if err != nil {
		return nil, fmt.Errorf("get wrapped snapshot (%d, %s): %w", year, studentID, err)
	}
	return s, nil
}

func (a wrappedAccess) GetWrappedSnapshotByShareToken(token string) (*WrappedSnapshot, error) {
	token = strings.TrimSpace(token)
	if token == "" {
		return nil, nil
	}
	row := a.readDB.QueryRow(a.rebind(`
		SELECT year, student_id, calculation_version, eligibility,
		       is_guest, annual_xp, annual_rank, cohort_size,
		       payload_json, share_token, share_enabled, share_approved_sections,
		       computed_at, updated_at
		FROM wrapped_snapshots
		WHERE share_token = ? AND share_enabled = 1
		LIMIT 1
	`), token)
	s, err := scanWrappedSnapshot(row)
	if err != nil {
		return nil, fmt.Errorf("get wrapped snapshot by share token: %w", err)
	}
	return s, nil
}

// SaveWrappedSnapshot writes or refreshes a learner's snapshot while preserving
// any existing share token, share_enabled flag and approved sections.
func (a wrappedAccess) SaveWrappedSnapshot(s WrappedSnapshot) (*WrappedSnapshot, error) {
	if s.Year < 2020 || s.StudentID == "" {
		return nil, fmt.Errorf("save wrapped snapshot: year and student_id are required")
	}
	now := time.Now().UTC()
	if s.ComputedAt.IsZero() {
		s.ComputedAt = now
	}
	if s.UpdatedAt.IsZero() {
		s.UpdatedAt = now
	}
	if s.CalculationVersion <= 0 {
		s.CalculationVersion = 1
	}
	if strings.TrimSpace(s.PayloadJSON) == "" {
		s.PayloadJSON = "{}"
	}
	approvedJSON, _ := json.Marshal(s.ShareApprovedSections)
	if len(s.ShareApprovedSections) == 0 {
		approvedJSON = []byte("[]")
	}
	_, err := a.db.Exec(a.rebind(`
		INSERT INTO wrapped_snapshots
			(year, student_id, calculation_version, eligibility, is_guest,
			 annual_xp, annual_rank, cohort_size, payload_json,
			 share_token, share_enabled, share_approved_sections, computed_at, updated_at)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
		ON CONFLICT(year, student_id) DO UPDATE SET
			calculation_version = EXCLUDED.calculation_version,
			eligibility = EXCLUDED.eligibility,
			is_guest = EXCLUDED.is_guest,
			annual_xp = EXCLUDED.annual_xp,
			annual_rank = EXCLUDED.annual_rank,
			cohort_size = EXCLUDED.cohort_size,
			payload_json = EXCLUDED.payload_json,
			computed_at = EXCLUDED.computed_at,
			updated_at = EXCLUDED.updated_at
	`), s.Year, s.StudentID, s.CalculationVersion, s.Eligibility, boolToInt(s.IsGuest),
		s.AnnualXP, s.AnnualRank, s.CohortSize, s.PayloadJSON,
		s.ShareToken, boolToInt(s.ShareEnabled), string(approvedJSON),
		timeToUnixNano(s.ComputedAt), timeToUnixNano(s.UpdatedAt))
	if err != nil {
		return nil, fmt.Errorf("save wrapped snapshot (%d, %s): %w", s.Year, s.StudentID, err)
	}
	return a.GetWrappedSnapshot(s.Year, s.StudentID)
}

func (a wrappedAccess) UpdateWrappedShare(year int, studentID string, enabled bool, shareToken string, approvedSections []string) (*WrappedSnapshot, error) {
	if approvedSections == nil {
		approvedSections = []string{}
	}
	approvedJSON, err := json.Marshal(approvedSections)
	if err != nil {
		return nil, fmt.Errorf("marshal approved sections: %w", err)
	}
	now := time.Now().UTC()
	res, err := a.db.Exec(a.rebind(`
		UPDATE wrapped_snapshots
		SET share_enabled = ?,
		    share_token = ?,
		    share_approved_sections = ?,
		    updated_at = ?
		WHERE year = ? AND student_id = ?
	`), boolToInt(enabled), strings.TrimSpace(shareToken), string(approvedJSON), timeToUnixNano(now), year, studentID)
	if err != nil {
		return nil, fmt.Errorf("update wrapped share: %w", err)
	}
	if n, _ := res.RowsAffected(); n == 0 {
		return nil, sql.ErrNoRows
	}
	return a.GetWrappedSnapshot(year, studentID)
}

func (a wrappedAccess) WrappedCampaignCoverage(year, currentVersion int) (*WrappedCampaignCoverage, error) {
	cov := &WrappedCampaignCoverage{Year: year, CurrentVersion: currentVersion}
	err := a.readDB.QueryRow(a.rebind(`
		SELECT COUNT(*),
		       COALESCE(SUM(CASE WHEN eligibility = 'full' THEN 1 ELSE 0 END), 0),
		       COALESCE(SUM(CASE WHEN eligibility = 'light' THEN 1 ELSE 0 END), 0),
		       COALESCE(SUM(CASE WHEN eligibility = 'ineligible' THEN 1 ELSE 0 END), 0),
		       COALESCE(SUM(CASE WHEN is_guest = 1 THEN 1 ELSE 0 END), 0),
		       COALESCE(SUM(CASE WHEN share_enabled = 1 THEN 1 ELSE 0 END), 0),
		       COALESCE(SUM(CASE WHEN calculation_version < ? THEN 1 ELSE 0 END), 0)
		FROM wrapped_snapshots
		WHERE year = ?
	`), currentVersion, year).Scan(
		&cov.TotalSnapshots, &cov.FullCount, &cov.LightCount,
		&cov.IneligibleCount, &cov.GuestCount, &cov.SharedCount,
		&cov.StaleVersionRows,
	)
	if err != nil {
		return nil, fmt.Errorf("wrapped coverage %d: %w", year, err)
	}
	return cov, nil
}

func (a wrappedAccess) CountCorruptWrappedPayloads(year int) (int, error) {
	rows, err := a.readDB.Query(a.rebind(`
		SELECT payload_json FROM wrapped_snapshots WHERE year = ?
	`), year)
	if err != nil {
		return 0, fmt.Errorf("scan wrapped payload health: %w", err)
	}
	defer rows.Close()
	corrupt := 0
	for rows.Next() {
		var raw string
		if err := rows.Scan(&raw); err != nil {
			return corrupt, err
		}
		if strings.TrimSpace(raw) == "" || !json.Valid([]byte(raw)) {
			corrupt++
		}
	}
	return corrupt, rows.Err()
}

// LoadWrappedCohort aggregates annual XP and attempt activity across registered,
// non-staff accounts inside [windowStart, windowEnd). Unclaimed guests and staff
// (role != 'student') are excluded from cohort percentile denominators.
func (a wrappedAccess) LoadWrappedCohort(windowStart, windowEnd time.Time) ([]WrappedCohortRow, error) {
	startNS := windowStart.UTC().UnixNano()
	endNS := windowEnd.UTC().UnixNano()
	startISO := windowStart.UTC().Format(time.RFC3339)
	endISO := windowEnd.UTC().Format(time.RFC3339)

	// Step 1: Registered non-staff accounts with their annual XP from xp_events.
	xpRows, err := a.readDB.Query(a.rebind(`
		SELECT s.id, s.xp_total, s.created_at,
		       COALESCE((SELECT SUM(e.amount) FROM xp_events e
		                 WHERE e.student_id = s.id AND e.created_at >= ? AND e.created_at < ?), 0) AS annual_xp,
		       COALESCE((SELECT COUNT(*) FROM concept_progress cp
		                 WHERE cp.student_id = s.id AND cp.status = 'MASTERED'
		                   AND cp.placement_seeded = 0
		                   AND cp.mastered_at >= ? AND cp.mastered_at < ?), 0) AS mastered
		FROM students s
		WHERE `+rankedStudentWhere+`
		  AND COALESCE(s.role, 'student') = 'student'
		  AND NOT EXISTS (
			  SELECT 1 FROM leaderboard_corrections lc
			  WHERE lc.active = 1 AND lc.correction_type = 'disqualify_account'
			    AND lc.student_id = s.id
			    AND (lc.board_kind = '' OR lc.board_kind = 'annual')
		  )
	`), startNS, endNS, startISO, endISO)
	if err != nil {
		return nil, fmt.Errorf("load wrapped cohort xp: %w", err)
	}
	defer xpRows.Close()

	byID := make(map[string]*WrappedCohortRow)
	order := make([]string, 0)
	for xpRows.Next() {
		var r WrappedCohortRow
		if err := xpRows.Scan(&r.StudentID, &r.XPTotal, &r.CreatedAt, &r.AnnualXP, &r.Mastered); err != nil {
			return nil, fmt.Errorf("scan wrapped cohort row: %w", err)
		}
		if r.AnnualXP < 0 {
			r.AnnualXP = 0
		}
		rowCopy := r
		byID[r.StudentID] = &rowCopy
		order = append(order, r.StudentID)
	}
	if err := xpRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped cohort xp rows: %w", err)
	}

	// Step 2: Attempt counts & distinct UTC active days in window per student.
	var attQuery string
	var attArgs []any
	if a.postgres {
		attQuery = `
			SELECT student_id, COUNT(*), COUNT(DISTINCT date(timestamp::timestamptz))
			FROM attempts
			WHERE source <> 'scaffold_prereq'
			  AND timestamp::timestamptz >= $1 AND timestamp::timestamptz < $2
			GROUP BY student_id
		`
		attArgs = []any{windowStart.UTC(), windowEnd.UTC()}
	} else {
		attQuery = `
			SELECT student_id, COUNT(*), COUNT(DISTINCT substr(timestamp, 1, 10))
			FROM attempts
			WHERE source <> 'scaffold_prereq'
			  AND datetime(timestamp) >= datetime(?) AND datetime(timestamp) < datetime(?)
			GROUP BY student_id
		`
		attArgs = []any{startISO, endISO}
	}
	attRows, err := a.readDB.Query(attQuery, attArgs...)
	if err != nil {
		return nil, fmt.Errorf("load wrapped cohort attempts: %w", err)
	}
	defer attRows.Close()
	for attRows.Next() {
		var sid string
		var cnt, days int
		if err := attRows.Scan(&sid, &cnt, &days); err != nil {
			return nil, fmt.Errorf("scan wrapped cohort attempt: %w", err)
		}
		if r, ok := byID[sid]; ok {
			r.Attempts = cnt
			r.ActiveDays = days
		}
	}
	if err := attRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped cohort attempt rows: %w", err)
	}

	out := make([]WrappedCohortRow, 0, len(order))
	for _, id := range order {
		out = append(out, *byID[id])
	}
	return out, nil
}

// LoadWrappedRawActivity reads all verified source tables for one learner inside
// [windowStart, windowEnd). Every query is owner-scoped and uses student indexes.
func (a wrappedAccess) LoadWrappedRawActivity(studentID string, windowStart, windowEnd time.Time) (*WrappedRawActivity, error) {
	if strings.TrimSpace(studentID) == "" {
		return nil, fmt.Errorf("load wrapped activity: student_id is required")
	}
	raw := &WrappedRawActivity{
		Attempts:                 []AttemptEntry{},
		XPEvents:                 []XPEvent{},
		AllConceptProgress:       []WrappedConceptProgress{},
		MasteredInWindow:         []WrappedMasteredConcept{},
		PreWindowMasteredDomains: []string{},
		ReviewEvents:             []ReviewEvent{},
		ReviewRuns:               []ReviewRun{},
		TimedQuizRuns:            []TimedQuizRun{},
		QuizCompletions:          []QuizCompletion{},
		ReasoningAttempts:        []ReasoningAttempt{},
		SocraticSessions:         []WrappedSocraticSummary{},
		LeagueWeeks:              []WrappedLeagueWeek{},
		DiagnosticEvents:         []time.Time{},
		LeaderboardSnapshots:     []LeaderboardSnapshotRow{},
		LeaderboardTitles:        []LeaderboardTitleRow{},
	}

	var (
		username, passwordHash, courseID, xpDate, settings, league, leagueWeek, shareToken sql.NullString
		email, googleID, avatarURL, roleRaw, diagAt, goalConceptID, createdAt              sql.NullString
		xpTotal, xpToday, diagCompleted, dailyGoal, leagueMoved, emailVerified             sql.NullInt64
		registeredInt                                                                      int
	)
	err := a.readDB.QueryRow(a.rebind(`
		SELECT s.id, s.name, s.username, s.password_hash, s.course_id,
		       s.xp_total, s.xp_today, s.xp_date, s.diagnostic_completed, s.diagnostic_completed_at,
		       s.daily_xp_goal, s.settings, s.created_at, s.league, s.league_week, s.league_moved,
		       s.share_token, s.email, s.google_id, s.avatar_url, s.email_verified,
		       COALESCE(s.role, 'student'), COALESCE(s.goal_concept_id, ''),
		       CASE WHEN `+rankedStudentWhere+` THEN 1 ELSE 0 END
		FROM students s
		WHERE s.id = ?
	`), studentID).Scan(
		&raw.Student.ID, &raw.Student.Name, &username, &passwordHash, &courseID,
		&xpTotal, &xpToday, &xpDate, &diagCompleted, &diagAt,
		&dailyGoal, &settings, &createdAt, &league, &leagueWeek, &leagueMoved,
		&shareToken, &email, &googleID, &avatarURL, &emailVerified,
		&roleRaw, &goalConceptID, &registeredInt,
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("load wrapped student: %w", err)
	}
	raw.Student.Username = username.String
	raw.Student.PasswordHash = passwordHash.String
	raw.Student.CourseID = courseID.String
	raw.Student.XPTotal = int(xpTotal.Int64)
	raw.Student.XPToday = int(xpToday.Int64)
	raw.Student.XPTodayDate = xpDate.String
	raw.Student.DiagnosticCompleted = diagCompleted.Int64 == 1
	raw.Student.DailyXPGoal = int(dailyGoal.Int64)
	raw.Student.Settings = settings.String
	if raw.Student.Settings == "" {
		raw.Student.Settings = "{}"
	}
	raw.Student.League = league.String
	raw.Student.LeagueWeek = leagueWeek.String
	raw.Student.LeagueMoved = int(leagueMoved.Int64)
	raw.Student.ShareToken = shareToken.String
	raw.Student.Email = email.String
	raw.Student.GoogleID = googleID.String
	raw.Student.AvatarURL = avatarURL.String
	raw.Student.EmailVerified = emailVerified.Int64 == 1
	raw.Student.CreatedAt = parseAttemptTimestamp(createdAt.String)
	raw.Role = Role(roleRaw.String)
	if raw.Role == "" {
		raw.Role = RoleStudent
	}
	raw.GoalConceptID = goalConceptID.String
	raw.IsRegistered = registeredInt == 1
	if t := parseAttemptTimestamp(diagAt.String); !t.IsZero() {
		raw.DiagnosticCompletedAt = &t
	}

	startNS := windowStart.UTC().UnixNano()
	endNS := windowEnd.UTC().UnixNano()

	// 1. Attempts (filter exact UTC bounds in Go after indexed student read).
	attRows, err := a.readDB.Query(a.rebind(`
		SELECT id, session_id, concept_id, answer, expected, correct, elapsed_seconds, timestamp, source, difficulty
		FROM attempts
		WHERE student_id = ?
		ORDER BY timestamp ASC, id ASC
	`), studentID)
	if err != nil {
		return nil, fmt.Errorf("load wrapped attempts: %w", err)
	}
	for attRows.Next() {
		var (
			e     AttemptEntry
			corr  int
			tsRaw string
			diff  sql.NullFloat64
		)
		if err := attRows.Scan(&e.ID, &e.SessionID, &e.ConceptID, &e.Answer, &e.Expected, &corr, &e.ElapsedSeconds, &tsRaw, &e.Source, &diff); err != nil {
			attRows.Close()
			return nil, fmt.Errorf("scan wrapped attempt: %w", err)
		}
		ts := parseAttemptTimestamp(tsRaw).UTC()
		if ts.IsZero() {
			continue
		}
		if ts.Before(windowStart.UTC()) {
			if e.Source != "scaffold_prereq" {
				raw.PreWindowAttempts++
				if corr != 0 {
					raw.PreWindowCorrect++
				}
			}
			continue
		}
		if !ts.Before(windowEnd.UTC()) {
			continue
		}
		e.StudentID = studentID
		e.Correct = corr != 0
		e.Timestamp = ts
		if diff.Valid {
			v := diff.Float64
			e.Difficulty = &v
		}
		raw.Attempts = append(raw.Attempts, e)
	}
	attRows.Close()
	if err := attRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped attempts rows: %w", err)
	}

	// 2. XP events in [startNS, endNS).
	xpRows, err := a.readDB.Query(a.rebind(`
		SELECT amount, reason, event_key, created_at
		FROM xp_events
		WHERE student_id = ? AND created_at >= ? AND created_at < ?
		ORDER BY created_at ASC, id ASC
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped xp_events: %w", err)
	}
	for xpRows.Next() {
		var (
			ev XPEvent
			ns int64
		)
		if err := xpRows.Scan(&ev.Amount, &ev.Reason, &ev.EventKey, &ns); err != nil {
			xpRows.Close()
			return nil, fmt.Errorf("scan wrapped xp event: %w", err)
		}
		ev.StudentID = studentID
		ev.CreatedAt = unixNanoToTime(ns)
		raw.XPEvents = append(raw.XPEvents, ev)
	}
	xpRows.Close()
	if err := xpRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped xp rows: %w", err)
	}

	// 3. Concept progress (all concept states for DAG frontier + pre-window baseline + in-window mastery).
	cpRows, err := a.readDB.Query(a.rebind(`
		SELECT concept_id, status, mastered_at, placement_seeded, fsrs_stability, fsrs_difficulty,
		       attempts, best_streak, last_attempted
		FROM concept_progress
		WHERE student_id = ?
	`), studentID)
	if err != nil {
		return nil, fmt.Errorf("load wrapped concept_progress: %w", err)
	}
	preDomainSet := map[string]struct{}{}
	for cpRows.Next() {
		var (
			cid, status          string
			masteredRaw, lastRaw sql.NullString
			seeded               int
			stab, diff           sql.NullFloat64
			atts, best           int
		)
		if err := cpRows.Scan(&cid, &status, &masteredRaw, &seeded, &stab, &diff, &atts, &best, &lastRaw); err != nil {
			cpRows.Close()
			return nil, fmt.Errorf("scan wrapped concept_progress: %w", err)
		}
		mt := parseAttemptTimestamp(masteredRaw.String).UTC()
		cp := WrappedConceptProgress{
			ConceptID:       cid,
			Status:          status,
			MasteredAt:      mt,
			PlacementSeeded: seeded != 0,
			Attempts:        atts,
			BestStreak:      best,
			LastAttempted:   parseAttemptTimestamp(lastRaw.String).UTC(),
		}
		if stab.Valid {
			v := stab.Float64
			cp.FSRSStability = &v
		}
		if diff.Valid {
			v := diff.Float64
			cp.FSRSDifficulty = &v
		}
		raw.AllConceptProgress = append(raw.AllConceptProgress, cp)

		if status != "MASTERED" || seeded != 0 {
			continue
		}
		raw.TotalMasteredAllTime++
		if !mt.IsZero() && mt.Before(windowStart.UTC()) {
			raw.PreWindowMastered++
			if idx := strings.IndexByte(cid, '.'); idx > 0 {
				preDomainSet[cid[:idx]] = struct{}{}
			}
		}
		if !mt.IsZero() && !mt.Before(windowStart.UTC()) && mt.Before(windowEnd.UTC()) {
			mc := WrappedMasteredConcept{
				ConceptID:       cid,
				MasteredAt:      mt,
				PlacementSeeded: false,
				FSRSStability:   cp.FSRSStability,
				Attempts:        atts,
				BestStreak:      best,
			}
			raw.MasteredInWindow = append(raw.MasteredInWindow, mc)
		}
	}
	for dom := range preDomainSet {
		raw.PreWindowMasteredDomains = append(raw.PreWindowMasteredDomains, dom)
	}
	cpRows.Close()
	if err := cpRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped concept_progress rows: %w", err)
	}

	// 4. FSRS review_events in [startNS, endNS).
	revRows, err := a.readDB.Query(a.rebind(`
		SELECT concept_id, attempt_id, rating, correct, elapsed_seconds, reviewed_at,
		       stability_before, difficulty_before, due_before,
		       stability_after, difficulty_after, due_after
		FROM review_events
		WHERE student_id = ? AND reviewed_at >= ? AND reviewed_at < ?
		ORDER BY reviewed_at ASC, id ASC
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped review_events: %w", err)
	}
	for revRows.Next() {
		var (
			ev                     ReviewEvent
			corr                   int
			revNS                  int64
			sBef, dBef, sAft, dAft sql.NullFloat64
			dueBefRaw, dueAftRaw   sql.NullString
		)
		if err := revRows.Scan(&ev.ConceptID, &ev.AttemptID, &ev.Rating, &corr, &ev.ElapsedSeconds, &revNS,
			&sBef, &dBef, &dueBefRaw, &sAft, &dAft, &dueAftRaw); err != nil {
			revRows.Close()
			return nil, fmt.Errorf("scan wrapped review event: %w", err)
		}
		ev.StudentID = studentID
		ev.Correct = corr != 0
		ev.ReviewedAt = unixNanoToTime(revNS)
		if sBef.Valid {
			v := sBef.Float64
			ev.StabilityBefore = &v
		}
		if dBef.Valid {
			v := dBef.Float64
			ev.DifficultyBefore = &v
		}
		if sAft.Valid {
			v := sAft.Float64
			ev.StabilityAfter = &v
		}
		if dAft.Valid {
			v := dAft.Float64
			ev.DifficultyAfter = &v
		}
		if t := parseAttemptTimestamp(dueBefRaw.String).UTC(); !t.IsZero() {
			ev.DueBefore = &t
		}
		if t := parseAttemptTimestamp(dueAftRaw.String).UTC(); !t.IsZero() {
			ev.DueAfter = &t
		}
		raw.ReviewEvents = append(raw.ReviewEvents, ev)
	}
	revRows.Close()
	if err := revRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped review_events rows: %w", err)
	}

	// 5. Completed review runs in window.
	runRows, err := a.readDB.Query(a.rebind(`
		SELECT id, started_at, completed_at, finalized_at, status, xp_adjustment
		FROM review_runs
		WHERE student_id = ? AND started_at >= ? AND started_at < ?
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped review_runs: %w", err)
	}
	for runRows.Next() {
		var (
			r             ReviewRun
			sAt, cAt, fAt int64
		)
		if err := runRows.Scan(&r.ID, &sAt, &cAt, &fAt, &r.Status, &r.XPAdjustment); err != nil {
			runRows.Close()
			return nil, fmt.Errorf("scan wrapped review_run: %w", err)
		}
		r.StudentID = studentID
		r.StartedAt = unixNanoToTime(sAt)
		r.CompletedAt = unixNanoToTime(cAt)
		r.FinalizedAt = unixNanoToTime(fAt)
		raw.ReviewRuns = append(raw.ReviewRuns, r)
	}
	runRows.Close()
	if err := runRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped review_runs rows: %w", err)
	}

	// 6. Timed quiz runs in window.
	tqRows, err := a.readDB.Query(a.rebind(`
		SELECT id, started_at, deadline_at, completed_at, status, question_count, correct_count, unanswered_count, xp_earned
		FROM timed_quiz_runs
		WHERE student_id = ? AND started_at >= ? AND started_at < ?
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped timed_quiz_runs: %w", err)
	}
	for tqRows.Next() {
		var (
			r             TimedQuizRun
			sAt, dAt, cAt int64
		)
		if err := tqRows.Scan(&r.ID, &sAt, &dAt, &cAt, &r.Status, &r.QuestionCount, &r.CorrectCount, &r.UnansweredCount, &r.XPEarned); err != nil {
			tqRows.Close()
			return nil, fmt.Errorf("scan wrapped timed_quiz_run: %w", err)
		}
		r.StudentID = studentID
		r.StartedAt = unixNanoToTime(sAt)
		r.DeadlineAt = unixNanoToTime(dAt)
		if ct := unixNanoToTime(cAt); !ct.IsZero() {
			r.CompletedAt = &ct
		}
		raw.TimedQuizRuns = append(raw.TimedQuizRuns, r)
	}
	tqRows.Close()
	if err := tqRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped timed_quiz_runs rows: %w", err)
	}

	// 7. Quiz completions in window.
	qcRows, err := a.readDB.Query(a.rebind(`
		SELECT completed_at, xp_total FROM quiz_completions WHERE student_id = ?
	`), studentID)
	if err != nil {
		return nil, fmt.Errorf("load wrapped quiz_completions: %w", err)
	}
	for qcRows.Next() {
		var qc QuizCompletion
		if err := qcRows.Scan(&qc.CompletedAt, &qc.XPTotal); err != nil {
			qcRows.Close()
			return nil, fmt.Errorf("scan wrapped quiz_completion: %w", err)
		}
		if t, ok := parseQuizCompletedAt(qc.CompletedAt); ok && !t.Before(windowStart.UTC()) && t.Before(windowEnd.UTC()) {
			qc.StudentID = studentID
			raw.QuizCompletions = append(raw.QuizCompletions, qc)
		}
	}
	qcRows.Close()
	if err := qcRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped quiz_completions rows: %w", err)
	}

	// 8. Reasoning Lab attempts in window.
	raRows, err := a.readDB.Query(a.rebind(`
		SELECT id, exercise_id, kind, concept_id, score, correct, created_at
		FROM reasoning_attempts
		WHERE student_id = ? AND created_at >= ? AND created_at < ?
		ORDER BY created_at ASC, id ASC
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped reasoning_attempts: %w", err)
	}
	for raRows.Next() {
		var (
			ra ReasoningAttempt
			ns int64
		)
		if err := raRows.Scan(&ra.ID, &ra.ExerciseID, &ra.Kind, &ra.ConceptID, &ra.Score, &ra.Correct, &ns); err != nil {
			raRows.Close()
			return nil, fmt.Errorf("scan wrapped reasoning attempt: %w", err)
		}
		ra.StudentID = studentID
		ra.CreatedAt = unixNanoToTime(ns)
		raw.ReasoningAttempts = append(raw.ReasoningAttempts, ra)
	}
	raRows.Close()
	if err := raRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped reasoning_attempts rows: %w", err)
	}

	// 9. Socratic sessions in window.
	socRows, err := a.readDB.Query(a.rebind(`
		SELECT id, topic_title, phase, turns_json, created_at
		FROM socratic_sessions
		WHERE student_id = ? AND created_at >= ? AND created_at < ?
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped socratic_sessions: %w", err)
	}
	for socRows.Next() {
		var (
			ss       WrappedSocraticSummary
			turnsRaw string
			ns       int64
		)
		if err := socRows.Scan(&ss.ID, &ss.TopicTitle, &ss.Phase, &turnsRaw, &ns); err != nil {
			socRows.Close()
			return nil, fmt.Errorf("scan wrapped socratic session: %w", err)
		}
		var turns []json.RawMessage
		if json.Unmarshal([]byte(turnsRaw), &turns) == nil {
			ss.TurnCount = len(turns)
		}
		ss.CreatedAt = unixNanoToTime(ns)
		raw.SocraticSessions = append(raw.SocraticSessions, ss)
	}
	socRows.Close()
	if err := socRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped socratic_sessions rows: %w", err)
	}

	// 10. Weekly league seats overlapping the reporting year.
	weekStart := windowStart.UTC().AddDate(0, 0, -6).Format("2006-01-02")
	weekEnd := windowEnd.UTC().Format("2006-01-02")
	lmRows, err := a.readDB.Query(a.rebind(`
		SELECT week, tier, league_no, xp, rank, movement, from_tier
		FROM league_members
		WHERE student_id = ? AND week >= ? AND week < ?
		ORDER BY week ASC
	`), studentID, weekStart, weekEnd)
	if err != nil {
		return nil, fmt.Errorf("load wrapped league_members: %w", err)
	}
	for lmRows.Next() {
		var lw WrappedLeagueWeek
		if err := lmRows.Scan(&lw.Week, &lw.Tier, &lw.LeagueNo, &lw.XP, &lw.Rank, &lw.Movement, &lw.FromTier); err != nil {
			lmRows.Close()
			return nil, fmt.Errorf("scan wrapped league week: %w", err)
		}
		lw.Tier = validTier(lw.Tier)
		raw.LeagueWeeks = append(raw.LeagueWeeks, lw)
	}
	lmRows.Close()
	if err := lmRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped league_members rows: %w", err)
	}

	// 11. Diagnostic completion product_events in window.
	peRows, err := a.readDB.Query(a.rebind(`
		SELECT occurred_at
		FROM product_events
		WHERE student_id = ? AND event_name = 'diagnostic_completed'
		  AND occurred_at >= ? AND occurred_at < ?
		ORDER BY occurred_at ASC
	`), studentID, startNS, endNS)
	if err != nil {
		return nil, fmt.Errorf("load wrapped diagnostic events: %w", err)
	}
	for peRows.Next() {
		var ns int64
		if err := peRows.Scan(&ns); err != nil {
			peRows.Close()
			return nil, fmt.Errorf("scan wrapped diagnostic event: %w", err)
		}
		raw.DiagnosticEvents = append(raw.DiagnosticEvents, unixNanoToTime(ns))
	}
	peRows.Close()
	if err := peRows.Err(); err != nil {
		return nil, fmt.Errorf("wrapped diagnostic events rows: %w", err)
	}

	// 12. Forward-looking leaderboard snapshots & permanent titles.
	lbHistory := leaderboardHistoryAccess{db: a.db, readDB: a.readDB, rebind: a.rebind, postgres: a.postgres}
	if snaps, err := lbHistory.ListStudentLeaderboardSnapshots(studentID, "", windowStart, windowEnd); err == nil {
		raw.LeaderboardSnapshots = snaps
	}
	if titles, err := lbHistory.ListStudentLeaderboardTitles(studentID); err == nil {
		raw.LeaderboardTitles = titles
	}
	if rec, err := lbHistory.GetLeaderboardRecord(LeaderboardRecordInstrumentationStart); err == nil && rec != nil && !rec.RecordedAt.IsZero() {
		t := rec.RecordedAt.UTC()
		raw.SnapshotStartedAt = &t
	}
	var disqCount int
	if err := a.readDB.QueryRow(a.rebind(`
		SELECT COUNT(*) FROM leaderboard_corrections
		WHERE active = 1 AND correction_type = 'disqualify_account'
		  AND student_id = ? AND (board_kind = '' OR board_kind = 'annual')
	`), studentID).Scan(&disqCount); err == nil && disqCount > 0 {
		raw.IsDisqualifiedAnnual = true
	}

	return raw, nil
}
