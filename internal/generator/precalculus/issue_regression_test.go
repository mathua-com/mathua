package precalculus

import (
	"math/big"
	"regexp"
	"strconv"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/mathutil"
)

func TestRegressionEllipseFocalDistanceFromPrintedGivens(t *testing.T) {
	axesRe := regexp.MustCompile(`a=(\d+).*b=(\d+)`)
	denomsRe := regexp.MustCompile(`x\^2\}\{(\d+)\}.*y\^2\}\{(\d+)\}`)
	g := &conicEllipseGen{}
	var named, horizontal, vertical bool
	for i := 0; i < 1000; i++ {
		difficulty := []float64{0.4, 0.9}[i%2]
		p := g.Generate(generator.GeneratorContext{Difficulty: difficulty})
		c, err := strconv.Atoi(p.Answer)
		if err != nil {
			t.Fatalf("ellipse answer %q is not an integer for %q", p.Answer, p.Question)
		}
		var majorSq, minorSq int
		if m := axesRe.FindStringSubmatch(p.Question); m != nil {
			named = true
			a, errA := strconv.Atoi(m[1])
			b, errB := strconv.Atoi(m[2])
			if errA != nil || errB != nil || a <= b || b <= 0 {
				t.Fatalf("expected a > b > 0 in %q", p.Question)
			}
			majorSq, minorSq = a*a, b*b
		} else if m := denomsRe.FindStringSubmatch(p.Question); m != nil {
			x, errX := strconv.Atoi(m[1])
			y, errY := strconv.Atoi(m[2])
			if errX != nil || errY != nil || x <= 0 || y <= 0 || x == y {
				t.Fatalf("invalid ellipse denominators in %q", p.Question)
			}
			horizontal = horizontal || x > y
			vertical = vertical || y > x
			majorSq, minorSq = maxInt(x, y), minInt(x, y)
		} else {
			t.Fatalf("unrecognized ellipse question: %q", p.Question)
		}
		if c <= 0 || c*c+minorSq != majorSq {
			t.Fatalf("expected c^2 + b^2 = a^2, got c=%d for %q", c, p.Question)
		}
	}
	if !named || !horizontal || !vertical {
		t.Fatal("expected named axes and both ellipse equation orientations")
	}
}

func TestRegressionPiecewiseOperationsPrintsDefinitions(t *testing.T) {
	linearRe := regexp.MustCompile(`=(-?\d*)x([+-]\d+)`)
	xPlusRe := regexp.MustCompile(`f\((-?\d+)\)\+g\((-?\d+)\)`)
	xTimesRe := regexp.MustCompile(`f\((-?\d+)\)g\((-?\d+)\)`)
	branchRe := regexp.MustCompile(`at \\\(x=(-?\d+)\\\)`)
	parseLinear := func(coef, constant string) (int, int) {
		t.Helper()
		var a int
		switch coef {
		case "":
			a = 1
		case "-":
			a = -1
		default:
			v, err := strconv.Atoi(coef)
			if err != nil {
				t.Fatalf("bad coefficient %q", coef)
			}
			a = v
		}
		b, err := strconv.Atoi(constant)
		if err != nil {
			t.Fatalf("bad constant %q", constant)
		}
		return a, b
	}
	g := &w9rPreGen{kind: "piecewise_operations"}
	for kp := 1; kp <= 3; kp++ {
		for i := 0; i < 100; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			defs := linearRe.FindAllStringSubmatch(p.Question, -1)
			if len(defs) != 4 {
				t.Fatalf("kp%d expected four printed linear definitions in %q", kp, p.Question)
			}
			a, b := parseLinear(defs[0][1], defs[0][2])
			c, d := parseLinear(defs[1][1], defs[1][2])
			e, f := parseLinear(defs[2][1], defs[2][2])
			gg, h := parseLinear(defs[3][1], defs[3][2])
			var x int
			switch kp {
			case 1:
				m := xPlusRe.FindStringSubmatch(p.Question)
				if m == nil || m[1] != m[2] {
					t.Fatalf("kp1 could not read matching inputs from %q", p.Question)
				}
				x, _ = strconv.Atoi(m[1])
			case 2:
				m := xTimesRe.FindStringSubmatch(p.Question)
				if m == nil || m[1] != m[2] {
					t.Fatalf("kp2 could not read matching inputs from %q", p.Question)
				}
				x, _ = strconv.Atoi(m[1])
			default:
				m := branchRe.FindStringSubmatch(p.Question)
				if m == nil {
					t.Fatalf("kp3 could not read input from %q", p.Question)
				}
				x, _ = strconv.Atoi(m[1])
			}
			fv := a*x + b
			if x >= 0 {
				fv = c*x + d
			}
			gv := e*x + f
			if x >= 1 {
				gv = gg*x + h
			}
			var want int
			switch kp {
			case 1:
				want = fv + gv
			case 2:
				want = fv * gv
			default:
				switch {
				case x < 0:
					want = 1
				case x < 1:
					want = 2
				default:
					want = 3
				}
			}
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("kp%d answer %s, want %d for %q", kp, p.Answer, want, p.Question)
			}
		}
	}
}

