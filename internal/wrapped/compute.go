package wrapped

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/binary"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"math"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/concepts"
	"github.com/chuma-beep/mathua/internal/fsrs"
	"github.com/chuma-beep/mathua/internal/leaderboard"
	"github.com/chuma-beep/mathua/internal/levels"
	"github.com/chuma-beep/mathua/internal/proof"
	"github.com/chuma-beep/mathua/internal/reasoning"
	"github.com/chuma-beep/mathua/internal/storage"
	"github.com/chuma-beep/mathua/internal/xp"
)

var monthLabels = [12]string{
	"Jan", "Feb", "Mar", "Apr", "May", "Jun",
	"Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
}

var tierRank = map[string]int{
	"bronze":   1,
	"silver":   2,
	"gold":     3,
	"platinum": 4,
	"diamond":  5,
}

// YearWindow returns the canonical UTC half-open window [YYYY-01-01, YYYY+1-01-01).
func YearWindow(year int) (time.Time, time.Time) {
	start := time.Date(year, time.January, 1, 0, 0, 0, 0, time.UTC)
	end := time.Date(year+1, time.January, 1, 0, 0, 0, 0, time.UTC)
	return start, end
}

// FreezeWindowEnd returns the effective upper bound when freezing a campaign at now:
// if frozen before year-end, it caps at now (partial year); once the year closes,
// it caps cleanly at (year+1)-01-01T00:00:00Z.
func FreezeWindowEnd(year int, now time.Time) time.Time {
	_, yearEnd := YearWindow(year)
	now = now.UTC()
	if now.Before(yearEnd) {
		return now
	}
	return yearEnd
}

// NewShareToken mints an unguessable 32-byte hex share token.
func NewShareToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", fmt.Errorf("generate wrapped share token: %w", err)
	}
	return hex.EncodeToString(buf), nil
}

// ComputeCohortStats builds frozen cohort benchmarks from non-guest, non-staff
// registered accounts. SortedRankedXPs is sorted descending so competition rank
// (1, 1, 3) and percentiles are exact for every learner.
func ComputeCohortStats(year int, windowStart, windowEnd, frozenAt time.Time, rows []storage.WrappedCohortRow) CohortStats {
	stats := CohortStats{
		Year:        year,
		WindowStart: windowStart.UTC(),
		WindowEnd:   windowEnd.UTC(),
		FrozenAt:    frozenAt.UTC(),
	}
	rankedXPs := make([]int, 0, len(rows))
	for _, r := range rows {
		stats.EligibleLearners++
		stats.TotalPlatformAttempts += r.Attempts
		stats.TotalPlatformMastered += r.Mastered
		if r.AnnualXP > 0 {
			stats.TotalPlatformXP += r.AnnualXP
			rankedXPs = append(rankedXPs, r.AnnualXP)
		}
		if r.Attempts > 0 || r.AnnualXP > 0 || r.Mastered > 0 {
			stats.ActiveLearners++
		}
	}
	sort.Slice(rankedXPs, func(i, j int) bool { return rankedXPs[i] > rankedXPs[j] })
	stats.RankedLearners = len(rankedXPs)
	stats.SortedRankedXPs = rankedXPs
	if len(rankedXPs) > 0 {
		stats.MedianXP = percentileDesc(rankedXPs, 50)
		stats.P75XP = percentileDesc(rankedXPs, 75)
		stats.P90XP = percentileDesc(rankedXPs, 90)
		stats.P95XP = percentileDesc(rankedXPs, 95)
		stats.P99XP = percentileDesc(rankedXPs, 99)
	}
	return stats
}

// percentileDesc computes the p-th percentile (0..100) on a descending slice.
func percentileDesc(desc []int, p float64) int {
	if len(desc) == 0 {
		return 0
	}
	// Convert to ascending index: p=90 means 90th percentile from bottom.
	idxFromTop := int(math.Floor((1.0 - p/100.0) * float64(len(desc)-1)))
	if idxFromTop < 0 {
		idxFromTop = 0
	}
	if idxFromTop >= len(desc) {
		idxFromTop = len(desc) - 1
	}
	return desc[idxFromTop]
}

