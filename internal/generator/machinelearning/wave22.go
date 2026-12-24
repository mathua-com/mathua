package machinelearning

// Wave 22 machine learning: probabilistic models, kernels, learning theory,
// robustness and causal inference. Every family returns an integer and
// publishes the parameters it drew, so the test can recompute the answer.

import (
	"fmt"
	"math/rand"
	"strconv"

	"github.com/chuma-beep/mathua/internal/generator"
)

func registerWave22(reg *generator.Registry) {
	for id, kind := range map[string]string{
		"ml.prob.gaussian_process":       "gp",
		"ml.prob.variational":            "vi",
		"ml.prob.mcmc":                   "mcmc",
		"ml.prob.hmc":                    "hmc",
		"ml.prob.bayes_opt":              "bo",
		"ml.prob.dirichlet":              "dirichlet",
		"ml.prob.latent":                 "latent",
		"ml.prob.gmm":                    "gmm",
		"ml.prob.bayesian_nn":            "bnn",
		"ml.kernel.gram":                 "gram",
		"ml.kernel.rbf":                  "rbf",
		"ml.kernel.polynomial":           "polykernel",
		"ml.kernel.mercer":               "mercer",
		"ml.kernel.rkhs":                 "rkhs",
		"ml.kernel.gp_regression":        "gpr",
		"ml.kernel.kpca":                 "kpca",
		"ml.kernel.mmd":                  "mmd",
		"ml.kernel.multiple":             "mkl",
		"ml.theory.vc":                   "vc",
		"ml.theory.shattering":           "shatter",
		"ml.theory.rademacher":           "rademacher",
		"ml.theory.pac":                  "pac",
		"ml.theory.no_free_lunch":        "nfl",
		"ml.theory.erm":                  "erm",
		"ml.theory.concentration":        "concentration",
		"ml.theory.stability":            "stability",
		"ml.theory.sample_complexity":    "sample",
		"ml.robust.adversarial":          "adversarial",
		"ml.robust.certified":            "certified",
		"ml.robust.poisoning":            "poisoning",
		"ml.robust.distribution_shift":   "shift",
		"ml.robust.domain_adaptation":    "domain",
		"ml.robust.ood":                  "ood",
		"ml.robust.fairness":             "fairness",
		"ml.robust.differential_privacy": "dp",
		"ml.robust.federated":            "federated",
		"ml.causal.dag":                  "dag",
		"ml.causal.confounding":          "confound",
		"ml.causal.do":                   "docalc",
		"ml.causal.iv":                   "iv",
		"ml.causal.propensity":           "propensity",
		"ml.causal.did":                  "did",
		"ml.causal.counterfactual":       "counterfactual",
		"ml.causal.backdoor":             "backdoor",
		"ml.causal.ate":                  "ate",
	} {
		reg.Register(id, &w22Gen{kind: kind})
	}
}

type w22Gen struct{ kind string }

func (g *w22Gen) Generate(ctx generator.GeneratorContext) generator.Problem {
	kp := ctx.KPOrdinal
	if kp < 1 || kp > 3 {
		kp = 1 + rand.Intn(3)
	}
	switch g.kind {
	case "gp":
		return w22GP(kp)
	case "vi":
		return w22VI(kp)
	case "mcmc":
		return w22MCMC(kp)
	case "hmc":
		return w22HMC(kp)
	case "bo":
		return w22BO(kp)
	case "dirichlet":
		return w22Dirichlet(kp)
	case "latent":
		return w22Latent(kp)
	case "gmm":
		return w22GMM(kp)
	case "bnn":
		return w22BNN(kp)
	case "gram":
		return w22Gram(kp)
	case "rbf":
		return w22RBF(kp)
	case "polykernel":
		return w22PolyKernel(kp)
	case "mercer":
		return w22Mercer(kp)
	case "rkhs":
		return w22RKHS(kp)
	case "gpr":
		return w22GPR(kp)
	case "kpca":
		return w22KPCA(kp)
	case "mmd":
		return w22MMD(kp)
	case "mkl":
		return w22MKL(kp)
	case "vc":
		return w22VC(kp)
	case "shatter":
		return w22Shatter(kp)
	case "rademacher":
		return w22Rademacher(kp)
	case "pac":
		return w22PAC(kp)
	case "nfl":
		return w22NFL(kp)
	case "erm":
		return w22ERM(kp)
	case "concentration":
		return w22Concentration(kp)
	case "stability":
		return w22Stability(kp)
	case "sample":
		return w22Sample(kp)
	case "adversarial":
		return w22Adversarial(kp)
	case "certified":
		return w22Certified(kp)
	case "poisoning":
		return w22Poisoning(kp)
	case "shift":
		return w22Shift(kp)
	case "domain":
		return w22Domain(kp)
	case "ood":
		return w22OOD(kp)
	case "fairness":
		return w22Fairness(kp)
	case "dp":
		return w22DP(kp)
	case "federated":
		return w22Federated(kp)
	case "dag":
		return w22DAG(kp)
	case "confound":
		return w22Confound(kp)
	case "docalc":
		return w22DoCalc(kp)
	case "iv":
		return w22IV(kp)
	case "propensity":
		return w22Propensity(kp)
	case "did":
		return w22DID(kp)
	case "counterfactual":
		return w22Counterfactual(kp)
	case "backdoor":
		return w22Backdoor(kp)
	case "ate":
		return w22ATE(kp)
	}
	return w22P(kp, "What is 2 + 2? (enter a number)", "4", "2 + 2 = 4.", nil)
}

