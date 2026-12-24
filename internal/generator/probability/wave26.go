package probability

// Wave 26 probability: stochastic calculus, statistics, multivariate models,
// combinatorial probability and reliability. Every family answers an integer
// and publishes the parameters it drew.

import (
	"fmt"
	"math/rand"
	"strconv"

	"github.com/chuma-beep/mathua/internal/generator"
)

func registerWave26(reg *generator.Registry) {
	for id, kind := range map[string]string{
		"prob.stoch.quadratic_variation":       "qv",
		"prob.stoch.ito_formula":               "ito",
		"prob.stoch.ito_isometry":              "isometry",
		"prob.stoch.girsanov":                  "girsanov",
		"prob.stoch.fokker_planck":             "fokker",
		"prob.stoch.martingale_representation": "martrep",
		"prob.stoch.levy_characterisation":     "levy",
		"prob.stat.estimator":                  "estimator",
		"prob.stat.bias":                       "bias",
		"prob.stat.consistency":                "consistency",
		"prob.stat.sufficiency":                "sufficiency",
		"prob.stat.cramer_rao":                 "cramer",
		"prob.stat.mle":                        "mle",
		"prob.stat.confidence":                 "confidence",
		"prob.mv.normal":                       "mvnormal",
		"prob.mv.conditioning":                 "conditioning",
		"prob.mv.covariance":                   "covariance",
		"prob.mv.dirichlet":                    "mvdiri",
		"prob.mv.copula":                       "copula",
		"prob.mv.wishart":                      "wishart",
		"prob.mv.elliptical":                   "elliptical",
		"prob.comb.coupon":                     "coupon",
		"prob.comb.birthday":                   "birthday",
		"prob.comb.occupancy":                  "occupancy",
		"prob.comb.records":                    "records",
		"prob.comb.permutation":                "permutation",
		"prob.comb.hashing":                    "hashing",
		"prob.comb.bins":                       "bins",
		"prob.rel.hazard":                      "hazard",
		"prob.rel.survival":                    "survival",
		"prob.rel.weibull":                     "weibull",
		"prob.rel.function":                    "reliability",
		"prob.rel.mtbf":                        "mtbf",
		"prob.rel.series":                      "series",
		"prob.rel.parallel":                    "parallel",
	} {
		reg.Register(id, &w26Gen{kind: kind})
	}
}

type w26Gen struct{ kind string }

func (g *w26Gen) Generate(ctx generator.GeneratorContext) generator.Problem {
	kp := ctx.KPOrdinal
	if kp < 1 || kp > 3 {
		kp = 1 + rand.Intn(3)
	}
	switch g.kind {
	case "qv":
		return w26QV(kp)
	case "ito":
		return w26Ito(kp)
	case "isometry":
		return w26Isometry(kp)
	case "girsanov":
		return w26Girsanov(kp)
	case "fokker":
		return w26Fokker(kp)
	case "martrep":
		return w26MartRep(kp)
	case "levy":
		return w26Levy(kp)
	case "estimator":
		return w26Estimator(kp)
	case "bias":
		return w26Bias(kp)
	case "consistency":
		return w26Consistency(kp)
	case "sufficiency":
		return w26Sufficiency(kp)
	case "cramer":
		return w26Cramer(kp)
	case "mle":
		return w26MLE(kp)
	case "confidence":
		return w26Confidence(kp)
	case "mvnormal":
		return w26MVNormal(kp)
	case "conditioning":
		return w26Conditioning(kp)
	case "covariance":
		return w26Covariance(kp)
	case "mvdiri":
		return w26Dirichlet(kp)
	case "copula":
		return w26Copula(kp)
	case "wishart":
		return w26Wishart(kp)
	case "elliptical":
		return w26Elliptical(kp)
	case "coupon":
		return w26Coupon(kp)
	case "birthday":
		return w26Birthday(kp)
	case "occupancy":
		return w26Occupancy(kp)
	case "records":
		return w26Records(kp)
	case "permutation":
		return w26Permutation(kp)
	case "hashing":
		return w26Hashing(kp)
	case "bins":
		return w26Bins(kp)
	case "hazard":
		return w26Hazard(kp)
	case "survival":
		return w26Survival(kp)
	case "weibull":
		return w26Weibull(kp)
	case "reliability":
		return w26Reliability(kp)
	case "mtbf":
		return w26MTBF(kp)
	case "series":
		return w26Series(kp)
	case "parallel":
		return w26Parallel(kp)
	}
	return w26P(kp, "What is 2 + 2? (enter a number)", "4", "2 + 2 = 4.", nil)
}

func w26N(lo, hi int) int { return lo + rand.Intn(hi-lo+1) }

func w26P(o int, q, a, ex string, f map[string]string) generator.Problem {
	if f == nil {
		f = map[string]string{}
	}
	f["answer"] = a
	return generator.Problem{Question: q, Answer: a, Explanation: ex, Facts: f, KPOrdinal: o}
}

func w26I(f map[string]string, k string, v int) { f[k] = strconv.Itoa(v) }

func w26Pow(b, e int) int {
	out := 1
	for i := 0; i < e; i++ {
		out *= b
	}
	return out
}

func w26Fact(n int) int {
	out := 1
	for i := 2; i <= n; i++ {
		out *= i
	}
	return out
}

func w26Binom(n, k int) int {
	if k < 0 || k > n {
		return 0
	}
	if k > n-k {
		k = n - k
	}
	out := 1
	for i := 1; i <= k; i++ {
		out = out * (n - k + i) / i
	}
	return out
}

func w26QV(o int) generator.Problem {
	c := w26N(1, 5)
	t := w26N(2, 20)
	n := w26N(2, 10)
	f := map[string]string{}
	w26I(f, "c", c)
	w26I(f, "t", t)
	w26I(f, "n", n)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For the process $X_s = %d B_s$, where $B$ is standard Brownian motion, what is the quadratic variation of $X$ on $[0,%d]$?", c, t), strconv.Itoa(c*c*t), "Quadratic variation scales by the square of the constant, so the quadratic variation of \\(c B\\) on an interval of length \\(t\\) is \\(c^2 t\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("Standard Brownian motion $B$ is observed on $[0,%d]$. The interval is split into %d equal subintervals. What is the expected sum of squared increments of $B$ over the partition?", t, n), strconv.Itoa(t), "Each subinterval of length \\(t/n\\) has expected squared increment \\(t/n\\). Summing over \\(n\\) subintervals gives \\(t\\).", f)
	default:
		return w26P(o, fmt.Sprintf("Standard Brownian motion $B$ is observed on $[0,%d]$ with a partition into %d equal subintervals. What is %d times the expected squared increment of $B$ on one subinterval?", t, n, n), strconv.Itoa(t), "One subinterval has length \\(t/n\\) and expected squared increment \\(t/n\\). Multiplying by \\(n\\) gives \\(t\\).", f)
	}
}

