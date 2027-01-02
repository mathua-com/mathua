package storage

import (
	"strings"
	"testing"
	"time"
)

func TestWrappedStore_CampaignSnapshotLifecycleAndResetVsDelete(t *testing.T) {
	store, err := NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	defer store.Close()

	st, err := store.CreateUser("Ada", "ada", "hash")
	if err != nil {
		t.Fatalf("CreateUser: %v", err)
	}

	winStart := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	winEnd := time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC)
	camp, err := store.UpsertWrappedCampaign(WrappedCampaign{
		Year:               2026,
		Status:             "published",
		CalculationVersion: 1,
		WindowStart:        winStart,
		WindowEnd:          winEnd,
		FrozenAt:           time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC),
		FrozenBy:           "owner-1",
		PublishedAt:        time.Date(2026, 12, 25, 1, 0, 0, 0, time.UTC),
		PublishedBy:        "owner-1",
		CohortStatsJSON:    `{"year":2026,"ranked_learners":1}`,
	})
	if err != nil {
		t.Fatalf("UpsertWrappedCampaign: %v", err)
	}
	if camp.Year != 2026 || camp.Status != "published" {
		t.Fatalf("unexpected campaign: %+v", camp)
	}

	snap, err := store.SaveWrappedSnapshot(WrappedSnapshot{
		Year:                  2026,
		StudentID:             st.ID,
		CalculationVersion:    1,
		Eligibility:           "full",
		AnnualXP:              420,
		AnnualRank:            1,
		CohortSize:            1,
		PayloadJSON:           `{"year":2026}`,
		ShareApprovedSections: []string{"headline", "archetype"},
	})
	if err != nil {
		t.Fatalf("SaveWrappedSnapshot: %v", err)
	}
	if snap.AnnualXP != 420 || snap.ShareEnabled {
		t.Fatalf("unexpected snapshot: %+v", snap)
	}

	// Enable share token, then verify lookup and rotation.
	updated, err := store.UpdateWrappedShare(2026, st.ID, true, "tok-abc", []string{"headline", "domains"})
	if err != nil {
		t.Fatalf("UpdateWrappedShare: %v", err)
	}
	if !updated.ShareEnabled || updated.ShareToken != "tok-abc" || len(updated.ShareApprovedSections) != 2 {
		t.Fatalf("unexpected share update: %+v", updated)
	}
	byTok, err := store.GetWrappedSnapshotByShareToken("tok-abc")
	if err != nil || byTok == nil || byTok.StudentID != st.ID {
		t.Fatalf("GetWrappedSnapshotByShareToken: %v, %+v", err, byTok)
	}

	// Re-saving snapshot for a bumped calculation_version preserves share token & enabled flag.
	bumped, err := store.SaveWrappedSnapshot(WrappedSnapshot{
		Year:               2026,
		StudentID:          st.ID,
		CalculationVersion: 2,
		Eligibility:        "full",
		AnnualXP:           450,
		AnnualRank:         1,
		CohortSize:         1,
		PayloadJSON:        `{"year":2026,"v":2}`,
	})
	if err != nil {
		t.Fatalf("SaveWrappedSnapshot v2: %v", err)
	}
	if !bumped.ShareEnabled || bumped.ShareToken != "tok-abc" || bumped.CalculationVersion != 2 {
		t.Fatalf("re-save clobbered share settings: %+v", bumped)
	}

	// Frozen snapshot MUST survive ResetProgress.
	if err := store.ResetProgress(st.ID); err != nil {
		t.Fatalf("ResetProgress: %v", err)
	}
	afterReset, err := store.GetWrappedSnapshot(2026, st.ID)
	if err != nil || afterReset == nil {
		t.Fatalf("frozen wrapped snapshot should survive ResetProgress: err=%v snap=%+v", err, afterReset)
	}

	// Record leaderboard history, title, record and correction and verify DeleteAccount removes all 5 tables cleanly.
	if _, err := store.RecordLeaderboardSnapshots([]LeaderboardSnapshotRow{
		{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-25", StudentID: st.ID, Rank: 1, XP: 450, TiedCount: 1},
	}); err != nil {
		t.Fatalf("RecordLeaderboardSnapshots: %v", err)
	}
	if _, err := store.AwardLeaderboardTitle(LeaderboardTitleRow{
		StudentID: st.ID, TitleKey: "weekly_champion", Label: "Weekly Champion",
		BoardKind: "weekly", PeriodKey: "2026-12-21", Rank: 1, XP: 450, SharedTie: true,
	}); err != nil {
		t.Fatalf("AwardLeaderboardTitle: %v", err)
	}
	if err := store.UpsertLeaderboardRecord(LeaderboardRecordRow{
		RecordKey: "student:best:" + st.ID, Scope: "student", StudentID: st.ID, MetricValue: 450,
	}); err != nil {
		t.Fatalf("UpsertLeaderboardRecord: %v", err)
	}
	if _, err := store.RecordLeaderboardCorrection(LeaderboardCorrectionRow{
		CorrectionType: "ranking_note", StudentID: st.ID, Reason: "audit note", CreatedBy: "owner-1", Active: true,
	}); err != nil {
		t.Fatalf("RecordLeaderboardCorrection: %v", err)
	}

	if err := store.DeleteAccount(st.ID); err != nil {
		t.Fatalf("DeleteAccount: %v", err)
	}
	for _, tbl := range []string{
		"wrapped_snapshots", "leaderboard_snapshots", "leaderboard_titles",
		"leaderboard_records", "leaderboard_corrections",
	} {
		var count int
		if err := store.db.QueryRow("SELECT COUNT(*) FROM "+tbl+" WHERE student_id = ?", st.ID).Scan(&count); err != nil {
			t.Fatalf("count %s after DeleteAccount: %v", tbl, err)
		}
		if count != 0 {
			t.Fatalf("table %s still has %d row(s) for deleted student %s", tbl, count, st.ID)
		}
	}
}

