# Uniform continuity

Pointwise continuity chooses a tolerance for each point. Uniform continuity chooses one tolerance for the whole domain, which is what makes limits, extensions and numerical approximations behave the same everywhere.

## Uniform continuity and the failure of pointwise continuity

A function \(f: X \to Y\) between metric spaces \((X,d_X)\) and \((Y,d_Y)\) is uniformly continuous when

\[
\forall \varepsilon > 0 \; \exists \delta > 0 \; \forall x,y \in X: \quad d_X(x,y) < \delta \implies d_Y(f(x),f(y)) < \varepsilon.
\]

The order of the quantifiers is the definition. Pointwise continuity allows \(\delta\) to depend on \(x\), and uniform continuity does not.

![One tolerance delta applies across the entire domain A once epsilon is fixed.](/diagrams/algebrica/uniform-continuity-1.svg)

**Sequential characterisation.** A map \(f:X\to Y\) between metric spaces is uniformly continuous if and only if every pair of sequences \((x_n)\) and \((y_n)\) in \(X\) satisfying \(d_X(x_n,y_n)\to 0\) also satisfies \(d_Y(f(x_n),f(y_n))\to 0\).

*Proof.* If \(f\) is uniformly continuous, fix \(\varepsilon>0\) and choose its uniform \(\delta>0\). Since \(d_X(x_n,y_n)\to 0\), all sufficiently large \(n\) satisfy \(d_X(x_n,y_n)<\delta\). Hence \(d_Y(f(x_n),f(y_n))<\varepsilon\), which proves convergence to zero.

Conversely, suppose \(f\) is not uniformly continuous. Then some \(\varepsilon_0>0\) has the property that for every \(\delta>0\) there are \(x,y\in X\) with \(d_X(x,y)<\delta\) and \(d_Y(f(x),f(y))\ge\varepsilon_0\). For each integer \(n\ge 1\), take \(\delta=1/n\) and choose such a pair \(x_n,y_n\). Their input distance tends to zero while their output distance stays at least \(\varepsilon_0\), contradicting the sequential condition. \(\square\)

**Example (a uniform tolerance).** For the real function \(f(x)=kx\) with \(k>0\), choose \(\delta=\varepsilon/k\). Then \(|x-y|<\delta\) implies \(|f(x)-f(y)|=k|x-y|<\varepsilon\) for every pair of real numbers.

**Example (failure on an open interval).** On \((0,1)\), the function \(f(x) = 1/x\) is continuous. It is not uniformly continuous: with \(x_n = 1/n\) and \(y_n = 1/(n+1)\) for integers \(n\ge 2\), the distance \(|x_n - y_n|\) tends to zero while \(|f(x_n) - f(y_n)| = 1\) for every \(n\).

**Example (failure on all of R).** The function \(f(x) = x^2\) is continuous on \(\mathbb{R}\) but not uniformly continuous. For integers \(n\ge 1\), take \(x_n = n + 1/n\) and \(y_n = n\). Then the gap is \(1/n\), which tends to zero, while

\[
f(x_n) - f(y_n) = \left(n + \frac1n\right)^2 - n^2 = 2 + \frac{1}{n^2},
\]

which does not tend to zero. The sequential characterisation therefore rules out uniform continuity on \(\mathbb{R}\). The sequences escape every bounded interval.

Continuity alone does not guarantee an extension from a dense subset to its closure. If \(Y\) is complete and \(f\) is uniformly continuous on a dense subset \(D\) of \(X\), a unique uniformly continuous extension to \(X\) exists. For each \(x\in X\), choose a sequence \((u_n)\) in \(D\) converging to \(x\). Its image is Cauchy by uniform continuity and converges by completeness of \(Y\). Any other sequence in \(D\) converging to \(x\) gives the same limit by the sequential characterisation. Define the extension \(F(x)\) by that limit. Given \(\varepsilon>0\), take the uniform tolerance \(\delta\) of \(f\) for \(\varepsilon/2\). If \(d_X(x,y)<\delta/2\), sequences in \(D\) approaching \(x,y\) eventually have distance less than \(\delta\). Taking limits gives \(d_Y(F(x),F(y))\le\varepsilon/2<\varepsilon\). Constant sequences show that \(F\) agrees with \(f\) on \(D\). Any continuous extension must agree with these limits, proving uniqueness. In particular this holds for real-valued functions. Without uniform continuity the extension can fail: \(f(x) = 1/x\) on \((0,1)\) has no continuous extension to \([0,1]\).

## The definition and Lipschitz maps

A map \(f:X\to Y\) between metric spaces is Lipschitz if there is a constant \(L\ge 0\) such that \(d_Y(f(x),f(y)) \le L\,d_X(x,y)\) for all \(x,y\in X\). Every Lipschitz map is uniformly continuous. For \(L>0\), take \(\delta=\varepsilon/L\), so the Lipschitz inequality gives an output distance less than \(\varepsilon\) whenever the input distance is less than \(\delta\). For \(L=0\), the output distance is always zero and any positive \(\delta\) works.

**Example.** The sine function is Lipschitz with constant 1. For real angles in radians, \(|\sin t|\le |t|\) because the vertical displacement on the unit circle is at most the length of the arc. The difference identity then gives \(|\sin x-\sin y|=2|\cos((x+y)/2)\sin((x-y)/2)|\le |x-y|\). It is uniformly continuous on \(\mathbb{R}\) with \(\delta = \varepsilon\).

