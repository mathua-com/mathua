# Graphing polar equations

This lesson covers Graphing polar equations in precalculus, focusing on Radial–angular description of a point, Determining the angle \\(\theta\\) and Non-uniqueness of polar representation. Work through the definitions, worked examples and practice checks below.

## Radial–angular description of a point

The Cartesian coordinate system describes a point in the plane by projecting it onto two perpendicular axes. This representation privileges horizontal and vertical directions. There are situations, however, in which distance from a fixed point and direction relative to a fixed ray are more natural geometric descriptors. This leads to the polar coordinate system. Fix in the plane:

  * A point \( O \), called the pole.
  * A reference half-line starting from \( O \), called the polar axis.
  * A counterclockwise orientation.


Every point \( Q \neq O \) determines a distance from the pole \(\rho = |OQ|\) and an oriented angle \( \theta \) between the polar axis and the ray \( OQ \). The ordered pair \((\rho, \theta)\)is called a system of polar coordinates for \( Q \). The first component \( \rho \) is called the radius [vector](<../vectors/>), and the second component \( \theta \) is called the anomaly.

![Polar coordinates.](/diagrams/algebrica/polar-coordinates-1-1.png)

Let \( (x,y) \) be the Cartesian coordinates of \( Q \), and \( (\rho,\theta) \) its polar coordinates. Consider the [right triangle](<../right-triangle-trigonometry/>) formed by the origin \( O \), the point \( Q \), and its projection onto the \( x \)-axis. The hypotenuse is the segment \( OQ \) of length \( \rho \), and the angle at the origin is \( \theta \). Resolving this segment into its horizontal and vertical components yields:

\[\begin{align} x &= \rho \cos\theta \\\\[6pt] y &= \rho \sin\theta \end{align} \]

The point is thus reconstructed by projecting the segment of length \( \rho \), inclined at angle \( \theta \) with respect to the polar axis, onto each coordinate axis in turn. Conversely, starting from the Cartesian description of \( Q \), the radial coordinate follows directly from the [Pythagorean theorem](<../pythagorean-theorem/>) applied to the same right triangle:

\[\rho = \sqrt{x^2 + y^2} \]

The quantity \( \rho \) therefore measures the Euclidean distance of the point from the origin, regardless of the direction from which it is approached.

## Determining the angle \(\theta\)

Given the Cartesian coordinates of a point, recovering the radial coordinate \( \rho \) is straightforward. Recovering the angular coordinate \( \theta \) requires more care, because the trigonometric functions involved are not injective on the full circle and the naive approach through the tangent leads to an ambiguity that must be resolved geometrically. If \( x \neq 0 \), we can divide the second transformation formula by the first:

\[\frac{y}{x} = \frac{\rho \sin\theta}{\rho \cos\theta} \]

Since \( \rho > 0 \), the factor \( \rho \) cancels:

\[\frac{y}{x} = \frac{\sin\theta}{\cos\theta} \]

By definition of the [tangent function](<../tangent-function/>), we obtain:

\[\tan\theta = \frac{y}{x} \]

However, this equation alone does not determine \( \theta \) uniquely, since:

\[\tan\theta = \tan(\theta + \pi) \]

The correct angle must be chosen according to the quadrant in which the point lies. In practice, \( \theta \) is the angle satisfying:

\[\cos\theta = \frac{x}{\rho} \qquad \sin\theta = \frac{y}{\rho} \]

These two conditions together pin down \( \theta \) unambiguously, since the signs of \( \cos\theta \) and \( \sin\theta \) identify the quadrant, resolving the ambiguity left open by the tangent alone.

If \( Q = O \), then \(\rho = 0\) In this case, the angular coordinate becomes irrelevant. Every ray from the pole passes through the origin, so the angle carries no geometric meaning. Thus, the origin is represented by

\[O = (0, \theta) \quad \forall \, \theta \]

This reflects a structural feature of the system: angular information collapses when radial distance vanishes.

## Non-uniqueness of polar representation

Polar coordinates are inherently non-unique. For every integer \( k \) we have:

\[(\rho,\theta) = (\rho,\theta + 2\pi k) \]

Moreover, the same geometric point can also be represented by changing the sign of the radial coordinate while simultaneously adding \( \pi \) to the angular coordinate. Indeed, reversing the direction of the radial segment and rotating it by half a turn leaves the endpoint unchanged. Thus, we obtain:

\[(\rho,\theta) = (-\rho, \theta + \pi) \]

Thus, infinitely many pairs represent the same geometric point. To obtain a canonical representation, one typically imposes:

\[\rho \ge 0, \qquad \theta \in [0,2\pi) \]

This non-uniqueness reflects the rotational symmetry of the plane: angles are periodic, and directions can be traversed in opposite orientations.

## Example 1

To consolidate the procedure described above, we work through a complete conversion from Cartesian to polar coordinates. The point chosen lies in the second quadrant, which is precisely where the ambiguity of the tangent becomes relevant and must be resolved explicitly. Consider the point:

\[(x,y) = (-3,\ \sqrt{3}) \]

We begin by computing the radial coordinate. Applying the Pythagorean relation, we have:

\[\rho = \sqrt{(-3)^2 + (\sqrt{3})^2} = \sqrt{9 + 3} = 2\sqrt{3} \]

We then turn to the angular coordinate. The tangent of \( \theta \) is given by:

\[\tan\theta = \frac{\sqrt{3}}{-3} = -\frac{\sqrt{3}}{3} \]

As noted in the previous section, this [equation](<../equations/>) admits two solutions in \( [0, 2\pi) \), differing by \( \pi \). To select the correct one, we observe that the point has \( x < 0 \) and \( y > 0 \), placing it in the second quadrant. The angle consistent with this quadrant is:

\[\theta = \frac{5\pi}{6} \]

One can verify this directly:

\[\cos\frac{5\pi}{6} = -\frac{\sqrt{3}}{2} < 0 \] \[\sin\frac{5\pi}{6} = \frac{1}{2} > 0 \]

which matches the signs of \( x \) and \( y \) respectively.

Therefore, one polar representation of the point is:

\[\left(2\sqrt{3},\ \frac{5\pi}{6}\right) \]

## Example 2

The conversion in the opposite direction, from polar to Cartesian coordinates, is more direct, since it requires no quadrant analysis. We choose a point whose polar form is clean but whose Cartesian form is not obvious at first glance, so that the calculation is worth carrying out in full. Consider, for example, the point given in polar coordinates by:

\[\left(\sqrt{6},\ \frac{7\pi}{4}\right)\]

The angle \( \frac{7\pi}{4} \) lies in the fourth quadrant, just short of a full rotation. We apply the transformation formulas directly:

\[x = \rho\cos\theta = \sqrt{6}\cdot\cos\frac{7\pi}{4} \]

Recalling that \( \cos\frac{7\pi}{4} = \frac{\sqrt{2}}{2} \), we obtain:

\[x = \sqrt{6}\cdot\frac{\sqrt{2}}{2} = \frac{\sqrt{12}}{2} = \frac{2\sqrt{3}}{2} = \sqrt{3} \]

For the vertical component, we have:

\[y = \rho\sin\theta = \sqrt{6}\cdot\sin\frac{7\pi}{4} \]

Since \( \sin\dfrac{7\pi}{4} = -\dfrac{\sqrt{2}}{2} \), the same calculation gives:

\[y = \sqrt{6}\cdot\left(-\frac{\sqrt{2}}{2}\right) = -\sqrt{3} \]

###### The angle \( \frac{7\pi}{4} \) lies in the fourth quadrant and can be written as \( 2\pi - \frac{\pi}{4} \). Since the sine function is negative in the fourth quadrant and has the same absolute value as the reference angle \( \frac{\pi}{4} \), we obtain \(\sin\left(\frac{7\pi}{4}\right) = -\frac{\sqrt{2}}{2}.\)

The Cartesian representation of the point is therefore:

\[(x, y) = \left(\sqrt{3},\ -\sqrt{3}\right). \]

## Summary

Property| Plane| Space
---|---|---
Coordinates| \( (\rho,\ \theta) \)| \( (\rho,\ \theta,\ \psi) \)
Radial distance| \( \rho = \sqrt{x^2 + y^2} \)| \( \rho = \sqrt{x^2 + y^2 + z^2} \)
From polar to Cartesian| \( x = \rho\cos\theta \) \( y = \rho\sin\theta \)| \( x = \rho\sin\psi\cos\theta \) \( y = \rho\sin\psi\sin\theta \) \( z = \rho\cos\psi \)
Angular constraint| \( \theta \in [0, 2\pi) \)| \( \theta \in [0, 2\pi),\ \psi \in [0, \pi] \)
Canonical form| \( \rho \ge 0,\ \theta \in [0, 2\pi) \)| \( \rho \ge 0,\ \theta \in [0, 2\pi),\ \psi \in [0,\pi] \)


## Theorem (Polar coordinates)

A point with polar coordinates (r,θ) has Cartesian (r cosθ, r sinθ); conversely r = √(x²+y²) and θ is the point's angle.

## Derivation

The definitions are the components of a vector of length r at angle θ. Negative r is allowed and points in the opposite direction, which is why polar representations are not unique.

## Worked example

Convert (−3, 3√3) to polar. **Step 1.** r = √(9+27) = 6. **Step 2.** Reference angle arctan(√3) = π/3, second quadrant so 2π/3. **Step 3.** The point is (6, 2π/3). **Answer.** r = 6, θ = 2π/3. **Check.** 6cos(2π/3) = −3 and 6sin(2π/3) = 3√3.

## Definition

The Cartesian coordinate system describes a point in the plane by projecting it onto two perpendicular axes.

### Common mistake

A common mistake when working with Graphing polar equations is to skip the step "Mark the pole O and the polar axis on the plane" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Polar coordinates: conversion between polar and rectangular and provides the foundation for Symmetry tests for polar graphs and Intersections of polar curves.
