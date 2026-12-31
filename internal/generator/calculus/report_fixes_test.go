package calculus

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

func TestReducedFraction(t *testing.T) {
	cases := map[[2]int]string{
		{2, 6}: "1/3",
		{3, 7}: "3/7",
		{1, 5}: "1/5",
		{4, 8}: "1/2",
	}
	for in, want := range cases {
		if got := reducedFraction(in[0], in[1]); got != want {
			t.Errorf("reducedFraction(%d,%d) = %q, want %q", in[0], in[1], got, want)
		}
	}
}

func TestSequenceTermsAreReducedAndStartAtOne(t *testing.T) {
	g := &seqConceptGen{}
	re := regexp.MustCompile(`(\d+)/(\d+)`)
	seen := 0
	for i := 0; i < 200 && seen < 20; i++ {
		p := g.Generate(generator.GeneratorContext{Difficulty: 0.5})
		if !strings.Contains(p.Question, `a_{n} = n/(n+`) {
			continue
		}
		seen++
		if !strings.Contains(p.Question, "starting at \\(n=1\\)") {
			t.Fatalf("sequence prompt omits starting index: %q", p.Question)
		}
		for _, m := range re.FindAllStringSubmatch(p.Answer, -1) {
			n, _ := strconv.Atoi(m[1])
			d, _ := strconv.Atoi(m[2])
			if reducedFraction(n, d) != m[0] {
				t.Fatalf("answer contains unreduced fraction %q in %q", m[0], p.Answer)
			}
		}
	}
	if seen == 0 {
		t.Fatal("sequence case 0 did not generate in 200 draws")
	}
}

// Report 1579: the answer used k instead of q as the coefficient, so the
// derivative of the integral with moving limit x^q was off by a factor.
func TestIntegralVariableLimitsDifferentiatesMovingEndpoint(t *testing.T) {
	cases := []struct {
		name         string
		p, q, a      int
		flipped      bool
		wantAnswer   string
		wantQuestion string
		wantEndpoint string
	}{
		{"upper limit", 2, 9, 1, false, "9x^26", `\int_{1}^{x^{9}} t^{2}\,dt`, "moving upper limit"},
		{"lower limit", 2, 3, 1, true, "-3x^8", `\int_{x^{3}}^{1} t^{2}\,dt`, "moving lower limit"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			p := integralVariableLimitsProblem(tc.p, tc.q, tc.a, tc.flipped)
			if p.Answer != tc.wantAnswer {
				t.Fatalf("answer = %q, want %q", p.Answer, tc.wantAnswer)
			}
			if !strings.Contains(p.Question, tc.wantQuestion) {
				t.Fatalf("question %q does not contain %q", p.Question, tc.wantQuestion)
			}
			if !strings.Contains(p.Explanation, tc.wantEndpoint) {
				t.Fatalf("explanation %q does not mention %q", p.Explanation, tc.wantEndpoint)
			}
			if !strings.Contains(p.Explanation, tc.wantAnswer) {
				t.Fatalf("explanation %q does not end with %q", p.Explanation, tc.wantAnswer)
			}
		})
	}
}

func TestIntegralVariableLimitsGeneratedAnswerUsesQ(t *testing.T) {
	g := &integralVariableLimitsGen{}
	reIntegrand := regexp.MustCompile(`t\^\{(\d+)\}`)
	reMoving := regexp.MustCompile(`x\^\{(\d+)\}`)
	for i := 0; i < 100; i++ {
		p := g.Generate(generator.GeneratorContext{Difficulty: 0.6})
		mi := reIntegrand.FindStringSubmatch(p.Question)
		mx := reMoving.FindStringSubmatch(p.Question)
		if mi == nil || mx == nil {
			t.Fatalf("unexpected question: %q", p.Question)
		}
		integrandPower, _ := strconv.Atoi(mi[1])
		power, _ := strconv.Atoi(mx[1])
		exp := power*integrandPower + power - 1
		want := fmt.Sprintf("%dx^%d", power, exp)
		if strings.Contains(p.Question, `\int_{x^{`) {
			want = "-" + want
		}
		if p.Answer != want {
			t.Fatalf("question %q answered %q, want %q", p.Question, p.Answer, want)
		}
	}
}
