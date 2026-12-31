package statistics

import (
	"math"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

func issueCSVInts(t *testing.T, raw string) []int {
	t.Helper()
	parts := strings.Split(raw, ",")
	out := make([]int, len(parts))
	for i, part := range parts {
		v, err := strconv.Atoi(strings.TrimSpace(part))
		if err != nil {
			t.Fatalf("bad integer %q in %q", part, raw)
		}
		out[i] = v
	}
	return out
}

func TestIssue1580TreePathsStayProbable(t *testing.T) {
	re := regexp.MustCompile(`probabilities (\d+)% and (\d+)%, and a second path with probabilities (\d+)% and (\d+)%`)
	gen := &w7StatGen{kind: "tree"}
	for i := 0; i < 300; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 2})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("cannot parse tree question: %q", p.Question)
		}
		nums := make([]int, 4)
		for j := range nums {
			nums[j], _ = strconv.Atoi(m[j+1])
			if nums[j] < 0 || nums[j] > 100 {
				t.Fatalf("invalid branch probability %d in %q", nums[j], p.Question)
			}
		}
		path1 := nums[0] * nums[1] / 100
		path2 := nums[2] * nums[3] / 100
		total := path1 + path2
		if total > 100 {
			t.Fatalf("tree paths total %d percent: %q", total, p.Question)
		}
		if p.Answer != strconv.Itoa(total) {
			t.Fatalf("tree answer %s, want %d for %q", p.Answer, total, p.Question)
		}
	}
}

func TestIssue1580StemLeafMedianAveragesMiddlePair(t *testing.T) {
	gen := &w7StatGen{kind: "stem_leaf"}
	sawEven := false
	for i := 0; i < 300; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 3})
		start := strings.Index(p.Question, "values ")
		if start < 0 {
			t.Fatalf("cannot find values in %q", p.Question)
		}
		raw := p.Question[start+len("values ") : strings.Index(p.Question[start:], ".")+start]
		vals := issueCSVInts(t, raw)
		sort.Ints(vals)
		n := len(vals)
		var want float64
		if n%2 == 1 {
			want = float64(vals[n/2])
		} else {
			sawEven = true
			want = float64(vals[n/2-1]+vals[n/2]) / 2
			if !strings.Contains(p.Explanation, "average of the two middle values") {
				t.Fatalf("even median explanation does not average the middle pair: %q", p.Explanation)
			}
		}
		got, err := strconv.ParseFloat(p.Answer, 64)
		if err != nil {
			t.Fatalf("median answer %q is not numeric: %v", p.Answer, err)
		}
		if math.Abs(got-want) > 1e-9 {
			t.Fatalf("median answer %s, want %v for ordered %v", p.Answer, want, vals)
		}
	}
	if !sawEven {
		t.Fatal("no even-sized stem-and-leaf sample was drawn")
	}
}

type issueKMResult struct {
	atRisk map[int]int
	surv   map[int][2]int
	median int
}

func issueGCD(a, b int) int {
	for b != 0 {
		a, b = b, a%b
	}
	return a
}

func issueKaplanMeier(events []int, censor int) issueKMResult {
	counts := map[int]int{}
	times := map[int]bool{censor: true}
	for _, tm := range events {
		counts[tm]++
		times[tm] = true
	}
	ordered := make([]int, 0, len(times))
	for tm := range times {
		ordered = append(ordered, tm)
	}
	sort.Ints(ordered)
	res := issueKMResult{atRisk: map[int]int{}, surv: map[int][2]int{}}
	risk := len(events) + 1
	num, den := 1, 1
	for _, tm := range ordered {
		if d := counts[tm]; d > 0 {
			res.atRisk[tm] = risk
			num *= risk - d
			den *= risk
			g := issueGCD(num, den)
			num /= g
			den /= g
			res.surv[tm] = [2]int{num, den}
			risk -= d
			if res.median == 0 && 2*num <= den {
				res.median = tm
			}
		}
		if tm == censor {
			risk--
		}
	}
	return res
}

