package trigonometry

import (
	"math/big"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

func issue1582GCD(a, b int) int {
	for b != 0 {
		a, b = b, a%b
	}
	if a < 0 {
		return -a
	}
	return a
}

func TestIssue1582RightTriangleConsistent(t *testing.T) {
	g := &rightTriangleGen{}
	re := regexp.MustCompile(`sides (\d+), (\d+), (\d+).*?(sin|cos|tan).*?length (\d+)`)
	for i := 0; i < 500; i++ {
		p := g.Generate(generator.GeneratorContext{Difficulty: 0.5})
		m := re.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected right triangle question: %q", p.Question)
		}
		a, _ := strconv.Atoi(m[1])
		b, _ := strconv.Atoi(m[2])
		hyp, _ := strconv.Atoi(m[3])
		fn := m[4]
		opp, _ := strconv.Atoi(m[5])
		if a*a+b*b != hyp*hyp {
			t.Fatalf("sides %d, %d, %d are not a right triangle", a, b, hyp)
		}
		var adj int
		switch opp {
		case a:
			adj = b
		case b:
			adj = a
		default:
			t.Fatalf("angle is opposite side %d, not a leg of %d and %d", opp, a, b)
		}
		var want string
		switch fn {
		case "sin":
			want = strconv.Itoa(opp) + "/" + strconv.Itoa(hyp)
		case "cos":
			want = strconv.Itoa(adj) + "/" + strconv.Itoa(hyp)
		default:
			want = strconv.Itoa(opp) + "/" + strconv.Itoa(adj)
		}
		if p.Answer != want {
			t.Fatalf("%s answered %s, want %s", p.Question, p.Answer, want)
		}
		if p.Facts["opp"] != strconv.Itoa(opp) || p.Facts["adj"] != strconv.Itoa(adj) || p.Facts["hyp"] != strconv.Itoa(hyp) {
			t.Fatalf("%s has inconsistent facts: %v", p.Question, p.Facts)
		}
	}
}

func TestIssue1582MultipleAngleRootCounts(t *testing.T) {
	g := &trigBridgeGen{kind: "multiple_angle"}
	reZero := regexp.MustCompile(`does (sin|cos)\((\d+)x\) = 0`)
	for i := 0; i < 300; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 2})
		m := reZero.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected multiple angle zero question: %q", p.Question)
		}
		b, _ := strconv.Atoi(m[2])
		want := 2 * b
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, want)
		}
	}

	reSin := regexp.MustCompile(`sin\((\d+)x\) = (-?\d+)`)
	sawImpossible, sawPossible := false, false
	for i := 0; i < 400; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		m := reSin.FindStringSubmatch(p.Question)
		if m == nil {
			t.Fatalf("unexpected multiple angle sine question: %q", p.Question)
		}
		b, _ := strconv.Atoi(m[1])
		c, _ := strconv.Atoi(m[2])
		var want int
		switch {
		case c > 1 || c < -1:
			want = 0
			sawImpossible = true
		case c == 1 || c == -1:
			want = b
			sawPossible = true
		default:
			want = 2 * b
			sawPossible = true
		}
		if p.Answer != strconv.Itoa(want) {
			t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, want)
		}
	}
	if !sawImpossible || !sawPossible {
		t.Fatalf("multiple angle kp3 did not cover both solvable and impossible equations")
	}
}

func TestIssue1582HyperbolicAdditionValidRationals(t *testing.T) {
	g := &w9TrigGen{kind: "hyperbolic_addition"}
	checkPair := func(p generator.Problem, prefix string) {
		t.Helper()
		s := w9TestInt(t, p, prefix+"sinh_num")
		d := w9TestInt(t, p, prefix+"sinh_den")
		c := w9TestInt(t, p, prefix+"cosh_num")
		cd := w9TestInt(t, p, prefix+"cosh_den")
		if d <= 0 || cd <= 0 {
			t.Fatalf("%s has a nonpositive denominator: %v", p.Question, p.Facts)
		}
		if c*c-s*s != d*d || cd != d {
			t.Fatalf("%s gives sinh=%d/%d and cosh=%d/%d, violating cosh^2 - sinh^2 = 1", p.Question, s, d, c, cd)
		}
		if issue1582GCD(s, d) != 1 || issue1582GCD(c, d) != 1 {
			t.Fatalf("%s gives an unreduced hyperbolic pair: %v", p.Question, p.Facts)
		}
	}
	for kp := 1; kp <= 3; kp++ {
		for i := 0; i < 120; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			if kp == 3 {
				checkPair(p, "1_")
				checkPair(p, "2_")
			} else {
				checkPair(p, "")
			}
			want := w9TestHyperbolicAnswer(t, kp, p)
			if p.Answer != want {
				t.Fatalf("%s answered %s, want %s", p.Question, p.Answer, want)
			}
			if !strings.Contains(p.Question, "(enter an exact fraction)") {
				t.Fatalf("%s does not ask for an exact fraction", p.Question)
			}
		}
	}
}