func w26Ito(o int) generator.Problem {
	k := w26N(3, 7)
	a := w26N(1, 6)
	t := w26N(2, 10)
	f := map[string]string{}
	w26I(f, "k", k)
	w26I(f, "a", a)
	w26I(f, "t", t)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For $f(x)=%d x^{%d}$ and standard Brownian motion $B$, Ito's formula gives a drift term of the form $C B_t^{%d}\\,dt$. What is the integer coefficient $C$?", a, k, k-2), strconv.Itoa(a*k*(k-1)/2), "Since \\(f''(x)=a k(k-1)x^{k-2}\\), the Ito correction is half of \\(f''(B_t)\\,dt\\), so \\(C=a k(k-1)/2\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("For $f(x)=%d x^{%d}$ and standard Brownian motion $B$, what is the exponent of $B_t$ in the $dt$ term of Ito's formula for $f(B_t)$?", a, k), strconv.Itoa(k-2), "The second derivative of \\(a x^k\\) is proportional to \\(x^{k-2}\\), so the drift term contains \\(B_t^{k-2}\\,dt\\).", f)
	default:
		return w26P(o, fmt.Sprintf("For $f(x)=%d x^2$ and standard Brownian motion with $B_0=0$, what is $E[f(B_t)]$ at $t=%d$?", a, t), strconv.Itoa(a*t), "Because \\(E[B_t^2]=t\\), we have \\(E[f(B_t)]=a E[B_t^2]=a t\\).", f)
	}
}

func w26Isometry(o int) generator.Problem {
	c := w26N(1, 8)
	d := w26N(1, 8)
	t := w26N(2, 10)
	u := w26N(2, 10)
	f := map[string]string{}
	w26I(f, "c", c)
	w26I(f, "d", d)
	w26I(f, "t", t)
	w26I(f, "u", u)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("An Ito integral has constant deterministic integrand %d on $[0,1]$. What is the expected value of its square?", c), strconv.Itoa(c*c), "By the Ito isometry, the expected square is the integral of the squared integrand, which is \\(c^2\\) on an interval of length one.", f)
	case 2:
		return w26P(o, fmt.Sprintf("An Ito integral has constant deterministic integrand %d on $[0,%d]$. What is its variance?", c, t), strconv.Itoa(c*c*t), "The Ito isometry gives variance \\(\\int_0^t c^2\\,ds=c^2 t\\).", f)
	default:
		return w26P(o, fmt.Sprintf("An Ito integral has deterministic integrand %d on $[0,%d]$ and %d on $(%d,%d]$. What is its variance?", c, t, d, t, t+u), strconv.Itoa(c*c*t+d*d*u), "The Ito isometry adds the squared integrand over each interval: \\(c^2 t+d^2 u\\).", f)
	}
}

func w26Girsanov(o int) generator.Problem {
	theta := 2 * w26N(1, 6)
	T := w26N(2, 10)
	k := w26N(1, 8)
	mu := w26N(1, 12)
	f := map[string]string{}
	w26I(f, "theta", theta)
	w26I(f, "T", T)
	w26I(f, "k", k)
	w26I(f, "mu", mu)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("The Girsanov density for a shift $\\theta=%d$ at time $T=%d$ has exponent $-\\theta B_T - \\frac{1}{2}\\theta^2 T$. What is the value of the term $-\\frac{1}{2}\\theta^2 T$?", theta, T), strconv.Itoa(-theta*theta*T/2), "Substitute \\(\\theta\\) and \\(T\\): \\(-\\frac{1}{2}\\theta^2 T\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("The Girsanov density for a shift $\\theta=%d$ at time $T=%d$ has exponent $-\\theta B_T - \\frac{1}{2}\\theta^2 T$. If $B_T=%d$, what is the value of the exponent?", theta, T, k), strconv.Itoa(-theta*k-theta*theta*T/2), "Evaluate both terms at \\(B_T=k\\): \\(-\\theta k-\\frac{1}{2}\\theta^2 T\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A Brownian motion with drift %d is shifted by a Girsanov drift %d. What is the drift of the new process?", mu, theta), strconv.Itoa(mu+theta), "The Girsanov measure change adds the shift to the drift, so the new drift is the sum of the original drift and the shift.", f)
	}
}

func w26Fokker(o int) generator.Problem {
	theta := w26N(1, 8)
	m := w26N(1, 6)
	sigma := 2 * theta * m
	V := w26N(1, 12)
	f := map[string]string{}
	w26I(f, "theta", theta)
	w26I(f, "m", m)
	w26I(f, "sigma", sigma)
	w26I(f, "V", V)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For the Ornstein-Uhlenbeck process $dX_t=-\\theta X_t\\,dt+\\sigma\\,dB_t$ with $\\theta=%d$ and $\\sigma=%d$, what is its stationary variance $\\sigma^2/(2\\theta)$?", theta, sigma), strconv.Itoa(sigma*sigma/(2*theta)), "The stationary density solves the Fokker-Planck equation and has variance \\(\\sigma^2/(2\\theta)\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("A diffusion has noise coefficient $\\sigma=%d$. Its Fokker-Planck diffusion term is $D p_{xx}$ with $D=\\sigma^2/2$. What is $D$?", sigma), strconv.Itoa(sigma*sigma/2), "Square \\(\\sigma\\) and divide by two to get the diffusion coefficient \\(D\\).", f)
	default:
		return w26P(o, fmt.Sprintf("For the Ornstein-Uhlenbeck process with $\\theta=%d$ and stationary variance %d, what is $\\sigma^2$?", theta, V), strconv.Itoa(2*theta*V), "Rearranging the stationary variance formula \\(V=\\sigma^2/(2\\theta)\\) gives \\(\\sigma^2=2\\theta V\\).", f)
	}
}

func w26MartRep(o int) generator.Problem {
	a := w26N(1, 10)
	b := w26N(1, 10)
	c := w26N(1, 8)
	f := map[string]string{}
	w26I(f, "a", a)
	w26I(f, "b", b)
	w26I(f, "c", c)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A Brownian martingale has the form $M_t=%d+%d B_t$, where $B$ is standard Brownian motion. In the martingale representation $M_t=M_0+\\int_0^t \\phi_s\\,dB_s$, what is the constant integrand $\\phi_t$?", a, b), strconv.Itoa(b), "The martingale representation reads the coefficient of \\(dB_t\\) from the martingale dynamics, which is \\(b\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("For standard Brownian motion $B$, consider $M_t=%d B_t+%d(B_t^2-t)$. In the martingale representation, the integrand is $\\phi_t=%d+\\phi_1 B_t$. What is $\\phi_1$?", b, c, b), strconv.Itoa(2*c), "Since \\(d(B_t^2-t)=2B_t\\,dB_t\\), the integrand has coefficient \\(2c\\) on \\(B_t\\).", f)
	default:
		return w26P(o, fmt.Sprintf("For standard Brownian motion $B$, the process $M_t=%d B_t^2+b t$ is a martingale for one constant $b$. What is $b$?", a), strconv.Itoa(-a), "The drift of \\(a B_t^2\\) is \\(a\\,dt\\), so the total drift vanishes when \\(a+b=0\\).", f)
	}
}

