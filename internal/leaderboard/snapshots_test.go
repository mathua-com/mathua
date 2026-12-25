package leaderboard

import (
	"context"
	"path/filepath"
	"sync"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/storage"
)

func TestSnapshotRunner_CapturesTiesAndSharesRankOneTitles(t *testing.T) {
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	defer store.Close()

	u1, _ := store.CreateUser("Alice", "alice", "h1")
	u2, _ := store.CreateUser("Bob", "bob", "h2")
	u3, _ := store.CreateUser("Cara", "cara", "h3")

	// Seed closed prior week (2026-12-14..2026-12-21) with Alice & Bob tied at #1 (300 XP).
	prevWeekAt := time.Date(2026, 12, 16, 12, 0, 0, 0, time.UTC)
	curWeekAt := time.Date(2026, 12, 23, 12, 0, 0, 0, time.UTC)
	seedXP := func(sid string, amt int, key string, at time.Time) {
		t.Helper()
		if _, err := store.RecordXPEventsBatch([]storage.XPEvent{{
			StudentID: sid, Amount: amt, Reason: "study", EventKey: key, CreatedAt: at,
		}}); err != nil {
			t.Fatalf("RecordXPEventsBatch: %v", err)
		}
	}
	seedXP(u1.ID, 300, "pw-1", prevWeekAt)
	seedXP(u2.ID, 300, "pw-2", prevWeekAt)
	seedXP(u3.ID, 150, "pw-3", prevWeekAt)
	seedXP(u1.ID, 120, "cw-1", curWeekAt)
	seedXP(u2.ID, 120, "cw-2", curWeekAt)
	seedXP(u3.ID, 50, "cw-3", curWeekAt)
	// Update xp_total for all-time snapshot.
	_ = store.AwardXP(u1.ID, 420, "study", "at-1")
	_ = store.AwardXP(u2.ID, 420, "study", "at-2")
	_ = store.AwardXP(u3.ID, 200, "study", "at-3")

	runAt := time.Date(2026, 12, 25, 13, 0, 0, 0, time.UTC)
	runner := NewSnapshotRunner(store, func() time.Time { return runAt })

	res1, err := runner.RunOnce(context.Background())
	if err != nil {
		t.Fatalf("RunOnce #1: %v", err)
	}
	if !res1.InstrumentationSet {
		t.Fatal("expected InstrumentationSet=true on first run")
	}
	if res1.SnapshotsInserted == 0 {
		t.Fatal("expected snapshots inserted on first run")
	}
	if res1.TitlesAwarded < 4 {
		t.Fatalf("expected shared weekly_champion + all_time_leader titles for both tied #1 users, got %d", res1.TitlesAwarded)
	}

	// Second run on the same UTC day must be completely idempotent.
	res2, err := runner.RunOnce(context.Background())
	if err != nil {
		t.Fatalf("RunOnce #2: %v", err)
	}
	if res2.InstrumentationSet || res2.SnapshotsInserted != 0 || res2.TitlesAwarded != 0 {
		t.Fatalf("second run was not idempotent: %+v", res2)
	}

	// Verify both Alice and Bob received shared weekly_champion title for 2026-12-14.
	for _, u := range []*storage.Student{u1, u2} {
		titles, err := store.ListStudentLeaderboardTitles(u.ID)
		if err != nil {
			t.Fatalf("ListStudentLeaderboardTitles(%s): %v", u.ID, err)
		}
		foundWeekly := false
		for _, title := range titles {
			if title.TitleKey == "weekly_champion" && title.PeriodKey == "2026-12-14" {
				foundWeekly = true
				if !title.SharedTie || title.Rank != 1 {
					t.Fatalf("expected shared rank 1 title for %s, got %+v", u.Name, title)
				}
			}
		}
		if !foundWeekly {
			t.Fatalf("missing shared weekly_champion title for %s: %+v", u.Name, titles)
		}
	}

	// Cara should sit at rank 3 (1, 1, 3) on weekly snapshots.
	caraSnaps, err := store.ListStudentLeaderboardSnapshots(u3.ID, ViewWeekly, time.Time{}, time.Time{})
	if err != nil || len(caraSnaps) != 1 {
		t.Fatalf("expected 1 weekly snapshot for Cara, got %d (err=%v)", len(caraSnaps), err)
	}
	if caraSnaps[0].Rank != 3 {
		t.Fatalf("Cara rank = %d, want 3 after #1 tie", caraSnaps[0].Rank)
	}
}

