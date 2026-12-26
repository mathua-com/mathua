package wrapped

import (
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/concepts"
	"github.com/chuma-beep/mathua/internal/fsrs"
	"github.com/chuma-beep/mathua/internal/reasoning"
	"github.com/chuma-beep/mathua/internal/storage"
)

func TestCompetitionRank_StandardTies(t *testing.T) {
	desc := []int{500, 300, 300, 200, 100}
	cases := []struct {
		xp       int
		wantRank int
		wantTied int
	}{
		{500, 1, 1},
		{300, 2, 2},
		{200, 4, 1},
		{100, 5, 1},
		{0, 0, 0},
	}
	for _, tc := range cases {
		r, tied := CompetitionRank(desc, tc.xp)
		if r != tc.wantRank || tied != tc.wantTied {
			t.Errorf("CompetitionRank(%d) = (%d, %d), want (%d, %d)", tc.xp, r, tied, tc.wantRank, tc.wantTied)
		}
	}
}

func TestClassifyEligibility_ThreeTiers(t *testing.T) {
	if got := ClassifyEligibility(10, 3, 0); got != EligibilityFull {
		t.Fatalf("10 attempts, 3 days = %q, want full", got)
	}
	if got := ClassifyEligibility(15, 2, 0); got != EligibilityLight {
		t.Fatalf("15 attempts, 2 days = %q, want light", got)
	}
	if got := ClassifyEligibility(9, 5, 0); got != EligibilityLight {
		t.Fatalf("9 attempts, 5 days = %q, want light", got)
	}
	if got := ClassifyEligibility(0, 0, 1); got != EligibilityLight {
		t.Fatalf("0 attempts, 1 reasoning = %q, want light", got)
	}
	if got := ClassifyEligibility(0, 0, 0); got != EligibilityIneligible {
		t.Fatalf("0 activity = %q, want ineligible", got)
	}
}