// CompetitionRank returns standard competition rank (1, 1, 3) and the count of
// accounts tied at xp against a descending slice of ranked cohort XPs.
// Returns (0, 0) when xp <= 0 or the cohort is empty.
func CompetitionRank(sortedDesc []int, xpVal int) (rank int, tied int) {
	if xpVal <= 0 || len(sortedDesc) == 0 {
		return 0, 0
	}
	// First index with val <= xpVal gives the count of strictly higher scores.
	firstLE := sort.Search(len(sortedDesc), func(i int) bool { return sortedDesc[i] <= xpVal })
	rank = firstLE + 1
	// Count exact ties at xpVal.
	firstLT := sort.Search(len(sortedDesc), func(i int) bool { return sortedDesc[i] < xpVal })
	tied = firstLT - firstLE
	if tied <= 0 {
		tied = 1
	}
	return rank, tied
}

// ClassifyEligibility applies the locked three-tier sparse-user policy:
//   - full: >= 10 attempts AND >= 3 active UTC days
//   - light: 1-9 attempts OR 1-2 active UTC days OR any verified diagnostic/reasoning/socratic activity
//   - ineligible: 0 recorded activity in the window
func ClassifyEligibility(attempts, activeDays, supplementaryActivity int) string {
	if attempts >= FullMinAttempts && activeDays >= FullMinActiveDays {
		return EligibilityFull
	}
	if attempts > 0 || activeDays > 0 || supplementaryActivity > 0 {
		return EligibilityLight
	}
	return EligibilityIneligible
}

