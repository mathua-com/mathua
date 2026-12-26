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

func percentileDesc(desc []int, p float64) int {
	if len(desc) == 0 {
		return 0
	}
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
func CompetitionRank(sortedDesc []int, xpVal int) (rank int, tied int) {
	if xpVal <= 0 || len(sortedDesc) == 0 {
		return 0, 0
	}
	firstLE := sort.Search(len(sortedDesc), func(i int) bool { return sortedDesc[i] <= xpVal })
	rank = firstLE + 1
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

	months := make([]MonthlyPoint, 12)
	monthDaySets := make([]map[string]struct{}, 12)
	monthDomainCounts := make([]map[string]int, 12)
	for i := 0; i < 12; i++ {
		months[i] = MonthlyPoint{Month: i + 1, Label: monthLabels[i]}
		monthDaySets[i] = map[string]struct{}{}
		monthDomainCounts[i] = map[string]int{}
	}

	dayMap := map[string]*DailyPoint{}
	domainAgg := map[string]*DomainStat{}
	missesBeforeByConcept := map[string]int{}
	attemptsBeforeByConcept := map[string]int{}
	masteredAtMap := map[string]time.Time{}
	for _, mc := range raw.MasteredInWindow {
		masteredAtMap[mc.ConceptID] = mc.MasteredAt
	}

	filteredAttempts := make([]storage.AttemptEntry, 0, len(raw.Attempts))
	var (
		totalAttempts           int
		correctAttempts         int
		activeElapsedSec        float64
		diagnosticQuestions     int
		curriculumProofAttempts int
		weekdayCounts           [7]int
		hourCounts              [24]int
	)

	for _, a := range raw.Attempts {
		if a.Source == "scaffold_prereq" {
			continue
		}
		filteredAttempts = append(filteredAttempts, a)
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

		dom := domainOf(dag, a.ConceptID)
		mIdx := int(a.Timestamp.UTC().Month()) - 1
		if mIdx >= 0 && mIdx < 12 {
			months[mIdx].Attempts++
			if a.Correct {
				months[mIdx].Correct++
			}
			monthDaySets[mIdx][dayKey] = struct{}{}
			if dom != "" {
				monthDomainCounts[mIdx][dom]++
			}
		}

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

		utcTs := a.Timestamp.UTC()
		wd := (int(utcTs.Weekday()) + 6) % 7 // Mon=0..Sun=6
		weekdayCounts[wd]++
		hourCounts[utcTs.Hour()]++

		if mt, ok := masteredAtMap[a.ConceptID]; ok && !a.Timestamp.After(mt) {
			attemptsBeforeByConcept[a.ConceptID]++
			if !a.Correct {
				missesBeforeByConcept[a.ConceptID]++
			}
		}
	}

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

	var comeback *ComebackConcept
	firstTryMasteries := 0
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
		if missesBeforeByConcept[mc.ConceptID] == 0 && attemptsBeforeByConcept[mc.ConceptID] > 0 {
			firstTryMasteries++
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
		if months[i].Attempts > 0 {
			months[i].AccuracyPct = round1(float64(months[i].Correct) * 100.0 / float64(months[i].Attempts))
		}
		bestDom, bestCnt := "", 0
		for dom, cnt := range monthDomainCounts[i] {
			if cnt > bestCnt || (cnt == bestCnt && (bestDom == "" || dom < bestDom)) {
				bestDom = dom
				bestCnt = cnt
			}
		}
		months[i].TopDomain = bestDom
	}

	heatmap := make([]DailyPoint, 0, len(dayMap))
	activeDateKeys := make([]string, 0, len(dayMap))
	for k, dp := range dayMap {
		heatmap = append(heatmap, *dp)
		activeDateKeys = append(activeDateKeys, k)
	}
	sort.Slice(heatmap, func(i, j int) bool { return heatmap[i].Date < heatmap[j].Date })
	sort.Strings(activeDateKeys)
	streakSpan := longestConsecutiveUTCDaysWithBounds(activeDateKeys)
	longestStreak, streakStart, streakEnd := streakSpan.days, streakSpan.start, streakSpan.end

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

	fsrsSummary := computeFSRSSummary(raw.ReviewEvents, raw.ReviewRuns)
	proofSummary := computeProofSummary(raw.ReasoningAttempts, curriculumProofAttempts)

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

	compSummary := computeCompetitiveSummary(raw, cohort, netXP, hidden)

	supplementary := len(raw.ReasoningAttempts) + len(raw.SocraticSessions) + diagCompleted + len(raw.QuizCompletions)
	eligibility := ClassifyEligibility(totalAttempts, len(activeDateKeys), supplementary)

	accuracyPct := 0.0
	if totalAttempts > 0 {
		accuracyPct = round1(float64(correctAttempts) * 100.0 / float64(totalAttempts))
	}

	elapsedDaysInWindow := int(math.Ceil(windowEnd.Sub(windowStart).Hours() / 24.0))
	if elapsedDaysInWindow < 1 {
		elapsedDaysInWindow = 1
	}
	consistencyPct := round1(math.Min(100.0, float64(len(activeDateKeys))*100.0/float64(elapsedDaysInWindow)))

	headline := HeadlineStats{
		NetXP:               netXP,
		GrossXP:             grossXP,
		TotalAttempts:       totalAttempts,
		CorrectAttempts:     correctAttempts,
		AccuracyPct:         accuracyPct,
		ConceptsMastered:    len(raw.MasteredInWindow),
		ActiveDays:          len(activeDateKeys),
		ConsistencyPct:      consistencyPct,
		LongestStreakDays:   longestStreak,
		LongestStreakStart:  streakStart,
		LongestStreakEnd:    streakEnd,
		ActiveAnswerMinutes: int(math.Round(activeElapsedSec / 60.0)),
		DaysMetDailyGoal:    daysMetGoal,
		DailyXPGoal:         dailyGoal,
	}

	// Pre-compute DAG prerequisite depths once for hardest concept, advanced domain & frontier.
	depths := computeDAGDepths(dag)

	var (
		transformation *TransformationSummary
		timeline       []TimelineMilestone
		achievements   *AchievementsSummary
		frontier       *FrontierRecommendation
		archetype      *Archetype
	)

	if eligibility != EligibilityIneligible {
		tr := computeTransformation(raw, filteredAttempts, dag, headline, fsrsSummary, proofSummary, months)
		transformation = &tr

		tl, ach := computeTimelineAndAchievements(
			year, raw, filteredAttempts, dag, depths, months,
			activeDateKeys, dayMap, xpByDay, attemptsBeforeByConcept,
			longestStreak, streakStart, streakEnd,
		)
		timeline = tl
		if hasAnyAchievement(ach) {
			achievements = &ach
		}

		frontier = computeFrontier(dag, raw, depths)

		maxMasteredDepth := 0
		for _, mc := range raw.MasteredInWindow {
			if d := depths[mc.ConceptID]; d > maxMasteredDepth {
				maxMasteredDepth = d
			}
		}
		comebackMisses := 0
		if comeback != nil {
			comebackMisses = comeback.MissesBefore
		}
		if eligibility == EligibilityFull {
			arch := ClassifyArchetype(headline, domSummary, fsrsSummary, proofSummary, assessSummary, maxMasteredDepth, comebackMisses)
			archetype = &arch
		} else {
			lightArch := classifyLightArchetype(headline, domSummary, proofSummary, assessSummary)
			archetype = &lightArch
		}
	}

	chapters := computeAvailableChapters(
		eligibility, headline, domSummary, transformation, achievements,
		frontier, fsrsSummary, proofSummary, assessSummary, compSummary,
	)

	avatarDicebear, avatarPreset := parseAvatarSettings(raw.Student.Settings)
	leagueTier := ""
	if !hidden {
		if compSummary.PeakLeagueTier != "" {
			leagueTier = compSummary.PeakLeagueTier
		} else if t := strings.TrimSpace(strings.ToLower(raw.Student.League)); t != "" {
			leagueTier = t
		}
	}

	studyRhythm := computeStudyRhythm(weekdayCounts, hourCounts, totalAttempts)
	personalHeadline := buildPersonalHeadline(year, headline, domSummary, proofSummary, fsrsSummary, compSummary, comeback, studyRhythm)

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
			AvatarURL:          strings.TrimSpace(raw.Student.AvatarURL),
			AvatarDicebear:     avatarDicebear,
			AvatarPreset:       avatarPreset,
			LeagueTier:         leagueTier,
		},
		PersonalHeadline: personalHeadline,
		Headline:         headline,
		StudyRhythm:      studyRhythm,
		MonthlySeries:    months,
		ActivityHeatmap:  heatmap,
		Domains:          domSummary,
		Mastery: MasterySummary{
			MasteredInYear:       len(raw.MasteredInWindow),
			TotalMasteredAllTime: raw.TotalMasteredAllTime,
			FirstTryMasteries:    firstTryMasteries,
			Comeback:             comeback,
		},
		Transformation:    transformation,
		Timeline:          timeline,
		Achievements:      achievements,
		Frontier:          frontier,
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
	if !hidden && !raw.IsDisqualifiedAnnual && raw.IsRegistered && raw.Role == storage.RoleStudent {
		annualRank = compSummary.AnnualRank
	}
	return payload, eligibility, netXP, annualRank
}

