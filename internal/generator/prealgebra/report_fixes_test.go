package prealgebra

import (
	"fmt"
	"math/rand"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

func TestNormalizeSciNotationAcceptsUnicodeOperators(t *testing.T) {
	cases := []string{
		"8.97∗10^3",
		"8.97⋅10^3",
		"8.97∙10^3",
		`8.97\ast10^3`,
	}
	for _, in := range cases {
		if got := normalizeSciNotation(in); got != "8.97x10^3" {
			t.Errorf("normalizeSciNotation(%q) = %q, want 8.97x10^3", in, got)
		}
	}
	g := &sciNotationOpsGen{}
	if res := g.Grade("8.97x10^3", "8.97∗10^3"); !res.Correct {
		t.Errorf("Grade rejected Unicode multiplication: %+v", res)
	}
}

// Report 438: a run of signed order-of-operations questions began with 0, as
// in "0 + (-3) x 3", which does not exercise a signed leading term.
func TestNegOrderOpsGenStartsWithNegative(t *testing.T) {
	g := &negOrderOpsGen{}
	for i := 0; i < 500; i++ {
		p := g.Generate(generator.GeneratorContext{Difficulty: rand.Float64()})
		a, _ := strconv.Atoi(p.Facts["a"])
		if a >= 0 {
			t.Fatalf("leading term %d is not negative in %q", a, p.Question)
		}
	}
}

// Report 439: 2/7 was rejected for 2:7 even though the sibling concept
// generator already accepts a slash as a ratio separator.
func TestRatioSimplifyAcceptsSlash(t *testing.T) {
	g := &ratioSimplifyGen{}
	cases := []struct {
		answer string
		want   bool
	}{
		{"2:7", true},
		{"2/7", true},
		{"2 to 7", true},
		{"7:2", false},
		{"10:35", false},
		{"two sevenths", false},
	}
	for _, c := range cases {
		if got := g.Grade("2:7", c.answer).Correct; got != c.want {
			t.Errorf("Grade(2:7, %q) = %v, want %v", c.answer, got, c.want)
		}
	}
}

// Report 499: the infinite-solutions wording defined only 0 and 1, then asked
// for the code for infinitely many solutions, which is 2. Every ordinal now
// states all three codes.
func TestNoSolutionPromptDefinesEveryCode(t *testing.T) {
	g := &w11bNoSolutionGen{}
	codes := []string{
		"Enter zero when there is no solution",
		"one when there is exactly one solution",
		"two when every number is a solution",
	}
	for _, kp := range []int{1, 2, 3} {
		for i := 0; i < 40; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			for _, want := range codes {
				if !strings.Contains(p.Question, want) {
					t.Fatalf("kp%d question does not state %q: %q", kp, want, p.Question)
				}
			}
			switch p.Answer {
			case "0", "1", "2":
			default:
				t.Fatalf("kp%d answered %q, which is not one of the codes", kp, p.Answer)
			}
		}
	}
}

// Report 1581: the part was truncated when computing p percent of total, so
// the printed question could contradict the stored percent.
func TestPctFindRateKeepsPartAndPercentExact(t *testing.T) {
	g := &pctFindRateGen{}
	for _, difficulty := range []float64{0, 0.25, 0.5, 0.75, 1} {
		for i := 0; i < 100; i++ {
			p := g.Generate(generator.GeneratorContext{Difficulty: difficulty})
			part, err := strconv.Atoi(p.Facts["part"])
			if err != nil {
				t.Fatalf("bad part fact: %v", err)
			}
			total, err := strconv.Atoi(p.Facts["total"])
			if err != nil {
				t.Fatalf("bad total fact: %v", err)
			}
			rate, err := strconv.Atoi(p.Facts["p"])
			if err != nil {
				t.Fatalf("bad p fact: %v", err)
			}
			if part*100 != rate*total {
				t.Fatalf("%d is not exactly %d%% of %d: %q", part, rate, total, p.Question)
			}
			if p.Answer != strconv.Itoa(rate) {
				t.Fatalf("answer %q, want %d", p.Answer, rate)
			}
			wantQuestion := fmt.Sprintf("%d is what percent of %d?", part, total)
			if p.Question != wantQuestion {
				t.Fatalf("question = %q, want %q", p.Question, wantQuestion)
			}
		}
	}
}
