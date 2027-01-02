# Finite arithmetic series and the sum formula

This lesson covers Finite arithmetic series and the sum formula in precalculus, focusing on What is a series, Nature of a series and Necessary condition for convergence. Work through the definitions, worked examples and practice checks below.

## What is a series

The concept of a **series** is closely tied to infinite [sequences](<../sequences>) of [real numbers](<../types-of-numbers>), with the main goal of studying the behavior of their infinite sum. This involves determining whether the sum approaches a finite [limit](<../limits>) (convergence) or grows without bound (divergence). From a formal point of view, let \(\lbrace a_n \rbrace_{n \in \mathbb{N}}\) be a sequence of real numbers. We define the partial sums of the sequence as follows:

\[\begin{align} s_1 &= a_1\\\\[0.5em] s_2 &= a_1 + a_2 \\\\[0.5em] s_3 &= a_1 + a_2 + a_3 \\\\[0.5em] \vdots \\\\[0.5em] s_n &= a_1 + a_2 + \cdots + a_n \end{align} \]

The sequence \({s_n}\), with \(n \geq 1 \), is called the sequence of partial sums, and each term is given by:

\[s_n = \sum_{k=1}^{n} a_k \]

A series with general term \(a_k\) is defined as the formal expression:

\[\sum_{k=1}^{\infty} a_k \]

## Nature of a series

The nature of a series is determined by analyzing the limit of its sequence of partial sums:

\[\lim_{n \to \infty} s_n = \lim_{n \to \infty} \sum_{k=1}^{n} a_k \]

  * If the limit exists and is finite, the series \(\sum a_n\) is said to converge. In this case, the value of the limi is called the sum of the series.
  * If the limit is \(+\infty\) or \(-\infty\), the series \(\sum a_n\) is said to diverge.
  * In all other cases, such as when the limit does not exist or oscillates, the series \(\sum a_n\) is considered indeterminate.


A series \(\sum a_k\) is said to **converge absolutely** if the series of [absolute values](<../absolute-value>) \(\sum |a_k|\) also converges. That is, the convergence is not affected by the signs of the terms.

##### The expression “sum of a series” is a conventional term: since infinitely many terms are involved, it is not a finite sum in the traditional sense, but the limit of the sequence of partial sums.

Altering a finite number of terms in the series does not affect its convergence or divergence. That is, two series that differ only by finitely many terms share the same convergence nature. However, they do not necessarily have the same sum.

## Necessary condition for convergence

Suppose that the series \(\sum_{n=1}^{\infty} a_n\) is convergent. As discussed above, this means that the sequence of partial sums converges to a finite limit. A necessary condition for convergence is:

\[\lim_{n \to \infty} a_n = 0 \]

In other words, the general term of the series must tend to zero. However, this condition is not sufficient: the fact that \(a_n \to 0\) does not guarantee that the series converges.


This property can be proven by analyzing the sequence of partial sums \({s_n}\), where:

\[s_n = \sum_{k=1}^{n} a_k \]

By definition, if the series converges, this sequence must tend to a finite limit. Let \(S\) be the sum of the series; then:

\[S = \lim_{n \to \infty} s_n = \lim_{n \to \infty} s_{n-1} \]

Since both \(s_n\) and \(s_{n-1}\) converge to the same limit \(S\), the difference between consecutive partial sums must tend to zero:

\[\lim_{n \to \infty} (s_n - s_{n-1}) = \lim_{n \to \infty} a_n = S - S = 0 \]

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

## Related concepts

This lesson builds on Summation notation: evaluating sigma expressions and applies them to Finite arithmetic series and the sum formula.
