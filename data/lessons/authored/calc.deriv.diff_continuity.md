# Differentiability implies continuity

A derivative measures how a function changes near a point. If that rate
of change settles to a finite number, the actual change must shrink to
zero as the increment shrinks. This gives a useful test for differentiability.

## Differentiability implies continuity

### Definitions

Let \(f:D\to\mathbb R\), where \(D\subseteq\mathbb R\), and let \(a\in D\).
Continuity at \(a\) means \(\lim_{x\to a}f(x)=f(a)\), with the limit taken
within \(D\) when \(a\) is an accumulation point of \(D\). At an isolated
point of \(D\), continuity holds automatically. For the ordinary two-sided derivative, assume that \(D\)
contains an open interval around \(a\). Then \(f\) is differentiable at
\(a\) if the limit

\[
f'(a)=\lim_{h\to0}\frac{f(a+h)-f(a)}{h}
\]

exists as a finite real number. Here \(h\) is a nonzero increment small
enough that \(a+h\in D\). At an endpoint of an interval, a one-sided
derivative can be defined using increments from within the interval.

**Theorem.** Under these hypotheses, differentiability at \(a\) implies
continuity at \(a\).

**Proof.** For each allowed \(h\ne0\),

\[
f(a+h)-f(a)=h\frac{f(a+h)-f(a)}{h}.
\]

The first factor tends to zero and the second tends to the finite number
\(f'(a)\). By the product limit law the increment tends to zero, so
\(\lim_{h\to0}f(a+h)=f(a)\). This proves continuity. The same argument
works for a finite one-sided derivative and continuity from that side.

**Worked example.** Classify \(f(x)=x^2+2\) at \(a=3\). For \(h\ne0\),

\[
\frac{f(3+h)-f(3)}h=\frac{6h+h^2}{h}=6+h\to6.
\]

The derivative exists, so the function is both differentiable and continuous.

The differential of a differentiable real function at \(a\) is the linear
change \(dy=f'(a)\,dx\), where \(dx=h\). For small increments the actual
change \(f(a+h)-f(a)\) is approximated by this differential. Indeed, the
difference between the actual change and \(f'(a)h\), divided by \(h\ne0\),
tends to zero by the definition of the derivative.

![Diagram illustrating differential](/diagrams/algebrica/differential.png)

For the example above, \(h=0.02\) gives a differential of 0.12.
The actual increment is \(6(0.02)+(0.02)^2=0.1204\).

## Counterexamples: corners and cusps

**Common mistake.** A continuous function must have a derivative at every
point. The theorem only gives the implication from differentiability to
continuity. The following real functions are continuous at zero because
their limits equal their values, which are all zero.

- **Corner.** For \(f(x)=|x|\), the difference quotient at zero is
  \(|h|/h\). Its left limit is \(-1\) and its right limit is 1.
  Therefore the derivative does not exist.
- **Cusp.** For \(f(x)=|x|^{2/3}\), the quotient is
  \(-1/|h|^{1/3}\) for \(h<0\) and \(1/h^{1/3}\) for \(h>0\).
  The slopes diverge to opposite infinities.
- **Vertical tangent.** For \(f(x)=\sqrt[3]{x}\), the quotient for
  \(h\ne0\) is \(1/(\sqrt[3]{h})^2\). Both sides tend to positive
  infinity, so there is no finite derivative.

For a shifted absolute value \(f(x)=|x-2|\), the same corner occurs at
\(x=2\). Away from the corner, for example at \(x=3\), the function
equals \(x-2\) on an open interval around the point. Its derivative is
1, so it is both continuous and differentiable there. A shifted
cube root \(\sqrt[3]{x-2}\) has its vertical tangent at \(x=2\).

## Checking differentiability

First check whether the function is defined at the point. Next check
whether its limit equals its value. If continuity fails, differentiability
fails by the theorem. At a continuous interior point, compare the left
and right limits of the difference quotient. Both must be finite and
equal. A failure of this test alone does not establish discontinuity.

**Worked example.** At \(x=2\), the function \(f(x)=3/(x-2)\) is
undefined since its denominator is zero. It is neither continuous nor
differentiable there.

**Worked example.** At \(x=2\), classify

\[
g(x)=\frac{x^2-4}{x-2}.
\]

For \(x\ne2\), factoring gives \(g(x)=x+2\). Thus
\(\lim_{x\to2}g(x)=4\), but \(g(2)\) is undefined. The function has
a removable discontinuity and is neither continuous nor differentiable
at the specified point. Cancelling the factor does not extend its domain.
If we define a new function by filling the hole with the value 4, it
equals \(x+2\) everywhere and has derivative 1 at 2.

## Related concepts

The lesson builds on points of non-differentiability and prepares for
derivatives of piecewise functions, where the same tests apply at the joins.

Adapted from Antonio Lupetti's [Differential of a Function](https://algebrica.org/differential-of-a-function/)
(Algebrica, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)).