// ComputeLearnerPayload builds a deterministic, historically honest Wrapped
// payload from raw database rows, the concept DAG and optional frozen cohort stats.
func ComputeLearnerPayload(
	year int,
	windowStart, windowEnd time.Time,
	raw *storage.WrappedRawActivity,
	dag *concepts.DAG,
	cohort *CohortStats,
	now time.Time,
) (Payload, string, int, int) {
	if now.IsZero() {
		now = time.Now().UTC()
	}
	windowStart = windowStart.UTC()
	windowEnd = windowEnd.UTC()
	_, canonicalYearEnd := YearWindow(year)
	isPartial := windowEnd.Before(canonicalYearEnd)

	privacy := leaderboard.Privacy(raw.Student.Settings)
	hidden := privacy == leaderboard.PrivacyHidden
	displayName := strings.TrimSpace(raw.Student.Name)
	if displayName == "" {
		if raw.Student.Username != "" {
			displayName = raw.Student.Username
		} else if !raw.IsRegistered {
			displayName = "Guest Learner"
		} else {
			displayName = "Learner"
		}
	}

	dailyGoal := raw.Student.DailyXPGoal
	if dailyGoal <= 0 {
		dailyGoal = xp.DefaultDailyGoal
	}

	// Prepare 12 UTC months.
	months := make([]MonthlyPoint, 12)
	monthDaySets := make([]map[string]struct{}, 12)
	for i := 0; i < 12; i++ {
		months[i] = MonthlyPoint{Month: i + 1, Label: monthLabels[i]}
		monthDaySets[i] = map[string]struct{}{}
	}

	// Process learner-submitted attempts (excluding synthetic scaffold_prereq misses).
	dayMap := map[string]*DailyPoint{}
	domainAgg := map[string]*DomainStat{}
	missesBeforeByConcept := map[string]int{}
	masteredAtMap := map[string]time.Time{}
	for _, mc := range raw.MasteredInWindow {
		masteredAtMap[mc.ConceptID] = mc.MasteredAt
	}

	var (
		totalAttempts           int
		correctAttempts         int
		activeElapsedSec        float64
		diagnosticQuestions     int
		curriculumProofAttempts int
	)

	for _, a := range raw.Attempts {
		if a.Source == "scaffold_prereq" {
			continue
		}
		totalAttempts++
		if a.Correct {
			correctAttempts++
		}
		if a.Source == "diagnostic" {
			diagnosticQuestions++
		}
		elapsed := a.ElapsedSeconds
		if elapsed < 0 {
			elapsed = 0
		}
		if elapsed > MaxAttemptElapsedSeconds {
			elapsed = MaxAttemptElapsedSeconds
		}
		activeElapsedSec += elapsed

		dayKey := a.Timestamp.UTC().Format("2006-01-02")
		dp, ok := dayMap[dayKey]
		if !ok {
			dp = &DailyPoint{Date: dayKey}
			dayMap[dayKey] = dp
		}
		dp.Attempts++
		if a.Correct {
			dp.Correct++
		}

		mIdx := int(a.Timestamp.UTC().Month()) - 1
		if mIdx >= 0 && mIdx < 12 {
			months[mIdx].Attempts++
			if a.Correct {
				months[mIdx].Correct++
			}
			monthDaySets[mIdx][dayKey] = struct{}{}
		}

		dom := domainOf(dag, a.ConceptID)
		if dom != "" {
			ds := ensureDomainStat(domainAgg, dom, dag)
			ds.Attempts++
			if a.Correct {
				ds.Correct++
			}
		}

		if isProofAttempt(dag, a.ConceptID, a.Expected) {
			curriculumProofAttempts++
		}

		if !a.Correct {
			if mt, ok := masteredAtMap[a.ConceptID]; ok && !a.Timestamp.After(mt) {
				missesBeforeByConcept[a.ConceptID]++
			}
		}
	}

	// Process XP ledger events.
	var (
		netXP   int
		grossXP int
	)
	xpByDay := map[string]int{}
	for _, ev := range raw.XPEvents {
		netXP += ev.Amount
		if ev.Amount > 0 {
			grossXP += ev.Amount
		}
		dayKey := ev.CreatedAt.UTC().Format("2006-01-02")
		xpByDay[dayKey] += ev.Amount
		mIdx := int(ev.CreatedAt.UTC().Month()) - 1
		if mIdx >= 0 && mIdx < 12 {
			months[mIdx].NetXP += ev.Amount
		}
	}
	if netXP < 0 {
		netXP = 0
	}
	daysMetGoal := 0
	for _, dXP := range xpByDay {
		if dXP >= dailyGoal {
			daysMetGoal++
		}
	}

	// Process mastery in window.
	var comeback *ComebackConcept
	for _, mc := range raw.MasteredInWindow {
		mIdx := int(mc.MasteredAt.UTC().Month()) - 1
		if mIdx >= 0 && mIdx < 12 {
			months[mIdx].Mastered++
		}
		dom := domainOf(dag, mc.ConceptID)
		if dom != "" {
			ds := ensureDomainStat(domainAgg, dom, dag)
			ds.MasteredInYear++
		}
		if misses := missesBeforeByConcept[mc.ConceptID]; misses >= 2 {
			if comeback == nil || misses > comeback.MissesBefore ||
				(misses == comeback.MissesBefore && mc.ConceptID < comeback.ConceptID) {
				comeback = &ComebackConcept{
					ConceptID:      mc.ConceptID,
					Label:          conceptLabel(dag, mc.ConceptID),
					Domain:         dom,
					MissesBefore:   misses,
					MasteredAtDate: mc.MasteredAt.UTC().Format("2006-01-02"),
				}
			}
		}
	}

	for i := 0; i < 12; i++ {
		months[i].ActiveDays = len(monthDaySets[i])
		if months[i].NetXP < 0 {
			months[i].NetXP = 0
		}
	}

	// Build sorted heatmap and compute exact UTC longest consecutive active-day streak.
	heatmap := make([]DailyPoint, 0, len(dayMap))
	activeDateKeys := make([]string, 0, len(dayMap))
	for k, dp := range dayMap {
		heatmap = append(heatmap, *dp)
		activeDateKeys = append(activeDateKeys, k)
	}
	sort.Slice(heatmap, func(i, j int) bool { return heatmap[i].Date < heatmap[j].Date })
	sort.Strings(activeDateKeys)
	longestStreak := longestConsecutiveUTCDays(activeDateKeys)

	// Build domain breakdown sorted by mastered desc, attempts desc, domain asc.
	breakdown := make([]DomainStat, 0, len(domainAgg))
	for _, ds := range domainAgg {
		if ds.Attempts > 0 {
			ds.AccuracyPct = round1(float64(ds.Correct) * 100.0 / float64(ds.Attempts))
		}
		breakdown = append(breakdown, *ds)
	}
	sort.Slice(breakdown, func(i, j int) bool {
		if breakdown[i].MasteredInYear != breakdown[j].MasteredInYear {
			return breakdown[i].MasteredInYear > breakdown[j].MasteredInYear
		}
		if breakdown[i].Attempts != breakdown[j].Attempts {
			return breakdown[i].Attempts > breakdown[j].Attempts
		}
		return breakdown[i].Domain < breakdown[j].Domain
	})
	domSummary := DomainSummary{
		DomainsExplored: len(breakdown),
		Breakdown:       breakdown,
	}
	if len(breakdown) > 0 {
		domSummary.TopDomain = breakdown[0].Domain
		domSummary.TopDomainLabel = breakdown[0].Label
	}

	// FSRS review and recovery summary from review_events and review_runs.
	fsrsSummary := computeFSRSSummary(raw.ReviewEvents, raw.ReviewRuns)

	// Proofs & Reasoning Lab summary.
	proofSummary := computeProofSummary(raw.ReasoningAttempts, curriculumProofAttempts)

	// Assessments & Socratic summary.
	diagCompleted := len(raw.DiagnosticEvents)
	if diagCompleted == 0 && raw.DiagnosticCompletedAt != nil &&
		!raw.DiagnosticCompletedAt.Before(windowStart) && raw.DiagnosticCompletedAt.Before(windowEnd) {
		diagCompleted = 1
	}
	timedCompleted := 0
	for _, tr := range raw.TimedQuizRuns {
		if tr.Status == "completed" || tr.Status == "expired" || (tr.CompletedAt != nil && !tr.CompletedAt.IsZero()) {
			timedCompleted++
		}
	}
	assessSummary := AssessmentSummary{
		DiagnosticsCompleted:   diagCompleted,
		DiagnosticQuestions:    diagnosticQuestions,
		TimedQuizzesCompleted:  timedCompleted,
		MasteryChecksCompleted: len(raw.QuizCompletions),
		SocraticSessions:       len(raw.SocraticSessions),
	}

	// Competitive summary: annual rank/percentile (registered non-staff only),
	// verifiable weekly league history and forward-looking snapshot history/titles.
	compSummary := computeCompetitiveSummary(raw, cohort, netXP, hidden)

	supplementary := len(raw.ReasoningAttempts) + len(raw.SocraticSessions) + diagCompleted + len(raw.QuizCompletions)
	eligibility := ClassifyEligibility(totalAttempts, len(activeDateKeys), supplementary)

	accuracyPct := 0.0
	if totalAttempts > 0 {
		accuracyPct = round1(float64(correctAttempts) * 100.0 / float64(totalAttempts))
	}

	headline := HeadlineStats{
		NetXP:               netXP,
		GrossXP:             grossXP,
		TotalAttempts:       totalAttempts,
		CorrectAttempts:     correctAttempts,
		AccuracyPct:         accuracyPct,
		ConceptsMastered:    len(raw.MasteredInWindow),
		ActiveDays:          len(activeDateKeys),
		LongestStreakDays:   longestStreak,
		ActiveAnswerMinutes: int(math.Round(activeElapsedSec / 60.0)),
		DaysMetDailyGoal:    daysMetGoal,
		DailyXPGoal:         dailyGoal,
	}

	var archetype *Archetype
	if eligibility == EligibilityFull {
		arch := ClassifyArchetype(headline, domSummary, fsrsSummary, proofSummary)
		archetype = &arch
	}

	chapters := computeAvailableChapters(eligibility, headline, domSummary, fsrsSummary, proofSummary, assessSummary, compSummary)

	payload := Payload{
		Year:               year,
		CalculationVersion: CalculationVersion,
		Eligibility:        eligibility,
		IsGuest:            !raw.IsRegistered,
		IsPartialYear:      isPartial,
		WindowStart:        windowStart.Format(time.RFC3339),
		WindowEnd:          windowEnd.Format(time.RFC3339),
		GeneratedAt:        now.UTC().Format(time.RFC3339),
		Identity: IdentitySummary{
			DisplayName:        displayName,
			Username:           raw.Student.Username,
			Level:              levels.Compute(raw.TotalMasteredAllTime),
			LeaderboardPrivacy: privacy,
		},
		Headline:        headline,
		MonthlySeries:   months,
		ActivityHeatmap: heatmap,
		Domains:         domSummary,
		Mastery: MasterySummary{
			MasteredInYear:       len(raw.MasteredInWindow),
			TotalMasteredAllTime: raw.TotalMasteredAllTime,
			Comeback:             comeback,
		},
		FSRS:              fsrsSummary,
		Proofs:            proofSummary,
		Assessments:       assessSummary,
		Competitive:       compSummary,
		Archetype:         archetype,
		AvailableChapters: chapters,
		UnavailableNotes: []string{
			"Lesson reads and knowledge-point step completions are not logged historically and are omitted.",
			"Active answer time sums per-question solving time; wall-clock session duration is not stored.",
			"Only demonstrated concept mastery is counted; diagnostic placement seeds and intermediate transitions are excluded.",
			"Diagnostic frontier snapshots are deleted on completion, so placement-skip counts are not shown.",
		},
	}

	annualRank := 0
	if !hidden && raw.IsRegistered && raw.Role == storage.RoleStudent {
		annualRank = compSummary.AnnualRank
	}
	return payload, eligibility, netXP, annualRank
}

