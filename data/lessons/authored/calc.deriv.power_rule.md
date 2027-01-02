# Power rule for differentiation

This lesson covers Power rule for differentiation in calc1, focusing on Definition, Degree of a polynomial and Interpolation and degree of a polynomial. Work through the definitions, worked examples and practice checks below.

## Definition

Let \(\mathbb{R}\) represent the field of real numbers. A polynomial in one variable \(x\) with coefficients in \(\mathbb{R}\) is defined as an expression of the following form:

\[a_{n}x^{n}+a_{n-1}x^{n-1}+\dotsb +a_{1}x+a_{0}\]

\(n\) is a non-negative integer and \(a_0, a_1, \ldots, a_n \in \mathbb{R}\) are referred to as the coefficients, with \(a_n \neq 0\). Each term \(a_k x^k\) is known as a monomial of degree \(k\). Polynomials are typically denoted by \(P(x)\) or \(p(x)\). The set of all polynomials in \(x\) with real coefficients is denoted by \(\mathbb{R}[x]\). This set forms a ring under two standard operations. For two polynomials:

\[P(x) = \sum_{k=0}^{n} a_k x^k\]
\[Q(x) = \sum_{k=0}^{m} b_k x^k\]

their sum is defined by adding the coefficients of corresponding degrees:

\[(P + Q)(x) = \sum_{k=0}^{\max(n,m)} (a_k + b_k) \\, x^k\]

The product of two polynomials is defined by the Cauchy convolution of their coefficient sequences:

\[(P \cdot Q)(x) = \sum_{k=0}^{n+m} \left( \sum_{j=0}^{k} a_j b_{k-j} \right) x^k\]

Coefficients with indices exceeding the degree of the respective polynomial are defined to be zero. Under these two operations, \(\mathbb{R}[x]\) forms a commutative ring with identity and is an integral domain, since the product of two nonzero polynomials is never the zero polynomial.

> The set \(\mathbb{R}[x]\) constitutes a ring under the standard operations of addition and multiplication, as the sum, difference, or product of any two polynomials in \(\mathbb{R}[x]\) yields another polynomial within the same set.

## Degree of a polynomial

The degree of a polynomial \(P(x)\) is defined as the largest integer \(k\) such that the coefficient \(a_k\) is nonzero. This degree is denoted as \(\deg P\) or \(\deg P(x)\). For example, consider the polynomial:

\[P(x) = 2x^3 - 5x^2 + 3x - 7\]

\(P(x)\) has degree 3, since the largest exponent appearing with a nonzero coefficient is 3. A polynomial may still be of degree 3 even if some intermediate terms are absent: the polynomial \(P(x) = 4x^3 + x - 2\) is also of degree 3, despite the absence of the quadratic term.

The degree is well defined due to the requirement that \(a_n \neq 0\) in the definition. The leading coefficient uniquely determines the highest-degree term, known as the leading term.

The zero polynomial, where all coefficients are zero, is the only polynomial that is not assigned a degree in the usual sense. By convention, \(\deg 0 = -\infty\), a choice motivated by the requirement that the following identity remain valid even when one of the two factors is the zero polynomial:

\[\deg(P \cdot Q) = \deg P + \deg Q\]

## Interpolation and degree of a polynomial

An important implication of the concept of polynomial degree is its role in interpolation. Given \(n+1\) distinct points \(\alpha_0, \alpha_1, \dots, \alpha_n \in \mathbb{R}\) and corresponding values \(\beta_0, \beta_1, \dots, \beta_n \in \mathbb{R}\), there exists a unique polynomial \(p(x) \in \mathbb{R}[x]\) of degree at most \(n\) that satisfies the following conditions:

\[p(\alpha_i) = \beta_i \quad \forall \, i = 0, 1, \dots, n\]

This result demonstrates a direct relationship between the degree of a polynomial and the number of data points necessary for its unique determination. Specifically, a polynomial of degree at most \(n\) is uniquely specified by \(n+1\) distinct interpolation nodes. The process of constructing such a polynomial is known as polynomial interpolation. Several explicit methods are available for this purpose, with the Lagrange interpolation formula being the most classical approach.

## Example 1

Given two polynomial \(P(x)\) and \(Q(x)\), calculate the sum \(P(x)\) + \(Q(x)\):

\[ P(x) = x^2 + 3x-1  \]
\[ Q(x) = 2x^2-x + 5 \]

Their sum is given by:

\\[ P(x) + Q(x) = \left( x^2 + 3x-1 \right) + (2x^2-x + 5) \]


Removing the parentheses and collecting terms of equal degree we obtain:

\[
\\begin{align}
P(x) + Q(x) &= x^2 + 3x - 1 + 2x^2 - x + 5 \\\\[0.5em]
&= (x^2 + 2x^2) + (3x - x) + (-1 + 5) \\\\[0.5em]
&= 3x^2 + 2x + 4
\\end{align}
\]

The result of the two polynomials \(P(x) + Q(x)\) is expressed as:

\[3x^2 + 2x + 4 \]

## Example 2

Consider two polynomials \(P(x)\) and \(Q(x)\) of degree \(n\). As established above, their sum or difference is a polynomial of degree at most \(n\). The following example illustrates the case in which the degree strictly decreases.

\[ P(x) = 2x^2+3x-1 \]
\[ Q(x) = 2x^2-x+5 \]

The difference \(P(x)-Q(x)\) is:

\[ P(x)-Q(x) = \left( 2x^2+3x-1 \right)-\left( 2x^2-x+5 \right) \]

Expanding and collecting terms of equal degree:

\[
\begin{align*}
P(x)-Q(x) &= 2x^2+3x-1-2x^2+x-5 \\\\[0.5em]
&= (2x^2-2x^2)+(3x+x)+(-1-5) \\\\[0.5em]
&= 4x-6
\end{align*}
\]

> The leading terms of degree \(n=2\) cancel exactly, reducing the result to a polynomial of degree \(n-1=1\). This confirms that the degree of a sum or difference can be strictly less than the degree of the summands.

## Theorem (degree and leading coefficient)

A polynomial $a_nx^n+\cdots+a_0$ with $a_n\neq0$ has degree $n$ and leading coefficient $a_n$; adding or multiplying polynomials gives a polynomial, with degrees adding under multiplication.

## Proof

Both statements follow because sums and products of terms $a_ix^i$ are again of that shape: addition cannot raise the top exponent, while in a product the top term is $a_nb_mx^{n+m}$ with $a_nb_m\neq0$, so the degree is exactly $n+m$.

## Worked example

**Step 1.** $p(x)=3x^4-x+2$ has degree 4, leading coefficient 3.
**Step 2.** $q(x)=x^2+1$ has degree 2.
**Step 3.** $p\cdot q$ has degree $4+2=6$, leading coefficient 3.

**Answer.** degree 6, leading coefficient 3.

**Check.** Expanding $3x^6+3x^4-x^3-x+2x^2+2$ confirms the top term $3x^6$.

### Common mistake

reading the degree from the number of terms or from the constant term rather than the highest nonzero exponent.

## Related concepts

This lesson builds on Derivative as slope of tangent line and provides the foundation for Sum and difference rules, Applications: velocity and acceleration and Indefinite integrals and antiderivatives.
