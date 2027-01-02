# Optimization problems

This lesson covers Optimization problems in calc1, focusing on Global maximum and minimum points, Local maximum and minimum points and Upward and downward concavity. Work through the definitions, worked examples and practice checks below.

## Global maximum and minimum points

The maximum and minimum of a function \( f(x) \) represent, respectively, the highest and lowest values that the function can attain within its [domain](<../determining-the-domain-of-a-function/>). In other words, they indicate the extreme points of the function, showing where \( f(x) \) reaches its greatest possible value or its smallest possible value for all permissible values of \( x \) in the given domain.

Given a function \( y = f(x) \) with domain \( D \), a point \( x_0 \in D \) is a **global maximum** if \( f(x_0) \geq f(x) \) for every \( x \in D \). The value \( f(x_0) = M \) is the global maximum of the function.

![Graph of a function f\(x\) showing a maximum point, where the curve reaches its highest value at a smooth peak.](/diagrams/algebrica/max-min-1.png)


Given a function \( y = f(x) \) with domain \( D \), a point \( x_0 \in D \) is a **global minimum** if \( f(x_0) \leq f(x) \) for every \( x \in D \). The value \( f(x_0) = m \) is the global minimum of the function.

![Graph of a function f\(x\) showing a minimum point, where the curve reaches its lowest value at a smooth valley.](/diagrams/algebrica/max-min-2.png)

If the global maximum value and the global minimum value of a function exist, each value is unique. A global extreme value can be attained at more than one point, as with \(\sin x\) on \([0,4\pi]\). By the [Weierstrass’s Theorem](<../weierstrass-theorem/>), if a function is [continuous](<../continuous-functions/>) on a closed and bounded interval \([a, b]\), then it attains both a global maximum and a global minimum on that interval.

## Local maximum and minimum points

In some cases, a function can display more than one peak or valley within a particular interval. Such points are known as local maxima and local minima. They correspond to positions where the function reaches a relatively highest or lowest value compared to its immediate surroundings, without necessarily being the absolute extremes over the entire domain.

Given a function \( y = f(x) \) defined on an interval \([a, b]\), the point \( x_0 \in [a, b] \) is a **local maximum** if there exists a neighborhood \( I \) of the point \( x_0 \) such that \( f(x_0) \geq f(x) \) for every \( x \) in the interval \( I \).

![Graph of a function f\(x\) showing a local maximum point, where the curve reaches a temporary highest value compared to nearby points.](/diagrams/algebrica/max-min-3-1.png)

In more formal terms, given a function \( y = f(x) \) that is defined and continuous in a neighborhood of the point \( x_0 \), and differentiable in the same neighborhood for every \( x \neq x_0 \), if for every \( x \) in the neighborhood the following conditions hold:

\[\begin{align} f'(x) &> 0 \quad \text{for} \quad x < x_0 \\\ f'(x) &< 0 \quad \text{for} \quad x > x_0 \end{align} \]

then, \( x_0 \) is a point of **local maximum** for the function \( f(x) \). We have:

