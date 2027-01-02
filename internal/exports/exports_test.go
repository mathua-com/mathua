package exports

import (
	"strings"
	"testing"
	"time"
)

func TestKindFormatAndPublicProjection(t *testing.T) {
	if _, _, err := ValidateKindFormat("", ""); err == nil {
		t.Fatal("empty kind accepted")
	}
	kind, format, err := ValidateKindFormat(KindStudyReport, "")
	if err != nil || kind != KindStudyReport || format != FormatJSON {
		t.Fatalf("defaults = %q %q %v", kind, format, err)
	}
	kind, format, err = ValidateKindFormat(KindTranscriptCSV, "")
	if err != nil || kind != KindTranscriptCSV || format != FormatCSV {
		t.Fatalf("transcript defaults = %q %q %v", kind, format, err)
	}
	kind, format, err = ValidateKindFormat(KindObsidianVault, "")
	if err != nil || kind != KindObsidianVault || format != FormatZIP {
		t.Fatalf("obsidian defaults = %q %q %v", kind, format, err)
	}
	if _, _, err := ValidateKindFormat(KindObsidianVault, FormatJSON); err == nil {
		t.Fatal("obsidian JSON format accepted")
	}
	if got := DefaultFilename(KindObsidianVault); got != "mathua-obsidian-vault.zip" {
		t.Fatalf("obsidian filename = %q", got)
	}
	if got := ContentType(KindObsidianVault); got != "application/zip" {
		t.Fatalf("obsidian content type = %q", got)
	}
	kind, format, err = ValidateKindFormat(KindMarkdownVault, "")
	if err != nil || kind != KindMarkdownVault || format != FormatZIP {
		t.Fatalf("markdown defaults = %q %q %v", kind, format, err)
	}
	if _, _, err := ValidateKindFormat(KindMarkdownVault, FormatJSON); err == nil {
		t.Fatal("markdown JSON format accepted")
	}
	if got := DefaultFilename(KindMarkdownVault); got != "mathua-markdown-vault.zip" {
		t.Fatalf("markdown filename = %q", got)
	}
	if got := ContentType(KindMarkdownVault); got != "application/zip" {
		t.Fatalf("markdown content type = %q", got)
	}
	kind, format, err = ValidateKindFormat(KindLogseqVault, "")
	if err != nil || kind != KindLogseqVault || format != FormatZIP {
		t.Fatalf("logseq defaults = %q %q %v", kind, format, err)
	}
	if _, _, err := ValidateKindFormat(KindLogseqVault, FormatJSON); err == nil {
		t.Fatal("logseq JSON format accepted")
	}
	if got := DefaultFilename(KindLogseqVault); got != "mathua-logseq-vault.zip" {
		t.Fatalf("logseq filename = %q", got)
	}
	if got := ContentType(KindLogseqVault); got != "application/zip" {
		t.Fatalf("logseq content type = %q", got)
	}
	kind, format, err = ValidateKindFormat(KindAnkiTSV, "")
	if err != nil || kind != KindAnkiTSV || format != FormatTSV {
		t.Fatalf("anki defaults = %q %q %v", kind, format, err)
	}
	if _, _, err := ValidateKindFormat(KindAnkiTSV, FormatJSON); err == nil {
		t.Fatal("anki JSON format accepted")
	}
	if got := DefaultFilename(KindAnkiTSV); got != "mathua-anki.tsv" {
		t.Fatalf("anki filename = %q", got)
	}
	if got := ContentType(KindAnkiTSV); got != "text/tab-separated-values; charset=utf-8" {
		t.Fatalf("anki content type = %q", got)
	}
	if _, _, err := ValidateKindFormat("bogus", ""); err == nil {
		t.Fatal("bogus kind accepted")
	}
	exp := Export{
		ID: "exp_1", StudentID: "secret-owner", Kind: KindStudyReport, Format: FormatJSON,
		Status: StatusReady, Filename: "mathua-study-report.json", ContentType: "application/json",
		Payload: []byte(`{"secret":"private model history"}`), CreatedAt: time.Now().UTC(),
	}
	pub := Public(&exp)
	if pub.ID != exp.ID || pub.Status != StatusReady {
		t.Fatalf("public projection = %+v", pub)
	}
	if strings.Contains(pub.Filename, "secret") {
		t.Fatalf("unexpected filename: %+v", pub)
	}
	rows := []TranscriptRow{{Course: "Calculus", Status: "in_progress", Grade: "B", Mastered: 2, Total: 4, Pct: 0.5}}
	csv := string(RenderTranscriptCSV(rows))
	if !strings.Contains(csv, "course,grade,total,mastered,pct,days_remaining,status") || !strings.Contains(csv, "Calculus,B,4,2,50,0,in_progress") {
		t.Fatalf("csv = %q", csv)
	}
	if !Expired(&Export{Status: StatusReady, ExpiresAt: time.Now().Add(-time.Minute)}, time.Now()) {
		t.Fatal("expired export not detected")
	}
	anki := string(RenderAnkiTSV([]AnkiRow{{Front: "Add\tfractions\nnow", Back: "Line one\r\nLine two", Tags: "mathua concept calculus"}}))
	if strings.TrimSpace(anki) != "Add fractions now\tLine one Line two\tmathua concept calculus" {
		t.Fatalf("anki tsv = %q", anki)
	}
}