func computeFSRSSummary(events []storage.ReviewEvent, runs []storage.ReviewRun) FSRSSummary {
	var (
		summary         FSRSSummary
		correctCount    int
		lapsedConcepts  = map[string]bool{}
		gainSum         float64
		gainCount       int
	)
	for _, ev := range events {
		summary.ReviewsCompleted++
		if ev.Correct {
			correctCount++
			if lapsedConcepts[ev.ConceptID] {
				summary.LapsesRecovered++
				delete(lapsedConcepts, ev.ConceptID)
			}
			if ev.DueBefore != nil && ev.ReviewedAt.After(*ev.DueBefore) {
				summary.OverdueRescues++
			}
		} else if ev.Rating == int(fsrs.Again) {
			lapsedConcepts[ev.ConceptID] = true
		}
		if ev.StabilityBefore != nil && ev.StabilityAfter != nil {
			gainSum += *ev.StabilityAfter - *ev.StabilityBefore
			gainCount++
		}
	}
	if summary.ReviewsCompleted > 0 {
		summary.RetentionPct = round1(float64(correctCount) * 100.0 / float64(summary.ReviewsCompleted))
	}
	if gainCount > 0 {
		summary.AvgStabilityGain = round1(gainSum / float64(gainCount))
	}
	for _, r := range runs {
		if r.Status == "completed" || !r.CompletedAt.IsZero() {
			summary.CompletedReviewRuns++
		}
	}
	return summary
}