func w22N(lo, hi int) int { return lo + rand.Intn(hi-lo+1) }

func w22P(o int, q, a, ex string, f map[string]string) generator.Problem {
	if f == nil {
		f = map[string]string{}
	}
	f["answer"] = a
	return generator.Problem{Question: q, Answer: a, Explanation: ex, Facts: f, KPOrdinal: o}
}

func w22I(f map[string]string, k string, v int) { f[k] = strconv.Itoa(v) }

func w22GP(o int) generator.Problem {
	n := w22N(3, 30)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Gaussian process is evaluated at %d inputs. How many entries does the covariance matrix have?", n), strconv.Itoa(n*n), "The matrix is n by n.", f)
	case 2:
		return w22P(o, fmt.Sprintf("How many independent entries does a symmetric covariance matrix of order %d have before noise is added?", n), strconv.Itoa(n*(n+1)/2), "Symmetry identifies the entries above and below the diagonal.", f)
	default:
		return w22P(o, fmt.Sprintf("Noise variance is added to the diagonal of a %d by %d covariance matrix. How many diagonal entries change?", n, n), strconv.Itoa(n), "One entry per observation.", f)
	}
}

func w22VI(o int) generator.Problem {
	k := w22N(3, 24)
	m := w22N(2, 15)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "m", m)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A mean-field variational family has %d independent latent variables. Each factor is Gaussian with a mean and a variance. How many variational parameters are needed?", k), strconv.Itoa(2*k), "Each latent variable contributes two parameters.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A reparameterised gradient estimator uses %d Monte Carlo samples for each of %d latent variables. How many likelihood evaluations are needed per gradient estimate?", m, k), strconv.Itoa(m*k), "One likelihood evaluation per sample per latent variable.", f)
	default:
		return w22P(o, fmt.Sprintf("A Gaussian variational posterior has %d dimensions and diagonal covariance. How many distinct covariance entries are there on and above the diagonal?", k), strconv.Itoa(k*(k+1)/2), "A symmetric k by k matrix has k(k+1)/2 distinct entries.", f)
	}
}

func w22MCMC(o int) generator.Problem {
	n := w22N(3, 25)
	k := w22N(2, 12)
	r := w22N(3, 20)
	b := w22N(1, 15)
	burn := k * b
	total := k * (r + b)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	w22I(f, "r", r)
	w22I(f, "total", total)
	w22I(f, "burn", burn)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Markov chain has %d states. Its transition matrix has %d rows and %d columns. How many entries are off the diagonal?", n, n, n), strconv.Itoa(n*(n-1)), "Each row has n-1 off-diagonal entries.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A Markov chain runs %d iterations, discards %d as burn-in and keeps every %d-th remaining iteration. How many samples are retained?", total, burn, k), strconv.Itoa(r), "Subtract burn-in and divide by the thinning interval.", f)
	default:
		return w22P(o, fmt.Sprintf("A Metropolis-Hastings chain accepts proposals with probability 1/%d. Over %d proposals, what is the expected number of accepted moves?", k, total), strconv.Itoa(total/k), "Multiply the acceptance probability by the number of proposals.", f)
	}
}

func w22HMC(o int) generator.Problem {
	l := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "l", l)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Hamiltonian trajectory takes %d leapfrog steps. How many gradient evaluations does it use?", l), strconv.Itoa(l), "Each leapfrog step evaluates the gradient once.", f)
	case 2:
		return w22P(o, fmt.Sprintf("How many momentum refreshes does a %d-step leapfrog trajectory perform before the Metropolis test?", l), "1", "Momentum is refreshed once at the start of the trajectory.", f)
	default:
		return w22P(o, fmt.Sprintf("A leapfrog trajectory of %d steps is accepted by a Metropolis test. How many accept-or-reject decisions does it make?", l), "1", "One decision per trajectory, not per step.", f)
	}
}

func w22BO(o int) generator.Problem {
	n := w22N(2, 20)
	r := w22N(2, 10)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "r", r)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Bayesian optimisation starts with %d random evaluations and then runs %d sequential rounds with one evaluation each. How many objective evaluations are used in total?", n, r), strconv.Itoa(n+r), "Add the initial evaluations and the sequential rounds.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A Gaussian-process surrogate is fitted to %d observations. Its posterior covariance matrix is %d by %d. How many entries does the matrix have?", n, n, n), strconv.Itoa(n*n), "An n by n matrix has n^2 entries.", f)
	default:
		return w22P(o, fmt.Sprintf("For each of %d optimisation rounds, the acquisition function is evaluated at %d candidate points. How many acquisition evaluations are made in total?", r, n), strconv.Itoa(r*n), "Multiply rounds by candidate points.", f)
	}
}

func w22Dirichlet(o int) generator.Problem {
	k := w22N(2, 25)
	a := w22N(2, 15)
	n := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "a", a)
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Dirichlet prior has %d categories and each concentration parameter equals %d. What is the total concentration?", k, a), strconv.Itoa(k*a), "Total concentration is the sum of the k equal parameters.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A symmetric Dirichlet prior has %d categories with parameter %d each. In the variance formula the numerator for one component is alpha_i times (alpha_0 minus alpha_i). What is that numerator?", k, a), strconv.Itoa(a*(k*a-a)), "Substitute alpha_i=a and alpha_0=k a.", f)
	default:
		return w22P(o, fmt.Sprintf("A symmetric Dirichlet prior with %d categories and parameter %d is updated with %d observations. What is the posterior total concentration denominator?", k, a, n), strconv.Itoa(n+k*a), "The posterior adds the observation count to the prior total concentration.", f)
	}
}