// computeDAGDepths computes the longest prerequisite chain length (0 for roots)
// for every concept in the DAG using topological order.
func computeDAGDepths(dag *concepts.DAG) map[string]int {
	depths := map[string]int{}
	if dag == nil {
		return depths
	}
	for _, c := range dag.Order() {
		maxP := -1
		for _, p := range dag.PrereqsOf(c.ID) {
			if d, ok := depths[p.ID]; ok && d > maxP {
				maxP = d
			}
		}
		depths[c.ID] = maxP + 1
	}
	return depths
}

// computeFrontier recommends a deterministic, DAG-reachable next mathematical
// frontier from the learner's demonstrated mastery, goal/course direction and
// FSRS stability. Never recommends an unreachable domain or leaks answers.
func computeFrontier(dag *concepts.DAG, raw *storage.WrappedRawActivity, depths map[string]int) *FrontierRecommendation {
	if dag == nil || dag.Count() == 0 {
		return nil
	}

	// Build demonstrated mastery set (strictly excluding placement_seeded rows).
	demonstrated := map[string]bool{}
	stabilityByConcept := map[string]float64{}
	masteredPerDomain := map[string]int{}
	masteredInYearSet := map[string]bool{}
	for _, mc := range raw.MasteredInWindow {
		masteredInYearSet[mc.ConceptID] = true
		demonstrated[mc.ConceptID] = true
		if mc.FSRSStability != nil {
			stabilityByConcept[mc.ConceptID] = *mc.FSRSStability
		}
	}
	for _, cp := range raw.AllConceptProgress {
		if cp.FSRSStability != nil {
			stabilityByConcept[cp.ConceptID] = *cp.FSRSStability
		}
		if cp.Status == "MASTERED" && !cp.PlacementSeeded {
			demonstrated[cp.ConceptID] = true
		}
	}
	for cid := range demonstrated {
		if dom := domainOf(dag, cid); dom != "" {
			masteredPerDomain[dom]++
		}
	}

	available := dag.Available(demonstrated)
	if len(available) == 0 {
		return nil
	}

	// Prefer concepts that genuinely build on at least one mastered prerequisite
	// when the learner has unlocked non-root concepts.
	withPrereqs := make([]*concepts.Concept, 0, len(available))
	for _, c := range available {
		if len(dag.PrereqsOf(c.ID)) > 0 {
			withPrereqs = append(withPrereqs, c)
		}
	}
	candidates := available
	if len(withPrereqs) > 0 {
		candidates = withPrereqs
	}

	// Trace ancestors of GoalConceptID if set so goal-aligned reachable concepts get priority.
	goalAncestors := map[string]bool{}
	if raw.GoalConceptID != "" && dag.Concept(raw.GoalConceptID) != nil {
		queue := []string{raw.GoalConceptID}
		for len(queue) > 0 {
			curr := queue[0]
			queue = queue[1:]
			if goalAncestors[curr] {
				continue
			}
			goalAncestors[curr] = true
			for _, p := range dag.PrereqsOf(curr) {
				if !goalAncestors[p.ID] {
					queue = append(queue, p.ID)
				}
			}
		}
	}

	type domainBucket struct {
		domain             string
		concepts           []*concepts.Concept
		score              float64
		prereqDomainCounts map[string]int
		masteredPrereqs    map[string]bool
		weakPrereqLabel    string
		weakPrereqStab     float64
	}
	buckets := map[string]*domainBucket{}
	domainTotals := map[string]int{}
	for _, c := range dag.Concepts() {
		if c.Domain != "" {
			domainTotals[c.Domain]++
		}
	}

	for _, c := range candidates {
		dom := c.Domain
		if dom == "" {
			dom = domainOf(dag, c.ID)
		}
		if dom == "" {
			continue
		}
		b, ok := buckets[dom]
		if !ok {
			b = &domainBucket{
				domain:             dom,
				prereqDomainCounts: map[string]int{},
				masteredPrereqs:    map[string]bool{},
				weakPrereqStab:     math.MaxFloat64,
			}
			buckets[dom] = b
		}
		b.concepts = append(b.concepts, c)

		conceptScore := 10.0 + float64(depths[c.ID])*2.5
		if goalAncestors[c.ID] {
			conceptScore += 35.0
		}
		if raw.Student.CourseID != "" && strings.Contains(strings.ToLower(raw.Student.CourseID), strings.ToLower(dom)) {
			conceptScore += 12.0
		}
		for _, p := range dag.PrereqsOf(c.ID) {
			if demonstrated[p.ID] {
				b.masteredPrereqs[p.ID] = true
				if p.Domain != "" {
					b.prereqDomainCounts[p.Domain]++
				}
				if masteredInYearSet[p.ID] {
					conceptScore += 5.0
				}
				if stab, hasStab := stabilityByConcept[p.ID]; hasStab && stab > 0 && stab < 7.0 {
					conceptScore -= 2.0
					if stab < b.weakPrereqStab {
						b.weakPrereqStab = stab
						b.weakPrereqLabel = p.Label
					}
				}
			}
		}
		b.score += conceptScore
	}

	if len(buckets) == 0 {
		return nil
	}

	// Reward newly unlocked frontier domains (0 mastered yet, but prerequisites mastered)
	// over saturated domains while never penalizing a learner's active frontier.
	ranked := make([]*domainBucket, 0, len(buckets))
	for _, b := range buckets {
		mCount := masteredPerDomain[b.domain]
		tot := domainTotals[b.domain]
		if mCount == 0 && len(b.masteredPrereqs) > 0 {
			b.score += 22.0
		} else if tot > 0 && float64(mCount)/float64(tot) < 0.5 {
			b.score += 10.0
		}
		ranked = append(ranked, b)
	}
	sort.Slice(ranked, func(i, j int) bool {
		if ranked[i].score != ranked[j].score {
			return ranked[i].score > ranked[j].score
		}
		if len(ranked[i].concepts) != len(ranked[j].concepts) {
			return len(ranked[i].concepts) > len(ranked[j].concepts)
		}
		return ranked[i].domain < ranked[j].domain
	})

	best := ranked[0]
	sort.Slice(best.concepts, func(i, j int) bool {
		gi, gj := goalAncestors[best.concepts[i].ID], goalAncestors[best.concepts[j].ID]
		if gi != gj {
			return gi
		}
		di, dj := depths[best.concepts[i].ID], depths[best.concepts[j].ID]
		if di != dj {
			return di > dj
		}
		return best.concepts[i].ID < best.concepts[j].ID
	})

	ready := make([]FrontierConcept, 0, 3)
	for i := 0; i < len(best.concepts) && i < 3; i++ {
		c := best.concepts[i]
		pLabels := make([]string, 0, len(c.Prerequisites))
		for _, p := range dag.PrereqsOf(c.ID) {
			pLabels = append(pLabels, p.Label)
		}
		ready = append(ready, FrontierConcept{
			ConceptID:    c.ID,
			Label:        c.Label,
			Domain:       best.domain,
			PrereqLabels: pLabels,
		})
	}

	// Identify strongest supporting prerequisite domains for a clear explanation.
	type domPair struct {
		dom string
		cnt int
	}
	supPairs := make([]domPair, 0, len(best.prereqDomainCounts))
	for d, cnt := range best.prereqDomainCounts {
		supPairs = append(supPairs, domPair{dom: d, cnt: cnt})
	}
	sort.Slice(supPairs, func(i, j int) bool {
		if supPairs[i].cnt != supPairs[j].cnt {
			return supPairs[i].cnt > supPairs[j].cnt
		}
		return supPairs[i].dom < supPairs[j].dom
	})
	supLabels := make([]string, 0, 2)
	for i := 0; i < len(supPairs) && i < 2; i++ {
		supLabels = append(supLabels, formatDomainLabel(supPairs[i].dom))
	}

	targetLabel := formatDomainLabel(best.domain)
	var explanation string
	if len(supLabels) > 0 && supLabels[0] != targetLabel {
		explanation = fmt.Sprintf(
			"You built strong foundations in %s. %s is your next frontier.",
			strings.Join(supLabels, " and "),
			targetLabel,
		)
	} else if len(best.masteredPrereqs) > 0 {
		explanation = fmt.Sprintf(
			"Your demonstrated mastery in %s unlocked %d deeper concepts ready to tackle next.",
			targetLabel,
			len(best.concepts),
		)
	} else {
		explanation = fmt.Sprintf(
			"%s is ready to explore next with %d foundational concepts unlocked.",
			targetLabel,
			len(best.concepts),
		)
	}

	evidence := fmt.Sprintf(
		"%d concept(s) in %s have all prerequisites satisfied (%d demonstrated prerequisite concepts).",
		len(best.concepts),
		targetLabel,
		len(best.masteredPrereqs),
	)
	var weakNote string
	if best.weakPrereqLabel != "" {
		weakNote = fmt.Sprintf(
			"Tip: review %s soon to keep prerequisite recall strong (stability %.1f days).",
			best.weakPrereqLabel,
			round1(best.weakPrereqStab),
		)
	}

	return &FrontierRecommendation{
		Domain:              best.domain,
		DomainLabel:         targetLabel,
		Explanation:         explanation,
		Evidence:            evidence,
		ReadyConcepts:       ready,
		MasteredPrereqCount: len(best.masteredPrereqs),
		SupportingDomains:   supLabels,
		WeakPrereqNote:      weakNote,
	}
}

