package storage

import (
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

	// Record leaderboard history & title and verify DeleteAccount removes all of them.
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

	if err := store.DeleteAccount(st.ID); err != nil {
		t.Fatalf("DeleteAccount: %v", err)
	}
	afterDelete, err := store.GetWrappedSnapshot(2026, st.ID)
	if err != nil || afterDelete != nil {
		t.Fatalf("wrapped snapshot survived DeleteAccount: err=%v snap=%+v", err, afterDelete)
	}
	titlesAfter, err := store.ListStudentLeaderboardTitles(st.ID)
	if err != nil || len(titlesAfter) != 0 {
		t.Fatalf("leaderboard titles survived DeleteAccount: err=%v titles=%+v", err, titlesAfter)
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