func TestComputeLearnerPayload_FullAndPrivacyScrubbing(t *testing.T) {
	start, end := YearWindow(2026)
	now := time.Date(2026, 12, 25, 12, 0, 0, 0, time.UTC)

	cohort := ComputeCohortStats(2026, start, end, now, []storage.WrappedCohortRow{
		{StudentID: "s1", AnnualXP: 1000, Attempts: 50, ActiveDays: 10},
		{StudentID: "s2", AnnualXP: 500, Attempts: 20, ActiveDays: 5},
		{StudentID: "s3", AnnualXP: 500, Attempts: 20, ActiveDays: 5},
		{StudentID: "s4", AnnualXP: 100, Attempts: 10, ActiveDays: 3},
	})
	if cohort.RankedLearners != 4 {
		t.Fatalf("RankedLearners = %d, want 4", cohort.RankedLearners)
	}

	// Build 12 attempts across 4 consecutive UTC days in March 2026.
	attempts := make([]storage.AttemptEntry, 0, 13)
	for i := 0; i < 12; i++ {
		day := 10 + (i / 3)
		attempts = append(attempts, storage.AttemptEntry{
			ID:             int64(i + 1),
			ConceptID:      "algebra.linear.solve",
			Correct:        i >= 2, // 2 misses then 10 corrects
			ElapsedSeconds: 30,
			Timestamp:      time.Date(2026, 3, day, 14, i, 0, 0, time.UTC),
			Source:         "practice",
		})
	}
	// Synthetic scaffold_prereq attempt must be excluded from learner counts.
	attempts = append(attempts, storage.AttemptEntry{
		ID:             99,
		ConceptID:      "arithmetic.add",
		Correct:        false,
		ElapsedSeconds: 10,
		Timestamp:      time.Date(2026, 3, 15, 14, 0, 0, 0, time.UTC),
		Source:         "scaffold_prereq",
	})

	dueBefore := time.Date(2026, 4, 1, 0, 0, 0, 0, time.UTC)
	s1, s2 := 5.0, 12.0
	raw := &storage.WrappedRawActivity{
		Student: storage.Student{
			ID:          "s2",
			Name:        "Ada Lovelace",
			Username:    "ada",
			Settings:    `{"leaderboard_privacy":"named"}`,
			DailyXPGoal: 30,
		},
		Role:         storage.RoleStudent,
		IsRegistered: true,
		Attempts:     attempts,
		XPEvents: []storage.XPEvent{
			{Amount: 250, Reason: "study", CreatedAt: time.Date(2026, 3, 10, 14, 0, 0, 0, time.UTC)},
			{Amount: 255, Reason: "study", CreatedAt: time.Date(2026, 3, 11, 14, 0, 0, 0, time.UTC)},
			{Amount: -5, Reason: "accountability:repeated_guessing", CreatedAt: time.Date(2026, 3, 12, 14, 0, 0, 0, time.UTC)},
		},
		MasteredInWindow: []storage.WrappedMasteredConcept{
			{
				ConceptID:  "algebra.linear.solve",
				MasteredAt: time.Date(2026, 3, 13, 16, 0, 0, 0, time.UTC),
			},
		},
		TotalMasteredAllTime: 35,
		ReviewEvents: []storage.ReviewEvent{
			{
				ConceptID:       "algebra.linear.solve",
				Rating:          int(fsrs.Again),
				Correct:         false,
				ReviewedAt:      time.Date(2026, 4, 2, 10, 0, 0, 0, time.UTC),
				StabilityBefore: &s1,
				StabilityAfter:  &s1,
			},
			{
				ConceptID:       "algebra.linear.solve",
				Rating:          int(fsrs.Good),
				Correct:         true,
				ReviewedAt:      time.Date(2026, 4, 5, 10, 0, 0, 0, time.UTC),
				DueBefore:       &dueBefore,
				StabilityBefore: &s1,
				StabilityAfter:  &s2,
			},
		},
		ReasoningAttempts: []storage.ReasoningAttempt{
			{ExerciseID: "ex1", Kind: string(reasoning.KindFormalProof), ConceptID: "algebra.linear.solve", Score: 100, Correct: true},
		},
		LeagueWeeks: []storage.WrappedLeagueWeek{
			{Week: "2026-03-09", Tier: "silver", LeagueNo: 1, XP: 500, Rank: 2, Movement: "up", FromTier: "bronze"},
		},
	}

	payload, elig, annualXP, annualRank := ComputeLearnerPayload(2026, start, end, raw, nil, &cohort, now)
	if elig != EligibilityFull {
		t.Fatalf("eligibility = %q, want full", elig)
	}
	if annualXP != 500 {
		t.Fatalf("annualXP = %d, want 500", annualXP)
	}
	if annualRank != 2 || payload.Competitive.AnnualTiedCount != 2 {
		t.Fatalf("rank/tied = (%d, %d), want (2, 2)", annualRank, payload.Competitive.AnnualTiedCount)
	}
	if payload.Headline.TotalAttempts != 12 {
		t.Fatalf("TotalAttempts = %d, want 12 (excluding scaffold_prereq)", payload.Headline.TotalAttempts)
	}
	if payload.Headline.LongestStreakDays != 4 {
		t.Fatalf("LongestStreakDays = %d, want 4", payload.Headline.LongestStreakDays)
	}
	if payload.Mastery.Comeback == nil || payload.Mastery.Comeback.MissesBefore != 2 {
		t.Fatalf("expected comeback concept with 2 prior misses, got %+v", payload.Mastery.Comeback)
	}
	if payload.FSRS.LapsesRecovered != 1 || payload.FSRS.OverdueRescues != 1 {
		t.Fatalf("FSRS recovery = %+v, want 1 lapse recovered and 1 overdue rescue", payload.FSRS)
	}
	if payload.Proofs.FormalProofsSolved != 1 {
		t.Fatalf("FormalProofsSolved = %d, want 1", payload.Proofs.FormalProofsSolved)
	}

	// Hidden leaderboard privacy must strip competitive data from both payload and public share.
	raw.Student.Settings = `{"leaderboard_privacy":"hidden"}`
	hiddenPayload, _, _, hiddenRank := ComputeLearnerPayload(2026, start, end, raw, nil, &cohort, now)
	if !hiddenPayload.Competitive.HiddenByPrivacy || hiddenRank != 0 || hiddenPayload.Competitive.AnnualRank != 0 {
		t.Fatalf("hidden privacy failed to suppress competitive metrics: rank=%d comp=%+v", hiddenRank, hiddenPayload.Competitive)
	}
	pub := BuildPublicSharePayload(hiddenPayload, []string{"headline", "competitive", "domains"}, raw.Student.ID)
	if pub.Competitive != nil {
		t.Fatalf("public share leaked competitive metrics when privacy=hidden")
	}
	if !pub.Anonymous || pub.DisplayName == "Ada Lovelace" {
		t.Fatalf("public share did not anonymize hidden user: %+v", pub)
	}
}