func TestIssue1580KaplanMeierUsesAllFiveSubjects(t *testing.T) {
	base := regexp.MustCompile(`For event times ([0-9,]+) with one censoring at (\d+),`)
	for kp := 1; kp <= 3; kp++ {
		gen := &w4StatGen{kind: "kaplan_meier"}
		for i := 0; i < 60; i++ {
			p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
			m := base.FindStringSubmatch(p.Question)
			if m == nil {
				t.Fatalf("cannot parse Kaplan-Meier question: %q", p.Question)
			}
			events := issueCSVInts(t, m[1])
			censor, _ := strconv.Atoi(m[2])
			km := issueKaplanMeier(events, censor)
			switch kp {
			case 1:
				re := regexp.MustCompile(`S\((\d+)\).*denominator (\d+)`)
				sm := re.FindStringSubmatch(p.Question)
				if sm == nil {
					t.Fatalf("cannot parse survival target: %q", p.Question)
				}
				target, _ := strconv.Atoi(sm[1])
				den, _ := strconv.Atoi(sm[2])
				frac, ok := km.surv[target]
				if !ok {
					t.Fatalf("no survival value at time %d for %q", target, p.Question)
				}
				if den%frac[1] != 0 {
					t.Fatalf("denominator %d does not hold survival %d/%d", den, frac[0], frac[1])
				}
				want := strconv.Itoa(frac[0] * (den / frac[1]))
				if p.Answer != want {
					t.Fatalf("kaplan_meier kp1 answer %s, want %s for %q", p.Answer, want, p.Question)
				}
			case 2:
				re := regexp.MustCompile(`just before time (\d+)`)
				sm := re.FindStringSubmatch(p.Question)
				if sm == nil {
					t.Fatalf("cannot parse risk time: %q", p.Question)
				}
				target, _ := strconv.Atoi(sm[1])
				want := strconv.Itoa(km.atRisk[target])
				if p.Answer != want {
					t.Fatalf("kaplan_meier kp2 answer %s, want %s for %q", p.Answer, want, p.Question)
				}
			default:
				want := strconv.Itoa(km.median)
				if p.Answer != want {
					t.Fatalf("kaplan_meier kp3 answer %s, want %s for %q", p.Answer, want, p.Question)
				}
			}
		}
	}
}

func TestIssue1588PercentileCountsStrictlyBelowWithTies(t *testing.T) {
	re := regexp.MustCompile(`values: ([0-9,]+)\. Using the nearest-rank method, how many values lie strictly below the (\d+)th percentile`)
	gen := &w7StatGen{kind: "percentile"}
	sawTie := false
	for i := 0; i < 400; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 3})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("cannot parse percentile question: %q", p.Question)
		}
		vals := issueCSVInts(t, m[1])
		sort.Ints(vals)
		for j := 1; j < len(vals); j++ {
			if vals[j] == vals[j-1] {
				sawTie = true
			}
		}
		percentile, _ := strconv.Atoi(m[2])
		n := len(vals)
		idx := (percentile*n + 99) / 100
		if idx < 1 {
			idx = 1
		}
		if idx > n {
			idx = n
		}
		value := vals[idx-1]
		below := 0
		for _, v := range vals {
			if v < value {
				below++
			}
		}
		if p.Answer != strconv.Itoa(below) {
			t.Fatalf("percentile answer %s, want %d for values %v at p=%d", p.Answer, below, vals, percentile)
		}
	}
	if !sawTie {
		t.Fatal("no tied percentile sample was drawn")
	}
}

func TestIssue1588OutlierQuartilesMatchTheData(t *testing.T) {
	re := regexp.MustCompile(`first quartile (\d+), third quartile (\d+) and values \[([^\]]+)\]`)
	gen := &outlierGen{}
	for i := 0; i < 300; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 3})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("cannot parse outlier question: %q", p.Question)
		}
		q1, _ := strconv.Atoi(m[1])
		q3, _ := strconv.Atoi(m[2])
		vals := issueCSVInts(t, strings.ReplaceAll(m[3], " ", ","))
		sort.Ints(vals)
		half := len(vals) / 2
		lower := vals[:half]
		upper := vals[half:]
		actualQ1 := float64(lower[len(lower)/2-1]+lower[len(lower)/2]) / 2
		actualQ3 := float64(upper[len(upper)/2-1]+upper[len(upper)/2]) / 2
		if actualQ1 != float64(q1) || actualQ3 != float64(q3) {
			t.Fatalf("stated quartiles %d and %d, actual %v and %v for %v", q1, q3, actualQ1, actualQ3, vals)
		}
		iqr := q3 - q1
		count := 0
		for _, v := range vals {
			if 2*v < 2*q1-3*iqr || 2*v > 2*q3+3*iqr {
				count++
			}
		}
		if p.Answer != strconv.Itoa(count) {
			t.Fatalf("outlier answer %s, want %d for %v with Q1=%d Q3=%d", p.Answer, count, vals, q1, q3)
		}
	}
}

