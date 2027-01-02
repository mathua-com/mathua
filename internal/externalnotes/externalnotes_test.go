package externalnotes

import (
	"archive/zip"
	"bytes"
	"errors"
	"io"
	"strings"
	"testing"
	"time"
)

func TestNoteFrontmatterAndRoundTrip(t *testing.T) {
	updated := time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)
	data, err := RenderNote(Note{
		Path:       "Concepts/frac.add.word.md",
		ResourceID: "frac.add.word",
		Kind:       KindConcept,
		Title:      "Add 'fractions'\nnow",
		Tags:       []string{"calculus", "concept", "concept"},
		UpdatedAt:  updated,
		Body:       "# Add fractions\n\nA note body.\n\n",
	})
	if err != nil {
		t.Fatalf("RenderNote: %v", err)
	}
	text := string(data)
	if strings.Count(text, "mathua_id:") != 1 {
		t.Fatalf("mathua_id count = %d in %q", strings.Count(text, "mathua_id:"), text)
	}
	if !strings.Contains(text, "mathua_id: 'concept:frac.add.word'\n") {
		t.Fatalf("missing stable resource key: %q", text)
	}
	if !strings.Contains(text, "tags: ['calculus', 'concept']\n") {
		t.Fatalf("tags not sorted and deduplicated: %q", text)
	}
	if !strings.Contains(text, "title: 'Add ''fractions'' now'\n") {
		t.Fatalf("title not escaped: %q", text)
	}
	if !strings.HasSuffix(text, "A note body.\n") {
		t.Fatalf("body not trimmed: %q", text)
	}
	fields, body, err := ParseFrontmatter(data)
	if err != nil {
		t.Fatalf("ParseFrontmatter: %v", err)
	}
	if fields["mathua_id"] != "concept:frac.add.word" || fields["mathua_kind"] != KindConcept || fields["title"] != "Add 'fractions' now" {
		t.Fatalf("fields = %#v", fields)
	}
	if fields["updated_at"] != "2027-01-02T03:04:05Z" {
		t.Fatalf("updated_at = %q", fields["updated_at"])
	}
	if !strings.Contains(body, "# Add fractions") {
		t.Fatalf("body = %q", body)
	}
}

func TestRenderNoteRequiresIdentityAndDefaultTitle(t *testing.T) {
	if _, err := RenderNote(Note{}); !errors.Is(err, ErrInvalidNote) {
		t.Fatalf("empty note error = %v", err)
	}
	data, err := RenderNote(Note{ResourceID: "course:calc1", Kind: KindCourse})
	if err != nil {
		t.Fatalf("RenderNote: %v", err)
	}
	if !strings.Contains(string(data), "title: 'course:calc1'\n") {
		t.Fatalf("default title missing: %q", data)
	}
}

func TestFileSegmentAndWikilink(t *testing.T) {
	cases := map[string]string{
		"Calculus / Limits": "calculus-limits",
		"../../etc/passwd":  "etc-passwd",
		"   ":               "note",
		"frac.add.word":     "frac.add.word",
	}
	for input, want := range cases {
		if got := FileSegment(input); got != want {
			t.Errorf("FileSegment(%q) = %q, want %q", input, got, want)
		}
	}
	if got := LinkTarget("/Concepts/frac.add.word.md"); got != "Concepts/frac.add.word" {
		t.Fatalf("LinkTarget = %q", got)
	}
	if got := Wikilink("Courses/calc1.md", "Calculus I"); got != "[[Courses/calc1|Calculus I]]" {
		t.Fatalf("Wikilink = %q", got)
	}
	if got := Wikilink("README.md", "README"); got != "[[README]]" {
		t.Fatalf("Wikilink alias = %q", got)
	}
}