// computeTransformation compares verifiable beginning-of-period and end-of-period
// understanding without fabricating a baseline when longitudinal history is absent.
func computeTransformation(
	raw *storage.WrappedRawActivity,
	filteredAttempts []storage.AttemptEntry,
	dag *concepts.DAG,
	headline HeadlineStats,
	fsrsSummary FSRSSummary,
	proofSummary ProofSummary,
	months []MonthlyPoint,
) TransformationSummary {
	// Collect total mastered domains at end of window.
	endDomains := map[string]struct{}{}
	for _, dom := range raw.PreWindowMasteredDomains {
		endDomains[dom] = struct{}{}
	}
	for _, mc := range raw.MasteredInWindow {
		if dom := domainOf(dag, mc.ConceptID); dom != "" {
			endDomains[dom] = struct{}{}
		}
	}

	// Case A: Genuine pre-year baseline exists (mastered concepts or >= 5 attempts prior to windowStart).
	if raw.PreWindowMastered > 0 || raw.PreWindowAttempts >= 5 {
		masteredStart := raw.PreWindowMastered
		masteredEnd := raw.PreWindowMastered + len(raw.MasteredInWindow)
		domainsStart := len(raw.PreWindowMasteredDomains)
		domainsEnd := len(endDomains)

		tr := TransformationSummary{
			Available:        true,
			BaselineKind:     "start_of_year",
			BaselineLabel:    "Start of year",
			EndLabel:         "End of period",
			MasteredStart:    masteredStart,
			MasteredEnd:      masteredEnd,
			DomainsStart:     domainsStart,
			DomainsEnd:       domainsEnd,
			ProofsSolvedYear: proofSummary.ReasoningSolved,
		}
		tr.Metrics = append(tr.Metrics,
			TransformationMetric{
				Key: "mastered", Label: "Concepts mastered",
				StartVal: float64(masteredStart), EndVal: float64(masteredEnd),
				Delta: float64(masteredEnd - masteredStart), Unit: "count",
			},
			TransformationMetric{
				Key: "domains", Label: "Mastered domains",
				StartVal: float64(domainsStart), EndVal: float64(domainsEnd),
				Delta: float64(domainsEnd - domainsStart), Unit: "count",
			},
		)
		if raw.PreWindowAttempts >= 5 && headline.TotalAttempts >= 5 {
			startAcc := round1(float64(raw.PreWindowCorrect) * 100.0 / float64(raw.PreWindowAttempts))
			endAcc := headline.AccuracyPct
			tr.AccuracyStartPct = &startAcc
			tr.AccuracyEndPct = &endAcc
			tr.Metrics = append(tr.Metrics, TransformationMetric{
				Key: "accuracy", Label: "Demonstrated accuracy",
				StartVal: startAcc, EndVal: endAcc,
				Delta: round1(endAcc - startAcc), Unit: "pct",
			})
		}
		attachFSRSDelta(&tr, raw.ReviewEvents, fsrsSummary)
		return tr
	}

	// Case B: Learner started inside the year and has activity across >= 2 distinct UTC months and >= 10 attempts.
	activeMonths := make([]int, 0, 12)
	for _, m := range months {
		if m.Attempts > 0 || m.Mastered > 0 {
			activeMonths = append(activeMonths, m.Month)
		}
	}
	if len(activeMonths) >= 2 && len(filteredAttempts) >= 10 {
		firstMonth := activeMonths[0]
		lastMonth := activeMonths[len(activeMonths)-1]
		firstMastered := 0
		firstDomains := map[string]struct{}{}
		for _, mc := range raw.MasteredInWindow {
			if int(mc.MasteredAt.UTC().Month()) == firstMonth {
				firstMastered++
				if dom := domainOf(dag, mc.ConceptID); dom != "" {
					firstDomains[dom] = struct{}{}
				}
			}
		}
		mid := len(filteredAttempts) / 2
		earlyCorrect, lateCorrect := 0, 0
		for i, a := range filteredAttempts {
			if a.Correct {
				if i < mid {
					earlyCorrect++
				} else {
					lateCorrect++
				}
			}
		}
		startAcc := round1(float64(earlyCorrect) * 100.0 / float64(mid))
		endAcc := round1(float64(lateCorrect) * 100.0 / float64(len(filteredAttempts)-mid))

		tr := TransformationSummary{
			Available:        true,
			BaselineKind:     "early_vs_late_year",
			BaselineLabel:    fmt.Sprintf("Early period (%s)", monthLabels[firstMonth-1]),
			EndLabel:         fmt.Sprintf("Through %s", monthLabels[lastMonth-1]),
			MasteredStart:    firstMastered,
			MasteredEnd:      len(raw.MasteredInWindow),
			DomainsStart:     len(firstDomains),
			DomainsEnd:       len(endDomains),
			AccuracyStartPct: &startAcc,
			AccuracyEndPct:   &endAcc,
			ProofsSolvedYear: proofSummary.ReasoningSolved,
		}
		tr.Metrics = append(tr.Metrics,
			TransformationMetric{
				Key: "mastered", Label: "Concepts mastered",
				StartVal: float64(firstMastered), EndVal: float64(len(raw.MasteredInWindow)),
				Delta: float64(len(raw.MasteredInWindow) - firstMastered), Unit: "count",
			},
			TransformationMetric{
				Key: "domains", Label: "Mastered domains",
				StartVal: float64(len(firstDomains)), EndVal: float64(len(endDomains)),
				Delta: float64(len(endDomains) - len(firstDomains)), Unit: "count",
			},
			TransformationMetric{
				Key: "accuracy", Label: "Demonstrated accuracy",
				StartVal: startAcc, EndVal: endAcc,
				Delta: round1(endAcc - startAcc), Unit: "pct",
			},
		)
		attachFSRSDelta(&tr, raw.ReviewEvents, fsrsSummary)
		return tr
	}

	return TransformationSummary{
		Available:       false,
		UnavailableNote: "Not enough longitudinal history across separate periods to compute a reliable start-vs-end transformation comparison.",
	}
}

func attachFSRSDelta(tr *TransformationSummary, events []storage.ReviewEvent, summary FSRSSummary) {
	if len(events) < 6 {
		return
	}
	mid := len(events) / 2
	earlyOK, lateOK := 0, 0
	for i, ev := range events {
		if ev.Correct {
			if i < mid {
				earlyOK++
			} else {
				lateOK++
			}
		}
	}
	startRet := round1(float64(earlyOK) * 100.0 / float64(mid))
	endRet := round1(float64(lateOK) * 100.0 / float64(len(events)-mid))
	tr.FSRSStartPct = &startRet
	tr.FSRSEndPct = &endRet
	tr.Metrics = append(tr.Metrics, TransformationMetric{
		Key: "fsrs_retention", Label: "FSRS review retention",
		StartVal: startRet, EndVal: endRet,
		Delta: round1(endRet - startRet), Unit: "pct",
	})
}

