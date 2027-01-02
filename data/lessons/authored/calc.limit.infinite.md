# Infinite limits and vertical asymptotes

This lesson covers Infinite limits and vertical asymptotes in calc1, focusing on Infinite limits, Limit definition refresher and Limit properties. Work through the definitions, worked examples and practice checks below.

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

## Asymptotes and infinite limits

In general, the value of \( x \) in a limit can approach a real number \( x_0 \) or \( \pm \infty \).

\[\lim_{x \to x_0} f(x) = \ell \quad \text{or} \quad \lim_{x \to x_0} f(x) = \pm \infty \]

Additionally, the value of the limit itself can be either a finite number or \( \pm \infty \).

\[\lim_{x \to \pm \infty} f(x) = \ell \quad \text{or} \quad \lim_{x \to \pm \infty} f(x) = \pm \infty \]


When the limit of \( f(x) \) exists and tends to \(\pm \infty\) as \( x \) approaches a finite real number, the behaviour of the function can resemble the simplified pattern shown in the figure. The line \( x = k \) is called a **vertical asymptote** :

![Infinite limits and vertical asymptotes](/diagrams/algebrica/limits-2.svg)

In the example, we have the case where the right-hand and left-hand limits of \( f(x) \) are, respectively:

\[\lim_{x \to x_0^+} f(x) = - \infty \quad \text{and} \quad \lim_{x \to x_0^-} f(x) = + \infty \]


When the limit of \( f(x) \) exists and approaches a finite value \( L \) as \( x \) tends to \( \pm \infty \), the behaviour of the function can resemble the simplified pattern shown in the figure. The line \( y = L \) is called a **horizontal asymptote** :

![Limits at infinity](/diagrams/algebrica/limits-3.svg)

In the example, we have the case where the right-hand and left-hand limits of \( f(x) \) are, respectively:

\[\lim_{x \to +\infty} f(x) = L \quad \text{and} \quad \lim_{x \to -\infty} f(x) = L \]

##### An asymptote is defined as a line that the graph of a function approaches arbitrarily closely as either the \( x \)-value or \( y \)-value increases or decreases without bound. Consequently, the distance between the curve and the asymptote approaches zero as the graph extends toward the extremes of the coordinate plane.

## Properties

The following properties of limits are particularly useful for performing calculations and simplifying complex expressions. They establish the foundational rules for manipulating limits and are essential for working with more advanced mathematical problems.


The limit of the product of a **constant** and a function is equal to the product of the constant and the limit of the function, provided the limit exists.

\[\lim_{x \to x_0} \left( c \, f(x) \right) = c \, \lim_{x \to x_0} f(x) = c \cdot \ell \]

Multiplying a function by a constant does not affect the process of taking the limit, other than scaling the result by that constant.


The limit of the algebraic **sum** of two functions is equal to the sum of their individual limits, provided both limits exist.

\[\lim_{x \to x_0} \left( f(x) + g(x) \right) = \lim_{x \to x_0} f(x) + \lim_{x \to x_0} g(x) = \ell_1 + \ell_2 \]

The limits of each function can therefore be evaluated separately and then added. This is particularly useful when working with [polynomial functions](<../polynomial-function/>), [trigonometric functions](<../sine-and-cosine>), and other common mathematical expressions.


The limit of the **product** of two functions is equal to the product of their individual limits, provided both limits exist.

\[\lim\limits_{x \to x_0} \left( f(x) \, g(x) \right) = \lim\limits_{x \to x_0} f(x) \cdot \lim\limits_{x \to x_0} g(x) = \ell_1 \cdot \ell_2 \]


The limit of the **quotient** of two functions is equal to the quotient of their individual limits, provided both limits exist and the limit of the denominator is not zero.

\[\lim\limits_{x \to x_0} \left( \frac{f(x)}{g(x)} \right) = \frac{\lim\limits_{x \to x_0} f(x)}{\lim\limits_{x \to x_0} g(x)} = \frac{\ell_1}{\ell_2} \]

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

This lesson builds on Asymptotes of functions and applies them to Infinite limits and vertical asymptotes.
