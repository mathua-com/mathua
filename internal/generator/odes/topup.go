package odes

import (
	"fmt"
	"math/rand"
	"strconv"

	"github.com/chuma-beep/mathua/internal/generator"
)

type forcedOscillationGen struct{}

func (g *forcedOscillationGen) Generate(ctx generator.GeneratorContext) generator.Problem {
	o := odeBridgeOrdinal(ctx)
	s := 2 + rand.Intn(5)
	m := 1 + rand.Intn(4)
	switch o {
	case 1:
		return generator.Problem{
			Question:    fmt.Sprintf("An undamped oscillator has mass %d and stiffness %d. What is its natural frequency? (enter a number)", m, m*s*s),
			Answer:      strconv.Itoa(s),
			Explanation: fmt.Sprintf("The natural frequency is the square root of k/m, which is the square root of %d, equal to %d.", s*s, s),
			KPOrdinal:   o,
			Facts:       map[string]string{"answer": strconv.Itoa(s)},
		}
	case 2:
		ans := fmt.Sprintf("%.2f", 2/float64(s))
		return generator.Problem{
			Question:    fmt.Sprintf("An oscillator has natural angular frequency %d. What is the coefficient of pi in its natural period? Round to two decimal places.", s),
			Answer:      ans,
			Explanation: fmt.Sprintf(`Since \(T = 2\pi/%d\), the coefficient of \(\pi\) is \(2/%d\), or %s to two decimal places.`, s, s, ans),
			KPOrdinal:   o,
			Facts:       map[string]string{"answer": ans},
		}
	default:
		ans := 2 * s
		return generator.Problem{
			Question:    fmt.Sprintf(`For \(y'' + %d y = \cos(%d t)\), a particular solution is \(y_p = t\sin(%d t)/D\). What is \(D\)?`, s*s, s, s),
			Answer:      strconv.Itoa(ans),
			Explanation: fmt.Sprintf(`Substitution gives \(y_p'' + %d y_p = (%d/D)\cos(%d t)\). Matching the unit forcing amplitude gives \(D = %d\).`, s*s, ans, s, ans),
			KPOrdinal:   o,
			Facts:       map[string]string{"answer": strconv.Itoa(ans)},
		}
	}
}