func TestBuildPublicSharePayload_ScrubsFrontierWeakPrereqs(t *testing.T) {
	payload := Payload{
		Year:        2026,
		Eligibility: EligibilityFull,
		Identity: IdentitySummary{
			DisplayName:        "Ada Lovelace",
			Level:              "Level 12",
			LeaderboardPrivacy: "named",
		},
		Frontier: &FrontierRecommendation{
			Domain:              "real_analysis",
			DomainLabel:         "Real Analysis",
			Explanation:         "You built strong foundations in Calculus. Real Analysis is your next frontier.",
			Evidence:            "4 concept(s) in Real Analysis have all prerequisites satisfied (8 demonstrated prerequisite concepts).",
			MasteredPrereqCount: 8,
			SupportingDomains:   []string{"Calculus"},
			WeakPrereqNote:      "Tip: review Epsilon-Delta Limits soon to keep prerequisite recall strong (stability 2.5 days).",
			ReadyConcepts: []FrontierConcept{
				{
					ConceptID:    "ra.sequences",
					Label:        "Convergence of Sequences",
					Domain:       "real_analysis",
					PrereqLabels: []string{"Epsilon-Delta Limits", "Series Tests"},
				},
			},
		},
	}

	pub := BuildPublicSharePayload(payload, []string{"frontier"}, "stu-ada")
	if pub.Frontier == nil {
		t.Fatalf("expected frontier in public share when approved")
	}
	if pub.Frontier.WeakPrereqNote != "" {
		t.Fatalf("public share leaked WeakPrereqNote: %q", pub.Frontier.WeakPrereqNote)
	}
	if len(pub.Frontier.ReadyConcepts) != 1 {
		t.Fatalf("expected 1 ready concept, got %d", len(pub.Frontier.ReadyConcepts))
	}
	if len(pub.Frontier.ReadyConcepts[0].PrereqLabels) != 0 {
		t.Fatalf("public share leaked ReadyConcepts.PrereqLabels: %v", pub.Frontier.ReadyConcepts[0].PrereqLabels)
	}
	if pub.Frontier.DomainLabel != "Real Analysis" || pub.Frontier.ReadyConcepts[0].Label != "Convergence of Sequences" {
		t.Fatalf("expected celebratory frontier fields preserved, got %+v", pub.Frontier)
	}
	// Original learner payload must remain untouched for private viewing.
	if payload.Frontier.WeakPrereqNote == "" || len(payload.Frontier.ReadyConcepts[0].PrereqLabels) != 2 {
		t.Fatalf("BuildPublicSharePayload mutated input payload: %+v", payload.Frontier)
	}
}

func TestComputeLearnerPayload_GuestExcludedFromCohortPercentiles(t *testing.T) {
	start, end := YearWindow(2026)
	now := time.Date(2026, 12, 25, 12, 0, 0, 0, time.UTC)
	cohort := ComputeCohortStats(2026, start, end, now, []storage.WrappedCohortRow{
		{StudentID: "reg1", AnnualXP: 100, Attempts: 10, ActiveDays: 3},
	})
	raw := &storage.WrappedRawActivity{
		Student:      storage.Student{ID: "guest_abc", Name: "Guest"},
		Role:         storage.RoleStudent,
		IsRegistered: false,
		Attempts: []storage.AttemptEntry{
			{ID: 1, ConceptID: "arith.add", Correct: true, ElapsedSeconds: 15, Timestamp: time.Date(2026, 6, 1, 10, 0, 0, 0, time.UTC), Source: "practice"},
		},
		XPEvents: []storage.XPEvent{
			{Amount: 50, Reason: "study", CreatedAt: time.Date(2026, 6, 1, 10, 0, 0, 0, time.UTC)},
		},
	}
	payload, elig, _, rank := ComputeLearnerPayload(2026, start, end, raw, nil, &cohort, now)
	if !payload.IsGuest || elig != EligibilityLight {
		t.Fatalf("guest recap = (isGuest=%v, elig=%q), want (true, light)", payload.IsGuest, elig)
	}
	if rank != 0 || payload.Competitive.AnnualRank != 0 || payload.Competitive.CohortSize != 0 {
		t.Fatalf("guest should not receive cohort rank/percentile: rank=%d comp=%+v", rank, payload.Competitive)
	}
	if payload.Transformation != nil && payload.Transformation.Available {
		t.Fatalf("single-day sparse guest should not fabricate transformation baseline: %+v", payload.Transformation)
	}
	if payload.Archetype == nil || !payload.Archetype.IsLightFallback {
		t.Fatalf("expected honest light fallback archetype, got %+v", payload.Archetype)
	}
}

