package functionalanalysis

import (
	"fmt"
	"math"

	"github.com/chuma-beep/mathua/internal/generator"
)

// ---- fa.banach_algebras.banach_algebra ----

func genBanachAlgebra(kp int) generator.Problem {
	switch kp {
	case 1:
		a := limit(2, 40)
		b := limit(2, 40)
		ans := a * b
		q := fmt.Sprintf("In a unital Banach algebra two elements have norms $\\|A\\|=%d$ and $\\|B\\|=%d$. Compute the sharp submultiplicative upper bound $\\|A\\|\\cdot\\|B\\|$ on $\\|AB\\|$.", a, b)
		ex := fmt.Sprintf("Submultiplicativity gives $\\|AB\\|\\le \\|A\\|\\cdot\\|B\\|=%d\\cdot %d=%d$.", a, b, ans)
		return mkProblem("ba_submultiplicative", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b})
	case 2:
		d := limit(2, 20)
		k := limit(1, 30)
		a := d * k
		b := d * (k + 1)
		ans := b / (b - a)
		q := fmt.Sprintf("In a unital Banach algebra an element $x$ has norm $\\|x\\|=a/b=%d/%d$, which is strictly less than 1. Compute the bound $b/(b-a)$ on $\\|(1-x)^{-1}\\|$ from the Neumann series.", a, b)
		ex := fmt.Sprintf("The Neumann series gives $\\|(1-x)^{-1}\\|\\le 1/(1-a/b)=b/(b-a)$. With $a=%d$ and $b=%d$ this equals $%d/%d=%d$.", a, b, b, b-a, ans)
		return mkProblem("ba_inverse_bound", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b})
	default:
		n := limit(2, 40)
		k := limit(1, 10)
		ans := k * n * (n + 1) / 2
		q := fmt.Sprintf("Consider the direct sum of $k=%d$ copies of the algebra of $n$ by $n$ upper triangular real matrices with $n=%d$. Compute the dimension of this finite-dimensional Banach algebra.", k, n)
		ex := fmt.Sprintf("An $n$ by $n$ upper triangular matrix is determined by its diagonal and upper triangle, giving $n(n+1)/2$ entries. With $n=%d$ this is %d entries. Taking $k=%d$ copies gives $%d\\cdot %d=%d$.", n, n*(n+1)/2, k, k, n*(n+1)/2, ans)
		return mkProblem("ba_upper_triangular_dim", kp, q, fmt.Sprint(ans), ex, map[string]int{"k": k, "n": n})
	}
}

// ---- fa.banach_algebras.units_group ----

func genUnitsGroup(kp int) generator.Problem {
	switch kp {
	case 1:
		d := limit(2, 20)
		k := limit(1, 30)
		a := d * k
		b := d * (k + 1)
		ans := b / (b - a)
		q := fmt.Sprintf("An element $u$ of the unit group of a unital Banach algebra satisfies $\\|1-u\\|=a/b=%d/%d$ with $a=%d$ and $b=%d$. Compute the Neumann-series bound $b/(b-a)$ on $\\|u^{-1}\\|$.", a, b, a, b)
		ex := fmt.Sprintf("Write $u=1-(1-u)$. Since $\\|1-u\\|=%d/%d<1$, $u$ is invertible and $u^{-1}=\\sum (1-u)^n$, so $\\|u^{-1}\\|\\le 1/(1-%d/%d)=%d/%d=%d$.", a, b, a, b, b, b-a, ans)
		return mkProblem("unit_neumann_bound", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b})
	case 2:
		a := limit(1, 9)
		d := limit(1, 9)
		m := limit(1, 10)
		b := a * d * m
		ans := -(b / (a * d))
		q := fmt.Sprintf("The upper triangular matrix $A=\\begin{pmatrix}a&b\\\\0&d\\end{pmatrix}$ is invertible with $a=%d$, $b=%d$ and $d=%d$. Compute the $(1,2)$ entry of $A^{-1}$.", a, b, d)
		ex := fmt.Sprintf("For an invertible upper triangular 2 by 2 matrix the inverse is $\\begin{pmatrix}1/a&-b/(ad)\\\\0&1/d\\end{pmatrix}$. Thus the $(1,2)$ entry is $-%d/(%d\\cdot %d)=%d$.", b, a, d, ans)
		return mkProblem("unit_triangular_inverse", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "d": d})
	default:
		k := limit(1, 8)
		n := limit(2, 40)
		ans := k * n * n
		q := fmt.Sprintf("Compute the dimension of the invertible group of the Banach algebra consisting of $k=%d$ copies of the full matrix algebra $M_n(\\mathbb{R})$ with $n=%d$.", k, n)
		ex := fmt.Sprintf("The general linear group $GL_n(\\mathbb{R})$ is an open subset of $M_n(\\mathbb{R})$, so its dimension is $n^2=%d$. Taking $k=%d$ copies gives $%d\\cdot %d=%d$.", n*n, k, k, n*n, ans)
		return mkProblem("unit_group_dimension", kp, q, fmt.Sprint(ans), ex, map[string]int{"k": k, "n": n})
	}
}

