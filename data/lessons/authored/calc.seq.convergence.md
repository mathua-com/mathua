# Convergent and divergent sequences

This lesson covers Convergent and divergent sequences in calc1, focusing on Behavior of a sequence, Convergent sequence and Example. Work through the definitions, worked examples and practice checks below.

## Behavior of a sequence

We introduced [sequences](<../sequences>) as an ordered collection of elements, each assigned to a specific position indexed by a [natural number](<../types-of-numbers>). To every sequence \( (a_n)_{n \in \mathbb{N}} \), there is an associated behavior of its terms \( a_n \) that describes how they evolve as the index \( n \) increases. Analyzing this behavior helps determine whether the sequence converges to a finite [limit](<../limits>), diverges to infinity, or exhibits an oscillating pattern.

## Convergent sequence

A sequence \( (a_n)_{n \in \mathbb{N}} \) is said to be **convergent to the limit** \( \ell \in \mathbb{R} \) if for every \( \varepsilon > 0 \), there exists \( n_0 \in \mathbb{N} \) such that:

\[|a_n - \ell| < \varepsilon \quad \text{for all } n \geq n_0. \]

In this case, we write:

\[\lim_{n \to +\infty} a_n = \ell \quad \text{or} \quad a_n \to \ell \quad \text{as } n \to +\infty. \]

In other words, this means that the terms of the sequence get increasingly close to the number \( \ell \) as \( n \) grows larger. No matter how tight a margin \( \varepsilon \), from a certain index onward all terms will stay within that distance from \( \ell \). For example, consider the following sequence: \[a_n = \left( \frac{1}{n}\right)_{n\geq} = \left(1, \frac{1}{2}, \frac{1}{3}, \ldots \right) \]

![Convergent sequence.](/diagrams/algebrica/sequences-conv-1.png)

As \( n \) increases, the terms become smaller and smaller, approaching zero. This is a classic example of a sequence that converges to 0. A sequence is said to be **infinitesimal** when its terms get arbitrarily close to zero as the index grows and:

\[\lim_{n \to +\infty} a_n = 0. \]

The limit of a sequence \( (a_n)_{n \in \mathbb{N}} \), if it exists, is unique.

## Example

Let’s consider the sequence defined by:

\[a_n = \frac{n}{n + 2} \]

We aim to demonstrate that this sequence converges to 1 as \( n \to +\infty \), using the formal definition of convergence.


To prove this, we must show that for every \( \varepsilon > 0 \), there exists a natural number \( n_0 \) such that for all \( n \geq n_0 \):

\[\left| \frac{n}{n + 2} - 1 \right| < \varepsilon \]

Let’s simplify the absolute value expression:

\[\left| \frac{n}{n + 2} - 1 \right| = \left| \frac{-2}{n + 2} \right| = \frac{2}{n + 2}. \]

Now, we want:

\[\frac{2}{n + 2} < \varepsilon \]

Solving the inequality:

\[n + 2 > \frac{2}{\varepsilon} \quad \Rightarrow \quad n > \frac{2}{\varepsilon} - 2 \]

So we can define:

\[n_0 = \left\lceil \frac{2}{\varepsilon} - 2 \right\rceil \]

From this point onward, every term of the sequence stays within a distance \( \varepsilon \) of the limit 1. Hence, by definition:

\[\lim_{n \to +\infty} \frac{n}{n + 2} = 1. \]

## Theorem (Monotone convergence and subsequences)

Every bounded monotone sequence of real numbers converges. A bounded increasing sequence converges to its supremum, and a bounded decreasing sequence converges to its infimum. Moreover, a sequence converges to \(L\) exactly when every subsequence converges to \(L\), and a convergent sequence is Cauchy.

## Proof

Let \((a_n)\) be increasing and bounded above, and let \(L=\sup\{a_n\}\). For \(\varepsilon>0\), the number \(L-\varepsilon\) is not an upper bound, so some \(a_N>L-\varepsilon\). Monotonicity gives \(a_n\ge a_N>L-\varepsilon\) for all \(n\ge N\), while \(a_n\le L\) by definition of the supremum. Hence \(|a_n-L|<\varepsilon\) for \(n\ge N\), which is convergence to \(L\). The decreasing case applies the result to \(-a_n\).

If \(a_n\to L\), any subsequence inherits the same eventual bound, so it converges to the same \(L\). Conversely, if every subsequence converges to \(L\), the whole sequence is the subsequence indexed by all \(n\), so it converges. For the Cauchy claim, given \(\varepsilon>0\) choose \(N\) with \(|a_n-L|<\varepsilon/2\) for \(n\ge N\); then \(|a_m-a_n|\le|a_m-L|+|a_n-L|<\varepsilon\) for \(m,n\ge N\).

### Common mistake

Boundedness alone does not give convergence: \((-1)^n\) is bounded and divergent. Monotonicity alone does not either: \(a_n=n\) is increasing and unbounded. A third error is to conclude convergence from the existence of one convergent subsequence, which only shows the sequence has a cluster point; the whole sequence may still oscillate between two such points.

## Definition

To every sequence \( (a_n)_{n \in \mathbb{N}} \), there is an associated behavior of its terms \( a_n \) that describes how they evolve as the index \( n \) increases.

## Related concepts

This lesson builds on Sequences: definition and notation and provides the foundation for Limit superior and inferior, The Stolz-Cesaro theorem, Limits of recursive sequences and Monotone sequences.
