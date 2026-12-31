package complex

import (
	"fmt"
	"math"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

func TestResidueCountFromPrintedStatements(t *testing.T) {
	// Read the coefficient of (z-a)^(-1), not the constant term. In
	// particular e^z and sin(z)/z both start with 1 but have residue 0.
	checkPrintedCounts(t, "complex.adv.residue", map[string]bool{
		`$\operatorname{Res}(1/(z-a), a) = 0$`:               false,
		`$\operatorname{Res}(1/(z-a), a) = 1$`:               true,
		`$\operatorname{Res}(1/(z-a)^2, a) = 0$`:             true,
		`$\operatorname{Res}(1/(z-a)^2, a) = 1$`:             false,
		`$\operatorname{Res}(1/(z^2+1), i) = 1/(2i)$`:        true,
		`$\operatorname{Res}(1/z, 0) = 0$`:                   false,
		`$\operatorname{Res}(\sin z / z, 0) = 1$`:            false,
		`$\operatorname{Res}(e^z, 0) = 0$`:                   true,
		`$\operatorname{Res}(e^z, 0) = 1$`:                   false,
		`a removable singularity has residue 1`:              false,
		`a simple pole has residue $\lim (z-a) f(z)$`:        true,
		`residues depend on the chosen contour`:              false,
		`the residue is the coefficient $a_1$`:               false,
		`the residue theorem multiplies the sum by $2\pi i$`: true,
		`the residue theorem omits the factor $2\pi i$`:      false,
		`the sum of all residues on the Riemann sphere is 0`: true,
	})
}

func TestSchwarzCountFromPrintedStatements(t *testing.T) {
	// The map f(z)=z/2 has equality at zero without being a rotation.
	checkPrintedCounts(t, "complex.adv.schwarz_lemma", map[string]bool{
		`|f(z)| is at most |z| on the unit disc`:                            true,
		`|f(z)| is at least |z|`:                                            false,
		`|f'(0)| is at most 1`:                                              true,
		`|f'(0)| is at least 1`:                                             false,
		`if f'(0)=1 then f is the identity`:                                 true,
		`if equality holds at a nonzero point then f is a rotation`:         true,
		`the bound is strict at every nonzero point unless f is a rotation`: true,
		`equality at a nonzero point implies f is constant`:                 false,
		`the bound is equality everywhere`:                                  false,
		`it applies to holomorphic maps of the disc to itself with f(0)=0`:  true,
		`the lemma needs f(0)=1`:                                            false,
		`the lemma applies to maps of the plane to the disc`:                false,
		`it maps the disc onto the whole plane`:                             false,
		`the Schwarz-Pick lemma generalises it`:                             true,
		`disc automorphisms are Blaschke factors`:                           true,
		`every holomorphic disc map is a rotation`:                          false,
	})
}

func checkPrintedCounts(t *testing.T, id string, truth map[string]bool) {
	t.Helper()
	reg := generator.NewRegistry()
	Register(reg)
	seen := make(map[string]bool)
	for seed := 1; seed <= 1000; seed++ {
		p, err := reg.GenerateContext(id, generator.GeneratorContext{
			Seed: int64(seed), Difficulty: float64(seed%11) / 10,
		})
		if err != nil {
			t.Fatal(err)
		}
		lines := strings.Split(p.Question, "\n")
		if len(lines) != 10 {
			t.Fatalf("expected eight statements in %q", p.Question)
		}
		count := 0
		for i, line := range lines[1:9] {
			label := strings.TrimPrefix(line, fmt.Sprintf("(%c) ", 'a'+i))
			yes, ok := truth[label]
			if !ok {
				t.Fatalf("unrecognised statement %q", line)
			}
			seen[label] = true
			if yes {
				count++
			}
			// Opposite errors can cancel in the total.
			if !strings.Contains(p.Explanation, fmt.Sprintf("%s: %t,", label, yes)) {
				t.Fatalf("seed %d: %s should be %t", seed, label, yes)
			}
		}
		if p.Answer != strconv.Itoa(count) {
			t.Fatalf("seed %d: got %s, want %d for %s", seed, p.Answer, count, p.Question)
		}
	}
	if len(seen) != len(truth) {
		t.Fatalf("saw only %d of %d statements", len(seen), len(truth))
	}
}

func TestWindingFromPrintedContour(t *testing.T) {
	reg := generator.NewRegistry()
	Register(reg)
	numbers := regexp.MustCompile(`-?\d+`)
	for kp := 1; kp <= 3; kp++ {
		t.Run(fmt.Sprintf("KP%d", kp), func(t *testing.T) {
			var inside, outside bool
			for seed := 1; seed <= 1000; seed++ {
				p, err := reg.GenerateContext("complex.adv.winding", generator.GeneratorContext{
					Seed: int64(seed), Difficulty: float64(seed%11) / 10, KPOrdinal: kp,
				})
				if err != nil {
					t.Fatal(err)
				}
				// The map z -> z^n sends a positive circle of radius r
				// to a circle of radius r^n traversed n times.
				ns := numbers.FindAllString(p.Question, -1)
				n, r, a := 1, 1, 0
				switch {
				case kp == 1 && len(ns) == 2 && strings.Contains(p.Question, "unit circle"):
					n, _ = strconv.Atoi(ns[0])
					a, _ = strconv.Atoi(ns[1])
				case kp == 2 && len(ns) == 2 && strings.Contains(p.Question, "|z|"):
					r, _ = strconv.Atoi(ns[0])
					a, _ = strconv.Atoi(ns[1])
				case kp == 3 && len(ns) == 3 && strings.Contains(p.Question, "|z|"):
					n, _ = strconv.Atoi(ns[0])
					r, _ = strconv.Atoi(ns[1])
					a, _ = strconv.Atoi(ns[2])
				default:
					t.Fatalf("unexpected contour: %s", p.Question)
				}
				radius := math.Pow(float64(r), float64(n))
				distance := math.Abs(float64(a))
				if distance == radius {
					t.Fatalf("seed %d: index undefined on the curve: %s", seed, p.Question)
				}
				want := 0
				if distance < radius {
					inside = true
					want = n
				} else {
					outside = true
				}
				if !strings.Contains(p.Question, "once counterclockwise") {
					t.Fatalf("missing traversal direction: %s", p.Question)
				}
				if p.Answer != strconv.Itoa(want) {
					t.Fatalf("seed %d: got %s, want %d for %s", seed, p.Answer, want, p.Question)
				}
			}
			if !inside || (kp != 1 && !outside) {
				t.Fatal("missing interior or exterior case")
			}
		})
	}
}
