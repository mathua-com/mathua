package server

import (
	"strings"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/exports"
)

func TestBuildAnkiExport(t *testing.T) {
	now := time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)
	report := &exports.StudyReport{
		GeneratedAt: now,
		Progress: []exports.ProgressRow{
			{ConceptID: "z.last", Status: "LEARNING", Attempts: 4, NextReviewDue: &now},
			{ConceptID: "a.first", Status: "MASTERED", Attempts: 2, MasteredAt: &now},
			{ConceptID: "m.unknown", Status: "NEW"},
		},
		Attempts: []exports.AttemptRow{
			{ConceptID: "a.first", Answer: "SECRET_ANSWER", Expected: "SECRET_EXPECTED", Explanation: "SECRET_LESSON"},
		},
	}
	concepts := map[string]engine.ConceptInfo{
		"a.first": {ID: "a.first", Label: "Add\tfractions\nnow", Domain: "calc.one", Subdomain: "fractions"},
		"z.last":  {ID: "z.last", Label: "<Limits>", Domain: "calculus", Subdomain: "limits"},
	}

	first := string(buildAnkiExport(report, concepts))
	second := string(buildAnkiExport(report, concepts))
	if first != second {
		t.Fatal("Anki export is not deterministic")
	}
	lines := strings.Split(strings.TrimSpace(first), "\n")
	if len(lines) != 3 {
		t.Fatalf("line count = %d in %q", len(lines), first)
	}
	if !strings.HasPrefix(lines[0], "Add fractions now\tMathua ID: a.first<br>Domain: calc.one / fractions<br>Mastery state: mastered\tmathua concept calc-one") {
		t.Fatalf("first row = %q", lines[0])
	}
	if !strings.HasPrefix(lines[1], "m.unknown\tMathua ID: m.unknown<br>Domain: other<br>Mastery state: new\tmathua concept other") {
		t.Fatalf("second row = %q", lines[1])
	}
	if !strings.HasPrefix(lines[2], "&lt;Limits&gt;\tMathua ID: z.last<br>Domain: calculus / limits<br>Mastery state: learning\tmathua concept calculus") {
		t.Fatalf("third row = %q", lines[2])
	}
	for _, secret := range []string{"SECRET_ANSWER", "SECRET_EXPECTED", "SECRET_LESSON", "2027-01-02", "Attempts"} {
		if strings.Contains(first, secret) {
			t.Fatalf("Anki export leaked %q: %q", secret, first)
		}
	}
	if len(buildAnkiExport(nil, concepts)) != 0 {
		t.Fatal("nil report should render no rows")
	}
}