func w22Latent(o int) generator.Problem {
	d := w22N(1, 20)
	m := w22N(1, 20)
	f := map[string]string{}
	w22I(f, "d", d)
	w22I(f, "m", m)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A latent variable model has observation dimension %d and latent dimension %d. How many latent coordinates does each observation carry?", m, d), strconv.Itoa(d), "The latent dimension counts the coordinates.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A linear latent model maps %d latent coordinates to %d observed coordinates. How many matrix parameters does the map have?", d, m), strconv.Itoa(d*m), "The map is an m by d matrix.", f)
	default:
		return w22P(o, fmt.Sprintf("Marginalising %d latent coordinates requires an integral of that dimension. What is the dimension of the integral?", d), strconv.Itoa(d), "The integral runs over the latent space.", f)
	}
}

func w22GMM(o int) generator.Problem {
	k := w22N(2, 40)
	d := w22N(1, 10)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "d", d)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Gaussian mixture has %d full-covariance components in %d dimensions. How many parameters do the means and covariances need in total?", k, d), strconv.Itoa(k*(2*d+1)), "Each component has d means and d(d+1)/2 covariance entries; the formula uses the compact count 2d+1 per component.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A mixture has %d mixing weights that sum to one. How many of them are free?", k), strconv.Itoa(k-1), "The last weight is fixed by the sum.", f)
	default:
		return w22P(o, fmt.Sprintf("Responsibilities of %d mixture components are computed for one point. What do they sum to?", k), "1", "Responsibilities are posterior probabilities.", f)
	}
}

func w22BNN(o int) generator.Problem {
	m := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "m", m)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Bayesian neural network averages predictions over %d posterior weight samples. How many forward passes does that need?", m), strconv.Itoa(m), "One forward pass per sample.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A predictive variance is estimated from %d samples. By what factor does its Monte Carlo error shrink when the sample count doubles from %d?", m, m), "2", "The standard error scales as one over the square root of the sample count.", f)
	default:
		return w22P(o, fmt.Sprintf("Every one of %d posterior samples draws a full weight vector. How many weight vectors are drawn?", m), strconv.Itoa(m), "One vector per sample.", f)
	}
}

func w22Gram(o int) generator.Problem {
	n := w22N(3, 30)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Gram matrix is built from %d points. How many entries does it have?", n), strconv.Itoa(n*n), "The matrix is n by n.", f)
	case 2:
		return w22P(o, fmt.Sprintf("How many entries must be stored for a symmetric Gram matrix of order %d?", n), strconv.Itoa(n*(n+1)/2), "Store the diagonal and one triangle.", f)
	default:
		return w22P(o, fmt.Sprintf("A Gram matrix of order %d has how many diagonal entries?", n), strconv.Itoa(n), "One per point.", f)
	}
}

func w22RBF(o int) generator.Problem {
	sigma := w22N(1, 40)
	d2 := w22N(1, 20)
	f := map[string]string{}
	w22I(f, "sigma", sigma)
	w22I(f, "d2", d2)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("An RBF kernel is evaluated at zero distance with length scale %d. What is its value? (enter an integer)", sigma), "1", "The exponential of zero is one.", f)
	case 2:
		return w22P(o, fmt.Sprintf("An RBF kernel uses length scale %d. What is the denominator 2 sigma squared in its exponent?", sigma), strconv.Itoa(2*sigma*sigma), "The exponent is minus the squared distance over 2 sigma squared.", f)
	default:
		return w22P(o, fmt.Sprintf("Two points have squared distance %d. What squared distance enters the RBF exponent?", d2), strconv.Itoa(d2), "The kernel uses the squared distance directly.", f)
	}
}

func w22PolyKernel(o int) generator.Problem {
	n := w22N(1, 10)
	d := w22N(1, 20)
	c := w22N(0, 40)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "d", d)
	w22I(f, "c", c)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A polynomial kernel is raised to degree %d. What degree does the leading monomial have?", d), strconv.Itoa(d), "The power fixes the degree.", f)
	case 2:
		return w22P(o, fmt.Sprintf("How many homogeneous monomials of degree %d are there in %d variables?", d, n), strconv.Itoa(w22Binom(n+d-1, d)), "Stars and bars count the monomials.", f)
	default:
		return w22P(o, fmt.Sprintf("A polynomial kernel has offset %d. How many lower-degree monomial blocks does the offset add?", c), "1", "An offset adds the lower-degree terms as one block.", f)
	}
}

func w22Mercer(o int) generator.Problem {
	n := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A kernel operator is discretised at %d sample points. How many eigenvalues does the discrete problem have?", n), strconv.Itoa(n), "An n by n eigenproblem has n eigenvalues.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A kernel operator has %d non-negative eigenvalues. What is the sign of their sum?", n), "1", "A sum of non-negative numbers is non-negative; enter 1 for yes.", f)
	default:
		return w22P(o, fmt.Sprintf("How many eigenfunctions are needed to expand a rank-%d kernel exactly?", n), strconv.Itoa(n), "The expansion has one term per eigenvalue.", f)
	}
}