func TestLeaderboardHistory_CompetitionRankingAndSharedTitles(t *testing.T) {
	store, err := NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	defer store.Close()

	u1, _ := store.CreateUser("Alice", "alice", "h1")
	u2, _ := store.CreateUser("Bob", "bob", "h2")
	u3, _ := store.CreateUser("Cara", "cara", "h3")
	guest, _ := store.ClaimGuestStudent("guest_xyz", "Guest")
	staff, _ := store.CreateUser("Admin", "adminuser", "h4")
	if _, err := store.SetRoleAudited("cli", staff.ID, RoleOwner); err != nil {
		t.Fatalf("promote staff: %v", err)
	}

	// Tie Alice and Bob at 200 XP; Cara at 100 XP; guest and staff excluded.
	_ = store.AwardXP(u1.ID, 200, "study", "e1")
	_ = store.AwardXP(u2.ID, 200, "study", "e2")
	_ = store.AwardXP(u3.ID, 100, "study", "e3")
	_ = store.AwardXP(guest.ID, 999, "study", "e4")
	_ = store.AwardXP(staff.ID, 999, "study", "e5")

	standings, err := store.ComputeBoardStandings("all_time", time.Time{}, time.Time{}, 10)
	if err != nil {
		t.Fatalf("ComputeBoardStandings: %v", err)
	}
	if len(standings) != 3 {
		t.Fatalf("standings len = %d, want 3 (guest and staff excluded): %+v", len(standings), standings)
	}
	if standings[0].Rank != 1 || standings[0].TiedCount != 2 || standings[1].Rank != 1 || standings[1].TiedCount != 2 {
		t.Fatalf("expected shared #1 tie (1, 1, 3), got %+v", standings)
	}
	if standings[2].Rank != 3 || standings[2].TiedCount != 1 {
		t.Fatalf("expected Cara at rank 3 after tie, got %+v", standings[2])
	}
}