func w26Levy(o int) generator.Problem {
	c := w26N(2, 10)
	t := w26N(2, 12)
	f := map[string]string{}
	w26I(f, "c", c)
	w26I(f, "t", t)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A continuous local martingale $M$ with $M_0=0$ satisfies $[M]_s=%d s$ for every $s\\ge 0$. What is $\\operatorname{Var}(M_{%d})$?", c, t), strconv.Itoa(c*t), "Because \\(M_0=0\\) and \\(M\\) is a martingale, \\(E[M_t^2]=E[[M]_t]\\), so the variance is \\(c t\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("Let $M_s=%d B_s$ for standard Brownian motion $B$. What is the quadratic variation $[M]_{%d}$?", c, t), strconv.Itoa(c*c*t), "Scaling Brownian motion by \\(c\\) multiplies its quadratic variation by \\(c^2\\), so \\([M]_t=c^2 t\\).", f)
	default:
		return w26P(o, fmt.Sprintf("Let $M_s=%d B_s$ for standard Brownian motion $B$. For any $s>0$, what is $[M]_s/s$?", c), strconv.Itoa(c*c), "Quadratic variation of \\(c B\\) on an interval of length \\(s\\) is \\(c^2 s\\), so dividing by \\(s\\) leaves \\(c^2\\).", f)
	}
}

func w26Estimator(o int) generator.Problem {
	n := w26N(2, 12)
	m := w26N(1, 20)
	sum := n * m
	s := w26N(1, 15)
	ss := s * (n - 1)
	a := w26N(1, 20)
	b := w26N(0, 15)
	if a == b {
		a++
	}
	f := map[string]string{}
	w26I(f, "n", n)
	w26I(f, "sum", sum)
	w26I(f, "ss", ss)
	w26I(f, "a", a)
	w26I(f, "b", b)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("An estimator is the average of %d observations whose sum is %d. What is the sample mean?", n, sum), strconv.Itoa(sum/n), "The sample mean divides the sum by the number of observations.", f)
	case 2:
		return w26P(o, fmt.Sprintf("An unbiased variance estimator uses %d observations whose sum of squared deviations from the sample mean is %d. What is the unbiased sample variance?", n, ss), strconv.Itoa(ss/(n-1)), "Unbiasedness divides the sum of squared deviations by \\(n-1\\).", f)
	default:
		return w26P(o, fmt.Sprintf("An estimator $T$ has expected value %d for a parameter whose true value is %d. What is its bias $E[T]-\\theta$?", a, b), strconv.Itoa(a-b), "Bias is expected value minus the true parameter value: \\(E[T]-\\theta\\).", f)
	}
}

func w26Bias(o int) generator.Problem {
	a := w26N(1, 20)
	b := w26N(0, 15)
	if a == b {
		a++
	}
	v := w26N(1, 20)
	bias2 := w26N(1, 10)
	mse := v + bias2
	n := w26N(2, 10)
	k := w26N(1, 10)
	obsVar := n * k * k
	f := map[string]string{}
	w26I(f, "a", a)
	w26I(f, "b", b)
	w26I(f, "v", v)
	w26I(f, "mse", mse)
	w26I(f, "var", v)
	w26I(f, "n", n)
	w26I(f, "obsVar", obsVar)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("An estimator has expected value %d and targets the parameter value %d. What is its bias?", a, b), strconv.Itoa(a-b), "Bias is \\(E[T]-\\theta\\), which is the expected value minus the true parameter value.", f)
	case 2:
		return w26P(o, fmt.Sprintf("An estimator has variance %d and mean squared error %d. What is the square of its bias?", v, mse), strconv.Itoa(mse-v), "Mean squared error is variance plus squared bias, so squared bias is \\(MSE-\\operatorname{Var}\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A sample mean averages %d independent observations, each with variance %d. What is the variance of the sample mean?", n, obsVar), strconv.Itoa(obsVar/n), "Averaging \\(n\\) independent observations divides their common variance by \\(n\\).", f)
	}
}

func w26Consistency(o int) generator.Problem {
	n := w26N(2, 10)
	k := w26N(1, 10)
	obsVar := n * k
	nn := w26N(1, 8)
	kk := w26N(2, 10)
	mseC := nn * kk
	c3 := w26N(1, 10)
	k3 := w26N(2, 10)
	f := map[string]string{}
	w26I(f, "n", n)
	w26I(f, "obsVar", obsVar)
	w26I(f, "c", mseC)
	w26I(f, "nn", nn)
	w26I(f, "k", k)
	w26I(f, "kk", kk)
	w26I(f, "c3", c3)
	w26I(f, "k3", k3)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("An estimator averages %d independent observations, each with variance %d. What is the variance of the estimator?", n, obsVar), strconv.Itoa(obsVar/n), "The variance of a sample mean of \\(n\\) independent observations is the observation variance divided by \\(n\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("An estimator has mean squared error %d/n. At sample size %d, what is its mean squared error?", mseC, nn), strconv.Itoa(mseC/nn), "Substitute the sample size into the mean squared error formula and divide.", f)
	default:
		return w26P(o, fmt.Sprintf("An estimator has mean squared error %d/n. What is the smallest sample size n for which its mean squared error is at most 1/%d?", c3, k3), strconv.Itoa(c3*k3), "Solve \\(c/n\\le 1/k\\), which is equivalent to \\(n\\ge c k\\). The smallest integer sample size is \\(c k\\).", f)
	}
}

func w26Sufficiency(o int) generator.Problem {
	n := w26N(2, 10)
	k := w26N(1, 10)
	S := n * k
	n2 := w26N(2, 8)
	m := n2 * w26N(1, 8)
	k3 := w26N(2, 12)
	k4 := w26N(2, 15)
	f := map[string]string{}
	w26I(f, "n", n)
	w26I(f, "S", S)
	w26I(f, "n2", n2)
	w26I(f, "m", m)
	w26I(f, "k", k3)
	f["k3"] = strconv.Itoa(k4)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For %d independent Poisson observations the total count is %d. The total count is a sufficient statistic. What is the maximum likelihood estimate of the Poisson mean?", n, S), strconv.Itoa(S/n), "For a Poisson sample the maximum likelihood estimate of the mean is the total count divided by the number of observations.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A sample of %d observations from a Uniform(0, theta) distribution has maximum %d. Using the unbiased estimator $((n+1)/n)$ times the maximum, what is the unbiased estimate of theta?", n2, m), strconv.Itoa((n2+1)*m/n2), "The unbiased estimator of theta is \\(\\frac{n+1}{n}\\) times the sample maximum.", f)
	default:
		return w26P(o, fmt.Sprintf("A categorical distribution has %d categories, and its probabilities sum to one. What is the dimension of its minimal sufficient statistic?", k4), strconv.Itoa(k4-1), "The \\(k\\) probabilities have one linear constraint, so the minimal sufficient statistic has dimension \\(k-1\\).", f)
	}
}