func w22RKHS(o int) generator.Problem {
	n := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("The representer theorem expands a solution over %d data points. How many coefficients does the expansion have?", n), strconv.Itoa(n), "One coefficient per point.", f)
	case 2:
		return w22P(o, fmt.Sprintf("An RKHS model evaluates the kernel between %d test points and %d training points. How many kernel values does that need?", n, n), strconv.Itoa(n*n), "Every pair is evaluated.", f)
	default:
		return w22P(o, fmt.Sprintf("A coefficient vector of length %d is applied to a Gram matrix of order %d. What is the dimension of the resulting norm?", n, n), "1", "The quadratic form is a scalar.", f)
	}
}

func w22GPR(o int) generator.Problem {
	n := w22N(3, 30)
	d := w22N(2, 20)
	s := w22N(2, 40)
	k := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "d", d)
	w22I(f, "s", s)
	w22I(f, "k", k)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Gaussian process regression has %d training points in %d input dimensions. Computing the squared distance from one test point to every training point requires how many squared coordinate differences?", n, d), strconv.Itoa(n*d), "Each of the n training points contributes d coordinate differences.", f)
	case 2:
		return w22P(o, fmt.Sprintf("The training covariance matrix for a Gaussian process with %d training points is %d by %d. How many off-diagonal entries does it have?", n, n, n), strconv.Itoa(n*(n-1)), "The matrix has n^2 entries and n diagonal entries.", f)
	default:
		return w22P(o, fmt.Sprintf("Each of %d independent training observations has noise variance %d. What is the sum of the noise variances along the covariance diagonal?", k, s), strconv.Itoa(k*s), "The diagonal adds one noise variance per observation.", f)
	}
}

func w22KPCA(o int) generator.Problem {
	n := w22N(4, 30)
	r := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "r", r)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Kernel PCA is run on %d points. The centred Gram matrix is symmetric. How many independent entries does its upper triangle including the diagonal have?", n), strconv.Itoa(n*(n+1)/2), "A symmetric n by n matrix has n(n+1)/2 entries on and above the diagonal.", f)
	case 2:
		return w22P(o, fmt.Sprintf("Kernel PCA projects one test point onto %d components built from %d training points. How many kernel evaluations does the projection need?", r, n), strconv.Itoa(n*r), "Each component needs one kernel value per training point.", f)
	default:
		return w22P(o, fmt.Sprintf("The centred Gram matrix in kernel PCA has %d rows and %d columns. How many off-diagonal entries does it have?", n, n), strconv.Itoa(n*(n-1)), "There are n^2 entries and n diagonal entries.", f)
	}
}

func w22MMD(o int) generator.Problem {
	m := w22N(2, 20)
	n := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "m", m)
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Two samples have %d and %d points. How many points enter the empirical mean embedding?", m, n), strconv.Itoa(m+n), "Pool the two samples for the count.", f)
	case 2:
		return w22P(o, fmt.Sprintf("The biased MMD estimator uses %d and %d points. How many kernel evaluations does it take?", m, n), strconv.Itoa(m*m+n*n+2*m*n), "Within-sample and cross-sample pairs all contribute.", f)
	default:
		return w22P(o, fmt.Sprintf("Two distributions with %d points each have identical mean embeddings in an RKHS. What is their MMD? (enter an integer)", m), "0", "Equal embeddings give zero distance.", f)
	}
}

func w22MKL(o int) generator.Problem {
	k := w22N(3, 15)
	n := w22N(4, 24)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Multiple kernel learning combines %d base kernels on %d points. If each symmetric gram matrix is stored as its upper triangle including the diagonal, how many matrix entries are stored in total?", k, n), strconv.Itoa(k*n*(n+1)/2), "Each gram matrix contributes n(n+1)/2 entries.", f)
	case 2:
		return w22P(o, fmt.Sprintf("There are %d base kernels and each has %d by %d gram matrix. How many off-diagonal gram entries are stored across all kernels?", k, n, n), strconv.Itoa(k*n*(n-1)), "Each kernel has n(n-1) off-diagonal entries.", f)
	default:
		return w22P(o, fmt.Sprintf("A combined kernel is a convex combination of %d base kernels with weights \\(w_i\\). Squaring the sum produces pairwise products \\(w_i w_j\\) with \\(i<j\\). How many such pairs are there?", k), strconv.Itoa(k*(k-1)/2), "The number of unordered pairs of k weights is k(k-1)/2.", f)
	}
}

func w22VC(o int) generator.Problem {
	d := w22N(1, 20)
	f := map[string]string{}
	w22I(f, "d", d)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("What is the VC dimension of intervals on a line, tested on %d points?", d), "2", "Intervals shatter two points but not three.", f)
	case 2:
		return w22P(o, fmt.Sprintf("What is the VC dimension of affine half-spaces in %d dimensions?", d), strconv.Itoa(d+1), "The bias adds one to the dimension.", f)
	default:
		return w22P(o, fmt.Sprintf("What is the VC dimension of axis-aligned rectangles in the plane, tested on %d points?", d), "4", "Rectangles shatter four points but not five.", f)
	}
}

