# Graph of sine function

This lesson covers Graph of sine function in trigonometry, focusing on Introduction, Definition of sine and cosine and Fundamental trigonometric identity. Work through the definitions, worked examples and practice checks below.

## Introduction

Sine and cosine are the two primary trigonometric functions. Given an oriented angle \( \theta \), represented on the unit circle by a point \( P \), the sine and cosine of \( \theta \) are defined respectively as the \( y \)-coordinate and the \( x \)-coordinate of \( P \). The unit circle is the circle of radius 1 centered at the origin, described by the equation:

\[
x^2+y^2=1
\]

An oriented angle is positive when described by a counterclockwise rotation and negative when described by a clockwise rotation. All angles differing by an integer multiple of \( 2\pi \) identify the same point on the unit circle, and are therefore represented as \( \theta+2k\pi \) with \( k \in \mathbb{Z} \).

## Definition of sine and cosine

Consider an oriented angle \( \theta \) and the point \( P \) on the unit circle associated with \( \theta \). The sine of \( \theta \) is defined as the \( y \)-coordinate of \( P \). It coincides with the ratio between the leg \( \overline{OQ} \) and the hypotenuse \( \overline{OP} \) of the right triangle inscribed in the unit circle, and since \( \overline{OP} = 1 \), one obtains:

\[
\sin(\theta) = \frac{\overline{OQ}}{\overline{OP}} = \frac{\overline{OQ}}{1} = y_P
\]

Similarly, the cosine of \( \theta \) is defined as the \( x \)-coordinate of \( P \).

![Unit circle with sine and cosine projections](/diagrams/algebrica/unit-circle-sine-cosine.svg) It coincides with the ratio between the leg \( \overline{OR} \) and the hypotenuse \( \overline{OP} \), so that:

\[
\cos(\theta) = \frac{\overline{OR}}{\overline{OP}} = \frac{\overline{OR}}{1} = x_P
\]

> The sine and cosine of an angle are therefore nothing more than the projections of the point \( P \) onto the coordinate axes: sine onto the \( y \)-axis and cosine onto the \( x \)-axis.

## Fundamental trigonometric identity

The values of sine and cosine satisfy a property known as the fundamental trigonometric identity:
\[ \sin^2\theta + \cos^2\theta = 1 \]
Geometrically, this identity represents the Pythagorean theorem applied to the triangle \( OPR \) inscribed in the unit circle, where \( PR \) and \( \overline{OR} \) correspond to the legs, and \( \overline{OP} \) is the hypotenuse of unit length.

## Theorem (The sine and cosine functions and their graphs)

Define $\cos\theta$ and $\sin\theta$ as the $x$ and $y$ coordinates of the point on the unit circle at angle $\theta$ measured counterclockwise from $(1,0)$. Then $\sin^2\theta + \cos^2\theta = 1$, both functions are $2\pi$-periodic, $\sin$ is odd and $\cos$ is even, and their graphs are the standard waves with amplitude 1 and period $2\pi$.

## Proof

The point $(\cos\theta, \sin\theta)$ lies on the unit circle $x^2 + y^2 = 1$, which gives the Pythagorean identity. Adding $2\pi$ to the angle returns to the same point, so both are $2\pi$-periodic. Reflecting across the $x$-axis changes $\theta$ to $-\theta$ and keeps the $x$-coordinate while negating the $y$-coordinate, giving $\cos(-\theta) = \cos\theta$ and $\sin(-\theta) = -\sin\theta$. The graphs follow by plotting the coordinates as the angle increases.

## Worked example

Evaluate the pair at $\theta = \pi/3$ and check the identity.

**Step 1.** The point at $60^\circ$ on the unit circle is $(1/2, \sqrt3/2)$.

**Step 2.** So $\cos(\pi/3) = 1/2$ and $\sin(\pi/3) = \sqrt3/2$.

**Step 3.** Then $1/4 + 3/4 = 1$.

**Answer.** The coordinates satisfy the identity exactly.

**Check.** Both values lie in $[0,1]$ and the point has distance $\sqrt{1/4 + 3/4} = 1$ from the origin, as a point on the unit circle must.

### Counterexample

The identity $\sin(\alpha + \beta) = \sin\alpha + \sin\beta$ is false, and a single pair exposes it. At $\alpha = \beta = \pi/2$ the left side is $\sin\pi = 0$ while the right side is $1 + 1 = 2$. Sine is not additive, which is why the addition formula has a cross term $\sin\alpha\cos\beta + \cos\alpha\sin\beta$.

### Common mistake

A common mistake when working with Graph of sine function is to skip the step "Meet sine and cosine on the unit circle" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Reference angles and quadrants and What is a function: domain and range and provides the foundation for Derivatives of sine and cosine, Graph of cosine function, Inverse trig functions and Amplitude of a graph.