// ---- fa.banach_algebras.spectrum ----

func genSpectrum(kp int) generator.Problem {
	switch kp {
	case 1:
		a := limit(-20, 20)
		b := limit(-20, 20)
		c := limit(-20, 20)
		ans := a + b + c
		q := fmt.Sprintf("A 3 by 3 upper triangular matrix $A$ has diagonal entries $a=%d$, $b=%d$ and $c=%d$. Compute the sum of the eigenvalues in the spectrum of $A$.", a, b, c)
		ex := fmt.Sprintf("The eigenvalues of an upper triangular matrix are its diagonal entries %d, %d and %d. Their sum is $%d+%d+%d=%d$.", a, b, c, a, b, c, ans)
		return mkProblem("spec_sum_eigenvalues", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "c": c})
	case 2:
		a := limit(-12, 12)
		b := limit(-12, 12)
		ans := maxInt(a*a, b*b)
		q := fmt.Sprintf("A 2 by 2 upper triangular matrix $A$ has eigenvalues $a=%d$ and $b=%d$. By the spectral mapping theorem compute the spectral radius of $A^2$.", a, b)
		ex := fmt.Sprintf("The spectrum of $A^2$ is the square of each spectral value, so it contains $%d^2=%d$ and $%d^2=%d$. The spectral radius is the maximum modulus, namely %d.", a, a*a, b, b*b, ans)
		return mkProblem("spec_mapping_square", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b})
	default:
		a := limit(1, 6)
		b := limit(1, 6)
		c := limit(1, 6)
		ans := 1
		if b != a {
			ans++
		}
		if c != a && c != b {
			ans++
		}
		q := fmt.Sprintf("A diagonal 3 by 3 matrix has diagonal entries $a=%d$, $b=%d$ and $c=%d$. Compute the number of distinct points in its spectrum.", a, b, c)
		ex := fmt.Sprintf("The spectrum of a diagonal matrix is the set of its distinct diagonal entries. Comparing $a=%d$, $b=%d$ and $c=%d$ gives %d distinct spectral values.", a, b, c, ans)
		return mkProblem("spec_distinct_eigenvalues", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "c": c})
	}
}

// ---- fa.banach_algebras.resolvent ----

