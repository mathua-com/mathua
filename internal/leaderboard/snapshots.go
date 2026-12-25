package leaderboard

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/chuma-beep/mathua/internal/storage"
)

const (
	// DefaultSnapshotLimit caps how many top positions per board are recorded in
	// each daily snapshot. Ties at the cutoff rank are preserved by ComputeBoardStandings.
	DefaultSnapshotLimit = 50
)

// SnapshotResult summarizes one idempotent periodic snapshot pass.
type SnapshotResult struct {
	SnapshotDate       string    `json:"snapshot_date"`
	CapturedAt         time.Time `json:"captured_at"`
	SnapshotsInserted  int       `json:"snapshots_inserted"`
	TitlesAwarded      int       `json:"titles_awarded"`
	InstrumentationSet bool      `json:"instrumentation_set"`
}

// SnapshotRunner captures forward-looking daily UTC leaderboard snapshots,
// awards permanent competitive titles (explicitly sharing ties at #1) and
// maintains global milestone records without ever fabricating pre-start history.
type SnapshotRunner struct {
	store storage.LeaderboardHistoryStore
	limit int
	now   func() time.Time
}

// NewSnapshotRunner builds a periodic leaderboard snapshot runner.
func NewSnapshotRunner(store storage.LeaderboardHistoryStore, now func() time.Time) *SnapshotRunner {
	if now == nil {
		now = func() time.Time { return time.Now().UTC() }
	}
	return &SnapshotRunner{
		store: store,
		limit: DefaultSnapshotLimit,
		now:   now,
	}
}

// RunOnce executes one idempotent snapshot and title-settlement pass for now().
func (r *SnapshotRunner) RunOnce(ctx context.Context) (SnapshotResult, error) {
	if r == nil || r.store == nil {
		return SnapshotResult{}, fmt.Errorf("leaderboard snapshot runner: store is required")
	}
	if err := ctx.Err(); err != nil {
		return SnapshotResult{}, err
	}

	now := r.now().UTC()
	snapshotDate := now.Format("2006-01-02")
	res := SnapshotResult{
		SnapshotDate: snapshotDate,
		CapturedAt:   now,
	}

	// 1. Stamp instrumentation start once. Never overwrites existing start time.
	startedMeta, _ := json.Marshal(map[string]any{
		"resolution": "daily_utc",
		"boards":     []string{ViewWeekly, ViewMonthly, ViewAllTime},
		"ranking":    "standard_competition_1_1_3",
	})
	insertedStart, err := r.store.EnsureLeaderboardRecord(storage.LeaderboardRecordRow{
		RecordKey:   storage.LeaderboardRecordInstrumentationStart,
		Scope:       "global",
		MetricValue: now.UnixNano(),
		DetailJSON:  string(startedMeta),
		RecordedAt:  now,
		UpdatedAt:   now,
	})
	if err != nil {
		return res, fmt.Errorf("stamp instrumentation start: %w", err)
	}
	res.InstrumentationSet = insertedStart

	// 2. Capture open weekly, open monthly and all-time snapshots for today (UTC).
	curWeekStart := WeekStart(now)
	curWeekEnd := curWeekStart.AddDate(0, 0, 7)
	curMonthStart := MonthStart(now)
	curMonthEnd := curMonthStart.AddDate(0, 1, 0)

	type boardSpec struct {
		kind      string
		periodKey string
		start     time.Time
		end       time.Time
	}
	boards := []boardSpec{
		{kind: ViewWeekly, periodKey: curWeekStart.Format("2006-01-02"), start: curWeekStart, end: curWeekEnd},
		{kind: ViewMonthly, periodKey: curMonthStart.Format("2006-01"), start: curMonthStart, end: curMonthEnd},
		{kind: ViewAllTime, periodKey: ViewAllTime},
	}

	for _, b := range boards {
		if err := ctx.Err(); err != nil {
			return res, err
		}
		standings, err := r.store.ComputeBoardStandings(b.kind, b.start, b.end, r.limit)
		if err != nil {
			return res, fmt.Errorf("compute %s standings: %w", b.kind, err)
		}
		if len(standings) == 0 {
			continue
		}
		rows := make([]storage.LeaderboardSnapshotRow, 0, len(standings))
		for _, s := range standings {
			rows = append(rows, storage.LeaderboardSnapshotRow{
				BoardKind:    b.kind,
				PeriodKey:    b.periodKey,
				SnapshotDate: snapshotDate,
				StudentID:    s.StudentID,
				Rank:         s.Rank,
				XP:           s.XP,
				TiedCount:    s.TiedCount,
				CapturedAt:   now,
			})
		}
		n, err := r.store.RecordLeaderboardSnapshots(rows)
		if err != nil {
			return res, fmt.Errorf("record %s snapshots: %w", b.kind, err)
		}
		res.SnapshotsInserted += n

		// Award all-time #1 permanent milestone title to every tied co-leader at Rank 1.
		if b.kind == ViewAllTime {
			awarded, err := r.awardRankOneTitles(standings, "all_time_leader", "All-Time #1", ViewAllTime, ViewAllTime, now)
			if err != nil {
				return res, err
			}
			res.TitlesAwarded += awarded
		}
	}

	// 3. Award permanent champion titles for the immediately closed prior week and month.
	// Closed periods are immutable under UTC windows and share #1 explicitly on ties.
	prevWeekStart := curWeekStart.AddDate(0, 0, -7)
	prevWeekKey := prevWeekStart.Format("2006-01-02")
	prevWeekStandings, err := r.store.ComputeBoardStandings(ViewWeekly, prevWeekStart, curWeekStart, 10)
	if err != nil {
		return res, fmt.Errorf("compute closed weekly standings: %w", err)
	}
	if awarded, err := r.awardRankOneTitles(prevWeekStandings, "weekly_champion", "Weekly Champion", ViewWeekly, prevWeekKey, now); err != nil {
		return res, err
	} else {
		res.TitlesAwarded += awarded
	}
	if len(prevWeekStandings) > 0 {
		_ = r.updateBestRecord("best_weekly_xp", ViewWeekly, prevWeekKey, prevWeekStandings[0], now)
	}

	prevMonthStart := curMonthStart.AddDate(0, -1, 0)
	prevMonthKey := prevMonthStart.Format("2006-01")
	prevMonthStandings, err := r.store.ComputeBoardStandings(ViewMonthly, prevMonthStart, curMonthStart, 10)
	if err != nil {
		return res, fmt.Errorf("compute closed monthly standings: %w", err)
	}
	if awarded, err := r.awardRankOneTitles(prevMonthStandings, "monthly_champion", "Monthly Champion", ViewMonthly, prevMonthKey, now); err != nil {
		return res, err
	} else {
		res.TitlesAwarded += awarded
	}
	if len(prevMonthStandings) > 0 {
		_ = r.updateBestRecord("best_monthly_xp", ViewMonthly, prevMonthKey, prevMonthStandings[0], now)
	}

	return res, nil
}