func computeTimelineAndAchievements(
	year int,
	raw *storage.WrappedRawActivity,
	filteredAttempts []storage.AttemptEntry,
	dag *concepts.DAG,
	depths map[string]int,
	months []MonthlyPoint,
	activeDateKeys []string,
	dayMap map[string]*DailyPoint,
	xpByDay map[string]int,
	attemptsBeforeByConcept map[string]int,
	longestStreak int,
	streakStart, streakEnd string,
) ([]TimelineMilestone, AchievementsSummary) {
	var (
		milestones []TimelineMilestone
		ach        AchievementsSummary
	)

	// 1. Sort mastery chronologically to discover first new domain mastery, hardest concept & most advanced domain.
	sortedMastery := append([]storage.WrappedMasteredConcept(nil), raw.MasteredInWindow...)
	sort.Slice(sortedMastery, func(i, j int) bool {
		if !sortedMastery[i].MasteredAt.Equal(sortedMastery[j].MasteredAt) {
			return sortedMastery[i].MasteredAt.Before(sortedMastery[j].MasteredAt)
		}
		return sortedMastery[i].ConceptID < sortedMastery[j].ConceptID
	})

	preDomSet := map[string]bool{}
	for _, d := range raw.PreWindowMasteredDomains {
		preDomSet[d] = true
	}
	seenDomainInYear := map[string]bool{}

	var (
		hardestConcept     *storage.WrappedMasteredConcept
		hardestScore       int
		advDomain          string
		advDomainDepth     = -1
		advDomainDate      string
		advDomainConceptID string
	)

	for i := range sortedMastery {
		mc := &sortedMastery[i]
		dom := domainOf(dag, mc.ConceptID)
		cLabel := conceptLabel(dag, mc.ConceptID)
		dStr := mc.MasteredAt.UTC().Format("2006-01-02")

		// First concept mastered in a brand-new domain (never mastered prior to this year).
		if dom != "" && !preDomSet[dom] && !seenDomainInYear[dom] {
			seenDomainInYear[dom] = true
			dLabel := formatDomainLabel(dom)
			milestones = append(milestones, TimelineMilestone{
				Date:   dStr,
				Kind:   "first_domain_mastery",
				Title:  fmt.Sprintf("Entered %s", dLabel),
				Detail: fmt.Sprintf("First demonstrated mastery: %s.", cLabel),
				Domain: dom,
			})
			if ach.FirstNewDomainMastery == nil {
				ach.FirstNewDomainMastery = &AchievementHighlight{
					Key:    "first_new_domain_mastery",
					Title:  "First New Domain Mastery",
					Value:  dLabel,
					Detail: fmt.Sprintf("Unlocked %s by mastering %s.", dLabel, cLabel),
					Date:   dStr,
					Domain: dom,
				}
			}
		}

		// Hardest concept mastered: weighted by DAG prerequisite depth + pre-mastery effort.
		depth := depths[mc.ConceptID]
		preAtts := attemptsBeforeByConcept[mc.ConceptID]
		if preAtts == 0 {
			preAtts = mc.Attempts
		}
		score := depth*100 + preAtts
		if hardestConcept == nil || score > hardestScore || (score == hardestScore && mc.ConceptID < hardestConcept.ConceptID) {
			hardestConcept = mc
			hardestScore = score
		}

		// Most advanced domain reached (highest DAG prerequisite depth mastered).
		if dom != "" && (depth > advDomainDepth || (depth == advDomainDepth && advDomain != "" && dom < advDomain)) {
			advDomain = dom
			advDomainDepth = depth
			advDomainDate = dStr
			advDomainConceptID = mc.ConceptID
		}
	}

	if hardestConcept != nil {
		dom := domainOf(dag, hardestConcept.ConceptID)
		depth := depths[hardestConcept.ConceptID]
		preAtts := attemptsBeforeByConcept[hardestConcept.ConceptID]
		if preAtts == 0 {
			preAtts = hardestConcept.Attempts
		}
		detail := fmt.Sprintf("Mastered on %s", hardestConcept.MasteredAt.UTC().Format("2006-01-02"))
		if depth > 0 {
			detail = fmt.Sprintf("Prerequisite depth %d · %s", depth, detail)
		} else if preAtts > 0 {
			detail = fmt.Sprintf("%d attempts · %s", preAtts, detail)
		}
		ach.HardestConceptMastered = &AchievementHighlight{
			Key:    "hardest_concept_mastered",
			Title:  "Hardest Concept Mastered",
			Value:  conceptLabel(dag, hardestConcept.ConceptID),
			Detail: detail,
			Date:   hardestConcept.MasteredAt.UTC().Format("2006-01-02"),
			Domain: dom,
		}
	}

	if advDomain != "" {
		ach.MostAdvancedDomain = &AchievementHighlight{
			Key:    "most_advanced_domain",
			Title:  "Most Advanced Domain Reached",
			Value:  formatDomainLabel(advDomain),
			Detail: fmt.Sprintf("Reached via %s (prerequisite depth %d).", conceptLabel(dag, advDomainConceptID), advDomainDepth),
			Date:   advDomainDate,
			Domain: advDomain,
		}
	}

	// 2. Domain transitions across active months.
	prevTopDom := ""
	for _, m := range months {
		if m.Attempts == 0 || m.TopDomain == "" {
			continue
		}
		if prevTopDom != "" && m.TopDomain != prevTopDom {
			milestones = append(milestones, TimelineMilestone{
				Date:   fmt.Sprintf("%04d-%02d-01", year, m.Month),
				Kind:   "domain_transition",
				Title:  fmt.Sprintf("Shifted focus to %s", formatDomainLabel(m.TopDomain)),
				Detail: fmt.Sprintf("Moved primary practice from %s to %s in %s (%d attempts).", formatDomainLabel(prevTopDom), formatDomainLabel(m.TopDomain), m.Label, m.Attempts),
				Domain: m.TopDomain,
			})
		}
		prevTopDom = m.TopDomain
	}

	// 3. Greatest improvement in demonstrated accuracy (early vs. late half, >= 5 attempts each, gain >= 5%).
	if len(filteredAttempts) >= 10 {
		mid := len(filteredAttempts) / 2
		earlyOK, lateOK := 0, 0
		for i, a := range filteredAttempts {
			if a.Correct {
				if i < mid {
					earlyOK++
				} else {
					lateOK++
				}
			}
		}
		earlyPct := round1(float64(earlyOK) * 100.0 / float64(mid))
		latePct := round1(float64(lateOK) * 100.0 / float64(len(filteredAttempts)-mid))
		gain := round1(latePct - earlyPct)
		if gain >= 5.0 {
			endDate := filteredAttempts[len(filteredAttempts)-1].Timestamp.UTC().Format("2006-01-02")
			ach.GreatestAccuracyGain = &AchievementHighlight{
				Key:    "greatest_accuracy_gain",
				Title:  "Greatest Accuracy Improvement",
				Value:  fmt.Sprintf("+%.1f%%", gain),
				Detail: fmt.Sprintf("Rose from %.1f%% in your first half to %.1f%% in your second half.", earlyPct, latePct),
				Date:   endDate,
			}
		}
	}

	// 4. Longest streak & return-after-break comeback.
	if longestStreak >= 2 {
		ach.LongestStreak = &AchievementHighlight{
			Key:     "longest_streak",
			Title:   "Longest UTC Streak",
			Value:   fmt.Sprintf("%d days", longestStreak),
			Detail:  fmt.Sprintf("Consecutive active UTC days from %s to %s.", streakStart, streakEnd),
			Date:    streakStart,
			EndDate: streakEnd,
		}
	}
	if len(activeDateKeys) >= 2 {
		bestGap := 0
		bestReturnDate := ""
		bestPrevDate := ""
		for i := 1; i < len(activeDateKeys); i++ {
			tPrev, err1 := time.Parse("2006-01-02", activeDateKeys[i-1])
			tCur, err2 := time.Parse("2006-01-02", activeDateKeys[i])
			if err1 != nil || err2 != nil {
				continue
			}
			gap := int(math.Round(tCur.Sub(tPrev).Hours() / 24.0))
			dp := dayMap[activeDateKeys[i]]
			if gap >= 7 && dp != nil && dp.Correct > 0 && gap > bestGap {
				bestGap = gap
				bestReturnDate = activeDateKeys[i]
				bestPrevDate = activeDateKeys[i-1]
			}
		}
		if bestGap >= 7 {
			ach.ReturnAfterBreak = &AchievementHighlight{
				Key:    "return_after_break",
				Title:  "Comeback After a Break",
				Value:  fmt.Sprintf("Returned after %d days", bestGap),
				Detail: fmt.Sprintf("Picked back up on %s after pausing since %s.", bestReturnDate, bestPrevDate),
				Date:   bestReturnDate,
			}
		}
	}

	// 5. Most active month & most productive week.
	bestMonthIdx := -1
	for i, m := range months {
		if m.Attempts == 0 {
			continue
		}
		if bestMonthIdx < 0 || m.Attempts > months[bestMonthIdx].Attempts ||
			(m.Attempts == months[bestMonthIdx].Attempts && m.NetXP > months[bestMonthIdx].NetXP) {
			bestMonthIdx = i
		}
	}
	if bestMonthIdx >= 0 {
		bm := months[bestMonthIdx]
		ach.MostActiveMonth = &AchievementHighlight{
			Key:    "most_active_month",
			Title:  "Most Active Month",
			Value:  fmt.Sprintf("%s %d", bm.Label, year),
			Detail: fmt.Sprintf("%d attempts across %d active days (%d XP).", bm.Attempts, bm.ActiveDays, bm.NetXP),
			Date:   fmt.Sprintf("%04d-%02d-01", year, bm.Month),
		}
	}

	type weekAgg struct {
		weekKey  string
		attempts int
		xp       int
	}
	weeks := map[string]*weekAgg{}
	for _, a := range filteredAttempts {
		wk := leaderboard.WeekStart(a.Timestamp.UTC()).Format("2006-01-02")
		w, ok := weeks[wk]
		if !ok {
			w = &weekAgg{weekKey: wk}
			weeks[wk] = w
		}
		w.attempts++
	}
	for dayKey, dXP := range xpByDay {
		t, err := time.Parse("2006-01-02", dayKey)
		if err != nil {
			continue
		}
		wk := leaderboard.WeekStart(t).Format("2006-01-02")
		w, ok := weeks[wk]
		if !ok {
			w = &weekAgg{weekKey: wk}
			weeks[wk] = w
		}
		w.xp += dXP
	}
	var bestWeek *weekAgg
	for _, w := range weeks {
		if w.attempts == 0 && w.xp <= 0 {
			continue
		}
		if bestWeek == nil || w.xp > bestWeek.xp || (w.xp == bestWeek.xp && w.attempts > bestWeek.attempts) ||
			(w.xp == bestWeek.xp && w.attempts == bestWeek.attempts && w.weekKey < bestWeek.weekKey) {
			bestWeek = w
		}
	}
	if bestWeek != nil {
		ach.MostProductiveWeek = &AchievementHighlight{
			Key:    "most_productive_week",
			Title:  "Most Productive Week",
			Value:  fmt.Sprintf("Week of %s", bestWeek.weekKey),
			Detail: fmt.Sprintf("%d attempts and %d XP earned.", bestWeek.attempts, maxInt(0, bestWeek.xp)),
			Date:   bestWeek.weekKey,
		}
	}

	// 6. Most difficult concept recovered after forgetting (FSRS Again -> Correct).
	lapsesByConcept := map[string]int{}
	maxDiffByConcept := map[string]float64{}
	var (
		bestRecoveryConcept string
		bestRecoveryScore   float64
		bestRecoveryDate    string
		bestRecoveryLapses  int
	)
	for _, ev := range raw.ReviewEvents {
		if !ev.Correct && ev.Rating == int(fsrs.Again) {
			lapsesByConcept[ev.ConceptID]++
			if ev.DifficultyBefore != nil && *ev.DifficultyBefore > maxDiffByConcept[ev.ConceptID] {
				maxDiffByConcept[ev.ConceptID] = *ev.DifficultyBefore
			}
		} else if ev.Correct && lapsesByConcept[ev.ConceptID] > 0 {
			lapses := lapsesByConcept[ev.ConceptID]
			diffScore := maxDiffByConcept[ev.ConceptID]
			if diffScore == 0 && ev.DifficultyBefore != nil {
				diffScore = *ev.DifficultyBefore
			}
			score := diffScore*10.0 + float64(lapses)*5.0 + float64(depths[ev.ConceptID])
			if bestRecoveryConcept == "" || score > bestRecoveryScore {
				bestRecoveryConcept = ev.ConceptID
				bestRecoveryScore = score
				bestRecoveryDate = ev.ReviewedAt.UTC().Format("2006-01-02")
				bestRecoveryLapses = lapses
			}
			lapsesByConcept[ev.ConceptID] = 0
		}
	}
	if bestRecoveryConcept != "" {
		cLabel := conceptLabel(dag, bestRecoveryConcept)
		dom := domainOf(dag, bestRecoveryConcept)
		ach.HardestFSRSRecovery = &AchievementHighlight{
			Key:    "hardest_fsrs_recovery",
			Title:  "Hardest Memory Recovery",
			Value:  cLabel,
			Detail: fmt.Sprintf("Recovered under FSRS spaced review on %s after %d lapse(s).", bestRecoveryDate, bestRecoveryLapses),
			Date:   bestRecoveryDate,
			Domain: dom,
		}
		milestones = append(milestones, TimelineMilestone{
			Date:   bestRecoveryDate,
			Kind:   "fsrs_recovery",
			Title:  fmt.Sprintf("Recovered %s", cLabel),
			Detail: fmt.Sprintf("Regained recall after %d FSRS lapse(s).", bestRecoveryLapses),
			Domain: dom,
		})
	}

	// 7. First proof completed in Reasoning Lab.
	for _, ra := range raw.ReasoningAttempts {
		if !ra.Correct {
			continue
		}
		dStr := ra.CreatedAt.UTC().Format("2006-01-02")
		kindLabel := formatDomainLabel(ra.Kind)
		dom := domainOf(dag, ra.ConceptID)
		ach.FirstProofCompleted = &AchievementHighlight{
			Key:    "first_proof_completed",
			Title:  "First Reasoning Lab Proof",
			Value:  kindLabel,
			Detail: fmt.Sprintf("Solved on %s with a score of %d/100.", dStr, ra.Score),
			Date:   dStr,
			Domain: dom,
		}
		milestones = append(milestones, TimelineMilestone{
			Date:   dStr,
			Kind:   "first_proof",
			Title:  fmt.Sprintf("First %s Solved", kindLabel),
			Detail: fmt.Sprintf("Completed in Reasoning Lab (score %d/100).", ra.Score),
			Domain: dom,
		})
		break
	}

	sort.Slice(milestones, func(i, j int) bool {
		if milestones[i].Date != milestones[j].Date {
			return milestones[i].Date < milestones[j].Date
		}
		return milestones[i].Title < milestones[j].Title
	})
	if len(milestones) > 8 {
		milestones = milestones[:8]
	}
	return milestones, ach
}