func genResolvent(kp int) generator.Problem {
	switch kp {
	case 1:
		lam := limit(-12, 12)
		a := limit(-12, 12)
		b := limit(-12, 12)
		ans := minInt(iabs(lam-a), iabs(lam-b))
		q := fmt.Sprintf("A 2 by 2 upper triangular matrix $A$ has eigenvalues $a=%d$ and $b=%d$. Compute the distance from $\\lambda=%d$ to the spectrum of $A$.", a, b, lam)
		ex := fmt.Sprintf("The distance to the spectrum is the minimum of $|\\lambda-a|$ and $|\\lambda-b|$, namely $\\min(|%d-%d|,|%d-%d|)=\\min(%d,%d)=%d$.", lam, a, lam, b, iabs(lam-a), iabs(lam-b), ans)
		return mkProblem("res_distance_spectrum", kp, q, fmt.Sprint(ans), ex, map[string]int{"lam": lam, "a": a, "b": b})
	case 2:
		d := limit(2, 15)
		k := limit(1, 25)
		r := d * k
		m := d * (k + 1)
		ans := r / (m - r)
		q := fmt.Sprintf("An operator has norm $\\|A\\|=r=%d$ and the resolvent point satisfies $|\\lambda|=M=%d$ with $M>r$. Compute the Hille-Yosida-type bound $r/(M-r)$ on $\\|A\\|\\cdot\\|(\\lambda I-A)^{-1}\\|$.", r, m)
		ex := fmt.Sprintf("The Neumann series gives $\\|(\\lambda I-A)^{-1}\\|\\le 1/(M-r)$. Multiplying by $r=%d$ yields $r/(M-r)=%d/%d=%d$.", r, r, m-r, ans)
		return mkProblem("res_neumann_ratio", kp, q, fmt.Sprint(ans), ex, map[string]int{"r": r, "m": m})
	default:
		lam := limit(-10, 10)
		a := limit(-10, 10)
		b := limit(-10, 10)
		ans := (lam - a) * (lam - b)
		q := fmt.Sprintf("Let $A$ be a 2 by 2 upper triangular matrix with diagonal entries $a=%d$ and $b=%d$. For $\\lambda=%d$ compute the determinant of $\\lambda I-A$, the denominator of the resolvent.", a, b, lam)
		ex := fmt.Sprintf("The matrix $\\lambda I-A$ is upper triangular with diagonal entries $\\lambda-a=%d-%d=%d$ and $\\lambda-b=%d-%d=%d$. Its determinant is $%d\\cdot %d=%d$.", lam, a, lam-a, lam, b, lam-b, lam-a, lam-b, ans)
		return mkProblem("res_triangular_det", kp, q, fmt.Sprint(ans), ex, map[string]int{"lam": lam, "a": a, "b": b})
	}
}

// ---- fa.banach_algebras.spectral_radius ----

func genSpectralRadius(kp int) generator.Problem {
	switch kp {
	case 1:
		r := limit(2, 12)
		k := limit(2, 6)
		ans := ipow(r, k)
		q := fmt.Sprintf("An element of a Banach algebra has spectral radius $\\rho(A)=r=%d$. Compute the spectral radius of $A^k$ at $k=%d$.", r, k)
		ex := fmt.Sprintf("The spectral radius is multiplicative under powers: $\\rho(A^k)=\\rho(A)^k=%d^%d=%d$.", r, k, ans)
		return mkProblem("sr_matrix_power_radius", kp, q, fmt.Sprint(ans), ex, map[string]int{"r": r, "k": k})
	case 2:
		n := limit(2, 6)
		r := limit(2, 12)
		p := ipow(r, n)
		ans := int(math.Round(math.Pow(float64(p), 1.0/float64(n))))
		q := fmt.Sprintf("For an element $A$ the $n$th power has norm $\\|A^n\\|=p=%d$ with $n=%d$. Compute the $n$th root of $p$, which is the candidate value of the spectral radius from the Gelfand formula.", p, n)
		ex := fmt.Sprintf("The Gelfand formula takes the $n$th root of $\\|A^n\\|$. Since $%d^%d=%d$, the $n$th root of $p=%d$ is %d.", r, n, p, p, ans)
		return mkProblem("sr_power_root", kp, q, fmt.Sprint(ans), ex, map[string]int{"p": p, "n": n})
	default:
		a := limit(-12, 12)
		b := limit(1, 25)
		d := limit(-12, 12)
		ans := maxInt(iabs(a), iabs(d))
		q := fmt.Sprintf("The upper triangular matrix $\\begin{pmatrix}a&b\\\\0&d\\end{pmatrix}$ has $a=%d$, off-diagonal entry $b=%d$ and $d=%d$. Compute its spectral radius.", a, b, d)
		ex := fmt.Sprintf("The spectrum is $\\{a,d\\}=\\{%d,%d\\}$, so the spectral radius is $\\max(|%d|,|%d|)=%d$. The off-diagonal entry %d does not affect the spectrum.", a, d, a, d, ans, b)
		return mkProblem("sr_offdiag_irrelevance", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "d": d})
	}
}