func w26Cramer(o int) generator.Problem {
	n := w26N(2, 20)
	info := w26N(1, 20)
	n2 := w26N(2, 10)
	n3 := w26N(2, 10)
	k := w26N(1, 10)
	f := map[string]string{}
	w26I(f, "n", n)
	w26I(f, "info", info)
	w26I(f, "n2", n2)
	w26I(f, "n3", n3)
	w26I(f, "k", k)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For %d independent Bernoulli observations with success probability $1/2$, what is the total Fisher information about the success probability?", n), strconv.Itoa(4*n), "For Bernoulli(p) one observation has Fisher information \\(1/(p(1-p))\\). At \\(p=1/2\\) this equals 4, and information adds over independent observations.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A single observation has Fisher information %d, and an experiment uses %d independent observations. What is the total Fisher information?", info, n2), strconv.Itoa(info*n2), "Fisher information for independent observations adds, so the total is the per-observation information times the sample size.", f)
	default:
		return w26P(o, fmt.Sprintf("For %d independent Poisson observations with mean $1/%d$, the Fisher information per observation is the reciprocal of the mean. What is the total Fisher information?", n3, k), strconv.Itoa(n3*k), "For Poisson(\\(\\lambda\\)) the Fisher information per observation is \\(1/\\lambda\\). Here \\(\\lambda=1/k\\), so the information per observation is \\(k\\).", f)
	}
}

func w26MLE(o int) generator.Problem {
	n := w26N(2, 10)
	k := w26N(1, 15)
	T := n * k
	n2 := w26N(2, 10)
	s := w26N(0, n2)
	kk := w26N(1, 10)
	m := w26N(1, 10)
	b := 2 * kk * m
	f := map[string]string{}
	w26I(f, "n", n)
	w26I(f, "T", T)
	w26I(f, "n2", n2)
	w26I(f, "s", s)
	w26I(f, "k", kk)
	w26I(f, "b", b)
	w26I(f, "m", m)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For %d independent exponential observations the total time is %d. What is the maximum likelihood estimate of the mean lifetime?", n, T), strconv.Itoa(T/n), "For an exponential sample the maximum likelihood estimate of the mean is the total time divided by the number of observations.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A Bernoulli experiment has %d trials with %d successes. Its log-likelihood derivative with respect to $p$ is $s/p-(n-s)/(1-p)$. What is this derivative at $p=1/2$?", n2, s), strconv.Itoa(4*s-2*n2), "At \\(p=1/2\\), both denominators equal \\(1/2\\). The expression becomes \\(2s-2(n-s)=4s-2n\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A one-parameter log-likelihood has the form $L(\\theta)=-%d\\theta^2+%d\\theta+c$. For which value of $\\theta$ is $L$ maximised?", kk, b), strconv.Itoa(b/(2*kk)), "A concave quadratic \\(-k\\theta^2+b\\theta+c\\) has its maximum at the vertex \\(\\theta=b/(2k)\\).", f)
	}
}

func w26Confidence(o int) generator.Problem {
	center := w26N(10, 90)
	margin := w26N(1, 15)
	level := w26N(80, 99)
	s := w26N(1, 12)
	k := w26N(2, 8)
	se := w26N(1, 10)
	n := k * k
	sd := se * k
	f := map[string]string{}
	w26I(f, "center", center)
	w26I(f, "margin", margin)
	w26I(f, "level", level)
	w26I(f, "s", s)
	w26I(f, "k", k)
	w26I(f, "se", se)
	w26I(f, "n", n)
	w26I(f, "sd", sd)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A confidence interval for a mean is reported as %d plus or minus %d. What is the width of the interval?", center, margin), strconv.Itoa(2*margin), "The interval runs from center minus margin to center plus margin, so its width is twice the margin.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A confidence procedure has coverage %d percent. What is its significance level in percentage points?", level), strconv.Itoa(100-level), "The significance level is one minus the coverage probability, expressed in percentage points.", f)
	default:
		return w26P(o, fmt.Sprintf("A sample has standard deviation %d and size %d. What is the standard error of the sample mean, $s/\\sqrt{n}$?", sd, n), strconv.Itoa(sd/k), "Since \\(n=k^2\\), \\(\\sqrt{n}=k\\). The standard error is the standard deviation divided by \\(\\sqrt{n}\\).", f)
	}
}

func w26MVNormal(o int) generator.Problem {
	d := w26N(2, 12)
	v := w26N(1, 15)
	a := w26N(1, 8)
	v3 := w26N(2, 12)
	c3 := w26N(1, v3-1)
	f := map[string]string{}
	w26I(f, "d", d)
	w26I(f, "v", v)
	w26I(f, "a", a)
	w26I(f, "v3", v3)
	w26I(f, "c3", c3)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A multivariate normal in %d dimensions has covariance matrix with every diagonal entry equal to %d and all off-diagonal entries zero. What is the trace of its covariance matrix?", d, v), strconv.Itoa(d*v), "The trace sums the \\(d\\) diagonal variances, so it is \\(d v\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("Let $X$ be a %d-dimensional normal vector with independent coordinates of variance 1 and mean vector with every coordinate equal to %d. What is $E[\\|X\\|^2]$?", d, a), strconv.Itoa(d*(1+a*a)), "Each coordinate has second moment \\(a^2+1\\), and summing over \\(d\\) independent coordinates multiplies by \\(d\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A bivariate normal has both variances equal to %d and covariance %d. What is the variance of the sum of its two coordinates?", v3, c3), strconv.Itoa(2*v3+2*c3), "For \\(X+Y\\), the variance is \\(\\operatorname{Var}(X)+\\operatorname{Var}(Y)+2\\operatorname{Cov}(X,Y)\\).", f)
	}
}

