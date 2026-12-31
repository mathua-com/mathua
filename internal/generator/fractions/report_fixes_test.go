package fractions

import (
	"encoding/json"
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/solutions"
)

// Report 462: the question printed 4/10, 3/10 and 4/10, so "which is largest"
// had two correct positions and the stored answer was arbitrary.
func TestDecimalOrderUsesDistinctTenths(t *testing.T) {
	re := regexp.MustCompile(`Which of (\d+)/10, (\d+)/10 and (\d+)/10 is largest`)
	for i := 0; i < 300; i++ {
		p := w10DecimalOrder(2)
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected decimal order question: %q", p.Question)
		}
		vals := make([]int, 3)
		for j := range vals {
			vals[j], _ = strconv.Atoi(m[j+1])
		}
		if vals[0] == vals[1] || vals[0] == vals[2] || vals[1] == vals[2] {
			t.Fatalf("repeated tenths in %q", p.Question)
		}
		want := 1
		if vals[1] > vals[want-1] {
			want = 2
		}
		if vals[2] > vals[want-1] {
			want = 3
		}
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%q answered %s, want position %d", p.Question, p.Answer, want)
		}
	}
}

// Reports 495-497: anything below one half was labelled closest to 0, so 3/8
// was marked as closer to 0 than to 1/2.
func TestEstimateProductUsesNearestBenchmark(t *testing.T) {
	re := regexp.MustCompile(`Is (\d+)/(\d+) times (\d+)/(\d+) closest to 0, 1/2 or 1`)
	for i := 0; i < 500; i++ {
		p := w10EstimateProduct(1)
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected estimate product question: %q", p.Question)
		}
		a, _ := strconv.Atoi(m[1])
		b, _ := strconv.Atoi(m[2])
		c, _ := strconv.Atoi(m[3])
		d, _ := strconv.Atoi(m[4])
		num := a * c
		den := b * d
		if 4*num == den || 4*num == 3*den {
			t.Fatalf("%q lands on a tie between benchmarks", p.Question)
		}
		want := 0
		if 4*num > den {
			want = 1
		}
		if 4*num > 3*den {
			want = 2
		}
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%q answered %s, want %d", p.Question, p.Answer, want)
		}
	}
}

// Report 489: 114/100 was rejected when the prompt asked for the numerator
// 114, though 114/100 is the sum the learner was told to write over 100.
func TestAddDecimalAcceptsFractionOverHundred(t *testing.T) {
	g := &w10Gen{kind: "add_decimal"}
	for i := 0; i < 200; i++ {
		p := g.Generate(generatorContext(1))
		if res := g.Grade(p.Answer, p.Answer+"/100"); !res.Correct {
			t.Fatalf("%q rejected the fraction %s/%d", p.Question, p.Answer, 100)
		}
	}
}

// Reports 561-564: the pipe-and-drain branch reused the "spend 1/a then 1/b
// of what remains" formula, expecting (a-1)(b-1)/(ab). The drain removes 1/b
// of the 1/a that is present, so (b-1)/(ab) is left.
func TestWordMultiStepPipeDrainAnswer(t *testing.T) {
	g := &fracBridgeGen{kind: "word_multi_step"}
	re := regexp.MustCompile(`A pipe fills 1/(\d+) of a pool, a drain empties 1/(\d+) of what is present`)
	for i := 0; i < 300; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected pipe-and-drain question: %q", p.Question)
		}
		a, _ := strconv.Atoi(m[1])
		b, _ := strconv.Atoi(m[2])
		want := fracValue(b-1, a*b)
		if p.Answer != want {
			t.Fatalf("%q answered %s, want %s", p.Question, p.Answer, want)
		}
		if !strings.Contains(p.Explanation, want) {
			t.Fatalf("explanation %q does not state %s", p.Explanation, want)
		}
	}
}

