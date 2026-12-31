package odes

import (
	"fmt"
	"math"
	"math/big"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/grader"
)

func TestSeparableScaffoldFix(t *testing.T) {
	steps := (&separableGen{}).ScaffoldSteps(generator.GeneratorContext{})
	if len(steps) != 3 {
		t.Fatalf("expected three scaffold steps, got %d", len(steps))
	}
	wantAnswers := []string{"9", "16", "34"}
	for i, want := range wantAnswers {
		if steps[i].Answer != want {
			t.Fatalf("step %d answer = %q, want %q: %+v", i+1, steps[i].Answer, want, steps[i])
		}
	}
	if !strings.Contains(steps[2].Prompt, `[y(3)]^2`) || strings.Contains(steps[2].Prompt, "9 + 16") {
		t.Fatalf("combination prompt should ask for [y(3)]^2 without the wrong sum: %s", steps[2].Prompt)
	}
	if !strings.Contains(steps[2].Explanation, "34") {
		t.Fatalf("combination explanation must state 34: %s", steps[2].Explanation)
	}
	router := grader.NewRouter()
	defer router.Close()
	if res := router.Grade(grader.GradingNumeric, steps[2].Answer, "34"); res.Unavailable || !res.Correct {
		t.Fatalf("scaffold key %q does not accept 34: %+v", steps[2].Answer, res)
	}
	if res := router.Grade(grader.GradingNumeric, steps[2].Answer, "25"); res.Correct {
		t.Fatalf("scaffold key %q still accepts 25", steps[2].Answer)
	}
}

var logisticModelPattern = regexp.MustCompile(`dP/dt = ([0-9.]+) P \(1 - P/(\d+)\)`)

func parseLogisticModel(t *testing.T, question string) (int, int) {
	t.Helper()
	m := logisticModelPattern.FindStringSubmatch(question)
	if m == nil {
		t.Fatalf("logistic question not in the expected form: %s", question)
	}
	r, err := strconv.ParseFloat(m[1], 64)
	if err != nil {
		t.Fatalf("rate %q: %v", m[1], err)
	}
	k, err := strconv.Atoi(m[2])
	if err != nil {
		t.Fatalf("capacity %q: %v", m[2], err)
	}
	return int(math.Round(r * 100)), k
}

func exactTrimmedDecimal(r *big.Rat) (string, bool) {
	s := strings.TrimRight(strings.TrimRight(r.FloatString(4), "0"), ".")
	back, ok := new(big.Rat).SetString(s)
	if !ok || back.Cmp(r) != 0 {
		return "", false
	}
	return s, true
}

func TestLogisticPrecisionKeys(t *testing.T) {
	const id = "ode.first_order.logistic"
	reg := testRegistry(t)
	typ := grader.GradingType(odeShippedTypes(t)[id])
	router := grader.NewRouter()
	defer router.Close()

	seenGrowth := map[[3]int]bool{}
	for seed := 1; seed <= 4000 && len(seenGrowth) < 180; seed++ {
		p, err := reg.GenerateContext(id, generator.GeneratorContext{KPOrdinal: 2, Seed: int64(seed), Difficulty: 0.5})
		if err != nil {
			t.Fatal(err)
		}
		if !strings.Contains(p.Question, "growth rate when P = ") {
			continue
		}
		r, k := parseLogisticModel(t, p.Question)
		_, after, _ := strings.Cut(p.Question, "when P = ")
		var pop int
		if _, err := fmt.Sscan(after, &pop); err != nil {
			t.Fatalf("population in %s: %v", p.Question, err)
		}
		want := big.NewRat(int64(r*pop*(k-pop)), int64(100*k))
		wantStr, exact := exactTrimmedDecimal(want)
		if !exact {
			t.Fatalf("growth rate for r=%d K=%d P=%d is not a terminating decimal within four places", r, k, pop)
		}
		if p.Answer != wantStr || !strings.Contains(p.Explanation, "= "+wantStr+".") {
			t.Fatalf("%s: key %s, want exact %s; %s", p.Question, p.Answer, wantStr, p.Explanation)
		}
		if !router.Grade(typ, p.Answer, wantStr).Correct || router.Grade(typ, p.Answer, "-1").Correct {
			t.Fatalf("%s: incorrect grading for %s", p.Question, wantStr)
		}
		seenGrowth[[3]int{r, k, pop}] = true
	}
	if len(seenGrowth) != 180 {
		t.Fatalf("checked %d growth cases, want 180", len(seenGrowth))
	}

	seenPopulation := map[[2]int]bool{}
	seenMaxRate := map[[2]int]bool{}
	for seed := 1; seed <= 4000 && (len(seenPopulation) < 20 || len(seenMaxRate) < 20); seed++ {
		p, err := reg.GenerateContext(id, generator.GeneratorContext{KPOrdinal: 3, Seed: int64(seed), Difficulty: 0.5})
		if err != nil {
			t.Fatal(err)
		}
		switch {
		case strings.Contains(p.Question, "at what population is the growth rate largest"):
			r, k := parseLogisticModel(t, p.Question)
			want := big.NewRat(int64(k), 2)
			wantStr, exact := exactTrimmedDecimal(want)
			if !exact || p.Answer != wantStr || !strings.Contains(p.Explanation, "= "+wantStr+".") {
				t.Fatalf("%s: population key %s, want %s; %s", p.Question, p.Answer, wantStr, p.Explanation)
			}
			if k == 25 && p.Answer != "12.5" {
				t.Fatalf("carrying capacity 25 must give population 12.5, got %s", p.Answer)
			}
			seenPopulation[[2]int{r, k}] = true
		case strings.Contains(p.Question, "maximum growth rate"):
			r, k := parseLogisticModel(t, p.Question)
			want := big.NewRat(int64(r*k), 400)
			wantStr, exact := exactTrimmedDecimal(want)
			if !exact || p.Answer != wantStr || !strings.Contains(p.Explanation, "= "+wantStr+".") {
				t.Fatalf("%s: maximum rate key %s, want %s; %s", p.Question, p.Answer, wantStr, p.Explanation)
			}
			seenMaxRate[[2]int{r, k}] = true
		}
	}
	if len(seenPopulation) != 20 || len(seenMaxRate) != 20 {
		t.Fatalf("checked %d population and %d maximum-rate cases, want 20 each", len(seenPopulation), len(seenMaxRate))
	}
	if !seenMaxRate[[2]int{10, 25}] {
		t.Fatal("missing r = 0.10, K = 25 maximum rate case with value 0.625")
	}
}

