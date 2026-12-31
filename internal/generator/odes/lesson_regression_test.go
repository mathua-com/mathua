package odes

import (
	"fmt"
	"math"
	"os"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/latex"
)

func lessonExample(t *testing.T, file, heading string) string {
	t.Helper()
	raw, err := os.ReadFile("../../../data/lessons/" + file)
	if err != nil {
		t.Fatal(err)
	}
	_, after, ok := strings.Cut(string(raw), heading+"\n")
	if !ok {
		t.Fatalf("missing %s in %s", heading, file)
	}
	body, _, _ := strings.Cut(after, "\n##")
	return body
}

// Check the worked examples themselves: the general theorem later in a lesson
// can be correct even when the example uses the opposite sign.
func TestODEWorkedSigns(t *testing.T) {
	t.Run("Green", func(t *testing.T) {
		jump := lessonExample(t, "teaching/ode.green.md", "## Worked: the jump across the spike")
		if !strings.Contains(jump, `G_{xx} = \delta`) || !strings.Contains(jump, `G_x(\xi^+)-G_x(\xi^-)=+1`) {
			t.Error("G'' = delta requires a positive unit jump")
		}
		body := lessonExample(t, "teaching/ode.green.md", "## Worked: piecewise G on the unit interval")
		// Right minus left slope is -xi - (1-xi) = -1. The positive tent
		// therefore inverts -d²/dx², not d²/dx². For f = -1 we need y'' = 1.
		for _, term := range []string{`-y'' = f`, `x(1-\xi)`, `\xi(1-x)`, `f = -1`, `x(x-1)/2`, `-y'' = -1`} {
			if !strings.Contains(body, term) {
				t.Errorf("missing %q in the signed Dirichlet example", term)
			}
		}
	})
	t.Run("Lindstedt", func(t *testing.T) {
		body := lessonExample(t, "authored/ode.asymptotic.lindstedt.md", "## Worked example")
		if !strings.Contains(body, `x_1=\tfrac{a^3}{32}(\cos3\tau-\cos\tau)`) ||
			strings.Contains(body, `x_1=-\tfrac{a^3}{32}`) {
			t.Fatal("orbit correction must have the positive sign matching the zero initial velocity")
		}
		// Independently integrate one quarter of the orbit from conservation of energy.
		const n = 64
		h := math.Pi / (2 * n)
		period := 0.0
		for i := 0; i < n; i++ {
			x := math.Sin((float64(i) + 0.5) * h)
			period += 4 * h / math.Sqrt(1+0.05*(1+x*x))
		}
		if !strings.Contains(body, fmt.Sprintf("%.4f", period)) {
			t.Fatalf("energy period %.4f missing", period)
		}
	})
	t.Run("InitialFinal", func(t *testing.T) {
		raw, err := os.ReadFile("../../../data/lessons/authored/ode.transforms.initial_final.md")
		if err != nil {
			t.Fatal(err)
		}
		text := string(raw)
		for _, term := range []string{
			`every pole of $sF(s)$ has $\Re s<0$`,
			`A simple pole of $F$ at zero is allowed`,
			`After cancellation $sF(s)=1/(s+2)$`,
		} {
			if !strings.Contains(text, term) {
				t.Errorf("missing corrected final-value condition %q", term)
			}
		}
		if strings.Contains(text, `All poles of the transform must lie in the open left half-plane`) {
			t.Error("the final-value condition must be stated for sF(s), not F(s)")
		}
	})
	t.Run("Coupled", func(t *testing.T) {
		raw, err := os.ReadFile("../../../data/lessons/authored/ode.systems.coupled.md")
		if err != nil {
			t.Fatal(err)
		}
		text := string(raw)
		if !strings.Contains(text, `2k/m`) || !strings.Contains(text, `For unit masses this is \(2k\).`) {
			t.Error("the relative mode squared frequency must retain the mass dependence")
		}
	})
}

func canonicalLesson(t *testing.T, id string) string {
	t.Helper()
	body, err := os.ReadFile("../../../data/lessons/authored/" + id + ".md")
	if err != nil {
		t.Fatal(err)
	}
	return latex.Canonicalize(string(body), latex.Authored)
}

func TestAB2StabilityLessons(t *testing.T) {
	// Extrapolate the two slopes linearly and integrate over one step.
	// The two basis histories give the columns of the step matrix.
	check := func(t *testing.T, z, linear, constant float64) {
		t.Helper()
		step := func(now, prev float64) float64 { return now + z*(now+(now-prev)/2) }
		trace, det := step(1, 0), -step(0, 1)
		if linear != -trace || constant != det || math.Abs(det) <= 1 {
			t.Fatalf("z=%g: got coefficients (%g, %g), want (-trace, det)=(%g, %g) with |det| > 1", z, linear, constant, -trace, det)
		}
	}
	t.Run("multistep", func(t *testing.T) {
		_, poly, _ := strings.Cut(canonicalLesson(t, "ode.numerical.multistep"), `\xi^2-`)
		var a, b, c float64
		if _, err := fmt.Sscanf(poly, `(1+%fz/%f)\xi+z/%f=0`, &a, &b, &c); err != nil {
			t.Fatal("missing AB2 characteristic equation on the test problem")
		}
		// The former scalar test gives 1/8 here, but the roots have product 7/4.
		const z = 7.0 / 2
		check(t, z, -(1 + a*z/b), z/c)
	})
	t.Run("stiff mode", func(t *testing.T) {
		_, example, _ := strings.Cut(canonicalLesson(t, "ode.stiff.a_stability"), "## Worked example")
		var rate, h, linear, constant float64
		if _, err := fmt.Sscanf(strings.TrimSpace(example), `Compare on $y'=%fy$, $h=%f$`, &rate, &h); err != nil {
			t.Fatal("missing test equation and step size")
		}
		_, poly, _ := strings.Cut(example, `\xi^2`)
		if _, err := fmt.Sscanf(poly, `%f\xi%f=0`, &linear, &constant); err != nil {
			t.Fatal("missing AB2 quadratic in the stiff comparison")
		}
		check(t, h*rate, linear, constant)
	})
}
