# C-star algebras

A C-star algebra is a complex Banach algebra with an involution satisfying $\|a^*a\|=\|a\|^2$. This identity ties the algebraic involution to the norm, forces the involution to be isometric and gives the spectral and positivity theory used in operator algebras.

## C-star algebras and the involution identity

A **C-star algebra** is a complex Banach algebra $\mathbb{A}$ with a map $*:\mathbb{A}\to\mathbb{A}$ such that $(a+b)^* = a^*+b^*$, $(\lambda a)^*=\overline{\lambda}a^*$, $(ab)^*=b^*a^*$, $a^{**}=a$ and the C-star identity $\|a^*a\|=\|a\|^2$ holds for every $a\in\mathbb{A}$. The involution is conjugate-linear and an anti-automorphism.

## Theorem

The involution is isometric: $\|a^*\|=\|a\|$ for every $a\in\mathbb{A}$.

### Proof sketch

From the C-star identity and submultiplicativity, $\|a\|^2=\|a^*a\|\le\|a^*\|\|a\|$, so $\|a\|\le\|a^*\|$ for $a\ne0$. Replacing $a$ by $a^*$ gives the reverse inequality, hence $\|a^*\|=\|a\|$ for every $a$.

A unital C-star algebra has identity 1 with $1^*=1$ and $\|1\|=1$ unless it is the zero algebra. The C-star identity is strictly stronger than submultiplicativity: it controls the involution.

## Worked example

For any element of norm $\|a\|=r=17$, the identity gives $\|a^*a\|=17^2=289$ without any further hypothesis on $a$.

## Sup norms on commutative examples and matrix algebras

For a compact Hausdorff space $X$ the algebra $C(X)$ of complex-valued continuous functions with the supremum norm and pointwise conjugation $f^*(x)=\overline{f(x)}$ is a commutative unital C-star algebra. Indeed $\|f^*f\|_\infty=\sup_x|\overline{f(x)}f(x)|=(\sup_x|f(x)|)^2=\|f\|_\infty^2$. For a finite set of $n$ points this algebra has complex dimension $n$. For each $n\ge1$ the algebra $M_n(\mathbb{C})$ with the operator norm and conjugate-transpose involution $A^*=\overline{A}^{\,T}$ is a unital C-star algebra of complex dimension $n^2$; for $n=38$ the dimension is $38^2=1444$. A less trivial scalar example is the norm of $f(t)=at-bt^2$ on $[0,1]$ in $C([0,1])$. If $a>0$, $b>0$ and $a<2b$, the critical point $t=a/(2b)$ lies in $(0,1)$ with value $a^2/(4b)$. The supremum norm is the largest of $|f(0)|=0$, $|f(1)|=|a-b|$ and $a^2/(4b)$, so both endpoints and the interior critical point must be checked. With $a=2$ and $b=9$, $f(0)=0$, $f(1)=2-9=-7$ and $a^2/(4b)=4/36=0.111\ldots$, so the supremum norm is $|-7|=7$.

## Positive elements and spectrum

In a unital C-star algebra an element $a$ is **self-adjoint** when $a^*=a$, and it is **positive** when $a=b^*b$ for some $b$ or equivalently when $a$ is self-adjoint and $\sigma(a)\subseteq[0,\infty)$. The spectral theorem or Gelfand-Naimark theory shows that self-adjoint elements have real spectrum, positive elements have nonnegative spectrum and unitary elements ($u^*u=uu^*=1$) have spectrum contained in the unit circle $\{|\lambda|=1\}$. Moreover a normal element satisfies $\|a\|=\rho(a)$, and for a self-adjoint element $\|a\|=\sup_{\lambda\in\sigma(a)}|\lambda|$. The C-star identity also implies that the involution is isometric and that the spectral radius of $a^*a$ equals $\|a\|^2$. For a self-adjoint element with eigenvalues $a$ and $b$ the norm is $\max(|a|,|b|)$, which can be checked directly on a diagonal matrix algebra. These properties are used to define states, representations and the GNS construction.

## Counterexample

Let $\mathbb{A}=C^1([0,1])$ with the norm $\|f\|=\|f\|_\infty+\|f'\|_\infty$ and involution $f^*(t)=\overline{f(t)}$. This is a commutative unital Banach *-algebra, but it is not a C-star algebra. Let $f(t)=e^{2\pi i t}$. Then $f^*(t)f(t)=1$, so $\|f^*f\|=1$, while $\|f\|_\infty=1$ and $\|f'\|_\infty=2\pi$, giving $\|f\|=1+2\pi>1$. Hence $\|f^*f\|=1\ne(1+2\pi)^2=\|f\|^2$ and the C-star identity fails.

### Common mistake

Assuming that every Banach algebra with an involution is a C-star algebra, or that $\|a^*\|=\|a\|$ and $\|a^*a\|=\|a\|^2$ are automatic from the involution axioms alone. The C-star identity is an extra norm axiom; without it positivity and the spectral characterization of self-adjoint elements can fail.

## Related concepts

This lesson builds on Banach algebras, Spectrum of an element and complex conjugation. It prepares Gelfand-Naimark theorem, spectral theory for normal operators and Stone's theorem.
