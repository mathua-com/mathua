package probability

import (
	"strconv"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

func wave26IDs() []string {
	return []string{
		"prob.stoch.quadratic_variation", "prob.stoch.ito_formula",
		"prob.stoch.ito_isometry", "prob.stoch.girsanov",
		"prob.stoch.fokker_planck", "prob.stoch.martingale_representation",
		"prob.stoch.levy_characterisation",
		"prob.stat.estimator", "prob.stat.bias", "prob.stat.consistency",
		"prob.stat.sufficiency", "prob.stat.cramer_rao", "prob.stat.mle",
		"prob.stat.confidence",
		"prob.mv.normal", "prob.mv.conditioning", "prob.mv.covariance",
		"prob.mv.dirichlet", "prob.mv.copula", "prob.mv.wishart",
		"prob.mv.elliptical",
		"prob.comb.coupon", "prob.comb.birthday", "prob.comb.occupancy",
		"prob.comb.records", "prob.comb.permutation", "prob.comb.hashing",
		"prob.comb.bins",
		"prob.rel.hazard", "prob.rel.survival", "prob.rel.weibull",
		"prob.rel.function", "prob.rel.mtbf", "prob.rel.series",
		"prob.rel.parallel",
	}
}

func wave26Registry(t *testing.T) *generator.Registry {
	t.Helper()
	reg := generator.NewRegistry()
	Register(reg)
	return reg
}

func wave26Fact(t *testing.T, p generator.Problem, key string) int {
	t.Helper()
	v, err := strconv.Atoi(p.Facts[key])
	if err != nil {
		t.Fatalf("%s: fact %q = %q is not an integer\nfacts: %v", p.Question, key, p.Facts[key], p.Facts)
	}
	return v
}

func wave26Factorial(n int) int {
	out := 1
	for i := 2; i <= n; i++ {
		out *= i
	}
	return out
}

func TestWave26AnswersAreIntegers(t *testing.T) {
	reg := wave26Registry(t)
	for _, id := range wave26IDs() {
		gen, err := reg.Get(id)
		if err != nil {
			t.Fatalf("registry: %v", err)
		}
		for kp := 1; kp <= 3; kp++ {
			for i := 0; i < 8; i++ {
				p := gen.Generate(generator.GeneratorContext{KPOrdinal: kp})
				if _, err := strconv.Atoi(p.Answer); err != nil {
					t.Fatalf("%s kp%d: answer %q is not an integer", id, kp, p.Answer)
				}
				if p.Facts["answer"] != p.Answer {
					t.Fatalf("%s kp%d: facts answer %q does not match %q", id, kp, p.Facts["answer"], p.Answer)
				}
				if p.Explanation == "" {
					t.Fatalf("%s kp%d: empty explanation", id, kp)
				}
				if p.KPOrdinal != kp {
					t.Fatalf("%s kp%d: ordinal %d", id, kp, p.KPOrdinal)
				}
			}
		}
	}
}

func TestWave26QuestionVariety(t *testing.T) {
	reg := wave26Registry(t)
	for _, id := range wave26IDs() {
		gen, err := reg.Get(id)
		if err != nil {
			t.Fatalf("registry: %v", err)
		}
		for kp := 1; kp <= 3; kp++ {
			seen := map[string]bool{}
			for i := 0; i < 12; i++ {
				seen[gen.Generate(generator.GeneratorContext{KPOrdinal: kp}).Question] = true
			}
			if len(seen) < 5 {
				t.Fatalf("%s kp%d: only %d distinct questions in 12 draws", id, kp, len(seen))
			}
		}
	}
}

type wave26Case struct {
	id   string
	want func(t *testing.T, p generator.Problem, kp int) int
}

func TestWave26AnswersRecompute(t *testing.T) {
	reg := wave26Registry(t)
	cases := []wave26Case{
		{"prob.stoch.quadratic_variation", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				c, tt := wave26Fact(t, p, "c"), wave26Fact(t, p, "t")
				return c * c * tt
			}
			return wave26Fact(t, p, "t")
		}},
		{"prob.stoch.ito_formula", func(t *testing.T, p generator.Problem, kp int) int {
			k, a := wave26Fact(t, p, "k"), wave26Fact(t, p, "a")
			if kp == 1 {
				return a * k * (k - 1) / 2
			}
			if kp == 2 {
				return k - 2
			}
			return a * wave26Fact(t, p, "t")
		}},
		{"prob.stoch.ito_isometry", func(t *testing.T, p generator.Problem, kp int) int {
			c, d := wave26Fact(t, p, "c"), wave26Fact(t, p, "d")
			tt, u := wave26Fact(t, p, "t"), wave26Fact(t, p, "u")
			if kp == 1 {
				return c * c
			}
			if kp == 2 {
				return c * c * tt
			}
			return c*c*tt + d*d*u
		}},
		{"prob.stoch.girsanov", func(t *testing.T, p generator.Problem, kp int) int {
			th, T := wave26Fact(t, p, "theta"), wave26Fact(t, p, "T")
			if kp == 1 {
				return -(th * th * T) / 2
			}
			if kp == 2 {
				return -th*wave26Fact(t, p, "k") - th*th*T/2
			}
			return wave26Fact(t, p, "mu") + th
		}},
		{"prob.stoch.fokker_planck", func(t *testing.T, p generator.Problem, kp int) int {
			sigma, th := wave26Fact(t, p, "sigma"), wave26Fact(t, p, "theta")
			if kp == 1 {
				return sigma * sigma / (2 * th)
			}
			if kp == 2 {
				return sigma * sigma / 2
			}
			return 2 * th * wave26Fact(t, p, "V")
		}},
		{"prob.stoch.martingale_representation", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "b")
			}
			if kp == 2 {
				return 2 * wave26Fact(t, p, "c")
			}
			return -wave26Fact(t, p, "a")
		}},
		{"prob.stoch.levy_characterisation", func(t *testing.T, p generator.Problem, kp int) int {
			c, tt := wave26Fact(t, p, "c"), wave26Fact(t, p, "t")
			if kp == 1 {
				return c * tt
			}
			if kp == 2 {
				return c * c * tt
			}
			return c * c
		}},
		{"prob.stat.estimator", func(t *testing.T, p generator.Problem, kp int) int {
			n := wave26Fact(t, p, "n")
			if kp == 1 {
				return wave26Fact(t, p, "sum") / n
			}
			if kp == 2 {
				return wave26Fact(t, p, "ss") / (n - 1)
			}
			return wave26Fact(t, p, "a") - wave26Fact(t, p, "b")
		}},
		{"prob.stat.bias", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "a") - wave26Fact(t, p, "b")
			}
			if kp == 2 {
				return wave26Fact(t, p, "mse") - wave26Fact(t, p, "v")
			}
			return wave26Fact(t, p, "obsVar") / wave26Fact(t, p, "n")
		}},
		{"prob.stat.consistency", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "obsVar") / wave26Fact(t, p, "n")
			}
			if kp == 2 {
				return wave26Fact(t, p, "c") / wave26Fact(t, p, "nn")
			}
			return wave26Fact(t, p, "c3") * wave26Fact(t, p, "k3")
		}},
		{"prob.stat.sufficiency", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "S") / wave26Fact(t, p, "n")
			}
			if kp == 2 {
				n, m := wave26Fact(t, p, "n2"), wave26Fact(t, p, "m")
				return (n + 1) * m / n
			}
			return wave26Fact(t, p, "k3") - 1
		}},
		{"prob.stat.cramer_rao", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return 4 * wave26Fact(t, p, "n")
			}
			if kp == 2 {
				return wave26Fact(t, p, "info") * wave26Fact(t, p, "n2")
			}
			return wave26Fact(t, p, "n3") * wave26Fact(t, p, "k")
		}},
		{"prob.stat.mle", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "T") / wave26Fact(t, p, "n")
			}
			if kp == 2 {
				return 4*wave26Fact(t, p, "s") - 2*wave26Fact(t, p, "n2")
			}
			return wave26Fact(t, p, "b") / (2 * wave26Fact(t, p, "k"))
		}},
		{"prob.stat.confidence", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return 2 * wave26Fact(t, p, "margin")
			}
			if kp == 2 {
				return 100 - wave26Fact(t, p, "level")
			}
			return wave26Fact(t, p, "sd") / wave26Fact(t, p, "k")
		}},
		{"prob.mv.normal", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "d") * wave26Fact(t, p, "v")
			}
			if kp == 2 {
				d, a := wave26Fact(t, p, "d"), wave26Fact(t, p, "a")
				return d * (1 + a*a)
			}
			return 2*wave26Fact(t, p, "v3") + 2*wave26Fact(t, p, "c3")
		}},
		{"prob.mv.conditioning", func(t *testing.T, p generator.Problem, kp int) int {
			d, k := wave26Fact(t, p, "d"), wave26Fact(t, p, "k")
			if kp == 1 {
				return d - k
			}
			a, b, c := wave26Fact(t, p, "a"), wave26Fact(t, p, "b"), wave26Fact(t, p, "c")
			if kp == 2 {
				return a - c*c/b
			}
			return a*b - c*c
		}},
		{"prob.mv.covariance", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				d, v, c := wave26Fact(t, p, "d"), wave26Fact(t, p, "v"), wave26Fact(t, p, "c")
				return d*v + d*(d-1)*c
			}
			if kp == 2 {
				return w26Pow(wave26Fact(t, p, "v"), wave26Fact(t, p, "d"))
			}
			a, b, cov := wave26Fact(t, p, "a"), wave26Fact(t, p, "b"), wave26Fact(t, p, "cov")
			return a*b - cov*cov
		}},
		{"prob.mv.dirichlet", func(t *testing.T, p generator.Problem, kp int) int {
			a, k, S := wave26Fact(t, p, "a"), wave26Fact(t, p, "k"), wave26Fact(t, p, "S")
			if kp == 1 {
				return S / a
			}
			if kp == 2 {
				return k * a
			}
			return S - a
		}},
		{"prob.mv.copula", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return w26Pow(2, wave26Fact(t, p, "d"))
			}
			th := wave26Fact(t, p, "theta")
			if kp == 2 {
				return th + 4
			}
			return th + 1
		}},
		{"prob.mv.wishart", func(t *testing.T, p generator.Problem, kp int) int {
			d := wave26Fact(t, p, "d")
			if kp == 1 {
				return d * wave26Fact(t, p, "nu")
			}
			if kp == 2 {
				return wave26Fact(t, p, "nu") * wave26Fact(t, p, "a")
			}
			return d * (d - 1) / 2
		}},
		{"prob.mv.elliptical", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "d") * wave26Fact(t, p, "v")
			}
			if kp == 2 {
				a, k := wave26Fact(t, p, "a"), wave26Fact(t, p, "k")
				return a * a / k
			}
			return 2*wave26Fact(t, p, "v3") + 2*wave26Fact(t, p, "c3")
		}},
		{"prob.comb.coupon", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Factorial(wave26Fact(t, p, "n"))
			}
			if kp == 2 {
				n, k := wave26Fact(t, p, "n"), wave26Fact(t, p, "k")
				return n / (n - k)
			}
			return wave26Fact(t, p, "n") * wave26Fact(t, p, "c")
		}},
		{"prob.comb.birthday", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				d := wave26Fact(t, p, "d")
				return (d - 1) * (d - 2)
			}
			if kp == 2 {
				return 3*wave26Fact(t, p, "d") - 2
			}
			k, d := wave26Fact(t, p, "k"), wave26Fact(t, p, "d")
			return (k * (k - 1) / 2) / d
		}},
		{"prob.comb.occupancy", func(t *testing.T, p generator.Problem, kp int) int {
			m, n := wave26Fact(t, p, "m"), wave26Fact(t, p, "n")
			if kp == 1 {
				return m / n
			}
			if kp == 2 {
				return w26Pow(n-1, m)
			}
			return w26Pow(n, m)
		}},
		{"prob.comb.records", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 || kp == 2 {
				num, den := w26HarmonicRatio(wave26Fact(t, p, "n"))
				if kp == 1 {
					return den
				}
				return num
			}
			return wave26Fact(t, p, "k") * wave26Fact(t, p, "j")
		}},
		{"prob.comb.permutation", func(t *testing.T, p generator.Problem, kp int) int {
			n := wave26Fact(t, p, "n")
			if kp == 1 {
				return wave26Factorial(n) / wave26Factorial(n-wave26Fact(t, p, "k"))
			}
			if kp == 2 {
				_, den := w26HarmonicRatio(n)
				return den
			}
			return wave26Factorial(n - 1)
		}},
		{"prob.comb.hashing", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				m, n := wave26Fact(t, p, "m"), wave26Fact(t, p, "n")
				return (m * (m - 1) / 2) / n
			}
			if kp == 2 {
				return wave26Fact(t, p, "m") / wave26Fact(t, p, "n")
			}
			n := wave26Fact(t, p, "n")
			return n * (n - 1)
		}},
		{"prob.comb.bins", func(t *testing.T, p generator.Problem, kp int) int {
			m, n := wave26Fact(t, p, "m"), wave26Fact(t, p, "n")
			if kp == 1 {
				return (m + n - 1) / n
			}
			if kp == 2 {
				return m / n
			}
			return w26Pow(n, m)
		}},
		{"prob.rel.hazard", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "n")
			}
			if kp == 2 {
				return wave26Fact(t, p, "t") / wave26Fact(t, p, "n")
			}
			a, b := wave26Fact(t, p, "a"), wave26Fact(t, p, "b")
			return a * b / (a + b)
		}},
		{"prob.rel.survival", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "n")
			}
			if kp == 2 {
				return wave26Fact(t, p, "n") * wave26Fact(t, p, "k")
			}
			return wave26Fact(t, p, "T") / 2
		}},
		{"prob.rel.weibull", func(t *testing.T, p generator.Problem, kp int) int {
			k, m := wave26Fact(t, p, "k"), wave26Fact(t, p, "m")
			if kp == 1 {
				return k * w26Pow(m, k-1)
			}
			if kp == 2 {
				n := wave26Fact(t, p, "n")
				return n * n
			}
			return w26Pow(m, k)
		}},
		{"prob.rel.function", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "n")
			}
			if kp == 2 {
				n := wave26Fact(t, p, "n")
				return n * n
			}
			ratio := wave26Fact(t, p, "t") / wave26Fact(t, p, "n")
			return ratio * ratio
		}},
		{"prob.rel.mtbf", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "n")
			}
			if kp == 2 {
				return wave26Fact(t, p, "T") / wave26Fact(t, p, "f")
			}
			return wave26Fact(t, p, "T") / wave26Fact(t, p, "m")
		}},
		{"prob.rel.series", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "a") * wave26Fact(t, p, "b")
			}
			n, a := wave26Fact(t, p, "n"), wave26Fact(t, p, "a")
			if kp == 2 {
				return a / n
			}
			return w26Pow(a, n)
		}},
		{"prob.rel.parallel", func(t *testing.T, p generator.Problem, kp int) int {
			if kp == 1 {
				return wave26Fact(t, p, "a") * wave26Fact(t, p, "b")
			}
			if kp == 2 {
				return w26Pow(wave26Fact(t, p, "a"), wave26Fact(t, p, "n"))
			}
			n := wave26Fact(t, p, "n")
			return w26Pow(2, n) - 1
		}},
	}
	if len(cases) != len(wave26IDs()) {
		t.Fatalf("case table has %d entries, want %d", len(cases), len(wave26IDs()))
	}
	for _, tc := range cases {
		gen, err := reg.Get(tc.id)
		if err != nil {
			t.Fatalf("%s: %v", tc.id, err)
		}
		for kp := 1; kp <= 3; kp++ {
			for i := 0; i < 6; i++ {
				p := gen.Generate(generator.GeneratorContext{KPOrdinal: kp})
				want := tc.want(t, p, kp)
				got, err := strconv.Atoi(p.Answer)
				if err != nil {
					t.Fatalf("%s kp%d: answer %q", tc.id, kp, p.Answer)
				}
				if got != want {
					t.Fatalf("%s kp%d: answer %d, want %d\nquestion: %s\nfacts: %v", tc.id, kp, got, want, p.Question, p.Facts)
				}
			}
		}
	}
}
