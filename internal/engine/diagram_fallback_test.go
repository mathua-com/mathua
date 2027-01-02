package engine

import (
	"os"
	"path/filepath"
	"testing"

	"github.com/chuma-beep/mathua/internal/lessons"
)

func TestDiagramForFallsBackToDedicatedLessonAsset(t *testing.T) {
	dir := t.TempDir()
	teachingDir := filepath.Join(dir, "teaching")
	if err := os.MkdirAll(teachingDir, 0o755); err != nil {
		t.Fatalf("mkdir teaching: %v", err)
	}
	if err := os.WriteFile(filepath.Join(teachingDir, "single.md"), []byte("# Single\n\n![Grid](/diagrams/geometry/coord-quadrants.svg)\n"), 0o644); err != nil {
		t.Fatalf("write single.md: %v", err)
	}
	if err := os.WriteFile(filepath.Join(teachingDir, "shared.md"), []byte("# Shared\n\n![Shared](/diagrams/geometry/coord-quadrants.svg)\n"), 0o644); err != nil {
		t.Fatalf("write shared.md: %v", err)
	}
	index := `[{"concept_id":"single","source":"teaching/single.md"},{"concept_id":"shared.a","source":"teaching/shared.md"},{"concept_id":"shared.b","source":"teaching/shared.md"}]`
	if err := os.WriteFile(filepath.Join(dir, "lessons.json"), []byte(index), 0o644); err != nil {
		t.Fatalf("write lessons.json: %v", err)
	}

	ll, err := lessons.Load(dir)
	if err != nil {
		t.Fatalf("load lessons: %v", err)
	}
	e := &Engine{ll: ll}

	if got := e.DiagramFor("single"); got != "/diagrams/geometry/coord-quadrants.svg" {
		t.Fatalf("DiagramFor(single) = %q, want /diagrams/geometry/coord-quadrants.svg", got)
	}
	if got := e.DiagramFor("shared.a"); got != "" {
		t.Fatalf("DiagramFor(shared.a) = %q, want empty string for multi-concept lesson", got)
	}
	if got := e.DiagramFor("arith.order_ops.full"); got != "/diagrams/arithmetic/order-full.svg" {
		t.Fatalf("DiagramFor(arith.order_ops.full) = %q, want curated mapping", got)
	}
}