func TestRenderLogseqNoteUsesPageProperties(t *testing.T) {
	if _, err := RenderLogseqNote(Note{}); !errors.Is(err, ErrInvalidNote) {
		t.Fatalf("empty logseq note error = %v", err)
	}
	data, err := RenderLogseqNote(Note{
		ResourceID: "frac.add.word",
		Kind:       KindConcept,
		Title:      "Add\nfractions",
		Tags:       []string{"concept", "calculus", "concept"},
		UpdatedAt:  time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC),
		Body:       "# Add fractions\n\nBody.\n",
	})
	if err != nil {
		t.Fatalf("RenderLogseqNote: %v", err)
	}
	text := string(data)
	if strings.HasPrefix(text, "---") {
		t.Fatalf("logseq note uses YAML frontmatter: %q", text)
	}
	for _, want := range []string{
		"mathua-id:: concept:frac.add.word\n",
		"mathua-kind:: concept\n",
		"mathua-title:: Add fractions\n",
		"tags:: calculus, concept\n",
		"mathua-updated-at:: 2027-01-02T03:04:05Z\n\n# Add fractions",
	} {
		if !strings.Contains(text, want) {
			t.Fatalf("missing %q in %q", want, text)
		}
	}
	zipBytes, err := BuildLogseqZip([]Note{{Path: "pages/a.md", ResourceID: "a", Kind: KindVault, Body: "body"}}, nil)
	if err != nil {
		t.Fatalf("BuildLogseqZip: %v", err)
	}
	zr, err := zip.NewReader(bytes.NewReader(zipBytes), int64(len(zipBytes)))
	if err != nil || len(zr.File) != 1 || zr.File[0].Name != "pages/a.md" {
		t.Fatalf("logseq zip = %#v, err = %v", zr, err)
	}
	entry, err := zr.File[0].Open()
	if err != nil {
		t.Fatalf("open logseq zip entry: %v", err)
	}
	defer entry.Close()
	content, err := io.ReadAll(entry)
	if err != nil {
		t.Fatalf("read logseq zip entry: %v", err)
	}
	if !strings.Contains(string(content), "mathua-id:: vault:a\n") || !strings.Contains(string(content), "\n\nbody\n") {
		t.Fatalf("logseq zip entry = %q", content)
	}
}

func TestBuildZipIsDeterministicAndRejectsUnsafePaths(t *testing.T) {
	notes := []Note{
		{Path: "B.md", ResourceID: "b", Kind: KindConcept, Body: "second"},
		{Path: "A.md", ResourceID: "a", Kind: KindConcept, Body: "first"},
	}
	extra := map[string][]byte{"mathua-vault.json": []byte("{}")}
	first, err := BuildZip(notes, extra)
	if err != nil {
		t.Fatalf("BuildZip: %v", err)
	}
	second, err := BuildZip([]Note{notes[1], notes[0]}, extra)
	if err != nil {
		t.Fatalf("BuildZip reversed: %v", err)
	}
	if !bytes.Equal(first, second) {
		t.Fatal("archive bytes changed with note order")
	}
	zr, err := zip.NewReader(bytes.NewReader(first), int64(len(first)))
	if err != nil {
		t.Fatalf("read zip: %v", err)
	}
	var names []string
	for _, f := range zr.File {
		names = append(names, f.Name)
	}
	if strings.Join(names, ",") != "A.md,B.md,mathua-vault.json" {
		t.Fatalf("zip names = %v", names)
	}
	for _, f := range zr.File {
		if !f.Modified.Equal(time.Date(1980, 1, 1, 0, 0, 0, 0, time.UTC)) {
			t.Fatalf("%s modified = %s", f.Name, f.Modified)
		}
	}

	if _, err := BuildZip([]Note{{Path: "../evil.md", ResourceID: "x", Kind: KindConcept}}, nil); !errors.Is(err, ErrInvalidPath) {
		t.Fatalf("traversal error = %v", err)
	}
	if _, err := BuildZip([]Note{
		{Path: "A.md", ResourceID: "a", Kind: KindConcept},
		{Path: "A.md", ResourceID: "b", Kind: KindConcept},
	}, nil); !errors.Is(err, ErrInvalidPath) {
		t.Fatalf("duplicate path error = %v", err)
	}
	if _, err := BuildZip(nil, map[string][]byte{"../evil.json": []byte("{}")}); !errors.Is(err, ErrInvalidPath) {
		t.Fatalf("extra traversal error = %v", err)
	}
}
