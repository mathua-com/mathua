package functionalanalysis

import (
	"fmt"
	"math"
	"strings"
	"testing"
)

func TestCStarPolySupNormCandidatesAndGrid(t *testing.T) {
	const steps = 10000
	for a := 1; a <= 14; a++ {
		for b := 1; b <= 10; b++ {
			if a >= 2*b {
				continue
			}
			p := genCStarPolySupNorm(3, a, b)

			gridMax := 0.0
			for i := 0; i <= steps; i++ {
				tt := float64(i) / float64(steps)
				value := math.Abs(float64(a)*tt - float64(b)*tt*tt)
				if value > gridMax {
					gridMax = value
				}
			}

			c0 := 0.0
			c1 := math.Abs(float64(a - b))
			vertex := float64(a*a) / float64(4*b)
			exact := math.Max(c0, math.Max(c1, vertex))
			if math.Abs(gridMax-exact) > 0.01 {
				t.Fatalf("a=%d b=%d: grid max %.6f disagrees with exact candidates max %.6f", a, b, gridMax, exact)
			}

			want := fmt.Sprintf("%.2f", math.Round(exact*100)/100)
			if p.Answer != want {
				t.Fatalf("a=%d b=%d: answer %q, want %q from max(|f(0)|=%g, |f(1)|=%g, a^2/(4b)=%g)", a, b, p.Answer, want, c0, c1, vertex)
			}
			for _, phrase := range []string{"|f(0)|=0", "|f(1)|", "a^2/(4b)"} {
				if !strings.Contains(p.Explanation, phrase) {
					t.Fatalf("a=%d b=%d: explanation %q does not mention %q", a, b, p.Explanation, phrase)
				}
			}
		}
	}

	p := genCStarPolySupNorm(3, 5, 8)
	if p.Answer != "3.00" {
		t.Fatalf("regression a=5 b=8: answer %q, want 3.00", p.Answer)
	}
	if !strings.Contains(p.Explanation, "25/32") || !strings.Contains(p.Explanation, "|5-8|=3") {
		t.Fatalf("regression a=5 b=8: explanation %q misses the endpoint or vertex candidate", p.Explanation)
	}
}