func hasAnyAchievement(a AchievementsSummary) bool {
	return a.HardestConceptMastered != nil ||
		a.MostAdvancedDomain != nil ||
		a.GreatestAccuracyGain != nil ||
		a.LongestStreak != nil ||
		a.ReturnAfterBreak != nil ||
		a.MostActiveMonth != nil ||
		a.MostProductiveWeek != nil ||
		a.HardestFSRSRecovery != nil ||
		a.FirstProofCompleted != nil ||
		a.FirstNewDomainMastery != nil
}

func computeFSRSSummary(events []storage.ReviewEvent, runs []storage.ReviewRun) FSRSSummary {
	var (
		summary        FSRSSummary
		correctCount   int
		lapsedConcepts = map[string]bool{}
		gainSum        float64
		gainCount      int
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
		HiddenByPrivacy:       hidden,
		Titles:                []EarnedTitle{},
		MeasurementResolution: "daily_utc",
		LeadershipTimeline:    []LeadershipMilestone{},
	}
	if hidden {
		return comp
	}

	if cohort != nil && cohort.RankedLearners > 0 && !raw.IsDisqualifiedAnnual && raw.IsRegistered && raw.Role == storage.RoleStudent && annualXP > 0 {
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
			comp.LeadershipTimeline = append(comp.LeadershipTimeline, LeadershipMilestone{
				Date:      lw.Week,
				Kind:      "league_promotion",
				BoardKind: "weekly",
				Title:     fmt.Sprintf("Promoted to %s League", formatDomainLabel(lw.Tier)),
				Detail:    fmt.Sprintf("Finished week of %s at #%d (%d XP).", lw.Week, lw.Rank, lw.XP),
				Rank:      lw.Rank,
			})
		case "down":
			comp.LeagueRelegations++
		}
		if lw.Rank > 0 && lw.Rank <= 3 && lw.XP > 0 {
			comp.LeaguePodiums++
			if lw.Movement != "up" {
				comp.LeadershipTimeline = append(comp.LeadershipTimeline, LeadershipMilestone{
					Date:      lw.Week,
					Kind:      "league_podium",
					BoardKind: "weekly",
					Title:     fmt.Sprintf("League Podium (#%d)", lw.Rank),
					Detail:    fmt.Sprintf("%s League · %d XP (week of %s).", formatDomainLabel(lw.Tier), lw.XP, lw.Week),
					Rank:      lw.Rank,
				})
			}
		}
		if lw.XP > comp.BestWeekXP {
			comp.BestWeekXP = lw.XP
			comp.BestWeekKey = lw.Week
		}
	}

	rank1Days := map[string]bool{}
	top10Days := map[string]bool{}
	trackedDays := map[string]bool{}
	firstTop10 := map[string]bool{}
	firstTop3 := map[string]bool{}
	firstRank1 := map[string]bool{}

	for _, snap := range raw.LeaderboardSnapshots {
		trackedDays[snap.SnapshotDate] = true
		if snap.Rank == 1 {
			rank1Days[snap.SnapshotDate] = true
			if !firstRank1[snap.BoardKind] {
				firstRank1[snap.BoardKind] = true
				comp.LeadershipTimeline = append(comp.LeadershipTimeline, LeadershipMilestone{
					Date:      snap.SnapshotDate,
					Kind:      "rank1_reached",
					BoardKind: snap.BoardKind,
					Title:     fmt.Sprintf("Reached #1 (%s)", formatDomainLabel(snap.BoardKind)),
					Detail:    fmt.Sprintf("Tracked daily snapshot at %d XP.", snap.XP),
					Rank:      1,
				})
			}
		}
		if snap.Rank > 0 && snap.Rank <= 3 && !firstTop3[snap.BoardKind] {
			firstTop3[snap.BoardKind] = true
			if snap.Rank > 1 {
				comp.LeadershipTimeline = append(comp.LeadershipTimeline, LeadershipMilestone{
					Date:      snap.SnapshotDate,
					Kind:      "top3_entry",
					BoardKind: snap.BoardKind,
					Title:     fmt.Sprintf("Entered Top 3 (%s)", formatDomainLabel(snap.BoardKind)),
					Detail:    fmt.Sprintf("Ranked #%d with %d XP.", snap.Rank, snap.XP),
					Rank:      snap.Rank,
				})
			}
		}
		if snap.Rank > 0 && snap.Rank <= 10 {
			top10Days[snap.SnapshotDate] = true
			if !firstTop10[snap.BoardKind] {
				firstTop10[snap.BoardKind] = true
				if snap.Rank > 3 {
					comp.LeadershipTimeline = append(comp.LeadershipTimeline, LeadershipMilestone{
						Date:      snap.SnapshotDate,
						Kind:      "top10_entry",
						BoardKind: snap.BoardKind,
						Title:     fmt.Sprintf("Entered Top 10 (%s)", formatDomainLabel(snap.BoardKind)),
						Detail:    fmt.Sprintf("Ranked #%d with %d XP.", snap.Rank, snap.XP),
						Rank:      snap.Rank,
					})
				}
			}
		}
		switch snap.BoardKind {
		case "all_time":
			if snap.Rank > 0 && (comp.PeakAllTimeRank == 0 || snap.Rank < comp.PeakAllTimeRank) {
				comp.PeakAllTimeRank = snap.Rank
			}
		case "monthly":
			if snap.Rank > 0 && (comp.PeakMonthlyRank == 0 || snap.Rank < comp.PeakMonthlyRank) {
				comp.PeakMonthlyRank = snap.Rank
			}
		case "weekly":
			if snap.Rank > 0 && (comp.PeakWeeklyRank == 0 || snap.Rank < comp.PeakWeeklyRank) {
				comp.PeakWeeklyRank = snap.Rank
			}
		}
	}

	comp.DaysAtRank1 = len(rank1Days)
	comp.DaysInTop10 = len(top10Days)
	comp.TrackedSnapshotDays = len(trackedDays)
	comp.ConsecutiveDaysAtRank1 = longestConsecutiveUTCDays(sortedKeys(rank1Days))
	comp.ConsecutiveDaysInTop10 = longestConsecutiveUTCDays(sortedKeys(top10Days))

	if raw.SnapshotStartedAt != nil && !raw.SnapshotStartedAt.IsZero() {
		comp.TrackingStartedAt = raw.SnapshotStartedAt.UTC().Format(time.RFC3339)
		comp.SnapshotInstrumentation = fmt.Sprintf(
			"Daily UTC leaderboard rank snapshots began on %s UTC; leadership durations before that date are not fabricated.",
			raw.SnapshotStartedAt.UTC().Format("2006-01-02"),
		)
	} else {
		comp.SnapshotInstrumentation = "Daily UTC leaderboard rank snapshots have not yet started; only verified weekly league seats are included."
	}

	for _, t := range raw.LeaderboardTitles {
		awardedStr := t.AwardedAt.UTC().Format(time.RFC3339)
		comp.Titles = append(comp.Titles, EarnedTitle{
			TitleKey:  t.TitleKey,
			Label:     t.Label,
			BoardKind: t.BoardKind,
			PeriodKey: t.PeriodKey,
			Rank:      t.Rank,
			XP:        t.XP,
			SharedTie: t.SharedTie,
			AwardedAt: awardedStr,
		})
		detail := fmt.Sprintf("%s · %d XP", t.PeriodKey, t.XP)
		if t.SharedTie {
			detail = fmt.Sprintf("%s · %d XP (shared #1)", t.PeriodKey, t.XP)
		}
		comp.LeadershipTimeline = append(comp.LeadershipTimeline, LeadershipMilestone{
			Date:      t.AwardedAt.UTC().Format("2006-01-02"),
			Kind:      "title_earned",
			BoardKind: t.BoardKind,
			Title:     t.Label,
			Detail:    detail,
			Rank:      t.Rank,
		})
	}

	sort.Slice(comp.LeadershipTimeline, func(i, j int) bool {
		if comp.LeadershipTimeline[i].Date != comp.LeadershipTimeline[j].Date {
			return comp.LeadershipTimeline[i].Date < comp.LeadershipTimeline[j].Date
		}
		return comp.LeadershipTimeline[i].Title < comp.LeadershipTimeline[j].Title
	})
	if len(comp.LeadershipTimeline) > 10 {
		comp.LeadershipTimeline = comp.LeadershipTimeline[:10]
	}
	return comp
}

