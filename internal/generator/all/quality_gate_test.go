package all

import (
	"errors"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/quality"
)

// TestQualityGateBlocksKnownDefects verifies the fail-closed gate on real
// generators: the repaired Wishart items are servable, while a generator that
// merely restates its premise never reaches an active assessment.
func TestQualityGateBlocksKnownDefects(t *testing.T) {
	reg := Registry()
	for kp := 1; kp <= 3; kp++ {
		p, err := reg.GenerateContext("prob.mv.wishart", generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
		if err != nil {
			t.Fatalf("repaired Wishart KP%d should generate: %v", kp, err)
		}
		if strings.TrimSpace(p.Question) == "" || strings.TrimSpace(p.Answer) == "" {
			t.Fatalf("Wishart KP%d produced an empty item", kp)
		}
	}
	if _, err := reg.Get("abstract.structures.chain_homotopy"); err != nil {
		t.Fatalf("dijkstra generator should be registered: %v", err)
	}
	_, err := reg.GenerateContext("abstract.structures.chain_homotopy", generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 1})
	var qerr *generator.QualityError
	if !errors.As(err, &qerr) {
		t.Fatalf("tautological dijkstra item must be quarantined, got %v", err)
	}
	if qerr.Result.Disposition != quality.DispositionReject {
		t.Fatalf("expected reject disposition, got %s", qerr.Result.Disposition)
	}
}