func TestComputeFrontier_ReachableOnlyAndRespectsFSRSStability(t *testing.T) {
	th := concepts.MasteryThreshold{Streak: 3, AvgTimeSeconds: 20}
	dag, err := concepts.Build([]concepts.Concept{
		{ID: "calc.limits", Label: "Limits", Domain: "calculus", GradingType: "numeric", MasteryThreshold: th},
		{ID: "calc.deriv", Label: "Derivatives", Domain: "calculus", Prerequisites: []string{"calc.limits"}, GradingType: "numeric", MasteryThreshold: th},
		{ID: "real_analysis.sequences", Label: "Cauchy Sequences", Domain: "real_analysis", Prerequisites: []string{"calc.deriv"}, GradingType: "numeric", MasteryThreshold: th},
		{ID: "topology.compactness", Label: "Compactness", Domain: "topology", Prerequisites: []string{"real_analysis.sequences"}, GradingType: "numeric", MasteryThreshold: th},
	})
	if err != nil {
		t.Fatalf("build dag: %v", err)
	}

	lowStab := 4.5
	raw := &storage.WrappedRawActivity{
		Student:      storage.Student{ID: "s1", Name: "Euler"},
		Role:         storage.RoleStudent,
		IsRegistered: true,
		AllConceptProgress: []storage.WrappedConceptProgress{
			{ConceptID: "calc.limits", Status: "MASTERED", MasteredAt: time.Date(2026, 2, 1, 0, 0, 0, 0, time.UTC)},
			{ConceptID: "calc.deriv", Status: "MASTERED", MasteredAt: time.Date(2026, 3, 1, 0, 0, 0, 0, time.UTC), FSRSStability: &lowStab},
		},
		MasteredInWindow: []storage.WrappedMasteredConcept{
			{ConceptID: "calc.limits", MasteredAt: time.Date(2026, 2, 1, 0, 0, 0, 0, time.UTC)},
			{ConceptID: "calc.deriv", MasteredAt: time.Date(2026, 3, 1, 0, 0, 0, 0, time.UTC), FSRSStability: &lowStab},
		},
		Attempts: []storage.AttemptEntry{
			{ID: 1, ConceptID: "calc.deriv", Correct: true, Timestamp: time.Date(2026, 3, 1, 10, 0, 0, 0, time.UTC), Source: "practice"},
		},
	}

	start, end := YearWindow(2026)
	payload, _, _, _ := ComputeLearnerPayload(2026, start, end, raw, dag, nil, end)
	if payload.Frontier == nil {
		t.Fatal("expected DAG frontier recommendation")
	}
	if payload.Frontier.Domain != "real_analysis" {
		t.Fatalf("frontier domain = %q, want real_analysis (topology is unreachable!)", payload.Frontier.Domain)
	}
	if len(payload.Frontier.ReadyConcepts) != 1 || payload.Frontier.ReadyConcepts[0].ConceptID != "real_analysis.sequences" {
		t.Fatalf("unexpected ready concepts: %+v", payload.Frontier.ReadyConcepts)
	}
	if payload.Frontier.WeakPrereqNote == "" {
		t.Fatalf("expected weak prereq stability note for calc.deriv (stability 4.5d)")
	}
}