// ClassifyArchetype scores a Full-tier learner deterministically across the 7
// canonical mathematical identities and surfaces up to 2 secondary strengths
// plus the exact supporting metrics used to produce the classification.
func ClassifyArchetype(
	h HeadlineStats,
	d DomainSummary,
	f FSRSSummary,
	p ProofSummary,
	a AssessmentSummary,
	maxMasteredDepth int,
	comebackMisses int,
) Archetype {
	topDomainShare := 0.0
	if len(d.Breakdown) > 0 && h.TotalAttempts > 0 {
		topDomainShare = float64(d.Breakdown[0].Attempts) / float64(h.TotalAttempts)
	}
	domainsMastered := 0
	for _, dom := range d.Breakdown {
		if dom.MasteredInYear > 0 {
			domainsMastered++
		}
	}

	// Normalized 0..100 scores across the 7 intended archetypes.
	proofScore := clamp100(float64(p.ReasoningSolved)*14.0 + float64(p.FormalProofsSolved)*18.0 + float64(p.CurriculumProofAttempts)*8.0)
	problemScore := clamp100(math.Min(50.0, float64(h.TotalAttempts)*0.45) + h.AccuracyPct*0.35 + float64(a.TimedQuizzesCompleted+a.MasteryChecksCompleted)*6.0)
	foundationScore := clamp100(float64(h.ConceptsMastered)*4.5 + math.Min(35.0, float64(f.ReviewsCompleted)*1.5) + (f.RetentionPct * 0.25))
	explorerScore := clamp100(float64(d.DomainsExplored)*18.0 + float64(domainsMastered)*10.0)
	consistentScore := clamp100(float64(h.LongestStreakDays)*4.2 + float64(h.ActiveDays)*1.1 + float64(h.DaysMetDailyGoal)*1.6)
	deepThinkerScore := clamp100(float64(comebackMisses)*10.0 + float64(maxMasteredDepth)*11.0 + float64(a.SocraticSessions)*12.0 + topDomainShare*45.0)
	modesActive := 0
	if h.TotalAttempts > 0 {
		modesActive++
	}
	if f.ReviewsCompleted > 0 {
		modesActive++
	}
	if p.ReasoningAttempts > 0 || p.CurriculumProofAttempts > 0 {
		modesActive++
	}
	if a.DiagnosticsCompleted > 0 || a.TimedQuizzesCompleted > 0 || a.MasteryChecksCompleted > 0 {
		modesActive++
	}
	generalistScore := 0.0
	if d.DomainsExplored >= 3 && topDomainShare <= 0.65 {
		generalistScore = clamp100(float64(d.DomainsExplored)*14.0 + float64(domainsMastered)*12.0 + float64(modesActive)*10.0)
	}

	type candidate struct {
		id       string
		title    string
		tagline  string
		evidence string
		score    float64
		priority int
	}

	topDomainLabel := d.TopDomainLabel
	if topDomainLabel == "" {
		topDomainLabel = "your primary domain"
	}

	candidates := []candidate{
		{
			id: "proof_builder", title: "The Proof Builder",
			tagline:  "You test assumptions, verify arguments and build proofs from first principles.",
			evidence: fmt.Sprintf("Solved %d Reasoning Lab exercises (%d formal proofs) with %d proof attempts.", p.ReasoningSolved, p.FormalProofsSolved, p.ReasoningAttempts+p.CurriculumProofAttempts),
			score:    proofScore, priority: 1,
		},
		{
			id: "foundation_architect", title: "The Foundation Architect",
			tagline:  "You turn practice into durable mastery and defend long-term recall with spaced review.",
			evidence: fmt.Sprintf("Mastered %d concepts with %.1f%% retention across %d FSRS reviews.", h.ConceptsMastered, f.RetentionPct, f.ReviewsCompleted),
			score:    foundationScore, priority: 2,
		},
		{
			id: "consistent_learner", title: "The Consistent Learner",
			tagline:  "Steady daily practice compounds faster than occasional marathons.",
			evidence: fmt.Sprintf("Built a %d-day longest UTC streak across %d active days (%d daily goals met).", h.LongestStreakDays, h.ActiveDays, h.DaysMetDailyGoal),
			score:    consistentScore, priority: 3,
		},
		{
			id: "deep_thinker", title: "The Deep Thinker",
			tagline:  "You stay with difficult ideas until the prerequisite structure clicks.",
			evidence: fmt.Sprintf("Focused %.1f%% of attempts in %s and pushed to prerequisite depth %d.", round1(topDomainShare*100), topDomainLabel, maxMasteredDepth),
			score:    deepThinkerScore, priority: 4,
		},
		{
			id: "mathematical_generalist", title: "The Polymath",
			tagline:  "You connect ideas across domains and balance multiple modes of reasoning.",
			evidence: fmt.Sprintf("Mastered concepts across %d domains (%d explored) across %d study modes.", domainsMastered, d.DomainsExplored, modesActive),
			score:    generalistScore, priority: 5,
		},
		{
			id: "explorer", title: "The Explorer",
			tagline:  "Every demonstrated concept opens new territory across the graph.",
			evidence: fmt.Sprintf("Explored %d distinct domains and mastered %d concepts.", d.DomainsExplored, h.ConceptsMastered),
			score:    explorerScore, priority: 6,
		},
		{
			id: "problem_solver", title: "The Problem Solver",
			tagline:  "You sharpen understanding by working through real problems with precision.",
			evidence: fmt.Sprintf("Completed %d graded attempts at %.1f%% accuracy.", h.TotalAttempts, h.AccuracyPct),
			score:    problemScore, priority: 7,
		},
	}

	sort.Slice(candidates, func(i, j int) bool {
		if candidates[i].score != candidates[j].score {
			return candidates[i].score > candidates[j].score
		}
		return candidates[i].priority < candidates[j].priority
	})

	winner := candidates[0]
	secondaries := make([]string, 0, 2)
	for _, c := range candidates[1:] {
		if c.score >= 55.0 && winner.score-c.score <= 22.0 {
			secondaries = append(secondaries, c.title)
			if len(secondaries) == 2 {
				break
			}
		}
	}

	supporting := map[string]float64{
		"proof_builder":           round1(proofScore),
		"problem_solver":          round1(problemScore),
		"foundation_architect":    round1(foundationScore),
		"explorer":                round1(explorerScore),
		"consistent_learner":      round1(consistentScore),
		"deep_thinker":            round1(deepThinkerScore),
		"mathematical_generalist": round1(generalistScore),
	}

	return Archetype{
		ID:                 winner.id,
		Title:              winner.title,
		Tagline:            winner.tagline,
		Evidence:           winner.evidence,
		SecondaryStrengths: secondaries,
		SupportingMetrics:  supporting,
	}
}

