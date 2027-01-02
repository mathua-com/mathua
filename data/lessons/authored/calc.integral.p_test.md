# p-integral test for improper integrals

This lesson covers p-integral test for improper integrals in calc2, focusing on p-integral test, Unbounded intervals and Worked p-test. Work through the definitions, worked examples and practice checks below.

## Definition

Improper integrals are integrals in which either the interval of integration is unbounded, or the integrand becomes unbounded at one or more points, or both. In elementary calculus, the definite integral:

\[
\int_a^b f(x)\\,dx
\]

is defined under the assumption that:

+ The interval \([a,b]\) is bounded.
+ The function \(f\) is continuous or at least integrable on that interval.

However, many problems lead beyond these restrictions. We may encounter an unbounded interval, such as \((a,+\infty)\), or a function that becomes unbounded at one or more points of the interval. In such cases, the integral is called an improper integral. Its meaning is not immediate and it must be defined through a limiting process.

> Improper integrals do not enlarge the class of Riemann integrable functions. They reinterpret problematic situations through limits of ordinary integrals. Convergence is a global property: it depends on how the function behaves near infinity or near a singularity, not just locally.


The need for a limiting process becomes clear when one attempts to apply the Fundamental Theorem of Calculus directly to the following integral:

\[
\int_{-1}^{1} \frac{1}{x^2}\\,dx
\]

A direct calculation gives \(\left[-x^{-1}\right]_{-1}^{1} = -2\), which is clearly wrong. The integrand is strictly positive, so the integral cannot be negative. The issue is that \(1/x^2\) has a singularity at \(x=0\), which lies inside the interval (the Fundamental Theorem does not apply here). This example shows that extending integration beyond its classical domain requires more than mechanical computation: it requires a definition built on limits.

> Blindly applying the Fundamental Theorem of Calculus to an improper integral can produce results that are mathematically nonsensical, not merely inaccurate.

## Improper integrals over unbounded intervals

Suppose \(f\) is continuous on \([a,+\infty)\). The integral:

\[
\int_a^{+\infty} f(x)\\,dx
\]

is defined as the limit:

\[
\int_a^{+\infty} f(x)\\,dx
\\;:=\\;
\lim_{b \to +\infty} \int_a^b f(x)\\,dx
\]

provided that this limit exists and is finite. In other words, we integrate up to a finite upper bound \(b\) and then let \(b\) grow without bound.

![Img. 1](/diagrams/algebrica/improper-integrals-1.svg)


+ If the limit exists and is finite, the integral is said to converge: the area under the curve accumulates to a well-defined value despite the unbounded domain.
+ If the limit does not exist or is infinite, the integral diverges: no finite value can be assigned to it.


The same idea applies when the lower limit is \(-\infty\). For an integral of the form:
\[
\int_{-\infty}^b f(x)\\,dx
\]
the definition is symmetric:
\[
\int_{-\infty}^b f(x)\\,dx
\\;:=\\;
\lim_{a \to -\infty} \int_a^b f(x)\\,dx
\]

For integrals over the entire real line, neither endpoint is finite, so a single limit no longer suffices. Instead, we split the integral at an arbitrary point \(c\) and handle each half separately:
\[
\int_{-\infty}^{+\infty} f(x)\\,dx
\]
is defined as:
\[
\\begin{aligned}
\int_{-\infty}^{+\infty} f(x)\\,dx &= \int_{-\infty}^c f(x)\\,dx \\\\
&+ \int_c^{+\infty} \\! f(x)\\,dx
\\end{aligned}
\]
for some real \(c\), provided both integrals converge separately. The result does not depend on the choice of \(c\).

## Example 1

To illustrate convergence, we compute the following integral:
\[
\int_1^{+\infty} \frac{1}{x^2}\\,dx
\]

Following the definition, we replace the infinite upper limit with a finite bound \(b\) and compute the resulting ordinary integral:

\[
\\begin{aligned}
\int_1^b \frac{1}{x^2}\\,dx &= \int_1^b x^{-2}\\,dx \\\\
&= \left[ -x^{-1} \right]_1^b \\\\
&= -\frac{1}{b} + 1
\\end{aligned}
\]

