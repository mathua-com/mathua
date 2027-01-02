package engine

import (
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/mastery"
	"github.com/chuma-beep/mathua/internal/storage"
)

func TestInitialMasterySetsMultiDayFSRSStabilityAndDueDate(t *testing.T) {
	e := testEngine(t)
	st, err := e.CreateStudent("initial_mastery_spacing")
	if err != nil {
		t.Fatalf("create student: %v", err)
	}
	if err := e.masterThroughStudy(st.ID, "a", "4", 3); err != nil {
		t.Fatalf("master concept a: %v", err)
	}

	p, err := e.repo.GetProgress(st.ID, "a")
	if err != nil || p == nil {
		t.Fatalf("get progress: %v", err)
	}
	if p.Status != string(mastery.StatusMastered) {
		t.Fatalf("status = %q, want MASTERED", p.Status)
	}
	if p.FSRSStability == nil || *p.FSRSStability < 3.0 || *p.FSRSStability > 7.0 {
		t.Fatalf("initial mastery FSRSStability = %v, want in [3.0, 7.0]", p.FSRSStability)
	}
	if p.NextReviewDue == nil || p.MasteredAt == nil {
		t.Fatalf("missing timestamps: next_review=%v mastered_at=%v", p.NextReviewDue, p.MasteredAt)
	}
	daysUntilDue := p.NextReviewDue.Sub(*p.MasteredAt).Hours() / 24.0
	if daysUntilDue < 2.9 {
		t.Fatalf("initial mastery next review due in %.2f days, want >= 3 days", daysUntilDue)
	}
}

func TestPropagateWeaknessSkipsFreshlyMasteredPrerequisite(t *testing.T) {
	e := testEngine(t)
	st, err := e.CreateStudent("fresh_mastery_no_bounce")
	if err != nil {
		t.Fatalf("create student: %v", err)
	}
	now := time.Now().UTC()
	nextDue := now.AddDate(0, 0, 5)
	if err := e.repo.UpsertProgress(&storage.ConceptProgress{
		StudentID:     st.ID,
		ConceptID:     "a",
		Status:        string(mastery.StatusMastered),
		Streak:        3,
		WeaknessScore: 0.0,
		MasteredAt:    &now,
		LastReviewed:  &now,
		NextReviewDue: &nextDue,
	}); err != nil {
		t.Fatalf("upsert prereq: %v", err)
	}
	if err := e.repo.UpsertProgress(&storage.ConceptProgress{
		StudentID:     st.ID,
		ConceptID:     "b",
		Status:        string(mastery.StatusPracticing),
		Streak:        0,
		WeaknessScore: 0.8,
		LastAttempted: &now,
	}); err != nil {
		t.Fatalf("upsert dependent: %v", err)
	}

	e.PropagateWeakness(st.ID)

	pA, err := e.repo.GetProgress(st.ID, "a")
	if err != nil {
		t.Fatalf("get prereq progress: %v", err)
	}
	if pA.WeaknessScore != 0.0 {
		t.Fatalf("freshly mastered prerequisite weakness = %v, want 0.0", pA.WeaknessScore)
	}
}