func TestSnapshotRunner_ConcurrentAndRepeatIdempotency(t *testing.T) {
	dbPath := filepath.Join(t.TempDir(), "concurrent_snaps.db")
	store, err := storage.NewSQLiteStore(dbPath)
	if err != nil {
		t.Fatalf("NewSQLiteStore: %v", err)
	}
	defer store.Close()

	u1, _ := store.CreateUser("Ada", "ada_conc", "h1")
	u2, _ := store.CreateUser("Emmy", "emmy_conc", "h2")
	prevWeekAt := time.Date(2026, 12, 16, 10, 0, 0, 0, time.UTC)
	curWeekAt := time.Date(2026, 12, 23, 10, 0, 0, 0, time.UTC)
	_, _ = store.RecordXPEventsBatch([]storage.XPEvent{
		{StudentID: u1.ID, Amount: 400, Reason: "study", EventKey: "c1", CreatedAt: prevWeekAt},
		{StudentID: u2.ID, Amount: 400, Reason: "study", EventKey: "c2", CreatedAt: prevWeekAt},
		{StudentID: u1.ID, Amount: 150, Reason: "study", EventKey: "c3", CreatedAt: curWeekAt},
		{StudentID: u2.ID, Amount: 100, Reason: "study", EventKey: "c4", CreatedAt: curWeekAt},
	})
	_ = store.AwardXP(u1.ID, 550, "study", "ct1")
	_ = store.AwardXP(u2.ID, 500, "study", "ct2")

	runAt := time.Date(2026, 12, 25, 14, 0, 0, 0, time.UTC)
	const workers = 6
	var wg sync.WaitGroup
	errs := make(chan error, workers)
	for i := 0; i < workers; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			runner := NewSnapshotRunner(store, func() time.Time { return runAt })
			if _, err := runner.RunOnce(context.Background()); err != nil {
				errs <- err
			}
		}()
	}
	wg.Wait()
	close(errs)
	for err := range errs {
		t.Fatalf("concurrent RunOnce error: %v", err)
	}

	// Verify exact row counts: 1 snapshot per board (weekly, monthly, all_time) for u1 -> 3 rows total, zero duplicates.
	snaps, err := store.ListStudentLeaderboardSnapshots(u1.ID, "", time.Time{}, time.Time{})
	if err != nil {
		t.Fatalf("ListStudentLeaderboardSnapshots: %v", err)
	}
	if len(snaps) != 3 {
		t.Fatalf("expected exactly 3 snapshots (weekly, monthly, all_time) after %d concurrent runs, got %d", workers, len(snaps))
	}

	// Verify zero duplicate titles per (student_id, title_key, period_key).
	titles, err := store.ListStudentLeaderboardTitles(u1.ID)
	if err != nil {
		t.Fatalf("ListStudentLeaderboardTitles: %v", err)
	}
	seen := map[string]bool{}
	for _, title := range titles {
		key := title.TitleKey + ":" + title.PeriodKey
		if seen[key] {
			t.Fatalf("duplicate title awarded under concurrency: %+v", title)
		}
		seen[key] = true
	}

	// A follow-up sequential run on the same UTC day inserts 0 rows and awards 0 titles.
	res, err := NewSnapshotRunner(store, func() time.Time { return runAt }).RunOnce(context.Background())
	if err != nil {
		t.Fatalf("repeat RunOnce: %v", err)
	}
	if res.SnapshotsInserted != 0 || res.TitlesAwarded != 0 || res.InstrumentationSet {
		t.Fatalf("repeat RunOnce was not strictly idempotent: %+v", res)
	}
}