// AwardAnnualChampions awards permanent annual champion titles to every tied
// #1 account in a closed calendar year.
func (r *SnapshotRunner) AwardAnnualChampions(year int, windowStart, windowEnd time.Time) (int, error) {
	if r == nil || r.store == nil {
		return 0, fmt.Errorf("leaderboard snapshot runner: store is required")
	}
	standings, err := r.store.ComputeBoardStandings("annual", windowStart, windowEnd, 10)
	if err != nil {
		return 0, fmt.Errorf("compute annual standings %d: %w", year, err)
	}
	periodKey := fmt.Sprintf("%d", year)
	label := fmt.Sprintf("%d Annual Champion", year)
	return r.awardRankOneTitles(standings, "annual_champion", label, "annual", periodKey, r.now().UTC())
}

func (r *SnapshotRunner) awardRankOneTitles(standings []storage.BoardStandingRow, titleKey, label, boardKind, periodKey string, now time.Time) (int, error) {
	awarded := 0
	for _, s := range standings {
		if s.Rank != 1 || s.XP <= 0 {
			break
		}
		ok, err := r.store.AwardLeaderboardTitle(storage.LeaderboardTitleRow{
			StudentID: s.StudentID,
			TitleKey:  titleKey,
			Label:     label,
			BoardKind: boardKind,
			PeriodKey: periodKey,
			Rank:      1,
			XP:        s.XP,
			SharedTie: s.TiedCount > 1,
			AwardedAt: now,
		})
		if err != nil {
			return awarded, err
		}
		if ok {
			awarded++
		}
	}
	return awarded, nil
}

func (r *SnapshotRunner) updateBestRecord(recordKey, boardKind, periodKey string, leader storage.BoardStandingRow, now time.Time) error {
	if leader.XP <= 0 {
		return nil
	}
	existing, err := r.store.GetLeaderboardRecord(recordKey)
	if err != nil {
		return err
	}
	if existing != nil && existing.MetricValue >= int64(leader.XP) {
		return nil
	}
	detail, _ := json.Marshal(map[string]any{
		"tied_count": leader.TiedCount,
		"period_key": periodKey,
	})
	return r.store.UpsertLeaderboardRecord(storage.LeaderboardRecordRow{
		RecordKey:   recordKey,
		Scope:       "global",
		StudentID:   leader.StudentID,
		BoardKind:   boardKind,
		PeriodKey:   periodKey,
		MetricValue: int64(leader.XP),
		DetailJSON:  string(detail),
		RecordedAt:  now,
		UpdatedAt:   now,
	})
}
