# Differential of a Function

A derivative gives the slope of a curve at a point. The differential uses this slope to predict the change in the function for a given change in the input.

> Adapted from Antonio Lupetti, [Differential of a Function (Algebrica)](https://algebrica.org/differential-of-a-function/), CC BY-NC 4.0.

## Differential of a function

### Definition

Let \(f:I\to\mathbb R\) be a real-valued function on an open interval \(I\subseteq\mathbb R\), differentiable at \(x\in I\) with a finite derivative \(f'(x)\). For a real increment \(\Delta x\) with \(x+\Delta x\in I\), define the input differential and the function differential by

\[
dx=\Delta x,\qquad dy=f'(x)\,dx.
\]

The differential is defined even when \(dx=0\), in which case \(dy=0\).

### Worked example

Find \(dy\) for \(y=3x^2\) at \(x=2\) with \(dx=4\).

1. State the rule: \(dy=f'(x)\,dx\).
2. Differentiate and evaluate: \(f'(x)=6x\), so \(f'(2)=12\).
3. Multiply: \(dy=12\cdot4=48\).

## Approximating change with dy

The actual change in the function is \(\Delta y=f(x+dx)-f(x)\). For small increments, \(\Delta y\approx dy\).

### Theorem and proof

Under the hypotheses above, differentiability at \(x\) implies continuity at \(x\) and linear approximation. For nonzero \(dx\), define the error per unit increment by

\[
r(dx)=\frac{f(x+dx)-f(x)}{dx}-f'(x).
\]

By the definition of the derivative, \(r(dx)\to0\) as \(dx\to0\). Multiplying by \(dx\) gives

\[
\Delta y=f'(x)dx+dx\,r(dx)=dy+dx\,r(dx).
\]

Both terms tend to zero as \(dx\to0\), proving continuity. The approximation error \(\Delta y-dy\) divided by \(dx\) tends to zero. At \(dx=0\), both changes are exactly zero.

### Worked example

Find the differential for \(f(x)=2x^3\) at \(x=2\) with \(dx=1\).

1. State the rule: \(dy=f'(x)\,dx\).
2. Differentiate and evaluate: \(f'(x)=6x^2\), so \(f'(2)=24\).
3. Multiply: \(dy=24\cdot1=24\).

The differential exists for this increment, but the actual change is \(2(3^3-2^3)=38\). With a smaller increment \(dx=0.1\), the differential is 2.4 and the actual change is \(2(2.1^3-2^3)=2.522\).

### Common mistake

Treating \(dy\) as the exact change can give a wrong answer even for a polynomial. The example above shows that a differential can be computed exactly while its approximation of the actual change is imperfect. Differentiability alone gives the error limit proved above, without guaranteeing a quadratic error bound.

## Tangent-line meaning

At the point \((x,f(x))\), the tangent line has slope \(f'(x)\). Its height at the input \(x+dx\) is \(f(x)+f'(x)dx\). Thus \(dy\) is its signed vertical change, including negative changes when the slope and increment have opposite signs.

![Diagram illustrating differential](/diagrams/algebrica/differential.png)

For \(dx\ne0\), the ratio \(dy/dx\) equals \(f'(x)\). When \(dx=0\), the ratio is undefined even though the derivative exists. If \(f'(x)=0\), the tangent is horizontal and \(dy=0\) for every admissible increment.

### Worked example

For \(f(x)=2x^2+3x\) at \(x=2\) with \(dx=2\), find the tangent-line change.

1. State the rule: \(dy=f'(x)\,dx\).
2. Differentiate and evaluate: \(f'(x)=4x+3\), so \(f'(2)=11\).
3. Multiply: \(dy=11\cdot2=22\).

The tangent height at the new input is \(f(2)+22=14+22=36\). Its signed change is 22.

## Related concepts

This lesson builds on Derivative as slope of tangent line and provides the foundation for Linear approximation of functions and Error propagation with differentials.