func w26Conditioning(o int) generator.Problem {
	d := w26N(3, 15)
	k := w26N(1, d-1)
	b := w26N(1, 5)
	kk := w26N(1, 4)
	c := b * kk
	q := w26N(1, 15)
	a := q + c*c/b
	f := map[string]string{}
	w26I(f, "d", d)
	w26I(f, "k", k)
	w26I(f, "a", a)
	w26I(f, "b", b)
	w26I(f, "c", c)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A Gaussian vector of dimension %d is conditioned on %d of its coordinates. What is the dimension of the conditional covariance matrix of the remaining coordinates?", d, k), strconv.Itoa(d-k), "Conditioning fixes the \\(k\\) observed coordinates, leaving \\(d-k\\) free coordinates.", f)
	case 2:
		return w26P(o, fmt.Sprintf("Let $X$ and $Y$ be jointly Gaussian with $\\operatorname{Var}(X)=%d$, $\\operatorname{Var}(Y)=%d$ and $\\operatorname{Cov}(X,Y)=%d$. What is $\\operatorname{Var}(X\\mid Y)$?", a, b, c), strconv.Itoa(q), "Gaussian conditioning gives \\(\\operatorname{Var}(X\\mid Y)=\\operatorname{Var}(X)-\\operatorname{Cov}(X,Y)^2/\\operatorname{Var}(Y)\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A bivariate Gaussian has covariance matrix $\\begin{pmatrix}%d&%d\\\\%d&%d\\end{pmatrix}$. What is its determinant?", a, c, c, b), strconv.Itoa(a*b-c*c), "The determinant of \\(\\begin{pmatrix}a&c\\\\c&b\\end{pmatrix}\\) is \\(ab-c^2\\).", f)
	}
}

func w26Covariance(o int) generator.Problem {
	d := w26N(2, 10)
	v := w26N(2, 10)
	c := w26N(1, v-1)
	a := w26N(2, 10)
	b := w26N(2, 10)
	cov := w26N(1, min(a, b)-1)
	// determinant uses a 2x2 covariance matrix [[a,cov],[cov,b]]
	f := map[string]string{}
	w26I(f, "d", d)
	w26I(f, "v", v)
	w26I(f, "c", c)
	w26I(f, "a", a)
	w26I(f, "b", b)
	w26I(f, "cov", cov)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A covariance matrix in %d dimensions has every diagonal entry equal to %d and every off-diagonal entry equal to %d. What is the sum of all entries of the matrix?", d, v, c), strconv.Itoa(d*v+d*(d-1)*c), "There are \\(d\\) diagonal entries and \\(d(d-1)\\) off-diagonal entries in the full matrix.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A covariance matrix in %d dimensions has every diagonal entry equal to %d and all off-diagonal entries zero. What is its determinant?", d, v), strconv.Itoa(w26Pow(v, d)), "A diagonal matrix has determinant equal to the product of its diagonal entries, so here it is \\(v^d\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A 2 by 2 covariance matrix has variances %d and %d and covariance %d. What is its determinant?", a, b, cov), strconv.Itoa(a*b-cov*cov), "The determinant of the covariance matrix \\(\\begin{pmatrix}a&c\\\\c&b\\end{pmatrix}\\) is \\(ab-c^2\\).", f)
	}
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func w26Dirichlet(o int) generator.Problem {
	a := w26N(2, 10)
	k := w26N(2, 12)
	S := a * k
	f := map[string]string{}
	w26I(f, "a", a)
	w26I(f, "k", k)
	w26I(f, "S", S)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A symmetric Dirichlet distribution has concentration parameter %d in each category and total concentration %d. How many categories does it have?", a, S), strconv.Itoa(S/a), "Total concentration is the sum of the equal category parameters, so the number of categories is the total divided by the common parameter.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A Dirichlet distribution has %d categories, and each concentration parameter equals %d. What is the total concentration?", k, a), strconv.Itoa(k*a), "The total concentration parameter is the sum of the category concentration parameters.", f)
	default:
		return w26P(o, fmt.Sprintf("A Dirichlet distribution has total concentration %d. One component has concentration parameter %d. What is the sum of the concentration parameters of the other components?", S, a), strconv.Itoa(S-a), "The other components' parameters sum to the total concentration minus the given component's parameter.", f)
	}
}

func w26Copula(o int) generator.Problem {
	d := w26N(2, 15)
	theta := w26N(1, 20)
	f := map[string]string{}
	w26I(f, "d", d)
	w26I(f, "theta", theta)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For the independence copula in dimension %d, the value at $(1/2,\\dots,1/2)$ is $1/m$. What is the integer $m$?", d), strconv.Itoa(w26Pow(2, d)), "The independence copula is the product of its arguments, so at \\(d\\) arguments equal to \\(1/2\\) its value is \\((1/2)^d=1/2^d\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("The Farlie-Gumbel-Morgenstern copula is $C(u,v)=uv(1+\\theta(1-u)(1-v))$ with $\\theta=%d$. What is $16C(1/2,1/2)$?", theta), strconv.Itoa(theta+4), "Substitute \\(u=v=1/2\\): \\(C(1/2,1/2)=\\frac14(1+\\theta/4)\\), and multiplying by 16 gives \\(4+\\theta\\).", f)
	default:
		return w26P(o, fmt.Sprintf("The Farlie-Gumbel-Morgenstern copula has density $c(u,v)=1+\\theta(1-2u)(1-2v)$. If $\\theta=%d$, what is $c(0,0)$?", theta), strconv.Itoa(theta+1), "At \\(u=v=0\\), both factors \\((1-2u)\\) and \\((1-2v)\\) equal one, so \\(c(0,0)=1+\\theta\\).", f)
	}
}

func w26Wishart(o int) generator.Problem {
	d := w26N(1, 20)
	nu := w26N(d, 60)
	a := w26N(2, 5)
	f := map[string]string{}
	w26I(f, "d", d)
	w26I(f, "nu", nu)
	w26I(f, "a", a)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("For a Wishart matrix in %d dimensions with %d degrees of freedom and an identity scale matrix, what is the trace of its expected value?", d, nu), strconv.Itoa(d*nu), "With an identity scale matrix, E[W] = nu times the identity matrix, so its trace is d*nu.", f)
	case 2:
		return w26P(o, fmt.Sprintf("A Wishart matrix in %d dimensions with %d degrees of freedom has scale matrix $aI$ with $a=%d$. What is the expected value of its (1,1) entry?", d, nu, a), strconv.Itoa(nu*a), "For W ~ Wishart_d(nu, a I), E[W] = nu a I, so the (1,1) entry has expected value nu a.", f)
	default:
		return w26P(o, fmt.Sprintf("A Wishart matrix in %d dimensions is symmetric. How many independent off-diagonal entries does it have?", d), strconv.Itoa(d*(d-1)/2), "Each symmetric off-diagonal pair contributes one independent entry, and there are d(d-1)/2 pairs.", f)
	}
}