// ---- fa.banach_algebras.gelfand_transform ----

func genGelfandTransform(kp int) generator.Problem {
	switch kp {
	case 1:
		a := limit(-15, 15)
		b := limit(-15, 15)
		c := limit(-15, 15)
		j := limit(1, 3)
		vals := []int{a, b, c}
		ans := vals[j-1]
		q := fmt.Sprintf("In the commutative Banach algebra $\\mathbb{C}^3$ with pointwise product, the characters are evaluations at coordinates. For the element $(%d,%d,%d)$ compute the Gelfand transform value at the character for coordinate $j=%d$.", a, b, c, j)
		ex := fmt.Sprintf("The character at coordinate $j=%d$ sends the element to its %d-th entry, which is %d.", j, j, ans)
		return mkProblem("gt_char_eval", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "c": c, "j": j})
	case 2:
		a := limit(-18, 18)
		b := limit(-18, 18)
		c := limit(-18, 18)
		ans := maxAbs3(a, b, c)
		q := fmt.Sprintf("In the commutative Banach algebra $\\mathbb{C}^3$ the Gelfand transform norm equals the spectral radius. For the element $(%d,%d,%d)$ compute the infinity norm of its Gelfand transform.", a, b, c)
		ex := fmt.Sprintf("The Gelfand transform values are %d, %d and %d, so its supremum norm is $\\max(|%d|,|%d|,|%d|)=%d$.", a, b, c, a, b, c, ans)
		return mkProblem("gt_norm_max", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "c": c})
	default:
		n := limit(2, 60)
		ans := n - 1
		q := fmt.Sprintf("The algebra $\\mathbb{C}[x]/(x^n)$ with $n=%d$ is a finite-dimensional commutative Banach algebra whose only character evaluates at 0. Compute the dimension of the kernel of its Gelfand transform, the radical.", n)
		ex := fmt.Sprintf("$\\mathbb{C}[x]/(x^%d)$ has dimension %d and its Gelfand transform sends a polynomial to its constant term. The kernel is the ideal $(x)$, spanned by $x$ through $x^{n-1}$, so its dimension is $%d-1=%d$.", n, n, n, ans)
		return mkProblem("gt_radical_dim", kp, q, fmt.Sprint(ans), ex, map[string]int{"n": n})
	}
}

// ---- fa.banach_algebras.characters ----

func genCharacters(kp int) generator.Problem {
	switch kp {
	case 1:
		n := limit(2, 70)
		ans := n
		q := fmt.Sprintf("Let $X$ be a compact space with $n=%d$ points. Compute the number of nonzero complex algebra homomorphisms (characters) of the commutative Banach algebra $C(X)$.", n)
		ex := fmt.Sprintf("Every character of $C(X)$ is evaluation at a point of $X$. Since $X$ has %d points, $C(X)$ has %d characters.", n, ans)
		return mkProblem("char_count_points", kp, q, fmt.Sprint(ans), ex, map[string]int{"n": n})
	case 2:
		a := limit(-20, 20)
		b := limit(-20, 20)
		ans := iabs(a - b)
		q := fmt.Sprintf("A diagonal 2 by 2 matrix $A$ has eigenvalues $a=%d$ and $b=%d$. The two characters of its generated commutative algebra evaluate at these spectral values. Compute the distance between the two character values.", a, b)
		ex := fmt.Sprintf("The character values are %d and %d, so their distance is $|%d-%d|=%d$.", a, b, a, b, ans)
		return mkProblem("char_spectrum_gap", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b})
	default:
		a := limit(-12, 12)
		c := limit(-15, 15)
		ans := a*a + c
		q := fmt.Sprintf("A character $\\phi$ of a commutative Banach algebra satisfies $\\phi(A)=a=%d$. For a scalar $c=%d$ compute $\\phi(A^2+cI)$ using multiplicativity and linearity.", a, c)
		ex := fmt.Sprintf("Characters preserve products and send the identity to 1, so $\\phi(A^2+cI)=\\phi(A)^2+c=%d^2+%d=%d$.", a, c, ans)
		return mkProblem("char_polynomial_relation", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "c": c})
	}
}