func TestInitialFinalLimits(t *testing.T) {
	g := &w4ODEGen{kind: "initial_final"}
	for kp := 1; kp <= 3; kp++ {
		seenYes, seenNo := false, false
		for i := 0; i < 200; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			want := printedLaplaceValue(t, kp, p.Question)
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("kp%d: answer %s, want %d; %s", kp, p.Answer, want, p.Question)
			}
			switch kp {
			case 1:
				if !strings.Contains(p.Question, "/(s(s+") || !strings.Contains(p.Explanation, `s\to\infty`) {
					t.Fatalf("initial-value question must use a strictly proper transform and the infinity limit: %s; %s", p.Question, p.Explanation)
				}
			case 2:
				if !strings.Contains(p.Question, "/(s(s+") || !strings.Contains(p.Explanation, `s\to0`) {
					t.Fatalf("final-value question must include the factor s and the zero limit: %s; %s", p.Question, p.Explanation)
				}
			default:
				m := regexp.MustCompile(`Y\(s\)=1/\(s([+-])(\d+)\)`).FindStringSubmatch(p.Question)
				if m == nil {
					t.Fatalf("pole question not in expected form: %s", p.Question)
				}
				mag, _ := strconv.Atoi(m[2])
				pole := mag
				if m[1] == "+" {
					pole = -mag
				}
				if p.Facts["pole"] != strconv.Itoa(pole) {
					t.Fatalf("fact pole = %q, want %d in %s", p.Facts["pole"], pole, p.Question)
				}
				if want == 1 {
					seenYes = true
					if !strings.Contains(p.Explanation, "left half-plane") {
						t.Fatalf("left-half-plane pole must say the theorem applies: %s", p.Explanation)
					}
				} else {
					seenNo = true
					if !strings.Contains(p.Explanation, "right half-plane") {
						t.Fatalf("right-half-plane pole must say the theorem fails: %s", p.Explanation)
					}
				}
			}
		}
		if kp == 3 && (!seenYes || !seenNo) {
			t.Fatalf("pole-location questions must include both applicable and non-applicable poles, got yes=%v no=%v", seenYes, seenNo)
		}
	}
}

func TestMultistepZeroStabilityRoots(t *testing.T) {
	g := &w4ODEGen{kind: "multistep"}
	seenRoots := map[int]bool{}
	seenAnswers := map[string]bool{}
	for i := 0; i < 400; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		_, after, ok := strings.Cut(p.Question, `roots \(1\) and \(`)
		if !ok {
			t.Fatalf("question must give both roots: %s", p.Question)
		}
		rootText, _, ok := strings.Cut(after, `\), counted with multiplicity`)
		if !ok {
			t.Fatalf("question must state multiplicity: %s", p.Question)
		}
		r, err := strconv.Atoi(rootText)
		if err != nil {
			t.Fatalf("root %q: %v", rootText, err)
		}
		if p.Facts["root"] != strconv.Itoa(r) {
			t.Fatalf("fact root = %q, want %d", p.Facts["root"], r)
		}
		// Roots are 1 and r, counted with multiplicity. A double unit root fails.
		want := 0
		if r >= -1 && r < 1 {
			want = 1
		}
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%s: key %s, want %d", p.Question, p.Answer, want)
		}
		switch {
		case r == 1 && !strings.Contains(p.Explanation, "double"):
			t.Fatalf("double unit root explanation missing multiplicity: %s", p.Explanation)
		case (r < -1 || r > 1) && !strings.Contains(p.Explanation, "outside the unit circle"):
			t.Fatalf("outside root explanation missing location: %s", p.Explanation)
		case r > -1 && r < 1 && !strings.Contains(p.Explanation, "distinct"):
			t.Fatalf("stable explanation must mention distinct roots: %s", p.Explanation)
		}
		seenRoots[r] = true
		seenAnswers[p.Answer] = true
	}
	for _, r := range []int{-1, 0, 1, 2} {
		if !seenRoots[r] {
			t.Fatalf("missing zero-stability case with second root %d", r)
		}
	}
	if len(seenAnswers) != 2 {
		t.Fatalf("expected both stable and unstable verdicts, got %v", seenAnswers)
	}
}

