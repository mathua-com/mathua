# One-sided limits

This lesson covers One-sided limits in calc1, focusing on One-sided existence, Infinite one-sided behavior and Limit intuition. Work through the definitions, worked examples and practice checks below.

## Understanding limits in calculus

The concept of a **limit** is fundamental in mathematics. Intuitively, the limit of a [function](<../functions>) \( f(x) \) as \( x \) approaches a point \( x_0 \) allows us to analyse the behaviour of the function as the values of \( x \) get arbitrarily close to \( x_0 \).

A neighbourhood of \( x \) refers to an interval consisting of all points sufficiently close to \( x \). More formally, a neighbourhood of \( x \) is any open interval \( (x - \delta, x + \delta) \) where \( \delta > 0 \). This concept is essential for defining limits and understanding the behaviour of functions as they approach a given point.

![Epsilon-delta definition of a limit](/diagrams/algebrica/limits-1.svg)

The smaller the neighbourhood, the closer the points are to \( x \). In other words, as the interval \( (x - \delta, x + \delta) \) becomes narrower (with \( \delta \) approaching zero), the distance between the points within the neighbourhood and \( x \) decreases.

## Definition

Suppose we have a function \( f(x) \) whose behaviour we wish to study as \( x \) approaches the point \( x_0 \). We say that as \( x \) tends to \( x_0 \), the function \( f(x) \) has a limit \( \ell \), and we write:

\[\lim_{x \to x_0} f(x) = \ell \]

Formally, this statement asserts that for every tolerance \( \varepsilon > 0 \), there exists a corresponding distance \( \delta > 0 \) such that whenever:

\[0 < |x - x_0| < \delta \]

it follows that:

\[|f(x) - \ell| < \varepsilon \]

In other words, for every neighbourhood of \( \ell \), there exists a sufficiently small neighbourhood of \( x_0 \) such that all corresponding function values remain within this neighbourhood. This formal definition precisely articulates the intuitive concept that the limit represents the value approached by \( f(x) \) as \( x \) becomes arbitrarily close to \( x_0 \).


When the definition of a limit applies only to a right neighbourhood or a left neighbourhood of \( x_0 \), we refer to these as the right-hand limit and left-hand limit, respectively. They are represented as follows:

\[\lim_{x \to x_0^+} f(x) \quad \text{and} \quad \lim_{x \to x_0^-} f(x) \]

## Conditions for limit existence and continuity

When the left-hand and right-hand limits of a function both exist and are finite, but have different values with \( \ell_1 \neq \ell_2 \), we have:

\[\begin{cases} \lim\limits_{x \to x_0^-} f(x) = \ell_1 \in \mathbb{R} \\\\[0.5em] \lim\limits_{x \to x_0^+} f(x) = \ell_2 \in \mathbb{R} \end{cases} \implies \nexists \lim\limits_{x \to x_0} f(x) \]

In this scenario, the limit of \( f(x) \) as \( x \) approaches \( x_0 \) does not exist because the function approaches two distinct values depending on the direction of approach. However, the left-hand limit and the right-hand limit are well-defined and finite when considered separately.


According to the Uniqueness Theorem of Limits, if the limit of a function \( f(x) \) as \( x \) approaches \( x_0 \) exists, whether finite or infinite, such a limit is unique. This statement can be formally represented as:

\[\lim_{x \to x_0} f(x) = \ell \in \overline{\mathbb{R}} \implies \ell \text{ is unique} \]

The theorem ensures that if a limit exists, there cannot be two different values satisfying the definition of a limit for the same function and point.


The concept of a limit is fundamental for introducing and defining the concept of a [continuous](<../continuous-functions/>) function. A function \( y = f(x) \) is said to be continuous at a point \( x_0 \) if the limit of the function as \( x \) approaches \( x_0 \) exists and is equal to the value of the function at that point. Formally, this is expressed as:

\[\lim_{x \to x_0} f(x) = f(x_0) \]

## Theorem (uniqueness and algebra of limits)

Suppose \(\lim_{x\to a}f(x)=L\) and \(\lim_{x\to a}g(x)=M\). Then the
limit of \(f\) is unique, and
\[
\lim_{x\to a}(f+g)=L+M,\qquad
\lim_{x\to a}(fg)=LM,\qquad
\lim_{x\to a}\frac{f}{g}=\frac{L}{M}\ \text{ when }M\neq 0.
\]

## Proof

For uniqueness, suppose the limit were also \(L'\neq L\). Let
\(\varepsilon=|L-L'|/2\). There is a punctured neighbourhood of \(a\) on which
\(|f(x)-L|<\varepsilon\) and \(|f(x)-L'|<\varepsilon\). Then
\[
|L-L'|\le|L-f(x)|+|f(x)-L'|<2\varepsilon=|L-L'|,
\]
a contradiction, so \(L=L'\).

For the sum, given \(\varepsilon>0\) choose \(\delta_{1}\) with
\(|f(x)-L|<\varepsilon/2\) and \(\delta_{2}\) with
\(|g(x)-M|<\varepsilon/2\) for \(0<|x-a|<\delta\), where
\(\delta=\min(\delta_{1},\delta_{2})\). The triangle inequality gives
\(|f(x)+g(x)-(L+M)|<\varepsilon\).

For the product, write
\[
f(x)g(x)-LM=(f(x)-L)g(x)+L(g(x)-M).
\]
Near \(a\), \(|g(x)|\le |M|+1\), so the first term is at most
\((|M|+1)|f(x)-L|\) and the second at most \(|L|\,|g(x)-M|\). Each can be made
smaller than \(\varepsilon/2\) by choosing \(\delta\) small enough.

For the quotient, it is enough to treat \(1/g\). Since \(M\neq 0\), for \(x\)
close to \(a\) we have \(|g(x)|>|M|/2\), and
\[
\left|\frac{1}{g(x)}-\frac{1}{M}\right|
=\frac{|M-g(x)|}{|g(x)M|}\le\frac{2}{|M|^{2}}|g(x)-M|,
\]
which tends to 0. Apply the product rule to \(f\cdot(1/g)\).

## Worked example

Evaluate \(\displaystyle\lim_{x\to 2}\frac{x^{2}-4}{x-2}\).

Factor the numerator as \((x-2)(x+2)\). For \(x\neq 2\) the factor \(x-2\) may
be cancelled, leaving \(x+2\). Therefore
\[
\lim_{x\to 2}\frac{x^{2}-4}{x-2}=\lim_{x\to 2}(x+2)=4.
\]

**Answer.** 4.

**Check.** At \(x=1.99\) the quotient is \(3.9601-4=-0.0399\) divided by \(-0.01\),
which is 3.99. At \(x=2.01\) it is \(0.0401/0.01=4.01\). Both values are
close to 4.

### Common mistake

Cancelling \((x-2)/(x-2)\) is valid only for \(x\neq 2\), and the limit
never evaluates the function at 2. The conclusion is not that the original
quotient equals 4 at \(x=2\); it is undefined there. A form \(0/0\) is
indeterminate, not evidence that the limit fails to exist.

## Related concepts

This lesson builds on Concept of a limit and provides the foundation for Limits with absolute values.