func computeProofSummary(attempts []storage.ReasoningAttempt, curriculumProofs int) ProofSummary {
	summary := ProofSummary{
		ReasoningAttempts:       len(attempts),
		CurriculumProofAttempts: curriculumProofs,
	}
	solvedExercises := map[string]bool{}
	for _, a := range attempts {
		if a.Score > summary.BestScore {
			summary.BestScore = a.Score
		}
		if a.Correct {
			summary.ReasoningSolved++
			solvedExercises[a.ExerciseID] = true
			switch reasoning.Kind(a.Kind) {
			case reasoning.KindFormalProof:
				summary.FormalProofsSolved++
			case reasoning.KindProofOrder:
				summary.ProofOrderSolved++
			case reasoning.KindAssumption:
				summary.AssumptionsSolved++
			case reasoning.KindCounterexample:
				summary.CounterexamplesSolved++
			}
		}
	}
	summary.DistinctExercisesSolved = len(solvedExercises)
	return summary
}

func computeCompetitiveSummary(raw *storage.WrappedRawActivity, cohort *CohortStats, annualXP int, hidden bool) CompetitiveSummary {
	comp := CompetitiveSummary{
		HiddenByPrivacy: hidden,
		Titles:          []EarnedTitle{},
	}
	if hidden {
		return comp
	}

	// Cohort rank & percentile apply only to registered non-staff accounts.
	if cohort != nil && cohort.RankedLearners > 0 && raw.IsRegistered && raw.Role == storage.RoleStudent && annualXP > 0 {
		rank, tied := CompetitionRank(cohort.SortedRankedXPs, annualXP)
		comp.AnnualRank = rank
		comp.AnnualTiedCount = tied
		comp.CohortSize = cohort.RankedLearners
		if rank > 0 {
			pct := (float64(rank) / float64(cohort.RankedLearners)) * 100.0
			if pct < 0.1 {
				pct = 0.1
			}
			comp.TopPercentile = round1(pct)
		}
	}

	// Verifiable 2026 weekly league history from league_members.
	bestTierRank := 0
	for _, lw := range raw.LeagueWeeks {
		comp.LeagueWeeksCompeted++
		if tr := tierRank[lw.Tier]; tr > bestTierRank {
			bestTierRank = tr
			comp.PeakLeagueTier = lw.Tier
		}
		switch lw.Movement {
		case "up":
			comp.LeaguePromotions++
		case "down":
			comp.LeagueRelegations++
		}
		if lw.Rank > 0 && lw.Rank <= 3 && lw.XP > 0 {
			comp.LeaguePodiums++
		}
		if lw.XP > comp.BestWeekXP {
			comp.BestWeekXP = lw.XP
			comp.BestWeekKey = lw.Week
		}
	}

	// Forward-looking periodic leaderboard snapshot tracking (strictly honest).
	rank1Days := map[string]bool{}
	top10Days := map[string]bool{}
	trackedDays := map[string]bool{}
	for _, snap := range raw.LeaderboardSnapshots {
		trackedDays[snap.SnapshotDate] = true
		if snap.Rank == 1 {
			rank1Days[snap.SnapshotDate] = true
		}
		if snap.Rank > 0 && snap.Rank <= 10 {
			top10Days[snap.SnapshotDate] = true
		}
	}
	comp.DaysAtRank1 = len(rank1Days)
	comp.DaysInTop10 = len(top10Days)
	comp.TrackedSnapshotDays = len(trackedDays)
	if raw.SnapshotStartedAt != nil && !raw.SnapshotStartedAt.IsZero() {
		comp.SnapshotInstrumentation = fmt.Sprintf(
			"Daily leaderboard rank snapshots began on %s UTC; leadership durations before that date are not fabricated.",
			raw.SnapshotStartedAt.UTC().Format("2006-01-02"),
		)
	} else {
		comp.SnapshotInstrumentation = "Daily leaderboard rank snapshots have not yet started; only verified weekly league seats are included."
	}

	for _, t := range raw.LeaderboardTitles {
		comp.Titles = append(comp.Titles, EarnedTitle{
			TitleKey:  t.TitleKey,
			Label:     t.Label,
			BoardKind: t.BoardKind,
			PeriodKey: t.PeriodKey,
			Rank:      t.Rank,
			XP:        t.XP,
			SharedTie: t.SharedTie,
			AwardedAt: t.AwardedAt.UTC().Format(time.RFC3339),
		})
	}
	return comp
}

