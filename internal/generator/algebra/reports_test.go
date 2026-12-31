package algebra

import (
	"fmt"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/mathutil"
)

func TestExponentialEquationAnswerMatchesRightHandSide(t *testing.T) {
	gen := &eqExpGen{}
	for seed := int64(1); seed <= 200; seed++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, Seed: seed})
		base, err := strconv.Atoi(p.Facts["base"])
		if err != nil {
			t.Fatalf("seed %d: bad base: %v", seed, err)
		}
		rhs, err := strconv.Atoi(p.Facts["rhs"])
		if err != nil {
			t.Fatalf("seed %d: bad rhs: %v", seed, err)
		}
		exp, err := strconv.Atoi(p.Facts["p"])
		if err != nil {
			t.Fatalf("seed %d: bad p: %v", seed, err)
		}
		x, err := strconv.Atoi(p.Answer)
		if err != nil {
			t.Fatalf("seed %d: bad answer %q: %v", seed, p.Answer, err)
		}
		if got := mathutil.IntPow(base, x-exp); got != rhs {
			t.Fatalf("seed %d: %d^(%d-%d) = %d, want %d", seed, base, x, exp, got, rhs)
		}
		if !strings.Contains(p.Explanation, fmt.Sprintf("x = %d", x)) {
			t.Fatalf("seed %d: explanation does not state x = %d: %q", seed, x, p.Explanation)
		}
	}
}

func TestExponentialEquationFixedExample(t *testing.T) {
	p := eqExpProblem(3, 4, 3)
	if !strings.Contains(p.Question, "3^{x-3} = 2187") {
		t.Fatalf("unexpected question: %q", p.Question)
	}
	if p.Answer != "10" {
		t.Fatalf("answer = %q, want 10", p.Answer)
	}
	if !strings.Contains(p.Explanation, "x = 10") {
		t.Fatalf("explanation does not state x = 10: %q", p.Explanation)
	}
}

// Report 1581: a real compound inequality was served with a single integer
// answer and the endpoints were rounded to one decimal place.
func TestCompoundInequalityAsksForIntegerWithExactBounds(t *testing.T) {
	g := &compoundIneqGen{}
	for i := 0; i < 300; i++ {
		p := g.Generate(generator.GeneratorContext{})
		if !strings.Contains(p.Question, "integer") {
			t.Fatalf("question does not ask for an integer: %q", p.Question)
		}
		a, _ := strconv.Atoi(p.Facts["a"])
		b, _ := strconv.Atoi(p.Facts["b"])
		c, _ := strconv.Atoi(p.Facts["c"])
		d, _ := strconv.Atoi(p.Facts["d"])
		x, _ := strconv.Atoi(p.Answer)
		if !(a < b*x+c && b*x+c < d) {
			t.Fatalf("answer x=%d does not satisfy %d < %dx+%d < %d", x, a, b, c, d)
		}
		for _, other := range []int{x - 1, x + 1} {
			if a < b*other+c && b*other+c < d {
				t.Fatalf("x=%d is also an integer solution to %d < %dx+%d < %d", other, a, b, c, d)
			}
		}
		lo := fmt.Sprintf("%d/%d", a-c, b)
		hi := fmt.Sprintf("%d/%d", d-c, b)
		if p.Facts["lo"] != lo || p.Facts["hi"] != hi {
			t.Fatalf("bounds = %q and %q, want %q and %q", p.Facts["lo"], p.Facts["hi"], lo, hi)
		}
		loTex := fmt.Sprintf(`\frac{%d}{%d}`, a-c, b)
		hiTex := fmt.Sprintf(`\frac{%d}{%d}`, d-c, b)
		if !strings.Contains(p.Explanation, loTex) || !strings.Contains(p.Explanation, hiTex) {
			t.Fatalf("explanation does not use exact fractions %q and %q: %q", loTex, hiTex, p.Explanation)
		}
	}
}
