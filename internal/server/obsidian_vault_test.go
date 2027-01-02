package server

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"io"
	"strings"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/exports"
	"github.com/chuma-beep/mathua/internal/externalnotes"
	"github.com/chuma-beep/mathua/internal/planning"
)

func TestBuildObsidianVault(t *testing.T) {
	generated := time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)
	nextReview := time.Date(2027, 1, 9, 0, 0, 0, 0, time.UTC)
	masteredAt := time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC)
	report := &exports.StudyReport{
		GeneratedAt: generated,
		Learner: exports.StudyLearner{
			Name:           "Ada Learner",
			Username:       "ada",
			XPTotal:        120,
			DailyXPGoal:    30,
			DiagnosticDone: true,
		},
		Courses: []exports.TranscriptRow{
			{Course: "Calculus I", Status: "in_progress", Mastered: 1, Total: 2, Pct: 50, DaysRemaining: 4},
		},
		Progress: []exports.ProgressRow{
			{
				ConceptID:     "frac.add.word",
				Status:        "MASTERED",
				Attempts:      3,
				NextReviewDue: &nextReview,
				MasteredAt:    &masteredAt,
			},
			{ConceptID: "unknown.concept", Status: "LEARNING", Attempts: 1},
		},
		MasteredCount: 1,
		Attempts: []exports.AttemptRow{
			{ConceptID: "frac.add.word", Answer: "SECRET_ANSWER", Expected: "SECRET_EXPECTED", Question: "SECRET_QUESTION", Explanation: "SECRET_LESSON"},
		},
	}
	courses := []engine.CourseStatus{
		{
			Course: &planning.Course{ID: "calc1", Name: "Calculus I", Description: "Limits and derivatives."},
			Progress: &planning.CourseProgress{
				Total: 2, Mastered: 1, Pct: 50, DaysRemaining: 4, Remaining: []string{"derivative"},
			},
		},
		{
			Course: &planning.Course{ID: "algebra", Name: "Algebra"},
		},
	}
	concepts := map[string]engine.ConceptInfo{
		"frac.add.word": {ID: "frac.add.word", Label: "Add fractions", Domain: "calculus", Subdomain: "fractions"},
	}

	first, err := buildObsidianVault(report, courses, concepts)
	if err != nil {
		t.Fatalf("buildObsidianVault: %v", err)
	}
	second, err := buildObsidianVault(report, courses, concepts)
	if err != nil {
		t.Fatalf("buildObsidianVault second: %v", err)
	}
	if !bytes.Equal(first, second) {
		t.Fatal("vault bytes are not deterministic")
	}

	files := readZipFiles(t, first)
	expected := []string{
		"Concepts/calculus/frac.add.word.md",
		"Concepts/other/unknown.concept.md",
		"Courses/algebra.md",
		"Courses/calc1.md",
		"Progress/Study-report.md",
		"README.md",
		"mathua-vault.json",
	}
	if got := vaultSortedKeys(files); strings.Join(got, ",") != strings.Join(expected, ",") {
		t.Fatalf("files = %v, want %v", got, expected)
	}

	for name, content := range files {
		for _, secret := range []string{"SECRET_ANSWER", "SECRET_EXPECTED", "SECRET_QUESTION", "SECRET_LESSON"} {
			if strings.Contains(string(content), secret) {
				t.Fatalf("%s leaked %s", name, secret)
			}
		}
	}
	readme := string(files["README.md"])
	if !strings.Contains(readme, "[[Progress/Study-report|Study report]]") {
		t.Fatalf("README missing study report wikilink: %s", readme)
	}
	if !strings.Contains(readme, "[[Courses/calc1|Calculus I]]") {
		t.Fatalf("README missing course wikilink: %s", readme)
	}
	if !strings.Contains(readme, "not a review queue") {
		t.Fatalf("README does not explain the informational review dates: %s", readme)
	}
	concept := string(files["Concepts/calculus/frac.add.word.md"])
	if !strings.Contains(concept, "Next review (informational): 2027-01-09") {
		t.Fatalf("concept review date missing: %s", concept)
	}
	if strings.Contains(strings.ToLower(concept), "overdue") || strings.Contains(strings.ToLower(concept), "due today") {
		t.Fatalf("concept uses backlog language: %s", concept)
	}
	if !strings.Contains(concept, "https://mathua.com/learn?concept=frac.add.word") {
		t.Fatalf("concept link missing: %s", concept)
	}
	fields, _, err := externalnotes.ParseFrontmatter(files["Concepts/calculus/frac.add.word.md"])
	if err != nil {
		t.Fatalf("ParseFrontmatter: %v", err)
	}
	if fields["mathua_id"] != "concept:frac.add.word" || fields["mathua_kind"] != externalnotes.KindConcept {
		t.Fatalf("concept frontmatter = %#v", fields)
	}

	var manifest obsidianVaultManifest
	if err := json.Unmarshal(files["mathua-vault.json"], &manifest); err != nil {
		t.Fatalf("manifest JSON: %v", err)
	}
	if manifest.ExportVersion != externalnotes.ExportVersion || manifest.GeneratedAt != generated.Format(time.RFC3339) {
		t.Fatalf("manifest header = %#v", manifest)
	}
	if len(manifest.Resources) != len(expected)-1 {
		t.Fatalf("manifest resources = %d, want %d", len(manifest.Resources), len(expected)-1)
	}
}