// ClassifyArchetype applies a deterministic, priority-ordered rule set using
// only verified 2026 signals. Zero LLM calls, 100% reproducible.
func ClassifyArchetype(h HeadlineStats, d DomainSummary, f FSRSSummary, p ProofSummary) Archetype {
	if p.ReasoningSolved >= 5 || p.FormalProofsSolved >= 2 || p.CurriculumProofAttempts >= 5 {
		return Archetype{
			ID:       "formalist",
			Title:    "The Formalist",
			Tagline:  "You test assumptions, verify proofs and build arguments from first principles.",
			Evidence: fmt.Sprintf("%d reasoning exercises solved and %d proof attempts recorded.", p.ReasoningSolved, p.CurriculumProofAttempts+p.ReasoningAttempts),
		}
	}
	if f.ReviewsCompleted >= 15 && f.RetentionPct >= 85.0 {
		return Archetype{
			ID:       "retention_guardian",
			Title:    "Retention Guardian",
			Tagline:  "You defend what you learn and keep long-term memory sharp under spaced repetition.",
			Evidence: fmt.Sprintf("%.1f%% retention across %d spaced reviews.", f.RetentionPct, f.ReviewsCompleted),
		}
	}
	if len(d.Breakdown) > 0 && h.TotalAttempts > 0 && float64(d.Breakdown[0].Attempts)/float64(h.TotalAttempts) >= 0.60 {
		share := round1(float64(d.Breakdown[0].Attempts) * 100.0 / float64(h.TotalAttempts))
		return Archetype{
			ID:       "deep_diver",
			Title:    "The Deep Diver",
			Tagline:  "When a subject grabs your focus, you push straight through its prerequisite chain.",
			Evidence: fmt.Sprintf("%.1f%% of your attempts focused on %s.", share, d.Breakdown[0].Label),
		}
	}
	if d.DomainsExplored >= 5 {
		return Archetype{
			ID:       "polymath",
			Title:    "The Polymath",
			Tagline:  "You connect ideas across branches instead of staying inside a single syllabus.",
			Evidence: fmt.Sprintf("Explored %d distinct domains with %d concepts mastered.", d.DomainsExplored, h.ConceptsMastered),
		}
	}
	if h.LongestStreakDays >= 14 {
		return Archetype{
			ID:       "steady_builder",
			Title:    "Steady Builder",
			Tagline:  "Consistent daily practice compounds faster than occasional marathons.",
			Evidence: fmt.Sprintf("%d-day longest UTC streak across %d active days.", h.LongestStreakDays, h.ActiveDays),
		}
	}
	return Archetype{
		ID:       "explorer",
		Title:    "The Explorer",
		Tagline:  "Every verified concept opens new territory across the graph.",
		Evidence: fmt.Sprintf("%d attempts across %d active days and %d concepts mastered.", h.TotalAttempts, h.ActiveDays, h.ConceptsMastered),
	}
}