func w26Elliptical(o int) generator.Problem {
	d := w26N(2, 12)
	v := w26N(1, 12)
	k := w26N(2, 8)
	m := w26N(1, 8)
	a := k * m
	v3 := w26N(2, 10)
	c3 := w26N(1, v3-1)
	f := map[string]string{}
	w26I(f, "d", d)
	w26I(f, "v", v)
	w26I(f, "k", k)
	w26I(f, "a", a)
	w26I(f, "v3", v3)
	w26I(f, "c3", c3)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("An elliptical distribution in %d dimensions has covariance matrix with every diagonal entry equal to %d and all off-diagonal entries zero. What is $E[\\|X-\\mu\\|^2]$?", d, v), strconv.Itoa(d*v), "The expected squared norm is the trace of the covariance matrix, which is the sum of the \\(d\\) equal diagonal entries.", f)
	case 2:
		return w26P(o, fmt.Sprintf("An elliptical vector is $X=\\mu+A Z$, where $Z$ is uniform on the unit sphere in %d dimensions and $A=%d I$. What is the variance of each coordinate of $X$?", k, a), strconv.Itoa(a*a/k), "For \\(X=\\mu+A Z\\) with \\(Z\\) uniform on the sphere, \\(\\operatorname{Cov}(X)=\\frac1k A A^T\\). Each diagonal entry is \\(a^2/k\\).", f)
	default:
		return w26P(o, fmt.Sprintf("An elliptical distribution has covariance matrix with both variances equal to %d and covariance %d. What is the variance of the sum of its two coordinates?", v3, c3), strconv.Itoa(2*v3+2*c3), "The variance of a sum is the sum of the variances plus twice the covariance.", f)
	}
}

func w26Coupon(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(3, 15)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In the coupon collector problem with %d coupons, how many draw sequences of length %d contain every coupon exactly once?", n, n), strconv.Itoa(w26Fact(n)), "The number of orders in which all \\(n\\) coupons can appear once is \\(n!\\).", f)
	case 2:
		d := w26N(1, 6)
		q := w26N(2, 6)
		n := d * q
		k := n - d
		w26I(f, "n", n)
		w26I(f, "k", k)
		return w26P(o, fmt.Sprintf("A coupon collector has collected %d of %d coupons. What is the expected number of further draws needed to obtain the next new coupon?", k, n), strconv.Itoa(n/(n-k)), "With \\(n-k\\) coupons still missing, each draw is new with probability \\((n-k)/n\\). The expected wait is the reciprocal \\(n/(n-k)\\).", f)
	default:
		n := w26N(2, 12)
		c := w26N(2, 9)
		w26I(f, "n", n)
		w26I(f, "c", c)
		return w26P(o, fmt.Sprintf("A coupon collector needs %d coupons and each draw costs %d cents. The expected total cost is $c n H_n$ with $n=%d$ and $c=%d$. What is the coefficient of $H_n$?", n, c, n, c), strconv.Itoa(c*n), "The expected number of draws is \\(n H_n\\), so the expected cost is \\(c n H_n\\). The coefficient of \\(H_n\\) is \\(cn\\).", f)
	}
}

func w26Birthday(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		d := w26N(4, 30)
		w26I(f, "d", d)
		return w26P(o, fmt.Sprintf("In a birthday problem with %d equally likely dates and three people, the probability that all three birthdays are distinct is $(d-1)(d-2)/d^2$. What is the numerator $(d-1)(d-2)$ when $d=%d$?", d, d), strconv.Itoa((d-1)*(d-2)), "Substitute \\(d\\) into the numerator \\((d-1)(d-2)\\).", f)
	case 2:
		d := w26N(4, 30)
		w26I(f, "d", d)
		return w26P(o, fmt.Sprintf("In a birthday problem with %d equally likely dates and three people, the probability that at least two share a birthday can be written with denominator $d^2$. What is its numerator?", d), strconv.Itoa(3*d-2), "The probability all three birthdays differ is \\((d-1)(d-2)/d^2\\). Subtracting from one gives \\((d^2-(d-1)(d-2))/d^2=(3d-2)/d^2\\).", f)
	default:
		k := w26N(3, 12)
		C := k * (k - 1) / 2
		divisors := []int{}
		for d := 2; d <= C && d <= 60; d++ {
			if C%d == 0 {
				divisors = append(divisors, d)
			}
		}
		d := divisors[rand.Intn(len(divisors))]
		w26I(f, "k", k)
		w26I(f, "d", d)
		return w26P(o, fmt.Sprintf("In a birthday problem with %d people and %d equally likely dates, what is the expected number of matching pairs of people?", k, d), strconv.Itoa(C/d), "There are \\(\\binom{k}{2}\\) pairs, and each pair matches with probability \\(1/d\\). Linearity of expectation gives \\(\\binom{k}{2}/d\\).", f)
	}
}

func w26Occupancy(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(2, 10)
		k := w26N(1, 10)
		m := n * k
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In an occupancy problem, %d distinguishable balls are placed independently and uniformly into %d boxes. What is the expected number of balls in a specified box?", m, n), strconv.Itoa(m/n), "Each ball has probability \\(1/n\\) of landing in a specified box. By linearity of expectation, the expected number is \\(m/n\\).", f)
	case 2:
		n := w26N(2, 5)
		m := w26N(2, 5)
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In an occupancy problem, %d distinguishable balls are placed independently and uniformly into %d boxes. A specified box is empty with probability $(n-1)^m/n^m$. What is the numerator $(n-1)^m$?", m, n), strconv.Itoa(w26Pow(n-1, m)), "Every ball avoids the specified box with probability \\((n-1)/n\\), so all \\(m\\) avoid it with probability \\(((n-1)/n)^m\\).", f)
	default:
		n := w26N(2, 5)
		m := w26N(2, 5)
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In an occupancy problem, %d distinguishable balls are placed independently and uniformly into %d boxes. How many ordered assignments of balls to boxes are possible?", m, n), strconv.Itoa(w26Pow(n, m)), "Each of the \\(m\\) distinguishable balls has \\(n\\) independent choices, giving \\(n^m\\) assignments.", f)
	}
}

func w26HarmonicRatio(n int) (int, int) {
	num, den := 1, 1
	for k := 2; k <= n; k++ {
		num = num*k + den
		den = den * k
		a, b := num, den
		for b != 0 {
			a, b = b, a%b
		}
		num /= a
		den /= a
	}
	return num, den
}

func w26Records(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(2, 12)
		w26I(f, "n", n)
		num, den := w26HarmonicRatio(n)
		return w26P(o, fmt.Sprintf("A random sequence has %d observations. Its expected number of records is the harmonic number $H_%d$. When $H_%d$ is written in lowest terms, what is its denominator?", n, n, n), strconv.Itoa(den), fmt.Sprintf("The expected number of records is \\(H_n=1+1/2+\\cdots+1/n\\). Writing the sum in lowest terms gives \\(%d/%d\\), so its denominator is %d.", num, den, den), f)
	case 2:
		n := w26N(2, 12)
		w26I(f, "n", n)
		num, den := w26HarmonicRatio(n)
		return w26P(o, fmt.Sprintf("A random sequence has %d observations. Its expected number of records is $H_%d$. When $H_%d$ is written in lowest terms, what is its numerator?", n, n, n), strconv.Itoa(num), fmt.Sprintf("Add the fractions \\(1,1/2,\\dots,1/n\\) in lowest terms to get \\(%d/%d\\) and take the numerator.", num, den), f)
	default:
		k := w26N(2, 9)
		j := w26N(2, 9)
		w26I(f, "k", k)
		w26I(f, "j", j)
		return w26P(o, fmt.Sprintf("In a random sequence, record indicators are independent and position $i$ is a record with probability $1/i$. For positions %d and %d, the probability that both are records is $1/m$. What is $m$?", k, j), strconv.Itoa(k*j), "Independence multiplies the probabilities: \\((1/k)(1/j)=1/(kj)\\).", f)
	}
}