**Example (uniform continuity without Lipschitz).** On \([0,1]\), \(f(x) = \sqrt{x}\) is uniformly continuous. For \(x\ge y\ge 0\), squaring the nonnegative difference gives \((\sqrt{x}-\sqrt{y})^2=x+y-2\sqrt{xy}\le x-y\) because \(\sqrt{xy}\ge y\). Interchanging the points if needed gives

\[
|\sqrt{x} - \sqrt{y}| \le \sqrt{|x-y|},
\]

so \(\delta = \varepsilon^2\) works even on \([0,\infty)\). On \([0,1]\) it is not Lipschitz. For \(0<x\le 1\) and \(y=0\), the ratio \(|\sqrt{x}-\sqrt{0}|/|x-0|=1/\sqrt{x}\) is unbounded as \(x\to 0^+\). Also \(f'(x)=1/(2\sqrt{x})\to +\infty\) as \(x\to 0^+\). A Lipschitz constant would bound the absolute value of every difference quotient and hence every derivative at an interior point. The square root shows that uniform continuity can hold despite an unbounded derivative.

## Heine–Cantor and its proof

**Theorem (Heine–Cantor).** Let \(X\) and \(Y\) be metric spaces with \(X\) compact. If \(f:X\to Y\) is continuous, then \(f\) is uniformly continuous.

*Open-cover proof.* The empty domain satisfies uniform continuity vacuously. Otherwise, fix \(\varepsilon>0\). By continuity, for each \(p\in X\) choose \(r_p>0\) such that \(d_X(p,z)<2r_p\) implies \(d_Y(f(p),f(z))<\varepsilon/2\) for \(z\in X\).

The open balls \(B(p,r_p)=\{z\in X:d_X(p,z)<r_p\}\) cover \(X\). Compactness gives a finite subcover with centres \(p_1,\ldots,p_m\). Set \(\delta=\min_{1\le i\le m}r_{p_i}>0\). If \(d_X(x,y)<\delta\), choose a ball of the subcover containing \(x\), say \(B(p_i,r_{p_i})\). Then

\[
d_X(p_i,y)\le d_X(p_i,x)+d_X(x,y)<r_{p_i}+\delta\le 2r_{p_i}.
\]

Both points have images within \(\varepsilon/2\) of \(f(p_i)\), so the triangle inequality gives \(d_Y(f(x),f(y))<\varepsilon\). This one \(\delta\) works for every pair in \(X\). \(\square\)

*Sequential proof.* Suppose uniform continuity fails. Then there is \(\varepsilon > 0\) such that for each integer \(n\ge 1\) there are \(x_n, y_n \in X\) with \(d_X(x_n,y_n) < 1/n\) and \(d_Y(f(x_n),f(y_n)) \ge \varepsilon\). Compactness of a metric space implies sequential compactness, so there is a subsequence \(x_{n_k}\to x\in X\). Since \(d_X(x_{n_k}, y_{n_k}) < 1/n_k\), the same subsequence has \(y_{n_k} \to x\). Continuity at \(x\) gives \(f(x_{n_k}) \to f(x)\) and \(f(y_{n_k}) \to f(x)\), so for large \(k\) the distance \(d_Y(f(x_{n_k}),f(y_{n_k}))\) is less than \(\varepsilon\), contradicting the choice of the pairs. Hence a single \(\delta\) works for the whole domain. \(\square\)

**Corollary.** Every continuous real-valued function on a closed bounded real interval \([a,b]\) with \(a\le b\) is uniformly continuous, since the interval is compact. When \(a=b\), all input pairs coincide and any positive \(\delta\) works.

**Example.** On \([0,1]\), \(x^2\) is uniformly continuous by the theorem, and directly. Given \(\varepsilon>0\), choose \(\delta=\varepsilon/2\). For \(x,y\in[0,1]\) with \(|x-y|<\delta\), we have \(|x^2-y^2|=|x+y||x-y|\le 2|x-y|<\varepsilon\), since \(0\le x+y\le 2\).

The compactness hypothesis cannot be dropped. On \((0,1)\) the function \(1/x\) is continuous but not uniformly continuous, and the interval is not compact. On \(\mathbb{R}\) the function \(x^2\) is continuous but not uniformly continuous, and \(\mathbb{R}\) is not compact.

Two consequences used later: a uniformly continuous function sends Cauchy sequences to Cauchy sequences, and a continuous real-valued function on a nonempty compact set attains its extrema.

### Counterexample

Continuity on a non-compact domain does not upgrade to uniform continuity. On $(0,1)$ the function $f(x) = 1/x$ is continuous, yet for $\varepsilon = 1$ no $\delta$ works: take $x = 1/n$ and $y = 1/(n+1)$ for integers $n\ge 2$, whose distance is $\frac{1}{n(n+1)} \to 0$ while $|f(x) - f(y)| = 1$. The same phenomenon appears on $\mathbb{R}$ with $f(x) = x^2$, where $x = n$ and $y = n + 1/n$ differ by $1/n$ and the values differ by $2 + 1/n^2$. In both cases the derivative is unbounded, and Heine–Cantor's theorem does not apply because the domain is not compact.

### Common mistake

A common mistake is to use a pointwise tolerance as though it were uniform. For \(x^2\) on \(\mathbb{R}\), the factor \(|x+y|\) can grow without bound, so a tolerance that depends on the chosen point does not prove uniform continuity. On \([0,1]\), the bound \(|x+y|\le 2\) permits one tolerance for the entire interval.

## Related concepts

This lesson builds on Continuity and types of discontinuity and provides the foundation for Uniform continuity.
