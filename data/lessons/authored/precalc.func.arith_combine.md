# Arithmetic combinations of functions

This lesson covers Arithmetic combinations of functions in precalculus, focusing on What is a function, What is not a function and Difference between codomain and range. Work through the definitions, worked examples and practice checks below.

## What is a function

A function is a mathematical rule that connects two non-empty [subsets](<../sets/>) of the [real numbers](<../real-numbers/>), typically denoted as \( A \subseteq \mathbb{R} \) and \( B \subseteq \mathbb{R} \). A function \( f \) from \( A \) to \( B \) assigns exactly one real number in \( B \) to each real number in \( A \). This relationship is written as: \[f \colon A \to B \]

  * The set \( A \) is called the [domain](<#domain>) of the function.
  * The set \( B \) is the codomain.
  * For every \( x \in A \), the function produces a unique value \( f(x) \in B \).
  * The variable \( x \) is called the independent variable, while \( y \) is the dependent variable.


![What is a function: domain and range](/diagrams/algebrica/functions-5.png)

> If such a rule holds, we say that the function is well-defined. Otherwise, the relation is not a function, since it either assigns no value or more than one value to an element of the domain.


A function from a set \( A \) (domain) to a set \( B \) (codomain), \( f : A \to B, \) can be classified as:

  * Injective: if every element of \( B \) is the image of at most one element of \( A \), that is, if for any \(x_1, x_2 \in A\) with \(x_1 \neq x_2\), we have \(f(x_1) \neq f(x_2)\); equivalently, if for every \(y \in B\) there is at most one \(x \in A\) such that \(f(x) = y\).
  * Surjective: if every element of \( B \) is the image of at least one element of \( A \), that is, if \(\forall \, y \in B\) there exists at least one \(x \in A\) such that \(f(x) = y.\)
  * Bijective: if the function is both injective and surjective, that is, if for every \(y \in B\) there exists a unique \(x \in A\) such that \(f(x) = y\).


An alternative definition states that a function \(f : A \to B\) is bijective if and only if there exists a function \(g : B \to A\) such that: \[(g \circ f)(x) = x, \; \forall \, x \in A\] \[(f \circ g)(y) = y, \; \forall y \in B\] Whenever such a function \(g\) exists, it is uniquely determined. In this case \(g\) is called the [inverse](<../inverse-function/>) of \(f\) and is denoted by \(f^{-1}\).

> An example of an inverse function is the [logarithmic function](<../logarithmic-function/>), which serves as the inverse of the [exponential function](<../exponential-function/>), and conversely.

## What is not a function

For greater clarity, let us illustrate the case in which we face a situation similar to the one shown in the previous figure, but where it is not possible to define a function. In formal terms, this occurs when there exist at least two distinct points \( (x, y_1) \) and \( (x, y_2) \) such that \( y_1 \ne y_2 \). In this case, the relation does not satisfy the definition of a function, since a single value of \( x \) is associated with more than one value of \( y \).

![What is not a function.](/diagrams/algebrica/functions-4-1.png)

In the image, a single element of the domain, denoted by \( x_0 \), corresponds to two distinct values in the codomain. This situation is not admissible according to the very definition of a function. Formally, a relation \( R \subseteq A \times B \) is a function if and only if:

\[\forall \, x \in A, \; \exists! \, y \in B \; : \; (x, y) \in R \]

In this case, there exist \( y_1, y_2 \in B \) with \( y_1 \ne y_2 \) such that \((x_0, y_1) \in R\) and \((x_0, y_2) \in R\) which violates the condition of uniqueness required for \( R \) to be a function. In simpler terms, imagine a situation where certain values of \(x\) are associated with corresponding values of \(y\), as shown in the following table.

X| -3| 1| -3| 5| 2
---|---|---|---|---|---
Y| 7| 4| 10| -2| 8

In this case, the relation does not represent a function because for the same value \( x = -3 \), there are two different corresponding values of \( y \), namely \( y = 7 \) and \( y = 10 \). This violates the fundamental definition of a function, which requires that each element of the domain be associated with one and only one element of the codomain.


A practical graphical criterion for deciding whether a curve in the plane represents a function is the vertical line test. Draw any vertical line and count how many times it intersects the curve. If every vertical line meets the curve in at most one point, then the curve represents a function.

  * For each value of \( x \) there is at most one corresponding value of \( y \).
  * If some vertical line crosses the curve in two or more points, the curve does not represent a function, because that value of \( x \) would be associated with multiple outputs.


![Diagram illustrating functions 10](/diagrams/algebrica/functions-10-1.png)

The figure shows that the curve on the left (a [parabola](<../parabola/>)) is a function, since each \( x\ \) corresponds to exactly one \( y \), whereas the curve on the right is not, since for \( x_2 \) there are multiple possible values of \( y \).

## Difference between codomain and range

  * The codomain is the set that we declare as the potential target of the outputs of a function. It is explicitly stated in the function’s definition. For instance, in a function written as \( f: A \to B \), the set \( B \) is the codomain.

  * The range (or image) is the actual set of outputs that the function attains when evaluated over its domain. It includes all values \( f(x) \) for \( x \in A \). The range is always a subset of the codomain.

## Theorem (domains under arithmetic)

If $f$ and $g$ have domains $D_f$ and $D_g$, then $f+g$, $f-g$ and $fg$ have domain $D_f\cap D_g$, and $f/g$ has domain $\{x\in D_f\cap D_g : g(x)\neq 0\}$.

## Proof

Each expression is computed by evaluating $f(x)$ and $g(x)$ and then applying an arithmetic operation, so $x$ must lie in both domains. Division additionally requires a nonzero denominator, and the removed points are exactly the zeros of $g$ inside the common domain.

## Worked example

Let $f(x)=\sqrt{x}$ and $g(x)=\dfrac{1}{x-2}$.

**Step 1.** Domains: $D_f=[0,\infty)$ from the square root, and $D_g=\mathbb{R}\setminus\{2\}$ from the denominator.

**Step 2.** Intersect: $D_f\cap D_g=[0,2)\cup(2,\infty)$.

**Step 3.** Evaluate at a legal point, $x=4$: $f(4)=2$ and $g(4)=1/2$, so $(f+g)(4)=5/2$ and $(fg)(4)=1$.

**Step 4.** Test the excluded point: at $x=2$ the value of $g$ does not exist, so neither $f+g$ nor $fg$ is defined there.

**Answer.** $f+g$, $f-g$ and $fg$ have domain $[0,2)\cup(2,\infty)$; $f/g$ has the same domain but also needs $f(x)\neq 0$, which removes $x=0$ and leaves $(0,2)\cup(2,\infty)$.

**Check.** The point $x=0$ is legal for $f+g$ but not for $f/g$: $f(0)=0$ makes the quotient zero, which is a genuine difference between the two domains.

### Common mistake

Taking the union of the domains because the expression "uses both functions". The combined function is defined only where every ingredient is defined, so the domain shrinks, never grows.

## Definition

A function is a mathematical rule that connects two non-empty [subsets](<../sets/>) of the [real numbers](<../real-numbers/>), typically denoted as \( A \subseteq \mathbb{R} \) and \( B \subseteq \mathbb{R} \).

## Related concepts

This lesson builds on Function notation f(x) and Evaluate a function at a given value and provides the foundation for Operating on piecewise functions.