func TestIssue1582SphericalAnglesExceed180(t *testing.T) {
	polar := &w9TrigGen{kind: "spherical_polar"}
	for i := 0; i < 300; i++ {
		p := polar.Generate(generator.GeneratorContext{KPOrdinal: 3})
		a, b, c := w9TestInt(t, p, "A"), w9TestInt(t, p, "B"), w9TestInt(t, p, "C")
		if a+b+c <= 180 {
			t.Fatalf("%s has an impossible spherical triangle angle sum %d", p.Question, a+b+c)
		}
		if p.Answer != strconv.Itoa(540-(a+b+c)) {
			t.Fatalf("%s answered %s for angles %d, %d, %d", p.Question, p.Answer, a, b, c)
		}
	}

	right := &w9TrigGen{kind: "spherical_right"}
	for i := 0; i < 300; i++ {
		p := right.Generate(generator.GeneratorContext{KPOrdinal: 1})
		a, b := w9TestInt(t, p, "A"), w9TestInt(t, p, "B")
		if a+b+90 <= 180 {
			t.Fatalf("%s has an impossible right spherical triangle with angles %d, %d and 90", p.Question, a, b)
		}
		if p.Answer != strconv.Itoa(a+b) {
			t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, a+b)
		}
	}

	excess := &w8TrigRemainingGen{kind: "spherical_excess"}
	for i := 0; i < 300; i++ {
		p := excess.Generate(generator.GeneratorContext{KPOrdinal: 1})
		a, b, c := w8RTInt(t, p, "A"), w8RTInt(t, p, "B"), w8RTInt(t, p, "C")
		if a+b+c <= 180 || a >= 180 || b >= 180 || c >= 180 {
			t.Fatalf("%s has impossible spherical angles %d, %d and %d", p.Question, a, b, c)
		}
		if p.Answer != strconv.Itoa(a+b+c-180) {
			t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, a+b+c-180)
		}
	}
}

func TestIssue1582FactoredEquationCounts(t *testing.T) {
	g := &w9TrigGen{kind: "factoring"}
	for kp := 1; kp <= 3; kp++ {
		for i := 0; i < 100; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			n := w9TestInt(t, p, "N")
			want := 2 * n
			if kp == 1 {
				want = 4 * n
			}
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("%s kp%d answered %s, want %d", p.Question, kp, p.Answer, want)
			}
		}
	}
}

func TestIssue1582DampedExponentSign(t *testing.T) {
	g := &w9TrigGen{kind: "damping"}
	for i := 0; i < 200; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 3})
		k, ts := w9TestInt(t, p, "k"), w9TestInt(t, p, "t")
		if p.Answer != strconv.Itoa(-k*ts) {
			t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, -k*ts)
		}
	}
}

func TestIssue1582GudermannianReducedFraction(t *testing.T) {
	g := &w8TrigRemainingGen{kind: "gudermannian"}
	for kp := 1; kp <= 2; kp++ {
		for i := 0; i < 200; i++ {
			p := g.Generate(generator.GeneratorContext{KPOrdinal: kp})
			k := w8RTInt(t, p, "k")
			num, den := w8RTInt(t, p, "num"), w8RTInt(t, p, "den")
			if den <= 0 || issue1582GCD(num, den) != 1 {
				t.Fatalf("%s gives unreduced fraction %d/%d", p.Question, num, den)
			}
			if num*2*k != (k*k-1)*den {
				t.Fatalf("%s gives %d/%d, not equal to (%d-1/%d)/2", p.Question, num, den, k, k)
			}
			want := num
			if kp == 2 {
				want = den
			}
			if p.Answer != strconv.Itoa(want) {
				t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, want)
			}
			if !strings.Contains(p.Question, "lowest terms") {
				t.Fatalf("%s does not ask for lowest terms", p.Question)
			}
		}
	}
}

func TestIssue1582SphericalFractionsReduced(t *testing.T) {
	g := &w8TrigRemainingGen{kind: "spherical_cosines"}
	for i := 0; i < 400; i++ {
		p := g.Generate(generator.GeneratorContext{KPOrdinal: 1})
		ca := big.NewRat(int64(w8RTInt(t, p, "cos_a_num")), int64(w8RTInt(t, p, "cos_a_den")))
		sa := big.NewRat(int64(w8RTInt(t, p, "sin_a_num")), int64(w8RTInt(t, p, "sin_a_den")))
		cb := big.NewRat(int64(w8RTInt(t, p, "cos_b_num")), int64(w8RTInt(t, p, "cos_b_den")))
		sb := big.NewRat(int64(w8RTInt(t, p, "sin_b_num")), int64(w8RTInt(t, p, "sin_b_den")))
		cC := big.NewRat(int64(w8RTInt(t, p, "cos_C_num")), int64(w8RTInt(t, p, "cos_C_den")))
		want := new(big.Rat).Add(
			new(big.Rat).Mul(ca, cb),
			new(big.Rat).Mul(new(big.Rat).Mul(sa, sb), cC),
		)
		num, den := w8RTInt(t, p, "cos_c_num"), w8RTInt(t, p, "cos_c_den")
		if den <= 0 || issue1582GCD(num, den) != 1 {
			t.Fatalf("%s gives unreduced cos c = %d/%d", p.Question, num, den)
		}
		if new(big.Rat).SetFrac64(int64(num), int64(den)).Cmp(want) != 0 {
			t.Fatalf("%s gives cos c = %d/%d, want %s", p.Question, num, den, want.RatString())
		}
		if p.Answer != strconv.Itoa(num) {
			t.Fatalf("%s answered %s, want %d", p.Question, p.Answer, num)
		}
	}
}