// Reports 454 and 460: 57/100 and 1 were marked wrong because the generator
// counted every fraction above 1/2 instead of every fraction above 3/4.
func TestFractionEstimateCountsCloserToOne(t *testing.T) {
	g := &fracBridgeGen{kind: "estimate"}
	re := regexp.MustCompile(`closer to 1 than to 1/2: (\d+)/100, (\d+)/100, (\d+)/100 and (\d+)/100`)
	for i := 0; i < 500; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected estimate question: %q", p.Question)
		}
		want := 0
		for j := 1; j <= 4; j++ {
			v, _ := strconv.Atoi(m[j])
			if 4*v > 300 {
				want++
			}
		}
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%q answered %s, want %d", p.Question, p.Answer, want)
		}
		if !strings.Contains(p.Explanation, "3/4") {
			t.Fatalf("explanation does not state the midpoint: %q", p.Explanation)
		}
	}
}

// Report 571: frac.concept.equal_parts schema uses optional d, s, n and w steps
// so all three knowledge-point shapes render accurate explanations with no
// missing facts.
func TestEqualPartsSolutionSchemaRendersAllThreeKPShapes(t *testing.T) {
	raw, err := os.ReadFile("../../../data/lessons/solutions/frac.concept.equal_parts.json")
	if err != nil {
		t.Fatalf("read equal_parts schema: %v", err)
	}
	var schema solutions.Schema
	if err := json.Unmarshal(raw, &schema); err != nil {
		t.Fatalf("unmarshal equal_parts schema: %v", err)
	}
	for kp := 1; kp <= 3; kp++ {
		p := w10EqualParts(kp)
		if missing := solutions.Missing(&schema, p.Facts); len(missing) > 0 {
			t.Fatalf("kp%d missing facts %v (facts=%v)", kp, missing, p.Facts)
		}
		rendered, missing := solutions.Render(&schema, p.Facts)
		if len(missing) > 0 || rendered == "" {
			t.Fatalf("kp%d render failed: rendered=%q missing=%v", kp, rendered, missing)
		}
		if !strings.Contains(rendered, p.Answer) {
			t.Fatalf("kp%d rendered solution missing answer %q: %q", kp, p.Answer, rendered)
		}
		switch kp {
		case 1:
			if !strings.Contains(rendered, p.Facts["d"]) || strings.Contains(rendered, "shaded") || strings.Contains(rendered, "Multiply") {
				t.Fatalf("kp1 rendered wrong shape: %q", rendered)
			}
		case 2:
			if !strings.Contains(rendered, p.Facts["d"]) || !strings.Contains(rendered, p.Facts["s"]) || !strings.Contains(rendered, "unshaded") {
				t.Fatalf("kp2 rendered wrong shape: %q", rendered)
			}
		case 3:
			if !strings.Contains(rendered, p.Facts["n"]) || !strings.Contains(rendered, p.Facts["w"]) || !strings.Contains(rendered, "wholes") {
				t.Fatalf("kp3 rendered wrong shape: %q", rendered)
			}
		}
	}
}

