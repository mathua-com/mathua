package probability

import (
	"math/rand"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/grader"
)

func TestMarkovChainExactAnswerRejectsOffByFourHundredths(t *testing.T) {
	reg := generator.NewRegistry()
	Register(reg)
	g, err := reg.Get("prob.process.markov_chain")
	if err != nil {
		t.Fatalf("prob.process.markov_chain not registered: %v", err)
	}

	// Find a seed that yields exact 0.5 (e.g. P00 = P01 = P11 = 0.5).
	r := grader.NewRouter()
	tested := false
	for seed := int64(1); seed <= 500; seed++ {
		rand.Seed(seed)
		p := g.Generate(generator.GeneratorContext{Seed: seed, Difficulty: 0.1})
		if p.Answer != "0.5000" {
			continue
		}
		tested = true
		if !r.Grade(grader.GradingNumeric, p.Answer, "0.5").Correct {
			t.Fatalf("seed %d: expected 0.5 to pass for answer %q", seed, p.Answer)
		}
		if !r.Grade(grader.GradingNumeric, p.Answer, "1/2").Correct {
			t.Fatalf("seed %d: expected 1/2 to pass for answer %q", seed, p.Answer)
		}
		if r.Grade(grader.GradingNumeric, p.Answer, "0.54").Correct {
			t.Fatalf("seed %d: 0.54 must NOT pass for exact answer %q", seed, p.Answer)
		}
		if r.Grade(grader.GradingNumeric, p.Answer, "0.56").Correct {
			t.Fatalf("seed %d: 0.56 must NOT pass for exact answer %q", seed, p.Answer)
		}
		break
	}
	if !tested {
		t.Fatal("did not encounter an exact 0.5 Markov problem in 500 seeds")
	}
}
