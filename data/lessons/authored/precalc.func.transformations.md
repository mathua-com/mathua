# Function transformations: shifts, reflections, stretches

This lesson covers Function transformations: shifts, reflections, stretches in precalculus, focusing on Introduction, Domain and Symmetry. Work through the definitions, worked examples and practice checks below.

## Introduction

Analyzing the graph of a [function](<../functions>) \(y=f(x)\) allows us to analyze its behavior and key characteristics, providing valuable insights into its mathematical properties. It is a structured process that can be efficiently carried out by following a precise analytical framework, which consists of the following steps.

  * Determine the [domain](<../determining-the-domain-of-a-function/>) by identifying the set of real numbers where the function is defined.
  * Check for symmetry to see if the function is [even or odd](<../even-and-odd-functions/>).
  * Find intercepts by locating points where the graph crosses the \(x\)-axis and \(y\)-axis.
  * Analyze the sign of the function to determine where it is positive or negative.
  * Identify [asymptotes](<../asymptotes>), including horizontal, vertical, or oblique boundaries.
  * Use the first derivative to find increasing and decreasing intervals.
  * Apply the second derivative to study concavity and detect [inflection points](<../https://algebrica.org/maximum-minimum-and-inflection-points/>).
  * Provide a qualitative representation of the function’s graph.

## Domain

The first step in analyzing a function is to determine its [domain](<../determining-the-domain-of-a-function/>), the set of all real numbers for which the function is well-defined. The domain depends on the type of function being analyzed. Identifying the domain is crucial because it establishes the input values for which the function can be evaluated and graphed. To find the domain, we examine the function’s expression and identify any mathematical constraints that may restrict certain values of \( x \).

Let us consider the function \( y = x^3 - 2x \) as an example. This is a polynomial function of the form: \[y = a_n x^n + a_{n-1} x^{n-1} + \dots + a_1 x + a_0\] where \( a_n, a_{n-1}, \dots, a_0 \) are real coefficients, and \( n \) is the degree of the [polynomial](<../polynomials>).

Since polynomial functions are defined for all real numbers, the domain of this function is \( \mathbb{R} \).

## Symmetry

The following step is determining whether the function exhibits [symmetry](<../even-and-odd-functions/>) with respect to the \( y \)-axis or the origin.

  * A function \(y=f(x)\) is classified as [even](<../even-and-odd-functions/>) if it satisfies the condition \(f(-x) = f(x) \quad \forall x \in D.\) This implies that the graph is symmetric with respect to the \( y \)-axis.

  * A function \(y=f(x)\) is classified as [odd](<../even-and-odd-functions/>) if it satisfies the condition \(f(-x) = -f(x) \quad \forall x \in D.\) This implies that the graph is symmetric with respect to the origin.


To determine whether the function \(f(x) = x^3 - 2x\) is even or odd, we compute \( f(-x) \). Substituting ( -x ) in place of ( x ) we have: \[\begin{align} f(-x) &= (-x)^3 - 2(-x) \\\\[0.5em] &= -x^3 + 2x \end{align} \]


Calculating \( -f(x) \) we obtain:
\[\begin{align} -f(x) &= -(x^3 - 2x) \\\\[0.5em] &= -x^3 + 2x \end{align} \]

Since \( f(-x) = -f(x) \), the function is odd, meaning it is symmetric with respect to the origin.

## Theorem (transformations act on the coordinates)

For $g(x)=a\,f\bigl(b(x-h)\bigr)+k$ with $a\neq 0$ and $b\neq 0$, every point $(x,y)$ on the graph of $f$ corresponds to the point $(x/b+h,\ ay+k)$ on the graph of $g$. So $|a|$ scales heights, $1/|b|$ scales widths, $a<0$ reflects across the $x$-axis, $b<0$ reflects across the $y$-axis, $h$ shifts right and $k$ shifts up.

## Proof

Write $x=b(x'-h)$ with $x'=x/b+h$. Then $g(x')=a f(b(x'-h))+k=a f(x)+k=ay+k$, so the image of $(x,y)$ is exactly $(x',ay+k)$. Setting $a=1,b=1,h=0,k=0$ recovers $f$, and each parameter acts on one coordinate only, which is why the shifts are read off after the scaling and not before it.

## Worked example

Let $f(x)=\sqrt{x}$ and $g(x)=-2\sqrt{x-3}+1$.

**Step 1.** Start from $y=\sqrt{x}$ and apply the inside shift $x\mapsto x-3$: the domain moves to $x\ge 3$.

**Step 2.** Scale by $a=-2$: heights double and the graph flips below the axis, so $\sqrt{x-3}\ge 0$ becomes $-2\sqrt{x-3}\le 0$.

**Step 3.** Add $k=1$: every height rises by one, so the range is $(-\infty,1]$.

**Step 4.** Check three points: $g(3)=-2\cdot 0+1=1$, $g(4)=-2+1=-1$, $g(7)=-4+1=-3$.

**Answer.** Domain $[3,\infty)$, range $(-\infty,1]$, and the graph is the square root curve flipped, stretched by 2 and moved right 3 and up 1.

**Check.** The starting points of $\sqrt{x}$ were $(0,0)$ and $(1,1)$; the transformation sends them to $(3,1)$ and $(4,-1)$, which are exactly the values computed.

### Common mistake

Reading the shift from the order of operations instead of the form $b(x-h)$. In $g(x)=-2\sqrt{2x-6}+1$ the inside shift is $x-3$, not $x-6$, because $2x-6=2(x-3)$; the horizontal stretch is $1/2$, so the graph is compressed, not shifted by six.

## Definition

It is a structured process that can be efficiently carried out by following a precise analytical framework, which consists of the following steps.

## Related concepts

This lesson builds on What is a function: domain and range and Function notation f(x) and provides the foundation for Inverse functions, One-to-one functions, The domain of a function and Parity of functions.