| | \[x_0 \]
---|---|---
\( f'(x) \)| \( \boldsymbol{+} \)| \( \boldsymbol{-} \)
\( f(x) \)| \( \boldsymbol{\nearrow} \)| \( \boldsymbol{\searrow} \)


Given a function \( y = f(x) \) defined on an interval \([a, b]\), the point \( x_0 \in [a, b] \) is a **local minimum** if there exists a neighborhood \( I \) of the point \( x_0 \) such that \( f(x_0) \leq f(x) \) for every \( x \) in the interval \( I \).

![Graph of a function f\(x\) showing a local minimum point, where the curve reaches a temporary lowest value compared to nearby points.](/diagrams/algebrica/max-min-4.png)

If the following conditions hold:

\[\begin{align} f'(x) &< 0 \quad \text{for} \quad x < x_0 \\\ f'(x) &> 0 \quad \text{for} \quad x > x_0 \end{align} \]

then, \( x_0 \) is a point of **local minimum** for the function \( f(x) \). We have:

| | \[x_0 \]
---|---|---
\( f'(x) \)| \( \boldsymbol{-} \)| \( \boldsymbol{+} \)
\( f(x) \)| \( \boldsymbol{\searrow} \)| \( \boldsymbol{\nearrow} \)


A function can have at most one global maximum value and at most one global minimum value, but it can have multiple local maxima and local minima within its domain. By [Fermat’s theorem](<../fermat-theorem/>), the relative maximum and minimum points of a differentiable function, located within the domain of the function, are **stationary points**. This implies that the tangent line at a point of a relative maximum or minimum is parallel to the x-axis. In this case, the [derivative](<../derivatives/>) of the function at \(x_0\) is zero, and we have \(f{\prime}(x_0) = 0\).

## Upward and downward concavity

We say that the function \( f(x) \) is **concave upward** at \( x_0 \) if there exists a neighborhood \( I \) of \( x_0 \) such that, for every \( x \in I \) with \( x \neq x_0 \), the function \( f(x) \) takes values greater than those of the line \( y = t(x) \), which is the tangent line to the graph of \( f(x) \) at \( x_0 \).

\[f(x) > t(x) \quad \forall x \in I - \lbrace x_0 \rbrace \]

![Diagram illustrating max min](/diagrams/algebrica/max-min-5.png)


Similarly, we say that the function \( f(x) \) is **concave downward** at \( x_0 \) if there exists a neighborhood \( I \) of \( x_0 \) such that, for every \( x \in I \) with \( x \neq x_0 \), the function \( f(x) \) takes values less than those of the line \( y = t(x) \).

\[f(x) < t(x) \quad \forall x \in I - \lbrace x_0 \rbrace \]

![Diagram illustrating maximum minimum 6](/diagrams/algebrica/maximum-minimum-6-1.png)

The concepts of concavity and convexity are discussed in detail and in their analytical formulation in the entry [Convexity and Concavity of Functions](<../convexity-and-concavity-of-functions/>)

## Example 1

Let us calculate the local maximum and minimum points of the following function:

\[y = f(x) = x^3 - \frac{1}{2}x^2 \]


Being a [polynomial function](<../polynomial-function/>), it is continuous and differentiable for all \( x \in \mathbb{R} \). Therefore, it does not have any points of discontinuity within its domain. Let us now calculate the first derivative of the function. We obtain:

\[f'(x) = 3x^2 - x\]


Now, we study the sign of the derivative by imposing: \[3x^2 - x > 0 \]

Passing to the associated equation, we obtain:

\[3x^2 - x = 0 \implies x(3x -1) = 0\]

The equation is satisfied for \( x = 0 \) and \( x = \dfrac{1}{3} \).


Returning to the inequality, we obtain that \( f'(x) > 0 \) for \( x < 0 \) and \( x > \dfrac{1}{3} \).


Let us now represent the sign chart and observe that the function is increasing for \( x < 0 \), decreasing for \( 0 < x < \dfrac{1}{3} \), and increasing again for \( x > \dfrac{1}{3} \).

| | \[0 \]| \[+\dfrac{1}{3} \]
---|---|---|---
\( f'(x) \)| \( \boldsymbol{+} \)| \( \boldsymbol{-} \)| \( \boldsymbol{+} \)
\( f(x) \)| \( \boldsymbol{\nearrow} \)| \( \boldsymbol{\searrow} \)| \( \boldsymbol{\nearrow} \)


For ( x = 0 ) the function takes the value \( f(0) = 0^3 - \dfrac{1}{2}0^2 = 0 \). The point \( (0,0) \) is therefore a local maximum.


For \( x = \dfrac{1}{3} \), the function takes the value: \[\begin{align} f\left( \dfrac{1}{3} \right) &= \left( \dfrac{1}{3} \right)^3 - \dfrac{1}{2} \left( \dfrac{1}{3} \right)^2 \\\\[0.5em] &= \dfrac{1}{27} - \dfrac{1}{2} \times \dfrac{1}{9} \\\\[0.5em] &= -\dfrac{1}{54}\\\ \end{align} \]

The point \( \left( \dfrac{1}{3}, -\dfrac{1}{54} \right) \) is therefore a local minimum. In this way, we have found the local maximum and minimum points of the function \(f(x)\).

## Example 2

Let us consider the function from Example 1 and determine its [convexity and concavity](<../convexity-and-concavity-of-functions/>):

\[y = f(x) = x^3 - \frac{1}{2}x^2 \]


The second derivative of the function is:

\[f''(x) = 6x - 1 \]

Let us now study the sign by imposing:

\[6x - 1 > 0 \implies x > \frac{1}{6} \]


Let’s represent the sign chart, obtaining the intervals in which the function is concave upward or concave downward.

| | \[\dfrac{1}{6} \]
---|---|---
\( f''(x) \)| \( \boldsymbol{+} \)| \( \boldsymbol{-} \)
\( f(x) \)| \( \boldsymbol{\bigcup} \)| \( \boldsymbol{\bigcap} \)
Concavity| Upward| Downward

In this way, we have obtained the intervals of concavity of the function.

## Theorem (Fermat's rule and the second derivative test)

Let \(f\) be differentiable on an open interval containing \(c\).

1. If \(f\) has a local maximum or local minimum at \(c\), then \(f'(c)=0\).
2. If \(f'(c)=0\) and \(f''(c)>0\), then \(f\) has a local minimum at \(c\). If
   \(f'(c)=0\) and \(f''(c)<0\), then \(f\) has a local maximum at \(c\).

## Proof

For (1), suppose \(c\) is a local maximum. For small positive \(h\),
\(f(c+h)\le f(c)\), so the right difference quotient is at most 0 and its
limit \(f'(c)\) is at most 0. For small negative \(h\), the numerator is at
most 0 and the denominator is negative, so the quotient is at least 0
and \(f'(c)\) is at least 0. Hence \(f'(c)=0\). The minimum case is the
same with the inequalities reversed.

For (2), Taylor's formula with Peano remainder at \(c\), using \(f'(c)=0\),
gives
\[
f(c+h)=f(c)+\tfrac12 f''(c)h^{2}+o(h^{2})
=f(c)+h^{2}\left(\tfrac12 f''(c)+o(1)\right).
\]
If \(f''(c)>0\), the bracket is positive for all sufficiently small nonzero
\(h\), so \(f(c+h)>f(c)\) and \(c\) is a local minimum. If \(f''(c)<0\), the
bracket is negative and \(c\) is a local maximum.

### Common mistake

A zero derivative is necessary, not sufficient. The function \(f(x)=x^{3}\)
has \(f'(0)=0\) and no extremum at 0. The second derivative does not repair
this: \(f''(0)=0\) leaves the test silent, and both \(x^{4}\) (a minimum) and
\(x^{3}\) (no extremum) satisfy it. Check a sign change of \(f'\), or inspect
higher derivatives, before naming an extremum.

## Definition

Given a function \( y = f(x) \) with domain \( D \), a point \( x_0 \in D \) is a **global maximum** if \( f(x_0) \geq f(x) \) for every \( x \in D \).

## Related concepts

This lesson builds on Applications: velocity and acceleration and Quadratic formula and provides the foundation for Optimization: fencing, Optimization: revenue, Optimization: closest point and Optimization: cylinder dimensions.
