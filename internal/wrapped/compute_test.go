package wrapped

import (
	"testing"
	"time"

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
}