func TestPostgresWrappedSchemaAndRebindParity(t *testing.T) {
	if pgDataMigrationCount != 25 {
		t.Fatalf("pgDataMigrationCount = %d, want 25", pgDataMigrationCount)
	}
	requiredDDL := []string{
		"CREATE TABLE IF NOT EXISTS wrapped_campaigns",
		"featured_in_nav",
		"CREATE TABLE IF NOT EXISTS wrapped_snapshots",
		"CREATE TABLE IF NOT EXISTS wrapped_videos",
		"CREATE TABLE IF NOT EXISTS ai_turns",
		"CREATE TABLE IF NOT EXISTS ai_model_turns",
		"CREATE TABLE IF NOT EXISTS import_previews",
		"CREATE TABLE IF NOT EXISTS playbooks",
		"CREATE TABLE IF NOT EXISTS data_exports",
		"CREATE TABLE IF NOT EXISTS learning_pages",
		"CREATE TABLE IF NOT EXISTS data_exports",
		"CREATE TABLE IF NOT EXISTS learner_memories",
		"CREATE TABLE IF NOT EXISTS learning_pages",
		"CREATE TABLE IF NOT EXISTS wrapped_public_videos",
		"idx_wrapped_snapshots_share_token",
		"CREATE TABLE IF NOT EXISTS leaderboard_snapshots",
		"CREATE TABLE IF NOT EXISTS leaderboard_titles",
		"revoked_at",
		"revoked_by",
		"revoke_reason",
		"CREATE TABLE IF NOT EXISTS leaderboard_records",
		"CREATE TABLE IF NOT EXISTS leaderboard_corrections",
	}
	for _, needle := range requiredDDL {
		if !strings.Contains(pgSchema, needle) {
			t.Errorf("pgSchema missing %q", needle)
		}
		if !strings.Contains(schema, needle) {
			t.Errorf("SQLite schema missing %q", needle)
		}
	}

	// Verify rebindDollars converts ? placeholders sequentially to $1..$N without leaving raw ?.
	sample := "SELECT id FROM leaderboard_titles WHERE student_id = ? AND revoked_at = 0 AND board_kind = ? LIMIT ?"
	rebound := rebindDollars(sample)
	if strings.Contains(rebound, "?") || !strings.Contains(rebound, "$1") || !strings.Contains(rebound, "$2") || !strings.Contains(rebound, "$3") {
		t.Fatalf("rebindDollars failed: %q", rebound)
	}
}