func issueRMSAnswerSquared(t *testing.T, answer string) (int, int) {
	t.Helper()
	patterns := []struct {
		re   *regexp.Regexp
		calc func([]string) (int, int)
	}{
		{regexp.MustCompile(`^(\d+)$`), func(m []string) (int, int) {
			v, _ := strconv.Atoi(m[1])
			return v * v, 1
		}},
		{regexp.MustCompile(`^(\d+)/(\d+)$`), func(m []string) (int, int) {
			n, _ := strconv.Atoi(m[1])
			d, _ := strconv.Atoi(m[2])
			return n * n, d * d
		}},
		{regexp.MustCompile(`^sqrt\((\d+)\)$`), func(m []string) (int, int) {
			s, _ := strconv.Atoi(m[1])
			return s, 1
		}},
		{regexp.MustCompile(`^(\d+)\*sqrt\((\d+)\)$`), func(m []string) (int, int) {
			c, _ := strconv.Atoi(m[1])
			s, _ := strconv.Atoi(m[2])
			return c * c * s, 1
		}},
		{regexp.MustCompile(`^sqrt\((\d+)\)/(\d+)$`), func(m []string) (int, int) {
			s, _ := strconv.Atoi(m[1])
			d, _ := strconv.Atoi(m[2])
			return s, d * d
		}},
		{regexp.MustCompile(`^(\d+)\*sqrt\((\d+)\)/(\d+)$`), func(m []string) (int, int) {
			c, _ := strconv.Atoi(m[1])
			s, _ := strconv.Atoi(m[2])
			d, _ := strconv.Atoi(m[3])
			return c * c * s, d * d
		}},
	}
	for _, pat := range patterns {
		if m := pat.re.FindStringSubmatch(answer); m != nil {
			return pat.calc(m)
		}
	}
	t.Fatalf("cannot parse RMS answer %q", answer)
	return 0, 0
}

func TestIssue1588RMSDoesNotTruncateOddSum(t *testing.T) {
	plain, _ := rmsExact(8, 3)
	sqNum, sqDen := issueRMSAnswerSquared(t, plain)
	if 2*sqNum != (8*8+3*3)*sqDen {
		t.Fatalf("RMS of 8 and 3 is %q, which does not square to 73/2", plain)
	}
	re := regexp.MustCompile(`RMS\) of (\d+) and (\d+)\.`)
	gen := &rmsGen{}
	for i := 0; i < 500; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.9})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("cannot parse RMS question: %q", p.Question)
		}
		a, _ := strconv.Atoi(m[1])
		b, _ := strconv.Atoi(m[2])
		num, den := issueRMSAnswerSquared(t, p.Answer)
		if 2*num != (a*a+b*b)*den {
			t.Fatalf("RMS of %d and %d answered %q, which does not square to (%d+%d)/2", a, b, p.Answer, a*a, b*b)
		}
	}
}

func issueFractions(t *testing.T, question string) [][2]int {
	t.Helper()
	re := regexp.MustCompile(`\\frac\{(\d+)\}\{(\d+)\}`)
	matches := re.FindAllStringSubmatch(question, -1)
	if len(matches) != 3 {
		t.Fatalf("expected three fractions in %q, found %d", question, len(matches))
	}
	out := make([][2]int, 3)
	for i, m := range matches {
		n, _ := strconv.Atoi(m[1])
		d, _ := strconv.Atoi(m[2])
		out[i] = [2]int{n, d}
	}
	return out
}

func TestIssue1588IndependenceIntersectionIsFeasible(t *testing.T) {
	gen := &w2IndependenceGen{}
	for i := 0; i < 500; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 1})
		f := issueFractions(t, p.Question)
		d := f[0][1] * f[1][1] * f[2][1]
		pa := f[0][0] * f[1][1] * f[2][1]
		pb := f[1][0] * f[0][1] * f[2][1]
		pab := f[2][0] * f[0][1] * f[1][1]
		if pab < 0 || pab > pa || pab > pb {
			t.Fatalf("intersection outside [0, min(P(A), P(B))]: %q", p.Question)
		}
		if union := pa + pb - pab; union > d {
			t.Fatalf("implied union %d/%d exceeds 1: %q", union, d, p.Question)
		}
		want := "Not independent"
		if pab*d == pa*pb {
			want = "Independent"
		}
		if p.Answer != want {
			t.Fatalf("independence answer %s, want %s for %q", p.Answer, want, p.Question)
		}
	}
}