func TestRegressionRationalRootsDistinctSignedCandidates(t *testing.T) {
	if got := len(positiveRationalCandidates(2, 4)); got != 4 {
		t.Fatalf("lead 2 constant 4 positive candidates = %d, want 4", got)
	}
	if got := signedRationalRootCandidateCount(2, 4); got != 8 {
		t.Fatalf("lead 2 constant 4 signed candidates = %d, want 8", got)
	}
	re := regexp.MustCompile(`leading coefficient (\d+) and constant term (\d+)`)
	g := &rationalRootsGen{}
	for i := 0; i < 500; i++ {
		p := g.Generate(generator.GeneratorContext{Difficulty: float64(i%5) / 4})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("could not read lead and constant from %q", p.Question)
		}
		lead, _ := strconv.Atoi(m[1])
		constant, _ := strconv.Atoi(m[2])
		distinct := map[string]bool{}
		for num := -constant; num <= constant; num++ {
			if num == 0 || constant%num != 0 {
				continue
			}
			for den := 1; den <= lead; den++ {
				if lead%den != 0 {
					continue
				}
				distinct[big.NewRat(int64(num), int64(den)).RatString()] = true
			}
		}
		want := strconv.Itoa(len(distinct))
		if p.Answer != want {
			t.Fatalf("lead %d constant %d answer %s, want %s for %q", lead, constant, p.Answer, want, p.Question)
		}
		if p.Facts["candidates"] != want {
			t.Fatalf("lead %d constant %d candidates fact %s, want %s", lead, constant, p.Facts["candidates"], want)
		}
	}
}

func TestRegressionRationalAsymptoteIsNotARemovableHole(t *testing.T) {
	re := regexp.MustCompile(`\\frac\{(\d+)x([+-]\d+)\}\{(\d+)x - (\d+)\}`)
	g := &rationalAsymptoteGen{}
	for i := 0; i < 1000; i++ {
		p := g.Generate(generator.GeneratorContext{Difficulty: float64(i%5) / 4})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("could not read rational function from %q", p.Question)
		}
		a, _ := strconv.Atoi(m[1])
		b, _ := strconv.Atoi(m[2])
		d, _ := strconv.Atoi(m[3])
		e, _ := strconv.Atoi(m[4])
		if d == 0 || e%d != 0 {
			t.Fatalf("expected an integer pole in %q", p.Question)
		}
		x := e / d
		if a*x+b == 0 {
			t.Fatalf("numerator vanishes at x=%d, giving a hole in %q", x, p.Question)
		}
		if p.Answer != strconv.Itoa(x) || p.Facts["x"] != strconv.Itoa(x) {
			t.Fatalf("answer %q facts %q, want %d for %q", p.Answer, p.Facts["x"], x, p.Question)
		}
	}
}