// TestPostgresWrappedAndLeaderboardHistoryEndToEnd runs every Wrapped and
// LeaderboardHistory SQL query live against a real PostgreSQL instance when
// TEST_POSTGRES_DSN is set (isolated schema via testPostgresMigrationStore).
func TestPostgresWrappedAndLeaderboardHistoryEndToEnd(t *testing.T) {
	store := testPostgresMigrationStore(t)

	u1, err := store.CreateUser("Ada Lovelace", "ada_pg_wrap", "hash1")
	if err != nil {
		t.Fatalf("CreateUser u1: %v", err)
	}
	u2, err := store.CreateUser("Emmy Noether", "emmy_pg_wrap", "hash2")
	if err != nil {
		t.Fatalf("CreateUser u2: %v", err)
	}
	guest, err := store.ClaimGuestStudent("guest_pg_wrap_1", "Guest PG")
	if err != nil {
		t.Fatalf("ClaimGuestStudent: %v", err)
	}

	// Seed attempts (testing Postgres timestamp::timestamptz cast + date()), XP, mastery, review_events,
	// reasoning_attempts, league_members, product_events.
	sess, err := store.CreateSession(u1.ID)
	if err != nil {
		t.Fatalf("CreateSession: %v", err)
	}
	for i := 0; i < 4; i++ {
		if _, err := store.RecordAttempt(AttemptEntry{
			SessionID: sess.ID, StudentID: u1.ID, ConceptID: "calc.limits",
			Answer: "1", Expected: "1", Correct: true, ElapsedSeconds: 18,
			Timestamp: time.Date(2026, 4, 1+i, 12, 0, 0, 0, time.UTC), Source: "practice",
		}); err != nil {
			t.Fatalf("RecordAttempt u1: %v", err)
		}
	}
	if _, err := store.RecordXPEventsBatch([]XPEvent{
		{StudentID: u1.ID, Amount: 400, Reason: "study", EventKey: "pgw-1", CreatedAt: time.Date(2026, 4, 2, 12, 0, 0, 0, time.UTC)},
		{StudentID: u2.ID, Amount: 400, Reason: "study", EventKey: "pgw-2", CreatedAt: time.Date(2026, 4, 2, 12, 0, 0, 0, time.UTC)},
		{StudentID: guest.ID, Amount: 999, Reason: "study", EventKey: "pgw-g", CreatedAt: time.Date(2026, 4, 2, 12, 0, 0, 0, time.UTC)},
		{StudentID: u1.ID, Amount: 400, Reason: "study", EventKey: "pgtot-1", CreatedAt: time.Date(2026, 4, 2, 12, 0, 0, 0, time.UTC)},
		{StudentID: u2.ID, Amount: 400, Reason: "study", EventKey: "pgtot-2", CreatedAt: time.Date(2026, 4, 2, 12, 0, 0, 0, time.UTC)},
	}); err != nil {
		t.Fatalf("RecordXPEventsBatch: %v", err)
	}
	// RecordXPEventsBatch seeds year-scoped wrapped ledger rows only. AwardXP updates
	// students.xp_total, which all-time standings use; its timestamp is outside 2026,
	// so the 2026 wrapped annual XP stays 800 rather than doubling.
	if err := store.AwardXP(u1.ID, 400, "study", "pglive-1"); err != nil {
		t.Fatalf("AwardXP u1: %v", err)
	}
	if err := store.AwardXP(u2.ID, 400, "study", "pglive-2"); err != nil {
		t.Fatalf("AwardXP u2: %v", err)
	}

	// Seed real rows in concept_progress, review_events, reasoning_attempts, league_members and product_events
	// so Postgres Scan types (BOOLEAN vs INTEGER, NULLable columns, BIGINT timestamps) are exercised live.
	stabVal, diffVal := 9.5, 4.2
	masteredAt := time.Date(2026, 4, 5, 12, 0, 0, 0, time.UTC)
	if err := store.UpsertProgress(&ConceptProgress{
		StudentID: u1.ID, ConceptID: "calc.limits", Status: "MASTERED",
		Streak: 3, BestStreak: 3, Attempts: 4, MasteredAt: &masteredAt,
		FSRSStability: &stabVal, FSRSDifficulty: &diffVal,
	}); err != nil {
		t.Fatalf("Postgres UpsertProgress: %v", err)
	}
	dueAt := time.Date(2026, 4, 10, 0, 0, 0, 0, time.UTC)
	if err := store.RecordReviewEvent(ReviewEvent{
		StudentID: u1.ID, ConceptID: "calc.limits", Rating: 3, Correct: true,
		ElapsedSeconds: 12, ReviewedAt: time.Date(2026, 4, 12, 12, 0, 0, 0, time.UTC),
		StabilityBefore: &stabVal, DifficultyBefore: &diffVal, DueBefore: &dueAt,
		StabilityAfter: &stabVal, DifficultyAfter: &diffVal, DueAfter: &dueAt,
	}); err != nil {
		t.Fatalf("Postgres RecordReviewEvent: %v", err)
	}
	if _, _, err := store.RecordReasoningAttempt(ReasoningAttempt{
		StudentID: u1.ID, ExerciseID: "pg-ex-1", Kind: "formal_proof", ConceptID: "calc.limits",
		Score: 95, Correct: true, CreatedAt: time.Date(2026, 4, 15, 12, 0, 0, 0, time.UTC),
	}); err != nil {
		t.Fatalf("Postgres RecordReasoningAttempt: %v", err)
	}
	if _, err := store.RecordProductEvent(ProductEvent{
		StudentID: u1.ID, Name: "diagnostic_completed", DedupKey: "pg-diag-1",
		OccurredAt: time.Date(2026, 4, 1, 10, 0, 0, 0, time.UTC),
	}); err != nil {
		t.Fatalf("Postgres RecordProductEvent: %v", err)
	}

	winStart := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	winEnd := time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC)

	// 1. Cohort query on real Postgres (tests timestamp::timestamptz, date(), guest exclusion).
	cohort, err := store.LoadWrappedCohort(winStart, winEnd)
	if err != nil {
		t.Fatalf("Postgres LoadWrappedCohort: %v", err)
	}
	foundU1, foundGuest := false, false
	for _, r := range cohort {
		if r.StudentID == u1.ID {
			foundU1 = true
			if r.Attempts != 4 || r.ActiveDays != 4 || r.AnnualXP != 800 || r.Mastered != 1 {
				t.Fatalf("Postgres cohort u1 = %+v, want attempts=4 active_days=4 annual_xp=800 mastered=1", r)
			}
		}
		if r.StudentID == guest.ID {
			foundGuest = true
		}
	}
	if !foundU1 || foundGuest {
		t.Fatalf("Postgres cohort membership wrong: foundU1=%v foundGuest=%v", foundU1, foundGuest)
	}

	// 2. Campaign + Snapshot + Share token partial unique index + corrupt check on Postgres.
	if _, err := store.UpsertWrappedCampaign(WrappedCampaign{
		Year: 2026, Status: "published", CalculationVersion: 2,
		WindowStart: winStart, WindowEnd: winEnd,
		FrozenAt: time.Date(2026, 12, 25, 0, 0, 0, 0, time.UTC), FrozenBy: "admin",
		PublishedAt: time.Date(2026, 12, 25, 1, 0, 0, 0, time.UTC), PublishedBy: "admin",
		CohortStatsJSON: `{"year":2026,"ranked_learners":2}`,
	}); err != nil {
		t.Fatalf("Postgres UpsertWrappedCampaign: %v", err)
	}
	if _, err := store.SaveWrappedSnapshot(WrappedSnapshot{
		Year: 2026, StudentID: u1.ID, CalculationVersion: 2, Eligibility: "full",
		AnnualXP: 400, AnnualRank: 1, CohortSize: 2, PayloadJSON: `{"year":2026}`,
		ShareApprovedSections: []string{"headline", "frontier"},
	}); err != nil {
		t.Fatalf("Postgres SaveWrappedSnapshot: %v", err)
	}
	if _, err := store.UpdateWrappedShare(2026, u1.ID, true, "pg-tok-123", []string{"headline"}); err != nil {
		t.Fatalf("Postgres UpdateWrappedShare: %v", err)
	}
	byTok, err := store.GetWrappedSnapshotByShareToken("pg-tok-123")
	if err != nil || byTok == nil || byTok.StudentID != u1.ID {
		t.Fatalf("Postgres GetWrappedSnapshotByShareToken: (%v, %+v)", err, byTok)
	}
	if cov, err := store.WrappedCampaignCoverage(2026, 2); err != nil || cov.TotalSnapshots != 1 || cov.SharedCount != 1 {
		t.Fatalf("Postgres WrappedCampaignCoverage: (%v, %+v)", err, cov)
	}
	if corrupt, err := store.CountCorruptWrappedPayloads(2026); err != nil || corrupt != 0 {
		t.Fatalf("Postgres CountCorruptWrappedPayloads: (%v, %d)", err, corrupt)
	}

	// 3. Leaderboard snapshots, monotonic best records, titles, revocation and disqualification on Postgres.
	standings, err := store.ComputeBoardStandings("all_time", time.Time{}, time.Time{}, 10)
	if err != nil {
		t.Fatalf("Postgres ComputeBoardStandings: %v", err)
	}
	if len(standings) != 2 || standings[0].Rank != 1 || standings[0].TiedCount != 2 {
		t.Fatalf("Postgres standings tie = %+v, want 2 tied at #1", standings)
	}
	if n, err := store.RecordLeaderboardSnapshots([]LeaderboardSnapshotRow{
		{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-25", StudentID: u1.ID, Rank: 1, XP: 400, TiedCount: 2},
		{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-25", StudentID: u2.ID, Rank: 1, XP: 400, TiedCount: 2},
	}); err != nil || n != 2 {
		t.Fatalf("Postgres RecordLeaderboardSnapshots: (%d, %v)", n, err)
	}
	if ok, err := store.UpsertBestLeaderboardRecord(LeaderboardRecordRow{
		RecordKey: "best_weekly_xp", Scope: "global", StudentID: u1.ID, BoardKind: "weekly", PeriodKey: "2026-12-14", MetricValue: 400,
	}); err != nil || !ok {
		t.Fatalf("Postgres UpsertBestLeaderboardRecord first: (%v, %v)", ok, err)
	}
	if ok, err := store.UpsertBestLeaderboardRecord(LeaderboardRecordRow{
		RecordKey: "best_weekly_xp", Scope: "global", StudentID: u2.ID, BoardKind: "weekly", PeriodKey: "2026-12-14", MetricValue: 300,
	}); err != nil || ok {
		t.Fatalf("Postgres UpsertBestLeaderboardRecord lower value should not overwrite: (%v, %v)", ok, err)
	}
	if _, err := store.AwardLeaderboardTitle(LeaderboardTitleRow{
		StudentID: u1.ID, TitleKey: "all_time_champion", Label: "All-Time Champion",
		BoardKind: "all_time", PeriodKey: "all_time", Rank: 1, XP: 400, SharedTie: true,
	}); err != nil {
		t.Fatalf("Postgres AwardLeaderboardTitle u1: %v", err)
	}
	if _, err := store.AwardLeaderboardTitle(LeaderboardTitleRow{
		StudentID: u2.ID, TitleKey: "all_time_champion", Label: "All-Time Champion",
		BoardKind: "all_time", PeriodKey: "all_time", Rank: 1, XP: 400, SharedTie: true,
	}); err != nil {
		t.Fatalf("Postgres AwardLeaderboardTitle u2: %v", err)
	}

	// Disqualify u2 globally and confirm u2 is filtered out of standings, titles, snapshots, top-10 counts and annual cohort.
	if _, err := store.RecordLeaderboardCorrection(LeaderboardCorrectionRow{
		CorrectionType: "disqualify_account", StudentID: u2.ID, Reason: "pg test disq", CreatedBy: "admin", Active: true,
	}); err != nil {
		t.Fatalf("Postgres RecordLeaderboardCorrection: %v", err)
	}
	if afterSt, err := store.ComputeBoardStandings("all_time", time.Time{}, time.Time{}, 10); err != nil || len(afterSt) != 1 || afterSt[0].StudentID != u1.ID {
		t.Fatalf("Postgres standings after disqualify = (%+v, %v), want only u1", afterSt, err)
	}
	if u2Titles, err := store.ListStudentLeaderboardTitles(u2.ID); err != nil || len(u2Titles) != 0 {
		t.Fatalf("Postgres disqualified u2 titles = (%+v, %v), want 0", u2Titles, err)
	}
	if top10, err := store.ListTop10DayCountsByStudent("all_time"); err != nil || top10[u2.ID] != 0 || top10[u1.ID] != 1 {
		t.Fatalf("Postgres ListTop10DayCountsByStudent after disq = (%+v, %v)", top10, err)
	}
	if r1Dates, err := store.ListRank1DatesByStudent("all_time"); err != nil || len(r1Dates[u2.ID]) != 0 || len(r1Dates[u1.ID]) != 1 {
		t.Fatalf("Postgres ListRank1DatesByStudent after disq = (%+v, %v)", r1Dates, err)
	}

	// 4. Full LoadWrappedRawActivity on Postgres for u1 and disqualified u2.
	raw1, err := store.LoadWrappedRawActivity(u1.ID, winStart, winEnd)
	if err != nil || raw1 == nil || len(raw1.Attempts) != 4 || raw1.IsDisqualifiedAnnual {
		t.Fatalf("Postgres LoadWrappedRawActivity u1: err=%v raw=%+v", err, raw1)
	}
	raw2, err := store.LoadWrappedRawActivity(u2.ID, winStart, winEnd)
	if err != nil || raw2 == nil || !raw2.IsDisqualifiedAnnual {
		t.Fatalf("Postgres LoadWrappedRawActivity disqualified u2: err=%v disq=%v", err, raw2 != nil && raw2.IsDisqualifiedAnnual)
	}

	// 5. ResetProgress preserves frozen snapshot; DeleteAccount cleans all 5 tables on Postgres without FK errors.
	if err := store.ResetProgress(u1.ID); err != nil {
		t.Fatalf("Postgres ResetProgress: %v", err)
	}
	if snapAfterReset, err := store.GetWrappedSnapshot(2026, u1.ID); err != nil || snapAfterReset == nil {
		t.Fatalf("Postgres frozen snapshot did not survive ResetProgress: (%+v, %v)", snapAfterReset, err)
	}
	if err := store.DeleteAccount(u2.ID); err != nil {
		t.Fatalf("Postgres DeleteAccount u2: %v", err)
	}
	for _, tbl := range []string{
		"wrapped_snapshots", "leaderboard_snapshots", "leaderboard_titles",
		"leaderboard_records", "leaderboard_corrections",
	} {
		var count int
		if err := store.db.QueryRow("SELECT COUNT(*) FROM "+tbl+" WHERE student_id = $1", u2.ID).Scan(&count); err != nil {
			t.Fatalf("Postgres count %s after DeleteAccount: %v", tbl, err)
		}
		if count != 0 {
			t.Fatalf("Postgres table %s still has %d row(s) after DeleteAccount", tbl, count)
		}
	}
}