func classifyLightArchetype(h HeadlineStats, d DomainSummary, p ProofSummary, a AssessmentSummary) Archetype {
	evidence := fmt.Sprintf("Logged %d graded attempts across %d active UTC day(s).", h.TotalAttempts, h.ActiveDays)
	if h.TotalAttempts == 0 && (p.ReasoningAttempts > 0 || a.DiagnosticsCompleted > 0 || a.SocraticSessions > 0) {
		evidence = "Started your year through diagnostics, Reasoning Lab or Socratic tutoring."
	} else if d.TopDomainLabel != "" {
		evidence = fmt.Sprintf("Logged %d attempts across %d active day(s), starting in %s.", h.TotalAttempts, h.ActiveDays, d.TopDomainLabel)
	}
	return Archetype{
		ID:              "explorer",
		Title:           "The Explorer",
		Tagline:         "Every first step into the graph builds momentum for the year ahead.",
		Evidence:        evidence,
		IsLightFallback: true,
	}
}

func computeAvailableChapters(
	eligibility string,
	h HeadlineStats,
	d DomainSummary,
	tr *TransformationSummary,
	ach *AchievementsSummary,
	fr *FrontierRecommendation,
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
	if tr != nil && tr.Available {
		chapters = append(chapters, "transformation")
	}
	if ach != nil && hasAnyAchievement(*ach) {
		chapters = append(chapters, "achievements")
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
	if !c.HiddenByPrivacy {
		hasSubstantiveComp := len(c.Titles) > 0 || c.LeaguePodiums > 0 || c.DaysInTop10 > 0
		if eligibility == EligibilityFull && (c.AnnualRank > 0 || c.LeagueWeeksCompeted > 0 || hasSubstantiveComp) {
			chapters = append(chapters, "competitive")
		} else if eligibility == EligibilityLight && hasSubstantiveComp {
			chapters = append(chapters, "competitive")
		}
	}
	if fr != nil {
		chapters = append(chapters, "frontier")
	}
	chapters = append(chapters, "archetype")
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
	if !anon {
		pub.AvatarURL = p.Identity.AvatarURL
		pub.AvatarDicebear = p.Identity.AvatarDicebear
		pub.AvatarPreset = p.Identity.AvatarPreset
	}
	if !p.Competitive.HiddenByPrivacy && p.Identity.LeagueTier != "" {
		pub.LeagueTier = p.Identity.LeagueTier
	}

	if allowed["headline"] || allowed["streak"] {
		h := p.Headline
		pub.Headline = &h
		pub.PersonalHeadline = p.PersonalHeadline
		if p.StudyRhythm != nil {
			sr := *p.StudyRhythm
			pub.StudyRhythm = &sr
		}
		m := p.Mastery
		pub.Mastery = &m
	}
	if (allowed["consistency"] || allowed["headline"] || allowed["streak"]) && len(p.ActivityHeatmap) > 0 {
		pub.ActivityHeatmap = append([]DailyPoint(nil), p.ActivityHeatmap...)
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
	if allowed["transformation"] && p.Transformation != nil && p.Transformation.Available {
		tr := *p.Transformation
		pub.Transformation = &tr
	}
	if allowed["achievements"] && p.Achievements != nil && hasAnyAchievement(*p.Achievements) {
		ach := *p.Achievements
		pub.Achievements = &ach
	}
	if allowed["frontier"] && p.Frontier != nil {
		fr := *p.Frontier
		// Public share payloads expose celebratory aggregate goals only, never
		// private weak-spot advisories or granular prerequisite history.
		fr.WeakPrereqNote = ""
		if len(p.Frontier.SupportingDomains) > 0 {
			fr.SupportingDomains = append([]string(nil), p.Frontier.SupportingDomains...)
		}
		if len(p.Frontier.ReadyConcepts) > 0 {
			ready := make([]FrontierConcept, len(p.Frontier.ReadyConcepts))
			for i, rc := range p.Frontier.ReadyConcepts {
				ready[i] = FrontierConcept{
					ConceptID: rc.ConceptID,
					Label:     rc.Label,
					Domain:    rc.Domain,
				}
			}
			fr.ReadyConcepts = ready
		}
		pub.Frontier = &fr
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

// ParsePayload decodes a stored snapshot's payload_json (backward-compatible with v1).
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

type utcStreakSpan struct {
	days  int
	start string
	end   string
}

func longestConsecutiveUTCDays(sortedDates []string) int {
	return longestConsecutiveUTCDaysWithBounds(sortedDates).days
}

func longestConsecutiveUTCDaysWithBounds(sortedDates []string) utcStreakSpan {
	if len(sortedDates) == 0 {
		return utcStreakSpan{}
	}
	best := 1
	bestStart := sortedDates[0]
	bestEnd := sortedDates[0]
	cur := 1
	curStart := sortedDates[0]
	prev, err := time.Parse("2006-01-02", sortedDates[0])
	if err != nil {
		return utcStreakSpan{}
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
				bestStart = curStart
				bestEnd = sortedDates[i]
			}
		} else if diffDays > 1 {
			cur = 1
			curStart = sortedDates[i]
		}
		prev = next
	}
	return utcStreakSpan{days: best, start: bestStart, end: bestEnd}
}

func sortedKeys(m map[string]bool) []string {
	out := make([]string, 0, len(m))
	for k := range m {
		out = append(out, k)
	}
	sort.Strings(out)
	return out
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

func parseAvatarSettings(settingsJSON string) (*AvatarDicebearPick, *int) {
	if strings.TrimSpace(settingsJSON) == "" {
		return nil, nil
	}
	var parsed struct {
		AvatarDicebear *AvatarDicebearPick `json:"avatar_dicebear"`
		AvatarPreset   *int                `json:"avatar_preset"`
	}
	if err := json.Unmarshal([]byte(settingsJSON), &parsed); err != nil {
		return nil, nil
	}
	var db *AvatarDicebearPick
	if parsed.AvatarDicebear != nil && strings.TrimSpace(parsed.AvatarDicebear.Style) != "" && strings.TrimSpace(parsed.AvatarDicebear.Seed) != "" {
		db = parsed.AvatarDicebear
	}
	return db, parsed.AvatarPreset
}

var domainDisplayOverrides = map[string]string{
	"calc1":                      "Calculus I",
	"calc2":                      "Calculus II",
	"calc3":                      "Calculus III",
	"linear_algebra":             "Linear Algebra",
	"probability_theory":         "Probability Theory",
	"real_analysis":              "Real Analysis",
	"complex_analysis":           "Complex Analysis",
	"complex_numbers":            "Complex Numbers",
	"abstract_algebra":           "Abstract Algebra",
	"differential_equations":     "Differential Equations",
	"differential_geometry":      "Differential Geometry",
	"algebraic_geometry":         "Algebraic Geometry",
	"discrete_math":              "Discrete Mathematics",
	"number_theory":              "Number Theory",
	"numerical_analysis":         "Numerical Analysis",
	"data_structures_algorithms": "Data Structures & Algorithms",
	"classical_mechanics":        "Classical Mechanics",
	"continuum_fluid_mechanics":  "Continuum & Fluid Mechanics",
	"actuarial_math":             "Actuarial Mathematics",
	"category_theory":            "Category Theory",
	"precalculus":                "Precalculus",
}

func formatDomainLabel(domain string) string {
	key := strings.ToLower(strings.TrimSpace(domain))
	if label, ok := domainDisplayOverrides[key]; ok {
		return label
	}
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

func clamp100(v float64) float64 {
	if v < 0 {
		return 0
	}
	if v > 100 {
		return 100
	}
	return v
}

func maxInt(a, b int) int {
	if a > b {
		return a
	}
	return b
}

var weekdayNames = [7]string{
	"Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
}

func computeStudyRhythm(weekdayCounts [7]int, hourCounts [24]int, totalAttempts int) *StudyRhythm {
	if totalAttempts < 5 {
		return nil
	}
	peakWD, peakWDCnt := 0, -1
	for i, c := range weekdayCounts {
		if c > peakWDCnt {
			peakWD = i
			peakWDCnt = c
		}
	}
	peakHour, peakHourCnt := 0, -1
	for h, c := range hourCounts {
		if c > peakHourCnt {
			peakHour = h
			peakHourCnt = c
		}
	}

	// Four 6-hour UTC buckets: Early Riser (05-10), Midday Grinder (11-16),
	// Evening Builder (17-22), Night Owl (23-04).
	early := sumHours(hourCounts, 5, 10)
	midday := sumHours(hourCounts, 11, 16)
	evening := sumHours(hourCounts, 17, 22)
	night := hourCounts[23] + sumHours(hourCounts, 0, 4)

	chronotype := "Midday Grinder"
	bestBucket := midday
	windowDesc := "11:00 to 16:59 UTC"
	if early > bestBucket {
		bestBucket = early
		chronotype = "Early Riser"
		windowDesc = "05:00 to 10:59 UTC"
	}
	if evening > bestBucket {
		bestBucket = evening
		chronotype = "Evening Builder"
		windowDesc = "17:00 to 22:59 UTC"
	}
	if night > bestBucket {
		bestBucket = night
		chronotype = "Night Owl"
		windowDesc = "23:00 to 04:59 UTC"
	}
	pct := int(math.Round(float64(bestBucket) * 100.0 / float64(totalAttempts)))
	return &StudyRhythm{
		PeakWeekday:         weekdayNames[peakWD],
		PeakWeekdayAttempts: peakWDCnt,
		WeekdayCounts:       weekdayCounts,
		PeakHourUTC:         peakHour,
		Chronotype:          chronotype,
		ChronotypeDetail:    fmt.Sprintf("%d%% of your practice happened between %s, with %ss as your biggest day.", pct, windowDesc, weekdayNames[peakWD]),
	}
}

func sumHours(hours [24]int, from, to int) int {
	total := 0
	for h := from; h <= to; h++ {
		total += hours[h]
	}
	return total
}

func buildPersonalHeadline(
	year int,
	h HeadlineStats,
	dom DomainSummary,
	proofs ProofSummary,
	fsrsSummary FSRSSummary,
	comp CompetitiveSummary,
	comeback *ComebackConcept,
	rhythm *StudyRhythm,
) string {
	if h.ActiveDays == 0 && h.TotalAttempts == 0 {
		return ""
	}
	dayWord := "days"
	if h.ActiveDays == 1 {
		dayWord = "day"
	}
	if h.LongestStreakDays >= 7 && proofs.ReasoningSolved >= 3 {
		return fmt.Sprintf("%d %s you showed up, with a %d-day run and %d proofs solved.", h.ActiveDays, dayWord, h.LongestStreakDays, proofs.ReasoningSolved)
	}
	if !comp.HiddenByPrivacy && comp.AnnualRank == 1 && h.ConceptsMastered > 0 {
		return fmt.Sprintf("Finished #1 in %d with %d concepts mastered across %d %s.", year, h.ConceptsMastered, h.ActiveDays, dayWord)
	}
	if comeback != nil && comeback.MissesBefore >= 3 {
		return fmt.Sprintf("%s took %d misses before it clicked. It became one of %d concepts you mastered in %d.", comeback.Label, comeback.MissesBefore, h.ConceptsMastered, year)
	}
	if fsrsSummary.LapsesRecovered >= 5 && h.ConceptsMastered > 0 {
		return fmt.Sprintf("%d %s, %d concepts mastered and %d forgotten ideas rescued under review.", h.ActiveDays, dayWord, h.ConceptsMastered, fsrsSummary.LapsesRecovered)
	}
	if h.ConceptsMastered > 0 && dom.TopDomainLabel != "" {
		return fmt.Sprintf("%d %s and %d concepts mastered, led by %s.", h.ActiveDays, dayWord, h.ConceptsMastered, dom.TopDomainLabel)
	}
	if rhythm != nil && h.TotalAttempts >= 10 {
		return fmt.Sprintf("%d attempts across %d %s, doing your sharpest work on %ss.", h.TotalAttempts, h.ActiveDays, dayWord, rhythm.PeakWeekday)
	}
	return fmt.Sprintf("%d problems worked through across %d active %s in %d.", h.TotalAttempts, h.ActiveDays, dayWord, year)
}