func w22Shatter(o int) generator.Problem {
	n := w22N(3, 22)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("How many binary labellings does a set of %d points have?", n), strconv.Itoa(1<<n), "Each point doubles the number of labellings.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A hypothesis class realises all but one of the binary labellings on %d points. How many labellings does it realise?", n), strconv.Itoa((1<<n)-1), "Subtract the one missing labelling from all 2^n labellings.", f)
	default:
		return w22P(o, fmt.Sprintf("A class shatters %d points and has one hypothesis per labelling. If one chosen point is fixed to label one, how many hypotheses remain?", n), strconv.Itoa(1<<(n-1)), "Fixing one bit leaves n-1 free binary labels.", f)
	}
}

func w22Rademacher(o int) generator.Problem {
	n := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A Rademacher average is estimated on %d points. How many sign vectors exist?", n), strconv.Itoa(1<<n), "One sign per point.", f)
	case 2:
		return w22P(o, fmt.Sprintf("The generalisation bound adds twice the Rademacher complexity on %d points. What factor multiplies the complexity?", n), "2", "The bound has a factor of two.", f)
	default:
		return w22P(o, fmt.Sprintf("The confidence term in a Rademacher bound decays like one over the square root of the sample size. For %d samples, what exponent denominator appears?", n), "2", "A square root is a one-half power.", f)
	}
}

func w22PAC(o int) generator.Problem {
	n := w22N(2, 30)
	e := w22N(1, 40)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "e", e)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A finite class has %d hypotheses. How many bits are needed to index one of them?", n), strconv.Itoa(w22CeilLog2(n)), "A binary index needs the ceiling of the base-two logarithm.", f)
	case 2:
		return w22P(o, fmt.Sprintf("The PAC bound divides by the error parameter %d. What is that denominator?", e), strconv.Itoa(e), "The bound is inverse in epsilon.", f)
	default:
		return w22P(o, fmt.Sprintf("The PAC sample bound divides by the error %d and multiplies by a class term for %d hypotheses. How many parameter factors are there?", e, n), "2", "One capacity factor and one accuracy factor.", f)
	}
}

func w22NFL(o int) generator.Problem {
	n := w22N(3, 12)
	d := 2 * w22N(2, 10)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "d", d)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("There are %d binary inputs. How many binary functions map those inputs to labels?", n), strconv.Itoa(1<<n), "Each of n inputs has two possible labels, giving 2^n functions.", f)
	case 2:
		return w22P(o, fmt.Sprintf("There are %d binary inputs. How many binary target functions give a fixed input the label one?", n), strconv.Itoa(1<<(n-1)), "Fix one label and choose the remaining n-1 labels freely.", f)
	default:
		return w22P(o, fmt.Sprintf("A domain has %d binary inputs. Averaged uniformly over all target functions, how many of those inputs does any fixed labelling predict correctly?", d), strconv.Itoa(d/2), "Each input matches with probability 1/2, so the expected number is d/2.", f)
	}
}

func w22ERM(o int) generator.Problem {
	n := w22N(5, 30)
	k := w22N(1, n-3)
	if n-k == k {
		k--
	}
	if k < 1 {
		k = 1
	}
	m := w22N(3, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	w22I(f, "m", m)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A classifier makes %d mistakes on %d training points. How many training points are classified correctly?", k, n), strconv.Itoa(n-k), "Subtract the mistakes from the sample size.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A classifier makes %d mistakes on 20 training points. What is its empirical 0-1 risk written as a percentage?", k), strconv.Itoa(5*k), "The risk is k/20, which is 5k percent.", f)
	default:
		return w22P(o, fmt.Sprintf("Leave-one-out validation on %d training points refits the model once per omitted point. How many (fit, training-point) uses are made across all fits?", m), strconv.Itoa(m*(m-1)), "Each of m fits trains on m-1 points.", f)
	}
}

func w22Concentration(o int) generator.Problem {
	n := 2 * w22N(2, 20)
	k := w22N(3, 20)
	r := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	w22I(f, "r", r)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Hoeffding's inequality has exponent 2n epsilon squared. With %d samples and epsilon equal to 1/2, what is the exponent?", n), strconv.Itoa(n/2), "Substitute n and epsilon=1/2 into 2n epsilon^2.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A union bound combines %d events, each with failure probability at most 1/20. What percentage is the resulting union bound at most?", k), strconv.Itoa(5*k), "Each event contributes 1/20 = 5 percent, so the union bound is 5k percent.", f)
	default:
		return w22P(o, fmt.Sprintf("Hoeffding's exponent is 2n epsilon squared. With %d samples and epsilon equal to 1/4, what is the exponent?", 8*r), strconv.Itoa(r), "Substitute n=8r and epsilon=1/4 into 2n epsilon^2 to get r.", f)
	}
}

func w22Stability(o int) generator.Problem {
	n := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Replace-one stability changes one of %d training points. How many points change?", n), "1", "Replace-one means a single point.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A stability bound doubles the stability parameter for %d points. What factor multiplies the parameter?", n), "2", "The bound has a factor of two.", f)
	default:
		return w22P(o, fmt.Sprintf("A stability bound is computed by leave-one-out over %d points. How many fits does that need?", n), strconv.Itoa(n), "One fit per omitted point.", f)
	}
}

func w22Sample(o int) generator.Problem {
	n := w22N(2, 30)
	e := w22N(1, 40)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "e", e)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A class has %d hypotheses. How many bits index one hypothesis?", n), strconv.Itoa(w22CeilLog2(n)), "Take the ceiling of the base-two logarithm.", f)
	case 2:
		return w22P(o, fmt.Sprintf("Sample complexity is inverse in the accuracy %d. What is that denominator?", e), strconv.Itoa(e), "Accuracy sits in the denominator.", f)
	default:
		return w22P(o, fmt.Sprintf("The sample bound grows with the logarithm of a class of size %d. What is the exponent of two nearest that logarithm, rounded up?", n), strconv.Itoa(w22CeilLog2(n)), "The logarithm is the bit count.", f)
	}
}