func TestTransformationTimelineAchievementsAndSevenArchetypes(t *testing.T) {
	th := concepts.MasteryThreshold{Streak: 3, AvgTimeSeconds: 20}
	dag, err := concepts.Build([]concepts.Concept{
		{ID: "arith.add", Label: "Addition", Domain: "arithmetic", GradingType: "numeric", MasteryThreshold: th},
		{ID: "alg.linear", Label: "Linear Equations", Domain: "algebra", Prerequisites: []string{"arith.add"}, GradingType: "numeric", MasteryThreshold: th},
		{ID: "calc.limits", Label: "Limits", Domain: "calculus", Prerequisites: []string{"alg.linear"}, GradingType: "numeric", MasteryThreshold: th},
	})
	if err != nil {
		t.Fatalf("build dag: %v", err)
	}

	start, end := YearWindow(2026)
	// Build 14 attempts across Jan (5 attempts, 2/5=40%) and Mar (9 attempts, 8/9=88.9%) after a 35-day break.
	attempts := make([]storage.AttemptEntry, 0, 14)
	for i := 0; i < 5; i++ {
		attempts = append(attempts, storage.AttemptEntry{
			ID: int64(i + 1), ConceptID: "alg.linear", Correct: i < 2, ElapsedSeconds: 20,
			Timestamp: time.Date(2026, 1, 10+i, 10, 0, 0, 0, time.UTC), Source: "practice",
		})
	}
	for i := 0; i < 9; i++ {
		attempts = append(attempts, storage.AttemptEntry{
			ID: int64(10 + i), ConceptID: "calc.limits", Correct: i != 0, ElapsedSeconds: 25,
			Timestamp: time.Date(2026, 3, 1+(i/3), 10, i, 0, 0, time.UTC), Source: "practice",
		})
	}

	diffBefore := 7.2
	raw := &storage.WrappedRawActivity{
		Student:                  storage.Student{ID: "s_full", Name: "Emmy Noether", Settings: `{"leaderboard_privacy":"named"}`},
		Role:                     storage.RoleStudent,
		IsRegistered:             true,
		PreWindowAttempts:        8,
		PreWindowCorrect:         5,
		PreWindowMastered:        1,
		PreWindowMasteredDomains: []string{"arithmetic"},
		Attempts:                 attempts,
		XPEvents: []storage.XPEvent{
			{Amount: 100, Reason: "study", CreatedAt: time.Date(2026, 1, 12, 10, 0, 0, 0, time.UTC)},
			{Amount: 300, Reason: "study", CreatedAt: time.Date(2026, 3, 2, 10, 0, 0, 0, time.UTC)},
		},
		MasteredInWindow: []storage.WrappedMasteredConcept{
			{ConceptID: "alg.linear", MasteredAt: time.Date(2026, 1, 15, 10, 0, 0, 0, time.UTC)},
			{ConceptID: "calc.limits", MasteredAt: time.Date(2026, 3, 3, 10, 0, 0, 0, time.UTC)},
		},
		TotalMasteredAllTime: 3,
		ReviewEvents: []storage.ReviewEvent{
			{ConceptID: "alg.linear", Rating: int(fsrs.Again), Correct: false, ReviewedAt: time.Date(2026, 2, 1, 10, 0, 0, 0, time.UTC), DifficultyBefore: &diffBefore},
			{ConceptID: "alg.linear", Rating: int(fsrs.Good), Correct: true, ReviewedAt: time.Date(2026, 2, 5, 10, 0, 0, 0, time.UTC), DifficultyBefore: &diffBefore},
		},
		ReasoningAttempts: []storage.ReasoningAttempt{
			{ExerciseID: "p1", Kind: string(reasoning.KindFormalProof), ConceptID: "calc.limits", Score: 95, Correct: true, CreatedAt: time.Date(2026, 3, 4, 12, 0, 0, 0, time.UTC)},
			{ExerciseID: "p2", Kind: string(reasoning.KindFormalProof), ConceptID: "calc.limits", Score: 98, Correct: true, CreatedAt: time.Date(2026, 3, 5, 12, 0, 0, 0, time.UTC)},
			{ExerciseID: "p3", Kind: string(reasoning.KindProofOrder), ConceptID: "calc.limits", Score: 90, Correct: true, CreatedAt: time.Date(2026, 3, 6, 12, 0, 0, 0, time.UTC)},
			{ExerciseID: "p4", Kind: string(reasoning.KindAssumption), ConceptID: "calc.limits", Score: 92, Correct: true, CreatedAt: time.Date(2026, 3, 7, 12, 0, 0, 0, time.UTC)},
		},
		LeaderboardSnapshots: []storage.LeaderboardSnapshotRow{
			{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-20", Rank: 8, XP: 400},
			{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-21", Rank: 1, XP: 450},
			{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-22", Rank: 1, XP: 480},
			{BoardKind: "all_time", PeriodKey: "all_time", SnapshotDate: "2026-12-24", Rank: 1, XP: 500},
		},
	}

	payload, elig, _, _ := ComputeLearnerPayload(2026, start, end, raw, dag, nil, end)
	if elig != EligibilityFull {
		t.Fatalf("elig = %q, want full", elig)
	}
	if payload.Transformation == nil || !payload.Transformation.Available || payload.Transformation.BaselineKind != "start_of_year" {
		t.Fatalf("expected start_of_year transformation, got %+v", payload.Transformation)
	}
	if payload.Transformation.MasteredStart != 1 || payload.Transformation.MasteredEnd != 3 {
		t.Fatalf("transformation mastery start/end = (%d,%d), want (1,3)", payload.Transformation.MasteredStart, payload.Transformation.MasteredEnd)
	}
	if payload.Achievements == nil {
		t.Fatal("expected achievements summary")
	}
	if payload.Achievements.HardestConceptMastered == nil || payload.Achievements.HardestConceptMastered.Value != "Limits" {
		t.Fatalf("hardest concept = %+v, want Limits", payload.Achievements.HardestConceptMastered)
	}
	if payload.Achievements.MostAdvancedDomain == nil || payload.Achievements.MostAdvancedDomain.Domain != "calculus" {
		t.Fatalf("most advanced domain = %+v, want calculus", payload.Achievements.MostAdvancedDomain)
	}
	if payload.Achievements.GreatestAccuracyGain == nil {
		t.Fatal("expected GreatestAccuracyGain achievement")
	}
	if payload.Achievements.ReturnAfterBreak == nil {
		t.Fatal("expected ReturnAfterBreak achievement after >7d gap")
	}
	if payload.Achievements.HardestFSRSRecovery == nil || payload.Achievements.FirstProofCompleted == nil || payload.Achievements.FirstNewDomainMastery == nil {
		t.Fatalf("missing expected achievements: %+v", payload.Achievements)
	}
	if payload.Archetype == nil || payload.Archetype.ID != "proof_builder" || payload.Archetype.Title != "The Proof Builder" {
		t.Fatalf("expected The Proof Builder archetype, got %+v", payload.Archetype)
	}
	if len(payload.Archetype.SupportingMetrics) != 7 {
		t.Fatalf("expected 7 archetype dimension scores persisted, got %+v", payload.Archetype.SupportingMetrics)
	}
	// Cumulative vs consecutive rank-1 days: Dec 21, 22, 24 => 3 cumulative, 2 consecutive!
	if payload.Competitive.DaysAtRank1 != 3 || payload.Competitive.ConsecutiveDaysAtRank1 != 2 {
		t.Fatalf("rank1 days = (cum=%d, consec=%d), want (3, 2)", payload.Competitive.DaysAtRank1, payload.Competitive.ConsecutiveDaysAtRank1)
	}
	if len(payload.Competitive.LeadershipTimeline) == 0 {
		t.Fatal("expected non-empty leadership timeline")
	}
}

func TestParsePayload_BackwardCompatibleWithV1(t *testing.T) {
	v1JSON := `{"year":2026,"calculation_version":1,"eligibility":"full","identity":{"display_name":"Gauss","level":"Master","leaderboard_privacy":"named"},"headline":{"net_xp":1200,"total_attempts":50},"available_chapters":["headline","archetype"]}`
	p, err := ParsePayload(v1JSON)
	if err != nil {
		t.Fatalf("ParsePayload v1 failed: %v", err)
	}
	if p.CalculationVersion != 1 || p.Headline.NetXP != 1200 || p.Frontier != nil || p.Transformation != nil {
		t.Fatalf("unexpected v1 decode: %+v", p)
	}
}