// Report 1581: rounding a quotient or difference to the nearest benchmark used
// only a comparison with one half.
func TestEstimateBenchmarksUseActualDistances(t *testing.T) {
	nearest := func(num, den int) (int, bool) {
		d0 := 2 * num
		d1 := 2*num - den
		if d1 < 0 {
			d1 = -d1
		}
		d2 := 2 * (num - den)
		if d2 < 0 {
			d2 = -d2
		}
		best := d0
		code := 0
		tied := false
		for i, d := range []int{d1, d2} {
			if d < best {
				best = d
				code = i + 1
				tied = false
			} else if d == best {
				tied = true
			}
		}
		return code, tied
	}
	for i := 0; i < 400; i++ {
		q := w10EstimateQuotient(3)
		a := w10FactInt(t, q.Facts, "a")
		b := w10FactInt(t, q.Facts, "b")
		c := w10FactInt(t, q.Facts, "c")
		d := w10FactInt(t, q.Facts, "d")
		want, tied := nearest(a*d, b*c)
		if tied {
			t.Fatalf("quotient %d/%d lands on a tie: %q", a*d, b*c, q.Question)
		}
		if q.Answer != strconv.Itoa(want) {
			t.Fatalf("%q answered %s, want %d", q.Question, q.Answer, want)
		}

		diff := w10EstimateDiff(1)
		a = w10FactInt(t, diff.Facts, "a")
		b = w10FactInt(t, diff.Facts, "b")
		c = w10FactInt(t, diff.Facts, "c")
		d = w10FactInt(t, diff.Facts, "d")
		num := a*d - c*b
		if num < 0 {
			num = -num
		}
		want, tied = nearest(num, b*d)
		if tied {
			t.Fatalf("difference %d/%d lands on a tie: %q", num, b*d, diff.Question)
		}
		if diff.Answer != strconv.Itoa(want) {
			t.Fatalf("%q answered %s, want %d", diff.Question, diff.Answer, want)
		}
	}

	for _, tc := range []struct {
		num, den int
		want     int
		tied     bool
	}{
		{7, 12, 1, false},
		{1, 3, 1, false},
		{1, 4, 0, true},
		{3, 4, 1, true},
		{2, 7, 1, false},
	} {
		got, tied := w10NearestBenchmark(tc.num, tc.den)
		if got != tc.want || tied != tc.tied {
			t.Fatalf("w10NearestBenchmark(%d,%d) = (%d,%t), want (%d,%t)", tc.num, tc.den, got, tied, tc.want, tc.tied)
		}
	}
}

// Report 1581: the distance to 1/2 was computed as |2n-d| without dividing by
// 2, so 2/7 was judged closer to 0 than to 1/2.
func TestBenchmarkChoiceUsesHalfScaledDistance(t *testing.T) {
	for i := 0; i < 400; i++ {
		p := w10BenchmarkChoice(2)
		n := w10FactInt(t, p.Facts, "n")
		d := w10FactInt(t, p.Facts, "d")
		if 4*n == d || 4*n == 3*d {
			t.Fatalf("%d/%d lands on a tie between benchmarks: %q", n, d, p.Question)
		}
		d0 := 2 * n
		d1 := 2*n - d
		if d1 < 0 {
			d1 = -d1
		}
		d2 := 2 * (d - n)
		best := d0
		want := 0
		if d1 < best {
			best = d1
			want = 1
		}
		if d2 < best {
			want = 2
		}
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%q answered %s, want %d", p.Question, p.Answer, want)
		}
	}
}

// Report 1581: subtracting whole parts ignored the fractional parts, so
// 6 4/5 and 7 1/2 were called 1 whole unit apart instead of 0.
func TestMixedCompareWholeUnitsUseExactDifference(t *testing.T) {
	whole, num, den := w10MixedWholeUnits(6, 4, 5, 7, 1, 2)
	if whole != 0 || num != 7 || den != 10 {
		t.Fatalf("w10MixedWholeUnits(6 4/5, 7 1/2) = (%d, %d/%d), want (0, 7/10)", whole, num, den)
	}
	for i := 0; i < 300; i++ {
		for _, p := range []generator.Problem{w10MixedCompare(3), w10MixedWordCompare(3)} {
			w1 := w10FactInt(t, p.Facts, "w1")
			a := w10FactInt(t, p.Facts, "a")
			b := w10FactInt(t, p.Facts, "b")
			w2 := w10FactInt(t, p.Facts, "w2")
			c := w10FactInt(t, p.Facts, "c")
			d := w10FactInt(t, p.Facts, "d")
			left := (w1*b + a) * d
			right := (w2*d + c) * b
			diff := left - right
			if diff < 0 {
				diff = -diff
			}
			want := diff / (b * d)
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("%q answered %s, want %d", p.Question, p.Answer, want)
			}
		}
	}
}