func w22Adversarial(o int) generator.Problem {
	e := w22N(2, 20)
	d := w22N(2, 20)
	w := w22N(2, 20)
	m := w22N(2, 20)
	sq := m * m
	f := map[string]string{}
	w22I(f, "e", e)
	w22I(f, "d", d)
	w22I(f, "w", w)
	w22I(f, "m", m)
	w22I(f, "sq", sq)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("An adversary perturbs each of %d input coordinates by at most %d under an infinity-norm budget. What is the squared Euclidean norm of the largest such perturbation?", d, e), strconv.Itoa(d*e*e), "Each coordinate contributes e^2 to the squared norm.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A linear score has %d weights all equal to %d. An infinity-norm attack moves each of %d input coordinates by %d. What is the total score change?", d, w, d, e), strconv.Itoa(d*w*e), "The score change is the sum of d terms, each w times e.", f)
	default:
		return w22P(o, fmt.Sprintf("An FGSM step of size %d takes the sign of every gradient coordinate on a %d-dimensional input with %d nonzero gradient coordinates. What is the Euclidean norm of the perturbation?", e, sq, sq), strconv.Itoa(m*e), "The perturbation has m coordinates of magnitude e, so its norm is m e.", f)
	}
}

func w22Certified(o int) generator.Problem {
	k := w22N(1, 20)
	l := w22N(1, 10)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "l", l)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A margin of %d is divided by a Lipschitz constant of %d. What is the certified radius?", k*l, l), strconv.Itoa(k), "The radius is margin over Lipschitz constant.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A classifier has margin %d. What margin enters the certificate?", k*l), strconv.Itoa(k*l), "The margin is the numerator.", f)
	default:
		return w22P(o, fmt.Sprintf("Certification is repeated on %d test inputs with %d noise samples each. How many certificates are produced?", k, l), strconv.Itoa(k), "One certificate per input.", f)
	}
}

func w22Poisoning(o int) generator.Problem {
	n := w22N(5, 30)
	k := w22N(1, n-3)
	if n-k == k {
		k--
	}
	if k < 1 {
		k = 1
	}
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A training set has %d points and an attacker poisons %d of them. How many training points remain clean?", n, k), strconv.Itoa(n-k), "Subtract the poisoned points from the total.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A poisoning audit retrains on %d points once per left-out point. How many (retraining, point) evaluations are performed across all %d retrainings?", n, n), strconv.Itoa(n*(n-1)), "Each of n retrainings uses n-1 points.", f)
	default:
		return w22P(o, fmt.Sprintf("Computing one influence estimate for each of %d training points requires two gradient evaluations per point. How many gradient evaluations are needed in total?", n), strconv.Itoa(2*n), "Multiply the points by two gradients.", f)
	}
}

func w22Shift(o int) generator.Problem {
	n := w22N(3, 20)
	k := w22N(2, 15)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A covariate-shift diagnostic compares %d source values with %d target values. How many ordered source-target value pairs can be compared?", n, k), strconv.Itoa(n*k), "Each of n source values pairs with each of k target values.", f)
	case 2:
		return w22P(o, fmt.Sprintf("An importance-weighting audit has %d source points and %d target points. It computes a density ratio for every source-target pair. How many ratios are computed?", n, k), strconv.Itoa(n*k), "One ratio per ordered pair.", f)
	default:
		return w22P(o, fmt.Sprintf("A shift diagnostic compares %d feature histograms. Each comparison needs two passes over its histogram. How many histogram passes are made in total?", n), strconv.Itoa(2*n), "Two passes for each of n histograms.", f)
	}
}

func w22Domain(o int) generator.Problem {
	m := w22N(2, 30)
	n := w22N(2, 30)
	f := map[string]string{}
	w22I(f, "m", m)
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Domain adaptation uses %d source and %d target points. How many points enter the combined objective?", m, n), strconv.Itoa(m+n), "Both sets enter.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A source domain has %d labelled points. How many labels are available?", m), strconv.Itoa(m), "Every source point is labelled.", f)
	default:
		return w22P(o, fmt.Sprintf("A target domain has %d unlabelled points. How many target labels are available?", n), "0", "The target labels are absent by assumption.", f)
	}
}

func w22OOD(o int) generator.Problem {
	n := w22N(2, 25)
	m := w22N(2, 25)
	q := w22N(2, 12)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "m", m)
	w22I(f, "q", q)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("AUROC is computed from %d in-distribution scores and %d out-of-distribution scores. How many in-out pairs are compared?", n, m), strconv.Itoa(n*m), "Each in-distribution score pairs with each out-of-distribution score.", f)
	case 2:
		return w22P(o, fmt.Sprintf("An OOD evaluation compares %d in-distribution scores with %d out-of-distribution scores in both directions for a rank test. How many directed comparisons does that make?", n, m), strconv.Itoa(2*n*m), "Each pair is compared in two directions.", f)
	default:
		return w22P(o, fmt.Sprintf("A threshold flags the top 20 percent of %d OOD test scores, and %d is divisible by five. How many scores are flagged?", 5*q, 5*q), strconv.Itoa(q), "One fifth of the scores is flagged.", f)
	}
}