// ---- fa.banach_algebras.functional_calculus ----

func genFunctionalCalculus(kp int) generator.Problem {
	switch kp {
	case 1:
		lam := limit(-5, 5)
		k := limit(2, 5)
		ans := k * ipow(lam, k-1)
		q := fmt.Sprintf("Let $J$ be the 2 by 2 Jordan block with eigenvalue $\\lambda=%d$ and a one above the diagonal. For the holomorphic function $f(z)=z^k$ with $k=%d$ compute the $(1,2)$ entry of $f(J)$.", lam, k)
		ex := fmt.Sprintf("For a Jordan block, $f(J)$ has $f(\\lambda)=\\lambda^k$ on the diagonal and $f'(\\lambda)=k\\lambda^{k-1}$ above the diagonal. Here the $(1,2)$ entry is $%d\\cdot %d^{%d}=%d$.", k, lam, k-1, ans)
		return mkProblem("fc_jordan_derivative", kp, q, fmt.Sprint(ans), ex, map[string]int{"lam": lam, "k": k})
	case 2:
		a := limit(-15, 15)
		b := limit(-15, 15)
		ans := a*a + b*b
		q := fmt.Sprintf("Let $A$ be a diagonal operator with eigenvalues $a=%d$ and $b=%d$. Using the holomorphic functional calculus for $f(z)=z^2$ compute the trace of $f(A)$.", a, b)
		ex := fmt.Sprintf("Functional calculus evaluates $f$ on the spectrum, so $f(A)$ has eigenvalues $%d^2$ and $%d^2$. Its trace is $%d+%d=%d$.", a, b, a*a, b*b, ans)
		return mkProblem("fc_trace_poly", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b})
	default:
		lam := limit(-12, 12)
		d := pickInt([]int{2, 4, 5, 10, 20, 25, 50, 100})
		ans := fmt2(1.0 / float64(d))
		c := lam - d
		q := fmt.Sprintf("A diagonal operator has eigenvalue $\\lambda=%d$. For the rational function $f(z)=1/(z-c)$ with $c=%d$ and gap $d=%d$, which is holomorphic near $\\lambda$, compute $f(\\lambda)$ rounded to two decimal places.", lam, c, d)
		ex := fmt.Sprintf("Substituting $\\lambda=%d$ into $f$ gives $1/(%d-%d)=1/%d$, which equals %s to two decimal places.", lam, lam, c, d, ans)
		return mkProblem("fc_resolvent_eval", kp, q, ans, ex, map[string]int{"lam": lam, "d": d})
	}
}

// ---- fa.banach_algebras.cstar_algebra ----

