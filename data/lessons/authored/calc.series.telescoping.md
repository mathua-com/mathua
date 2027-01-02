# Telescoping series

This lesson covers Telescoping series in calc2, focusing on Telescoping mechanism, Partial fractions setup and Series glossary. Work through the definitions, worked examples and practice checks below.

## Well-known series

Consider the following series:

\[\sum_{n=1}^{\infty} \frac{1}{n} = 1 + \frac{1}{2} + \frac{1}{3} + \cdots + \frac{1}{n} + \cdots \]

The series is called the harmonic series, and it is divergent.


The following series is called the [generalized harmonic series](<../harmonic-series>):

\[\sum_{n=1}^{\infty} \frac{1}{n^p} = 1 + \frac{1}{2^p} + \frac{1}{3^p} + \cdots + \frac{1}{n^p} + \cdots, \quad p \in \mathbb{R} \]

The convergence of the series depends on the value of \(p\):

  * If \(p > 1\) the series converges.
  * If \(p \leq 1\) the series diverges.


Consider the [geometric series](<../geometric-series/>) of ratio \(q\):

\[\sum_{n=0}^{\infty} q^n = 1 + q + q^2 + q^3 + \cdots + q^n + \cdots \]

The convergence of the series depends on the value of \(q\):

  * If \(-1 < q < 1\), the series converges.
  * If \(q \geq 1\), the series diverges.
  * If \(q \leq -1\), the series is irregular (diverges or oscillates).


Consider the following series, known as a telescoping series:

\[\sum_{n=1}^{\infty} \frac{1}{n(n+1)} = \frac{1}{2} + \frac{1}{6} + \cdots + \frac{1}{n(n+1)} + \cdots = 1 \]

This series is convergent.

## Glossary

  * Series: the limit of the sum of the terms of a sequence.

  * Sequence: an ordered list of numbers.

  * Partial sums \( s_n \): the sum of the first \( n \) terms of a sequence.

  * Convergence: a series converges if the limit of its sequence of partial sums is a finite number.

  * Converge absolutely: a series \( \sum a_k \) converges absolutely if the series of absolute values \( \sum |a_k| \) converges.

  * Divergence: a series diverges if the limit of its sequence of partial sums is \( +\infty \) or \( -\infty \).

  * Indeterminate: a series is indeterminate if the limit of its sequence of partial sums does not exist or oscillates.

  * Sum of the series: the finite limit of the sequence of partial sums for a convergent series.

  * General term \( a_n \) or \( a_k \): the formula or expression that defines each term of a sequence or series.

## Theorem (arithmetic series diverge)

For $a\neq0$ the arithmetic series $\displaystyle\sum_{k=1}^{n}\left(a+(k-1)d\right)$ has partial sum
$$ S_n=\frac{n}{2}\left(2a+(n-1)d\right), $$
which grows like $\frac{d}{2}n^2$ when $d\neq0$ (and like $na$ when $d=0$); in every case with $a\neq0$ or $d\neq0$ the infinite series diverges.

## Proof

Pair the $k$-th term with the $(n+1-k)$-th: each pair sums to $2a+(n-1)d$, and there are $n/2$ pairs, giving the formula. The quadratic growth follows by expanding, so $S_n\to\infty$ for $d>0$ (and $-\infty$ for $d<0$); for $d=0$ the partial sums are $na\to\pm\infty$.

## Worked example

Sum $1+2+\cdots+100$ and decide whether the infinite series converges.

**Step 1.** $a=1$, $d=1$, $n=100$.

**Step 2.** $S_{100}=\dfrac{100}{2}\left(2+99\right)=50\cdot101=5050$.

**Step 3.** Growth: $S_n=\dfrac{n(n+1)}{2}$, which is unbounded, so the infinite series diverges.

**Answer.** The finite sum is 5050; the infinite series diverges.

**Check.** The same via Gauss pairing: 50 pairs each summing to 101, total 5050.

### Common mistake

Concluding convergence because the terms go to zero. Here $a_k=k\to\infty$ is not even needed: even $a_k=1/k$ diverges, and vanishing terms are necessary but not sufficient.

## Definition

The series is called the harmonic series, and it is divergent.

## Related concepts

This lesson builds on Series: definition and convergence and applies them to Telescoping series.