func TestIssue1588MutuallyExclusiveIntersectionIsFeasible(t *testing.T) {
	gen := &w2MutuallyExclusiveGen{}
	for i := 0; i < 500; i++ {
		p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: 1})
		f := issueFractions(t, p.Question)
		d := f[0][1] * f[1][1] * f[2][1]
		pa := f[0][0] * f[1][1] * f[2][1]
		pb := f[1][0] * f[0][1] * f[2][1]
		pab := f[2][0] * f[0][1] * f[1][1]
		if pab < 0 || pab > pa || pab > pb {
			t.Fatalf("intersection outside [0, min(P(A), P(B))]: %q", p.Question)
		}
		if union := pa + pb - pab; union > d {
			t.Fatalf("implied union %d/%d exceeds 1: %q", union, d, p.Question)
		}
		want := "Not mutually exclusive"
		if f[2][0] == 0 {
			want = "Mutually exclusive"
		}
		if p.Answer != want {
			t.Fatalf("mutual exclusivity answer %s, want %s for %q", p.Answer, want, p.Question)
		}
	}
}

func TestIssue1588ProportionSampleSizeMatchesIntegerSuccesses(t *testing.T) {
	re := regexp.MustCompile(`poll of (\d+) respondents.*?\\frac\{(\d+)\}\{(\d+)\}`)
	zre := regexp.MustCompile(`z\^\* = ([0-9.]+)`)
	gen := &w2CIProportionGen{}
	for kp := 1; kp <= 3; kp++ {
		for i := 0; i < 200; i++ {
			p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
			m := re.FindStringSubmatch(p.Question)
			if m == nil {
				t.Fatalf("cannot parse proportion question: %q", p.Question)
			}
			n, _ := strconv.Atoi(m[1])
			num, _ := strconv.Atoi(m[2])
			den, _ := strconv.Atoi(m[3])
			if n*num%den != 0 {
				t.Fatalf("sample of %d cannot have proportion %d/%d: %q", n, num, den, p.Question)
			}
			successes := n * num / den
			if successes < 0 || successes > n {
				t.Fatalf("success count %d outside 0..%d: %q", successes, n, p.Question)
			}
			phat := float64(num) / float64(den)
			se := math.Sqrt(phat * (1 - phat) / float64(n))
			switch kp {
			case 1:
				if want := w2Decimal(se, 4); p.Answer != want {
					t.Fatalf("proportion kp1 answer %s, want %s for %q", p.Answer, want, p.Question)
				}
			default:
				zm := zre.FindStringSubmatch(p.Question)
				if zm == nil {
					t.Fatalf("cannot parse critical value: %q", p.Question)
				}
				z, _ := strconv.ParseFloat(zm[1], 64)
				margin := z * se
				want := w2Decimal(margin, 4)
				if kp == 3 {
					want = w2Decimal(phat-margin, 4)
				}
				if p.Answer != want {
					t.Fatalf("proportion kp%d answer %s, want %s for %q", kp, p.Answer, want, p.Question)
				}
			}
		}
	}
}

func TestIssue1588UnionStaysWithinOneHundredPercent(t *testing.T) {
	re := regexp.MustCompile(`P\(([^()]+)\)=(\d+)%`)
	for kp := 1; kp <= 3; kp++ {
		gen := &w7StatGen{kind: "union"}
		for i := 0; i < 200; i++ {
			p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
			given := map[string]int{}
			for _, m := range re.FindAllStringSubmatch(p.Question, -1) {
				v, _ := strconv.Atoi(m[2])
				given[m[1]] = v
			}
			pa, pb, inter, union := given["A"], given["B"], given["A and B"], given["A or B"]
			var want int
			switch kp {
			case 1:
				want = pa + pb - inter
				union = want
			case 2:
				want = pa + pb - union
				inter = want
			default:
				want = union - pa + inter
				pb = want
			}
			if pa < 0 || pa > 100 || pb < 0 || pb > 100 || inter < 0 || union < 0 || union > 100 {
				t.Fatalf("invalid union probabilities pa=%d pb=%d inter=%d union=%d: %q", pa, pb, inter, union, p.Question)
			}
			if inter > pa || inter > pb {
				t.Fatalf("intersection %d exceeds a marginal probability: %q", inter, p.Question)
			}
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("union kp%d answer %s, want %d for %q", kp, p.Answer, want, p.Question)
			}
		}
	}
}