func TestRegressionParallelLinesHaveEqualSlopes(t *testing.T) {
	re := regexp.MustCompile(`Two parallel lines have slopes (-?\d+) and (-?\d+)\. What is their slope difference\?`)
	g := &w25Gen{kind: "parallel"}
	for i := 0; i < 200; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("could not read parallel slopes from %q", p.Question)
		}
		if m[1] != m[2] {
			t.Fatalf("parallel lines have unequal slopes in %q", p.Question)
		}
		if p.Answer != "0" {
			t.Fatalf("parallel slope difference = %q, want 0 for %q", p.Answer, p.Question)
		}
	}
}

func TestRegressionLawOfSinesSideFitsCircumcircle(t *testing.T) {
	re := regexp.MustCompile(`A side of length (\d+) is opposite angle A in a triangle with circumradius (\d+)\.`)
	g := &w25Gen{kind: "sines"}
	for i := 0; i < 300; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 2})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("could not read side and circumradius from %q", p.Question)
		}
		side, _ := strconv.Atoi(m[1])
		radius, _ := strconv.Atoi(m[2])
		if side <= 0 || side > 2*radius {
			t.Fatalf("side %d is not a chord of circumradius %d in %q", side, radius, p.Question)
		}
		diameter := 2 * radius
		want := diameter / mathutil.GCD(side, diameter)
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("answer %q, want %d for %q", p.Answer, want, p.Question)
		}
	}
}

func TestRegressionInverseTrigPrincipalValues(t *testing.T) {
	asinRe := regexp.MustCompile(`arcsin\(\\sin\((\d+)\^`)
	acosRe := regexp.MustCompile(`arccos\(\\cos\((\d+)\^`)
	g := &w25Gen{kind: "inverse_trig"}
	for kp := 1; kp <= 2; kp++ {
		var sawZero bool
		for i := 0; i < 1000; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			var angle int
			if kp == 1 {
				m := asinRe.FindStringSubmatch(p.Question)
				if m == nil {
					t.Fatalf("could not read angle from %q", p.Question)
				}
				angle, _ = strconv.Atoi(m[1])
				want := 180 - angle
				if p.Answer != strconv.Itoa(want) {
					t.Fatalf("arcsin answer %q, want %d for %q", p.Answer, want, p.Question)
				}
				continue
			}
			m := acosRe.FindStringSubmatch(p.Question)
			if m == nil {
				t.Fatalf("could not read angle from %q", p.Question)
			}
			angle, _ = strconv.Atoi(m[1])
			want := 360 - angle
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("arccos answer %q, want %d for %q", p.Answer, want, p.Question)
			}
			if want == 0 {
				sawZero = true
			}
		}
		if kp == 2 && !sawZero {
			t.Fatal("expected an arccos(1) case with principal value 0 degrees")
		}
	}
}

func TestRegressionExponentialQuestionsPrintParameters(t *testing.T) {
	fitRe := regexp.MustCompile(`An exponential model multiplies by (\d+) each step\. After (\d+) steps the multiplier is (\d+) to what power\?`)
	fit := &w25Gen{kind: "fitting"}
	for i := 0; i < 200; i++ {
		p := fit.Generate(generator.GeneratorContext{KPOrdinal: 1})
		m := fitRe.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("could not read exponential fitting givens from %q", p.Question)
		}
		factor, _ := strconv.Atoi(m[1])
		steps, _ := strconv.Atoi(m[2])
		base, _ := strconv.Atoi(m[3])
		if factor <= 1 || base != factor || p.Answer != strconv.Itoa(steps) {
			t.Fatalf("inconsistent exponential fitting question %q with answer %q", p.Question, p.Answer)
		}
	}

	crossRe := regexp.MustCompile(`How many times does the graph of \$y=(\d+)\^x\$ cross the horizontal line \$y=(\d+)\$\?`)
	cross := &w25Gen{kind: "expineq"}
	for i := 0; i < 200; i++ {
		p := cross.Generate(generator.GeneratorContext{KPOrdinal: 3})
		m := crossRe.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("could not read exponential crossing givens from %q", p.Question)
		}
		base, _ := strconv.Atoi(m[1])
		height, _ := strconv.Atoi(m[2])
		if base <= 1 || height <= 0 || p.Answer != "1" {
			t.Fatalf("inconsistent exponential crossing question %q with answer %q", p.Question, p.Answer)
		}
	}
}