func w22Fairness(o int) generator.Problem {
	k := w22N(3, 20)
	g := w22N(1, 10)
	n := w22N(2, 12)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "g", g)
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A fairness audit has %d groups. Every unordered pair of groups has a demographic parity gap of %d percentage points. What is the sum of those gaps over all pairs?", k, g), strconv.Itoa(g*k*(k-1)/2), "There are k(k-1)/2 unordered pairs, each contributing g.", f)
	case 2:
		return w22P(o, fmt.Sprintf("Equalised odds constrains true positive and false positive rates for each of %d groups. Compared with the first group, how many equality constraints does that impose?", k), strconv.Itoa(2*(k-1)), "Each of the other k-1 groups has two rates constrained to the first group.", f)
	default:
		return w22P(o, fmt.Sprintf("A fairness study has %d groups and evaluates %d decision thresholds. It records a selection rate for every group-threshold pair. How many selection rates are recorded?", k, n), strconv.Itoa(k*n), "Multiply groups by thresholds.", f)
	}
}

func w22DP(o int) generator.Problem {
	k := w22N(1, 20)
	e := w22N(1, 40)
	s := w22N(1, 40)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "e", e)
	w22I(f, "s", s)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A mechanism with epsilon %d is composed %d times. What is the composed epsilon?", e, k), strconv.Itoa(k*e), "Basic composition adds the budgets.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A query has sensitivity %d. What sensitivity enters the Laplace scale?", s), strconv.Itoa(s), "The scale is sensitivity over epsilon.", f)
	default:
		return w22P(o, fmt.Sprintf("The Laplace mechanism is applied %d times. How many noise draws are needed?", k), strconv.Itoa(k), "One draw per mechanism.", f)
	}
}

func w22Federated(o int) generator.Problem {
	k := w22N(2, 30)
	r := w22N(1, 20)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "r", r)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Federated learning selects %d clients per round for %d rounds. How many client updates are sent?", k, r), strconv.Itoa(k*r), "One update per client per round.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A federated round aggregates %d client updates. How many updates are averaged?", k), strconv.Itoa(k), "One update per selected client.", f)
	default:
		return w22P(o, fmt.Sprintf("A federated run performs %d communication rounds. How many model broadcasts does the server send?", r), strconv.Itoa(r), "One broadcast per round.", f)
	}
}

func w22DAG(o int) generator.Problem {
	n := w22N(4, 15)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A simple acyclic directed graph on %d nodes has no self-loops, no parallel edges and no directed cycles. At most how many directed edges can it have?", n), strconv.Itoa(n*(n-1)/2), "Each unordered pair of distinct nodes carries at most one arrow, so the bound is n(n-1)/2.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A causal chain is a DAG on %d nodes with one directed edge between each consecutive pair. How many directed edges does the chain have?", n), strconv.Itoa(n-1), "A chain on n nodes has n-1 edges.", f)
	default:
		return w22P(o, fmt.Sprintf("A DAG on %d nodes is stored as an adjacency matrix without self-loops. How many ordered pairs of distinct nodes does that matrix index?", n), strconv.Itoa(n*(n-1)), "There are n choices for the first node and n-1 for the second.", f)
	}
}

func w22Confound(o int) generator.Problem {
	n := w22N(5, 24)
	k := w22N(2, n-3)
	m := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	w22I(f, "m", m)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A causal study has %d observed covariates. A valid adjustment set contains %d of them. How many observed covariates are excluded from the set?", n, k), strconv.Itoa(n-k), "Subtract the size of the adjustment set from the number of covariates.", f)
	case 2:
		return w22P(o, fmt.Sprintf("An adjustment set of %d covariates is tested on %d resampled datasets, refitting once per covariate per dataset. How many refits are performed in total?", k, m), strconv.Itoa(k*m), "Multiply the covariates by the datasets.", f)
	default:
		return w22P(o, fmt.Sprintf("A study has %d candidate covariates and must choose an adjustment set of size %d. How many candidate subsets of that size are possible?", n, k), strconv.Itoa(w22Binom(n, k)), "Use the binomial coefficient n choose k.", f)
	}
}

func w22DoCalc(o int) generator.Problem {
	k := w22N(1, 40)
	n := w22N(2, 15)
	f := map[string]string{}
	w22I(f, "k", k)
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("The do-calculus applies to an intervention on %d variables and has a fixed number of rules. How many rules are there?", k), "3", "The three rules are insertion, exchange and deletion.", f)
	case 2:
		return w22P(o, fmt.Sprintf("Intervening on %d variables removes the edges into them. How many variables lose their incoming edges?", k), strconv.Itoa(k), "One per intervened variable.", f)
	default:
		return w22P(o, fmt.Sprintf("A post-intervention graph has %d observed variables and %d intervened variables. How many variables remain random?", n, k), strconv.Itoa(n-k), "Intervened variables are fixed.", f)
	}
}