func TestBuildMarkdownVaultUsesRelativeLinks(t *testing.T) {
	generated := time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)
	report := &exports.StudyReport{
		GeneratedAt: generated,
		Learner:     exports.StudyLearner{Name: "Ada Learner", Username: "ada", XPTotal: 10},
		Courses:     []exports.TranscriptRow{{Course: "Calculus I", Status: "in_progress", Mastered: 1, Total: 2, Pct: 50}},
	}
	courses := []engine.CourseStatus{{
		Course:   &planning.Course{ID: "calc1", Name: "Calculus I"},
		Progress: &planning.CourseProgress{Total: 2, Mastered: 1, Pct: 50, DaysRemaining: 4},
	}}
	data, err := buildMarkdownVault(report, courses, nil)
	if err != nil {
		t.Fatalf("buildMarkdownVault: %v", err)
	}
	files := readZipFiles(t, data)
	readme := string(files["README.md"])
	if !strings.Contains(readme, "[Study report](Progress/Study-report.md)") {
		t.Fatalf("README missing relative study report link: %s", readme)
	}
	if !strings.Contains(readme, "[Calculus I](Courses/calc1.md)") {
		t.Fatalf("README missing relative course link: %s", readme)
	}
	if strings.Contains(readme, "[[") {
		t.Fatalf("plain Markdown README uses a wikilink: %s", readme)
	}
	course := string(files["Courses/calc1.md"])
	if !strings.Contains(course, "[Study report](../Progress/Study-report.md)") {
		t.Fatalf("course note missing relative link: %s", course)
	}
	if strings.Contains(course, "[[") {
		t.Fatalf("plain Markdown course note uses a wikilink: %s", course)
	}
}