// computeAvailableChapters decides which story chapters actually have meaningful
// data so Light/sparse users never see zeroed-out charts or empty screens.
func computeAvailableChapters(
	eligibility string,
	h HeadlineStats,
	d DomainSummary,
	f FSRSSummary,
	p ProofSummary,
	a AssessmentSummary,
	c CompetitiveSummary,
) []string {
	if eligibility == EligibilityIneligible {
		return []string{}
	}
	chapters := []string{"headline"}
	if eligibility == EligibilityFull && h.ActiveDays >= 3 {
		chapters = append(chapters, "monthly")
	}
	if len(d.Breakdown) > 0 {
		chapters = append(chapters, "domains")
	}
	if f.ReviewsCompleted > 0 || f.CompletedReviewRuns > 0 {
		chapters = append(chapters, "fsrs")
	}
	if p.ReasoningAttempts > 0 || p.CurriculumProofAttempts > 0 {
		chapters = append(chapters, "proofs")
	}
	if a.DiagnosticsCompleted > 0 || a.TimedQuizzesCompleted > 0 || a.MasteryChecksCompleted > 0 || a.SocraticSessions > 0 {
		chapters = append(chapters, "assessments")
	}
	if !c.HiddenByPrivacy && (c.AnnualRank > 0 || c.LeagueWeeksCompeted > 0 || len(c.Titles) > 0 || c.DaysInTop10 > 0) {
		chapters = append(chapters, "competitive")
	}
	if eligibility == EligibilityFull {
		chapters = append(chapters, "archetype")
	}
	return chapters
}

// SanitizeApprovedSections validates user-requested public share sections and
// removes "competitive" automatically when leaderboard_privacy == "hidden".
func SanitizeApprovedSections(requested []string, privacy string) []string {
	if len(requested) == 0 {
		requested = DefaultApprovedShareSections
	}
	seen := map[string]bool{}
	out := make([]string, 0, len(requested))
	for _, s := range requested {
		s = strings.ToLower(strings.TrimSpace(s))
		if !AllowedShareSections[s] || seen[s] {
			continue
		}
		if s == "competitive" && privacy == leaderboard.PrivacyHidden {
			continue
		}
		seen[s] = true
		out = append(out, s)
	}
	if len(out) == 0 {
		out = append(out, "headline")
	}
	return out
}

// BuildPublicSharePayload constructs the scrubbed public share object strictly
// honoring user-approved sections and leaderboard_privacy.
func BuildPublicSharePayload(p Payload, approvedSections []string, studentID string) PublicSharePayload {
	privacy := p.Identity.LeaderboardPrivacy
	if privacy == "" {
		privacy = leaderboard.PrivacyNamed
	}
	approved := SanitizeApprovedSections(approvedSections, privacy)
	allowed := map[string]bool{}
	for _, s := range approved {
		allowed[s] = true
	}

	anon := privacy != leaderboard.PrivacyNamed
	displayName := p.Identity.DisplayName
	if anon {
		displayName = deterministicAlias(studentID)
	}

	pub := PublicSharePayload{
		Year:             p.Year,
		Eligibility:      p.Eligibility,
		IsPartialYear:    p.IsPartialYear,
		WindowStart:      p.WindowStart,
		WindowEnd:        p.WindowEnd,
		DisplayName:      displayName,
		Level:            p.Identity.Level,
		Anonymous:        anon,
		ApprovedSections: approved,
	}

	if allowed["headline"] || allowed["streak"] {
		h := p.Headline
		pub.Headline = &h
	}
	if allowed["archetype"] && p.Archetype != nil {
		arch := *p.Archetype
		pub.Archetype = &arch
	}
	if allowed["domains"] && len(p.Domains.Breakdown) > 0 {
		dom := p.Domains
		if len(dom.Breakdown) > 5 {
			dom.Breakdown = append([]DomainStat(nil), dom.Breakdown[:5]...)
		}
		pub.Domains = &dom
	}
	if allowed["fsrs"] && p.FSRS.ReviewsCompleted > 0 {
		f := p.FSRS
		pub.FSRS = &f
	}
	if allowed["proofs"] && (p.Proofs.ReasoningAttempts > 0 || p.Proofs.CurriculumProofAttempts > 0) {
		pr := p.Proofs
		pub.Proofs = &pr
	}
	if allowed["competitive"] && !p.Competitive.HiddenByPrivacy && privacy != leaderboard.PrivacyHidden {
		c := p.Competitive
		pub.Competitive = &c
	}
	if allowed["monthly"] && p.Eligibility == EligibilityFull {
		pub.MonthlySeries = p.MonthlySeries
	}
	return pub
}