func w22IV(o int) generator.Problem {
	k := w22N(4, 30)
	f := map[string]string{}
	w22I(f, "k", k)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("An instrumental-variable model has %d instruments for one endogenous regressor. If exactly two instruments identify the equation, how many overidentifying restrictions remain?", k), strconv.Itoa(k-2), "The number of overidentifying restrictions is the number of instruments minus the number of endogenous variables.", f)
	case 2:
		return w22P(o, fmt.Sprintf("The first stage of two-stage least squares regresses the endogenous treatment on %d instruments and an intercept. How many coefficients are estimated in the first stage?", k), strconv.Itoa(k+1), "There is one slope per instrument and one intercept.", f)
	default:
		return w22P(o, fmt.Sprintf("A weak-instrument diagnostic compares every pair of the %d instruments. How many pairwise comparisons are made?", k), strconv.Itoa(k*(k-1)/2), "Each unordered pair of instruments is compared once.", f)
	}
}

func w22Propensity(o int) generator.Problem {
	n := 2 * w22N(3, 15)
	k := w22N(2, n-3)
	if n-k == k {
		k--
	}
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A propensity model assigns score 1/2 to each of %d units. What is the sum of all %d propensity scores?", n, n), strconv.Itoa(n/2), "Each unit contributes 1/2, so the sum is n/2.", f)
	case 2:
		return w22P(o, fmt.Sprintf("Inverse probability weighting gives each treated unit weight 1/p. If %d treated units each have propensity 1/2, what is the total treated weight?", k), strconv.Itoa(2*k), "Each weight is 2, so multiply by the number of treated units.", f)
	default:
		return w22P(o, fmt.Sprintf("A matched study has %d units in total and %d of them are treated. How many control units are available for matching?", n, k), strconv.Itoa(n-k), "Subtract the treated units from all units.", f)
	}
}

func w22DID(o int) generator.Problem {
	n := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A difference-in-differences design uses a two-by-two table with %d units per cell. How many cells does the table have?", n), "4", "Two periods and two groups.", f)
	case 2:
		return w22P(o, fmt.Sprintf("The difference-in-differences estimate combines four cell means for %d units per cell. How many cells enter with a positive sign?", n), "2", "Treated post and control pre are positive.", f)
	default:
		return w22P(o, fmt.Sprintf("A panel study has %d units observed in two periods. How many unit-period observations are there?", n), strconv.Itoa(2*n), "Each unit appears twice.", f)
	}
}

func w22Counterfactual(o int) generator.Problem {
	n := 2*w22N(3, 15) + 1
	k := w22N(2, n-3)
	d := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "n", n)
	w22I(f, "k", k)
	w22I(f, "d", d)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("Of %d units, %d receive treatment. Each unit has a treated and a control potential outcome. For how many treated potential outcomes are unobserved because those units received control?", n, k), strconv.Itoa(n-k), "Every control unit has its treated potential outcome unobserved.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A study finds that each of %d units has an individual treatment effect of %d. What is the sum of the individual treatment effects over all units?", n, d), strconv.Itoa(n*d), "Multiply the common effect by the number of units.", f)
	default:
		return w22P(o, fmt.Sprintf("A study records a treated and a control potential outcome for each of %d units. How many potential outcomes are recorded in total?", n), strconv.Itoa(2*n), "Each unit contributes two potential outcomes.", f)
	}
}

func w22Backdoor(o int) generator.Problem {
	p := w22N(1, 40)
	f := map[string]string{}
	w22I(f, "p", p)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A treatment has %d backdoor paths. How many must a valid adjustment set block?", p), strconv.Itoa(p), "All of them.", f)
	case 2:
		return w22P(o, fmt.Sprintf("An adjustment set for a treatment with %d backdoor paths may contain no descendants. How many treatment descendants may it contain?", p), "0", "Descendants carry part of the effect.", f)
	default:
		return w22P(o, fmt.Sprintf("A minimal adjustment set is checked against %d backdoor paths. How many paths must stay blocked after removing any member?", p), strconv.Itoa(p), "Minimality preserves every block.", f)
	}
}

func w22ATE(o int) generator.Problem {
	nt := w22N(3, 30)
	nc := w22N(3, 30)
	mt := w22N(5, 30)
	mc := w22N(1, 9)
	st := w22N(4, 40)
	sc := w22N(2, 20)
	f := map[string]string{}
	w22I(f, "nt", nt)
	w22I(f, "nc", nc)
	w22I(f, "mt", mt)
	w22I(f, "mc", mc)
	w22I(f, "st", st)
	w22I(f, "sc", sc)
	switch o {
	case 1:
		return w22P(o, fmt.Sprintf("A randomised trial reports a treated mean of %d and a control mean of %d. What is the estimated average treatment effect?", mt, mc), strconv.Itoa(mt-mc), "The average treatment effect is the treated mean minus the control mean.", f)
	case 2:
		return w22P(o, fmt.Sprintf("A trial has %d treated units with outcomes summing to %d and %d control units with outcomes summing to %d. The difference in means is $(%d/%d)-(%d/%d)$. With common denominator %d, what is its numerator?", nt, st, nc, sc, st, nt, sc, nc, nt*nc), strconv.Itoa(st*nc-sc*nt), "Put both means over the common denominator n_t n_c and subtract the numerators.", f)
	default:
		return w22P(o, fmt.Sprintf("A treated group of %d units has mean outcome %d and a control group of %d units has mean outcome %d. What is the total outcome summed over all units?", nt, mt, nc, mc), strconv.Itoa(nt*mt+nc*mc), "Multiply each group mean by its group size and add the two totals.", f)
	}
}

func w22Binom(n, k int) int {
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

func w22CeilLog2(n int) int {
	out := 0
	v := 1
	for v < n {
		v *= 2
		out++
	}
	return out
}