func w26Permutation(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(4, 12)
		k := w26N(2, min(5, n-1))
		w26I(f, "n", n)
		w26I(f, "k", k)
		return w26P(o, fmt.Sprintf("In how many ways can %d distinct elements be chosen and ordered from %d distinct elements without repetition?", k, n), strconv.Itoa(w26Fact(n)/w26Fact(n-k)), "An ordered choice of \\(k\\) elements from \\(n\\) has \\(n(n-1)\\cdots(n-k+1)=n!/(n-k)!\\) possibilities.", f)
	case 2:
		n := w26N(2, 15)
		w26I(f, "n", n)
		num, den := w26HarmonicRatio(n)
		return w26P(o, fmt.Sprintf("A uniformly random permutation of %d elements has expected number of cycles $H_%d$. When $H_%d$ is written in lowest terms, what is its denominator?", n, n, n), strconv.Itoa(den), fmt.Sprintf("The expected number of cycles is the harmonic number \\(H_n\\). Add its fractions in lowest terms to get \\(%d/%d\\) and take the denominator.", num, den), f)
	default:
		n := w26N(2, 12)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("How many %d-cycles are there in the symmetric group on %d elements?", n, n), strconv.Itoa(w26Fact(n-1)), "An \\(n\\)-cycle is determined by fixing one element and arranging the remaining \\(n-1\\) elements, giving \\((n-1)!\\).", f)
	}
}

func w26Hashing(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		m := w26N(3, 15)
		C := m * (m - 1) / 2
		divisors := []int{}
		for n := 2; n <= C; n++ {
			if C%n == 0 {
				divisors = append(divisors, n)
			}
		}
		n := divisors[rand.Intn(len(divisors))]
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In hashing, %d distinct keys are placed independently and uniformly into %d slots. What is the expected number of colliding unordered pairs of keys?", m, n), strconv.Itoa(C/n), "There are \\(\\binom{m}{2}\\) pairs, and each pair collides with probability \\(1/n\\). Linearity of expectation gives \\(\\binom{m}{2}/n\\).", f)
	case 2:
		n := w26N(2, 10)
		k := w26N(1, 10)
		m := n * k
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In hashing, %d keys are placed independently and uniformly into %d slots. What is the expected number of keys in a specified slot?", m, n), strconv.Itoa(m/n), "Each key lands in a specified slot with probability \\(1/n\\), so the expected count is \\(m/n\\).", f)
	default:
		n := w26N(2, 15)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("Two distinct keys are hashed independently and uniformly into %d slots. How many ordered pairs of slots give them different slots?", n), strconv.Itoa(n*(n-1)), "The first key has \\(n\\) choices and the second must avoid the first, leaving \\(n-1\\) choices.", f)
	}
}

func w26Bins(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		m := w26N(1, 30)
		n := w26N(2, 15)
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In a balls-into-bins problem, %d balls are placed into %d bins. What is the smallest possible value of the maximum load in any assignment?", m, n), strconv.Itoa((m+n-1)/n), "By the pigeonhole principle at least one bin contains at least the average load rounded up, and that ceiling is achievable.", f)
	case 2:
		n := w26N(2, 10)
		k := w26N(1, 10)
		m := n * k
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In a balls-into-bins problem, %d balls are thrown independently and uniformly into %d bins. What is the expected number of balls in a specified bin?", m, n), strconv.Itoa(m/n), "Each ball has probability \\(1/n\\) of landing in the specified bin, so the expected number is \\(m/n\\).", f)
	default:
		m := w26N(2, 4)
		n := w26N(2, 5)
		w26I(f, "m", m)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("In a balls-into-bins problem, %d distinguishable balls are thrown independently into %d labeled bins. How many ordered assignments of balls to bins are possible?", m, n), strconv.Itoa(w26Pow(n, m)), "Each distinguishable ball chooses one of \\(n\\) bins independently, giving \\(n^m\\) assignments.", f)
	}
}

func w26Hazard(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(2, 20)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("A component has constant hazard rate $1/%d$ per unit time. What is its mean lifetime?", n), strconv.Itoa(n), "For a constant hazard rate \\(\\lambda\\), the mean lifetime is the reciprocal \\(1/\\lambda\\).", f)
	case 2:
		n := w26N(2, 12)
		k := w26N(2, 12)
		t := n * k
		w26I(f, "n", n)
		w26I(f, "t", t)
		return w26P(o, fmt.Sprintf("A component has constant hazard rate $1/%d$ per unit time. What is the accumulated hazard over %d time units?", n, t), strconv.Itoa(t/n), "Accumulated hazard is the hazard rate multiplied by elapsed time.", f)
	default:
		p := w26N(1, 15)
		a, b := 2*p, 2*p
		w26I(f, "a", a)
		w26I(f, "b", b)
		return w26P(o, fmt.Sprintf("Two independent components have constant hazard rates $1/%d$ and $1/%d$ per unit time. What is the mean time to the first failure among them?", a, b), strconv.Itoa(a*b/(a+b)), "The minimum lifetime has hazard rate \\(1/a+1/b\\). Its mean is the reciprocal \\(ab/(a+b)\\).", f)
	}
}

func w26Survival(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(2, 20)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("A lifetime has survival function $S(t)=e^{-t/%d}$ for $t\\ge 0$. What is its expected lifetime?", n), strconv.Itoa(n), "For survival \\(e^{-\\lambda t}\\) the expected lifetime is \\(1/\\lambda\\). Here \\(\\lambda=1/n\\), so the mean is \\(n\\).", f)
	case 2:
		n := w26N(2, 12)
		k := w26N(2, 10)
		w26I(f, "n", n)
		w26I(f, "k", k)
		return w26P(o, fmt.Sprintf("A lifetime has survival function $S(t)=e^{-t/%d}$ for $t\\ge 0$. At what time $t$ does $S(t)$ equal $e^{-%d}$?", n, k), strconv.Itoa(n*k), "Set \\(e^{-t/n}=e^{-k}\\). Equality of exponents gives \\(t/n=k\\), hence \\(t=nk\\).", f)
	default:
		T := 2 * w26N(2, 30)
		w26I(f, "T", T)
		return w26P(o, fmt.Sprintf("A lifetime is uniform on $[0,%d]$, so its survival function is $S(t)=1-t/%d$ on that interval. What is its expected lifetime?", T, T), strconv.Itoa(T/2), "The mean of a uniform distribution on \\([0,T]\\) is \\(T/2\\), which also equals the integral of its survival function.", f)
	}
}