func TestWave15LindstedtCorrection(t *testing.T) {
	g := &w15Gen{families: wave15FamiliesB["ode.asymptotic.lindstedt"]}
	for i := 0; i < 100; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 1})
		var coefficient, inverse int
		if _, err := fmt.Sscanf(p.Question, "The frequency correction is epsilon times %d. At epsilon equal to 1 over %d, enter the frequency increase as an integer.", &coefficient, &inverse); err != nil {
			t.Fatalf("question not in expected form: %s", p.Question)
		}
		answer, _ := strconv.Atoi(p.Answer)
		if inverse < 2 || coefficient%inverse != 0 || coefficient/inverse != answer || answer < 1 || answer > 5 {
			t.Fatalf("%s: key %s, want %d/%d", p.Question, p.Answer, coefficient, inverse)
		}
		if !strings.Contains(p.Explanation, fmt.Sprintf("%d divided by %d is %d.", coefficient, inverse, answer)) {
			t.Fatalf("explanation disagrees with key: %s", p.Explanation)
		}
	}
}

func TestForcedOscillatorQuestions(t *testing.T) {
	g := &forcedOscillationGen{}
	for i := 0; i < 100; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 2})
		var s int
		if _, err := fmt.Sscanf(p.Question, "An oscillator has natural angular frequency %d. What is the coefficient of pi in its natural period? Round to two decimal places.", &s); err != nil {
			t.Fatalf("period question not in expected form: %s", p.Question)
		}
		want := fmt.Sprintf("%.2f", 2/float64(s))
		if p.Answer != want || !strings.Contains(p.Explanation, want) {
			t.Fatalf("%s: key %s, want %s; %s", p.Question, p.Answer, want, p.Explanation)
		}
	}
	for i := 0; i < 100; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		var k, w, b int
		if _, err := fmt.Sscanf(p.Question, `For \(y'' + %d y = \cos(%d t)\), a particular solution is \(y_p = t\sin(%d t)/D\). What is \(D\)?`, &k, &w, &b); err != nil {
			t.Fatalf("resonance question not in expected form: %s", p.Question)
		}
		if k != b*b || w != b || p.Answer != strconv.Itoa(2*b) {
			t.Fatalf("%s: key %s, want D = 2*%d; got k=%d w=%d b=%d", p.Question, p.Answer, b, k, w, b)
		}
	}
}

func TestForcedSystemNormalizations(t *testing.T) {
	linear := &linearFirstGen{}
	seenFactor := false
	factorPattern := regexp.MustCompile(`\\frac\{(\d+)\}\{x\}y.*I\(1\) = 1.*x = (\d+)`)
	for i := 0; i < 500; i++ {
		p := linear.Generate(generator.GeneratorContext{Difficulty: 0.5})
		if !strings.Contains(p.Question, "integrating factor") {
			continue
		}
		seenFactor = true
		m := factorPattern.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("integrating factor lacks the I(1)=1 normalization: %s", p.Question)
		}
		a, _ := strconv.Atoi(m[1])
		x0, _ := strconv.Atoi(m[2])
		want := int(math.Pow(float64(x0), float64(a)))
		if p.Answer != strconv.Itoa(want) || !strings.Contains(p.Explanation, "I(1) = 1") {
			t.Fatalf("%s: key %s, want %d; %s", p.Question, p.Answer, want, p.Explanation)
		}
	}
	if !seenFactor {
		t.Fatal("no integrating factor question generated")
	}

	variation := &variationParamsGen{}
	seenConstant := false
	constPattern := regexp.MustCompile(`y'' \+ (\d+) y = (\d+)`)
	for i := 0; i < 300; i++ {
		p := variation.Generate(generator.GeneratorContext{Difficulty: 0.5})
		if !strings.Contains(p.Question, "choose the constant particular solution") {
			continue
		}
		seenConstant = true
		m := constPattern.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("constant particular question not in expected form: %s", p.Question)
		}
		omegaSq, _ := strconv.Atoi(m[1])
		kVal, _ := strconv.Atoi(m[2])
		if omegaSq <= 0 || kVal%omegaSq != 0 || p.Answer != strconv.Itoa(kVal/omegaSq) {
			t.Fatalf("%s: key %s, want %d/%d", p.Question, p.Answer, kVal, omegaSq)
		}
		if strings.Contains(p.Question, "variation of parameters gives a particular solution") {
			t.Fatalf("particular solution must be normalized as constant: %s", p.Question)
		}
	}
	if !seenConstant {
		t.Fatal("no constant particular solution question generated")
	}
}