func genCStarAlgebra(kp int) generator.Problem {
	switch kp {
	case 1:
		r := limit(1, 80)
		ans := r * r
		q := fmt.Sprintf("In a C-star algebra an element $a$ has norm $\\|a\\|=r=%d$. Using the C-star identity compute $\\|a^*a\\|$.", r)
		ex := fmt.Sprintf("The C-star identity states $\\|a^*a\\|=\\|a\\|^2$. With $\\|a\\|=%d$ this gives $%d^2=%d$.", r, r, ans)
		return mkProblem("cstar_norm_square", kp, q, fmt.Sprint(ans), ex, map[string]int{"r": r})
	case 2:
		n := limit(2, 60)
		ans := n * n
		q := fmt.Sprintf("The full matrix algebra $M_n(\\mathbb{C})$ with $n=%d$ is a unital C-star algebra under the conjugate-transpose involution. Compute its complex dimension.", n)
		ex := fmt.Sprintf("An $n$ by $n$ complex matrix has $n^2$ independent complex entries, so $\\dim M_{%d}(\\mathbb{C})=%d^2=%d$.", n, n, ans)
		return mkProblem("cstar_matrix_dim", kp, q, fmt.Sprint(ans), ex, map[string]int{"n": n})
	default:
		a := limit(1, 14)
		b := limit(1, 10)
		if a >= 2*b {
			a = 2*b - 1
		}
		return genCStarPolySupNorm(kp, a, b)
	}
}

func genCStarPolySupNorm(kp, a, b int) generator.Problem {
	vertex := float64(a*a) / float64(4*b)
	endpoint := math.Abs(float64(a - b))
	ans := fmt2(math.Max(vertex, endpoint))
	q := fmt.Sprintf("In the C-star algebra $C([0,1])$ consider $f(t)=a t-b t^2$ with $a=%d$ and $b=%d$, where $0<a<2b$. Compute the supremum norm of $f$ rounded to two decimal places.", a, b)
	ex := fmt.Sprintf("On $[0,1]$ the candidates for the supremum norm are $|f(0)|=0$, $|f(1)|=|%d-%d|=%d$ and the interior critical value $a^2/(4b)=%d/%d\\approx %s$ at $t=a/(2b)=%d/%d$. Comparing the absolute values gives %s.", a, b, absInt(a-b), a*a, 4*b, fmt2(vertex), a, 2*b, ans)
	return mkProblem("cstar_poly_sup_norm", kp, q, ans, ex, map[string]int{"a": a, "b": b})
}

// ---- fa.banach_algebras.gelfand_naimark ----

func genGelfandNaimark(kp int) generator.Problem {
	switch kp {
	case 1:
		a := limit(-20, 20)
		b := limit(-20, 20)
		c := limit(-20, 20)
		ans := maxAbs3(a, b, c)
		q := fmt.Sprintf("In a commutative unital C-star algebra, Gelfand-Naimark identifies the algebra with continuous functions on its character space. An element has character values %d, %d and %d. Compute its norm.", a, b, c)
		ex := fmt.Sprintf("The Gelfand transform is an isometry, so the norm is the supremum of the absolute character values: $\\max(|%d|,|%d|,|%d|)=%d$.", a, b, c, ans)
		return mkProblem("gn_norm_max_values", kp, q, fmt.Sprint(ans), ex, map[string]int{"a": a, "b": b, "c": c})
	case 2:
		n := limit(2, 60)
		ans := n - 1
		q := fmt.Sprintf("For the algebra $C(X)$ with $X$ a finite set of $n=%d$ points, compute the dimension of the maximal ideal of functions vanishing at one chosen point.", n)
		ex := fmt.Sprintf("The evaluation maximal ideal is the kernel of a surjective character onto $\\mathbb{C}$, so its codimension is 1. In the %d-dimensional algebra $C(X)$ its dimension is $%d-1=%d$.", n, n, ans)
		return mkProblem("gn_maximal_ideal_codim", kp, q, fmt.Sprint(ans), ex, map[string]int{"n": n})
	default:
		n := limit(2, 60)
		ans := n
		q := fmt.Sprintf("Let $X$ be a finite compact Hausdorff space with $n=%d$ points. By Gelfand-Naimark the commutative C-star algebra $C(X)$ is the algebra of all complex functions on $X$. Compute its dimension over $\\mathbb{C}$.", n)
		ex := fmt.Sprintf("A function on a set with %d points is determined by its %d values, so $C(X)$ has dimension %d.", n, n, ans)
		return mkProblem("gn_commutative_dim_points", kp, q, fmt.Sprint(ans), ex, map[string]int{"n": n})
	}
}