func w26Weibull(o int) generator.Problem {
	k := w26N(2, 5)
	m := w26N(2, 5)
	n := w26N(2, 15)
	f := map[string]string{}
	w26I(f, "k", k)
	w26I(f, "m", m)
	w26I(f, "n", n)
	switch o {
	case 1:
		return w26P(o, fmt.Sprintf("A Weibull distribution has shape parameter %d. At time $t=%d$ times its scale parameter, what is the scale parameter multiplied by the hazard rate?", k, m), strconv.Itoa(k*w26Pow(m, k-1)), "For Weibull shape \\(k\\) and scale \\(\\lambda\\), the hazard at \\(t=m\\lambda\\) is \\((k/\\lambda)m^{k-1}\\). Multiplying by \\(\\lambda\\) gives \\(k m^{k-1}\\).", f)
	case 2:
		return w26P(o, fmt.Sprintf("A Weibull distribution with shape parameter 1 is an exponential distribution with scale parameter %d. What is its variance?", n), strconv.Itoa(n*n), "An exponential distribution with scale parameter \\(\\lambda\\) has mean \\(\\lambda\\) and variance \\(\\lambda^2\\).", f)
	default:
		return w26P(o, fmt.Sprintf("A Weibull lifetime has survival function $S(t)=e^{-(t/\\lambda)^%d}$. At time $t=%d\\lambda$, what is $-\\ln S(t)$?", k, m), strconv.Itoa(w26Pow(m, k)), "Substitute \\(t=m\\lambda\\): \\(S(t)=e^{-m^k}\\), so \\(-\\ln S(t)=m^k\\).", f)
	}
}

func w26Reliability(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(2, 20)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("A system has reliability function $R(t)=e^{-t/%d}$ for $t\\ge 0$. What is its mean time to failure?", n), strconv.Itoa(n), "The reliability \\(e^{-\\lambda t}\\) is the survival function of an exponential lifetime with mean \\(1/\\lambda\\).", f)
	case 2:
		n := w26N(2, 15)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("A system has reliability function $R(t)=e^{-t/%d}$ for $t\\ge 0$. What is the variance of its lifetime?", n), strconv.Itoa(n*n), "An exponential lifetime with rate \\(1/n\\) has variance \\(n^2\\).", f)
	default:
		n := w26N(2, 10)
		k := w26N(2, 8)
		t := n * k
		w26I(f, "n", n)
		w26I(f, "t", t)
		return w26P(o, fmt.Sprintf("A system has reliability function $R(t)=\\exp(-(t/%d)^2)$. What is $-\\ln R(%d)$?", n, t), strconv.Itoa(k*k), "At \\(t=%d\\), the ratio \\(t/n\\) is \\(%d\\), and squaring gives the negative logarithm of the reliability.", f)
	}
}

func w26MTBF(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		n := w26N(2, 20)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("A system has constant failure rate $1/%d$ per hour. What is its mean time between failures?", n), strconv.Itoa(n), "For a constant failure rate \\(\\lambda\\), the mean time between failures is the reciprocal \\(1/\\lambda\\).", f)
	case 2:
		ff := w26N(2, 10)
		q := w26N(2, 12)
		T := ff * q
		w26I(f, "f", ff)
		w26I(f, "T", T)
		return w26P(o, fmt.Sprintf("Over %d hours of operation a repairable system records %d failures. What is its mean time between failures?", T, ff), strconv.Itoa(T/ff), "Mean time between failures is total operating time divided by the number of failures.", f)
	default:
		m := w26N(2, 15)
		q := w26N(2, 12)
		T := m * q
		w26I(f, "m", m)
		w26I(f, "T", T)
		return w26P(o, fmt.Sprintf("A system has mean time between failures %d hours. If it operates for %d hours, what is the expected number of failures?", m, T), strconv.Itoa(T/m), "Expected failures equal operating time divided by mean time between failures.", f)
	}
}

func w26Series(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		a := w26N(2, 10)
		b := w26N(2, 10)
		w26I(f, "a", a)
		w26I(f, "b", b)
		return w26P(o, fmt.Sprintf("A series system has two independent components with reliabilities $1/%d$ and $1/%d$. Its reliability is $1/m$. What is $m$?", a, b), strconv.Itoa(a*b), "A series system works only when both components work, so its reliability is \\((1/a)(1/b)=1/(ab)\\).", f)
	case 2:
		n := w26N(2, 8)
		k := w26N(1, 10)
		a := n * k
		w26I(f, "n", n)
		w26I(f, "a", a)
		return w26P(o, fmt.Sprintf("A series system has %d independent components, each with constant failure rate $1/%d$ per hour. What is the system mean time to failure?", n, a), strconv.Itoa(a/n), "A series system has failure rate equal to the sum of the component failure rates, which is \\(n/a\\). Its mean time to failure is the reciprocal \\(a/n\\).", f)
	default:
		n := w26N(2, 4)
		a := w26N(2, 5)
		w26I(f, "n", n)
		w26I(f, "a", a)
		return w26P(o, fmt.Sprintf("A series system has %d independent components, each with reliability $1/%d$. Its reliability is $1/m$. What is $m$?", n, a), strconv.Itoa(w26Pow(a, n)), "A series system works only when all \\(n\\) components work, so its reliability is \\((1/a)^n=1/a^n\\).", f)
	}
}

func w26Parallel(o int) generator.Problem {
	f := map[string]string{}
	switch o {
	case 1:
		a := w26N(2, 10)
		b := w26N(2, 10)
		w26I(f, "a", a)
		w26I(f, "b", b)
		return w26P(o, fmt.Sprintf("A parallel system has two independent components with failure probabilities $1/%d$ and $1/%d$. Its failure probability is $1/m$. What is $m$?", a, b), strconv.Itoa(a*b), "A parallel system fails only when both components fail, so its failure probability is \\((1/a)(1/b)=1/(ab)\\).", f)
	case 2:
		n := w26N(2, 4)
		a := w26N(2, 5)
		w26I(f, "n", n)
		w26I(f, "a", a)
		return w26P(o, fmt.Sprintf("A parallel system has %d independent components, each with failure probability $1/%d$. Its failure probability is $1/m$. What is $m$?", n, a), strconv.Itoa(w26Pow(a, n)), "A parallel system fails only when every component fails, so its failure probability is \\((1/a)^n=1/a^n\\).", f)
	default:
		n := w26N(2, 9)
		w26I(f, "n", n)
		return w26P(o, fmt.Sprintf("A parallel system has %d independent components, each with failure probability $1/2$. Its reliability can be written as $m/2^{%d}$. What is $m$?", n, n), strconv.Itoa(w26Pow(2, n)-1), "The system fails only when all \\(n\\) components fail, with probability \\(1/2^n\\). Its reliability is \\(1-1/2^n=(2^n-1)/2^n\\).", f)
	}
}