func TestBuildLogseqVault(t *testing.T) {
	generated := time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)
	report := &exports.StudyReport{
		GeneratedAt: generated,
		Learner:     exports.StudyLearner{Name: "Ada Learner", Username: "ada", XPTotal: 20, DailyXPGoal: 10},
		Courses:     []exports.TranscriptRow{{Course: "Calculus I", Status: "in_progress", Mastered: 1, Total: 2, Pct: 50}},
		Progress: []exports.ProgressRow{
			{ConceptID: "frac.add.word", Status: "MASTERED", Attempts: 3},
			{ConceptID: "unknown.concept", Status: "LEARNING", Attempts: 1},
		},
		Attempts: []exports.AttemptRow{{Answer: "SECRET_ANSWER", Expected: "SECRET_EXPECTED", Explanation: "SECRET_LESSON"}},
	}
	courses := []engine.CourseStatus{{
		Course:   &planning.Course{ID: "calc1", Name: "Calculus I"},
		Progress: &planning.CourseProgress{Total: 2, Mastered: 1, Pct: 50, DaysRemaining: 4},
	}}
	concepts := map[string]engine.ConceptInfo{
		"frac.add.word": {ID: "frac.add.word", Label: "Add fractions", Domain: "calculus", Subdomain: "fractions"},
	}

	first, err := buildLogseqVault(report, courses, concepts)
	if err != nil {
		t.Fatalf("buildLogseqVault: %v", err)
	}
	second, err := buildLogseqVault(report, courses, concepts)
	if err != nil {
		t.Fatalf("buildLogseqVault second: %v", err)
	}
	if !bytes.Equal(first, second) {
		t.Fatal("Logseq vault bytes are not deterministic")
	}
	files := readZipFiles(t, first)
	expected := []string{
		"logseq/config.edn",
		"mathua-vault.json",
		"pages/Mathua.md",
		"pages/Mathua___Concepts___frac%2Eadd%2Eword.md",
		"pages/Mathua___Concepts___unknown%2Econcept.md",
		"pages/Mathua___Courses___calc1.md",
		"pages/Mathua___Study report.md",
	}
	if got := vaultSortedKeys(files); strings.Join(got, ",") != strings.Join(expected, ",") {
		t.Fatalf("files = %v, want %v", got, expected)
	}
	config := string(files["logseq/config.edn"])
	if !strings.Contains(config, `:preferred-format "Markdown"`) || !strings.Contains(config, ":file/name-format :triple-lowbar") {
		t.Fatalf("Logseq config = %q", config)
	}
	for name, content := range files {
		for _, secret := range []string{"SECRET_ANSWER", "SECRET_EXPECTED", "SECRET_LESSON"} {
			if strings.Contains(string(content), secret) {
				t.Fatalf("%s leaked %s", name, secret)
			}
		}
		if strings.HasPrefix(string(content), "---\n") {
			t.Fatalf("%s uses YAML frontmatter", name)
		}
	}
	readme := string(files["pages/Mathua.md"])
	if !strings.Contains(readme, "[Study report]([[Mathua/Study report]])") {
		t.Fatalf("README missing Logseq study report link: %s", readme)
	}
	if !strings.Contains(readme, "[Calculus I]([[Mathua/Courses/calc1]])") {
		t.Fatalf("README missing Logseq course link: %s", readme)
	}
	if !strings.Contains(readme, "mathua-id:: vault:readme") {
		t.Fatalf("README missing Logseq page property: %s", readme)
	}
	course := string(files["pages/Mathua___Courses___calc1.md"])
	if !strings.Contains(course, "[Study report]([[Mathua/Study report]])") {
		t.Fatalf("course note missing Logseq study report link: %s", course)
	}
	concept := string(files["pages/Mathua___Concepts___frac%2Eadd%2Eword.md"])
	if !strings.Contains(concept, "mathua-id:: concept:frac.add.word") ||
		!strings.Contains(concept, "mathua-kind:: concept") ||
		!strings.Contains(concept, "tags:: calculus, concept") {
		t.Fatalf("concept page properties missing: %s", concept)
	}
}

func TestBuildObsidianVaultRequiresReport(t *testing.T) {
	if _, err := buildObsidianVault(nil, nil, nil); err == nil {
		t.Fatal("nil report accepted")
	}
}

func readZipFiles(t *testing.T, data []byte) map[string][]byte {
	t.Helper()
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		t.Fatalf("read zip: %v", err)
	}
	files := make(map[string][]byte, len(zr.File))
	for _, f := range zr.File {
		rc, err := f.Open()
		if err != nil {
			t.Fatalf("open %s: %v", f.Name, err)
		}
		body, readErr := io.ReadAll(rc)
		closeErr := rc.Close()
		if readErr != nil {
			t.Fatalf("read %s: %v", f.Name, readErr)
		}
		if closeErr != nil {
			t.Fatalf("close %s: %v", f.Name, closeErr)
		}
		files[f.Name] = body
	}
	return files
}

func vaultSortedKeys(values map[string][]byte) []string {
	out := make([]string, 0, len(values))
	for key := range values {
		out = append(out, key)
	}
	vaultSortStrings(out)
	return out
}

func vaultSortStrings(values []string) {
	for i := 1; i < len(values); i++ {
		for j := i; j > 0 && values[j] < values[j-1]; j-- {
			values[j], values[j-1] = values[j-1], values[j]
		}
	}
}