// ParsePayload decodes a stored snapshot's payload_json.
func ParsePayload(raw string) (Payload, error) {
	var p Payload
	if err := json.Unmarshal([]byte(raw), &p); err != nil {
		return Payload{}, fmt.Errorf("decode wrapped payload: %w", err)
	}
	return p, nil
}

// ParseCohortStats decodes a stored campaign's cohort_stats_json.
func ParseCohortStats(raw string) (*CohortStats, error) {
	if strings.TrimSpace(raw) == "" || strings.TrimSpace(raw) == "{}" {
		return nil, nil
	}
	var c CohortStats
	if err := json.Unmarshal([]byte(raw), &c); err != nil {
		return nil, fmt.Errorf("decode cohort stats: %w", err)
	}
	if c.Year == 0 && c.EligibleLearners == 0 && c.RankedLearners == 0 {
		return nil, nil
	}
	return &c, nil
}

func longestConsecutiveUTCDays(sortedDates []string) int {
	if len(sortedDates) == 0 {
		return 0
	}
	best := 1
	cur := 1
	prev, err := time.Parse("2006-01-02", sortedDates[0])
	if err != nil {
		return 0
	}
	for i := 1; i < len(sortedDates); i++ {
		next, err := time.Parse("2006-01-02", sortedDates[i])
		if err != nil {
			continue
		}
		diffDays := int(math.Round(next.Sub(prev).Hours() / 24.0))
		if diffDays == 1 {
			cur++
			if cur > best {
				best = cur
			}
		} else if diffDays > 1 {
			cur = 1
		}
		prev = next
	}
	return best
}

func domainOf(dag *concepts.DAG, conceptID string) string {
	if dag != nil {
		if c := dag.Concept(conceptID); c != nil && c.Domain != "" {
			return c.Domain
		}
	}
	if idx := strings.IndexByte(conceptID, '.'); idx > 0 {
		return conceptID[:idx]
	}
	return ""
}

func conceptLabel(dag *concepts.DAG, conceptID string) string {
	if dag != nil {
		if c := dag.Concept(conceptID); c != nil && c.Label != "" {
			return c.Label
		}
	}
	return conceptID
}

func formatDomainLabel(domain string) string {
	parts := strings.Split(strings.ReplaceAll(domain, "-", "_"), "_")
	for i, p := range parts {
		if len(p) > 0 {
			parts[i] = strings.ToUpper(p[:1]) + p[1:]
		}
	}
	return strings.Join(parts, " ")
}

func ensureDomainStat(m map[string]*DomainStat, domain string, dag *concepts.DAG) *DomainStat {
	if ds, ok := m[domain]; ok {
		return ds
	}
	total := 0
	if dag != nil {
		for _, c := range dag.Concepts() {
			if c.Domain == domain {
				total++
			}
		}
	}
	ds := &DomainStat{
		Domain:        domain,
		Label:         formatDomainLabel(domain),
		TotalConcepts: total,
	}
	m[domain] = ds
	return ds
}

func isProofAttempt(dag *concepts.DAG, conceptID, expected string) bool {
	if dag != nil {
		if c := dag.Concept(conceptID); c != nil && c.GradingType == "proof" {
			return true
		}
	}
	trimmed := strings.TrimSpace(expected)
	if len(trimmed) < 2 || trimmed[0] != '{' {
		return false
	}
	_, err := proof.ParseEnvelope([]byte(trimmed))
	return err == nil
}

func deterministicAlias(studentID string) string {
	adjs := []string{"Amber", "Bold", "Calm", "Clever", "Cosmic", "Crisp", "Eager", "Golden", "Honest", "Lucid", "Nimble", "Quiet", "Sunny", "Swift"}
	nouns := []string{"Otter", "Falcon", "Maple", "Comet", "River", "Cedar", "Lark", "Dolphin", "Willow", "Heron", "Fox", "Wren"}
	sum := sha256.Sum256([]byte("mathua-wrapped-anon-v1:" + studentID))
	a := adjs[binary.BigEndian.Uint32(sum[0:4])%uint32(len(adjs))]
	n := nouns[binary.BigEndian.Uint32(sum[4:8])%uint32(len(nouns))]
	num := binary.BigEndian.Uint32(sum[8:12]) % 10000
	return fmt.Sprintf("%s %s %04d", a, n, num)
}

func round1(v float64) float64 {
	return math.Round(v*10) / 10
}