It remains to take the limit as \(b \to +\infty\). As \(b\) grows without bound, the term \(\frac{1}{b}\) vanishes, and we obtain:

\[
\lim_{b \to +\infty} \left(1 - \frac{1}{b}\right) =1
\]

The limit exists and is finite, so we conclude:
\[
\int_1^{+\infty} \frac{1}{x^2}\\,dx = 1
\]
and the integral converges to 1.

## Example 2

We now consider a case where the limit fails to be finite. The integral:

\[
\int_1^{+\infty} \frac{1}{x}\\,dx
\]

looks structurally similar to the previous one, but the behavior is fundamentally different. We compute:

\[
\\begin{aligned}
\int_1^b \frac{1}{x}\\,dx &= \left[ \ln x \right]_1^b \\\\
&= \ln b
\\end{aligned}
\]

Taking the limit as \(b \to +\infty\):
\[
\lim_{b \to +\infty} \ln b
= +\infty
\]

The limit does not exist as a finite value, and therefore the integral diverges.

## Example 3

To illustrate the case of an infinite discontinuity, we compute an integral whose integrand blows up at one of the endpoints. Consider:

\[
\int_0^1 \frac{1}{\sqrt{x}}\\,dx
\]

The function \(\frac{1}{\sqrt{x}}\) is unbounded as \(x \to 0^+\), so this is an improper integral of the second type. Following the definition, we remove the singularity by introducing a lower bound \(t > 0\) and taking the limit as \(t \to 0^+\):

\[
\int_0^1 \frac{1}{\sqrt{x}}\\,dx
\:=
\lim_{t \to 0^+} \int_t^1 x^{-1/2}\\,dx
\]

We compute the antiderivative:

\[
\\begin{aligned}
\int x^{-1/2}\\,dx &= 2x^{1/2} + c
\\end{aligned}
\]

Evaluating over \([t,1]\):
\[
\\begin{aligned}
\int_t^1 x^{-1/2}\\,dx &= 2 - 2\sqrt{t}
\\end{aligned}
\]

Taking the limit as \(t \to 0^+\):
\[
\lim_{t \to 0^+} (2 - 2\sqrt{t})
=2
\]
The limit exists and is finite, so the integral converges and equals 2.

## The \(p\)-Integral Test

A fundamental reference example is the family of integrals:

\[
\int_1^{+\infty} \frac{1}{x^p}\\,dx \tag{1}
\]

where \(p\) is a real parameter. The behavior of this integral depends entirely on \(p\), and the result serves as a benchmark for comparing more complex integrands. For \(p \neq 1\), we compute:

\[
\\begin{aligned}
\int_1^b x^{-p}\\,dx &= \left[ \frac{x^{1-p}}{1-p} \right]_1^b \\\\
&= \frac{b^{1-p} - 1}{1-p}
\\end{aligned}
\]

Taking the limit as \(b \to +\infty\) we have the following cases:

|             |                           |                                   |
| ----------- | ------------------------- | --------------------------------- |
| \(p > 1\) | \(b^{1-p} \to 0\)       | converges to \(\dfrac{1}{p-1}\) |
| \(p = 1\) | \(\ln b \to +\infty\)   | diverges                          |
| \(p < 1\) | \(b^{1-p} \to +\infty\) | diverges                          |
In summary, the integral (1) converges if and only if \(p > 1.\) An analogous result holds near the origin. For the integral:

\[
\int_0^1 \frac{1}{x^p}\\,dx \tag{2}
\]

the singularity is now at \(x = 0\), and the roles are reversed. The integral (2) converges if and only if \(p < 1.\)

> The \(p\)-integral test illustrates a fundamental principle: the convergence of an improper integral is governed by the rate at which the integrand decays or blows up. What ultimately matters is not the exact form of the function, but its asymptotic behavior near infinity or near the singular point. For this reason, powers of \(x\) serve as natural comparison models in a wide range of convergence arguments.

## Example 4

To illustrate the limit comparison test, consider the integral:

\[
\int_1^{+\infty} \frac{1}{x^2 + 1}\\,dx
\]

Finding an explicit antiderivative is possible here, it involves \(\arctan x\), but the point of the example is different: we want to establish convergence without computing the integral, purely by comparing asymptotic rates. For large \(x\), the term \(+1\) in the denominator becomes negligible relative to \(x^2\), so the integrand behaves like \(1/x^2\). To make this precise, we compute the limit:

\[
\\begin{aligned}
\lim_{x \to +\infty} \frac{\dfrac{1}{x^2+1}}{\dfrac{1}{x^2}} &= \lim_{x \to +\infty} \frac{x^2}{x^2+1} \\\\
&= 1
\\end{aligned}
\]

The limit is finite and strictly positive. By the limit comparison test the two integrals

\[\int_1^{+\infty} \frac{1}{x^2+1}\\,dx\]
\[\int_1^{+\infty} \frac{1}{x^2}\\,dx\]

either both converge or both diverge. Since the latter converges by the \(p\)-integral test with \(p = 2 > 1\), we conclude that
\[
\int_1^{+\infty} \frac{1}{x^2+1}\\,dx
\]
converges as well.

## Example 5

To illustrate the direct comparison test, consider the integral:

\[
\int_2^{+\infty} \frac{\cos^2 x}{x^2}\\,dx
\]

Since \(0 \le \cos^2 x \le 1\) for all \(x\), the integrand satisfies:

\[
0 \le \frac{\cos^2 x}{x^2} \le \frac{1}{x^2}
\]

The function \(1/x^2\) is integrable on \([2, +\infty)\), and by the \(p\)-integral test with \(p = 2 > 1\), the integral:

\[\int_2^{+\infty} \frac{1}{x^2}\\,dx\]

converges. By the direct comparison test, the integral:

\[\int_2^{+\infty} \frac{\cos^2 x}{x^2}\\,dx\]

converges as well.

## Derivation

The definition of an improper integral is a limit of proper integrals. For an infinite upper limit,

$$\int_a^\infty f(x)\,dx=\lim_{b\to\infty}\int_a^b f(x)\,dx,$$

and for a singularity at the left endpoint,

$$\int_a^b f(x)\,dx=\lim_{t\to a^+}\int_t^b f(x)\,dx.$$

The integral converges when the limit exists and is finite. This definition is forced by the fundamental theorem of calculus: the antiderivative cannot be evaluated at an infinite endpoint, so the endpoint is approached by finite values and the limit is taken afterwards.

For the power family,

$$\int_1^b x^{-p}\,dx=\frac{b^{1-p}-1}{1-p}\quad(p\ne1),\qquad \int_1^b\frac{dx}{x}=\ln b.$$

As $b\to\infty$, the first expression tends to $1/(p-1)$ when $p>1$ and grows without bound when $p<1$; the logarithm diverges at $p=1$. Hence $\int_1^\infty x^{-p}dx$ converges exactly for $p>1$. Near zero the substitution $x=1/u$ reverses the inequality, so $\int_0^1x^{-p}dx$ converges exactly for $p<1$. Comparison tests follow from monotonicity of the integral in its integrand: a nonnegative function dominated by an integrable one has a bounded increasing accumulation function, hence a finite limit.

Absolute convergence is a stronger condition. If $\int|f|$ converges, then

$$\left|\int_u^v f\right|\le\int_u^v|f|\le\int_u^\infty|f|\to0,$$

so the Cauchy criterion holds for $f$ and $\int f$ converges. The converse is false: $\int_1^\infty\sin x/x\,dx$ converges by Dirichlet's test, while the integral of $|\sin x|/x$ diverges because $|\sin x|\ge\sin^2x$ and $\int_1^T\sin^2x/x\,dx$ grows like $\tfrac12\ln T$.

### Common mistake

A common mistake when working with p-integral test for improper integrals is to skip the step "Test integral of dx/x^p over [1,inf): converge iff p > 1" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Comparison test for improper integrals and applies them to p-integral test for improper integrals.
