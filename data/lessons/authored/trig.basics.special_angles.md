# Exact values for 30°, 45°, 60°

This lesson covers Exact values for 30°, 45°, 60° in trigonometry, focusing on Using reference angles to rewrite angles, Reduction formulas for \\( \pi/2 + \alpha \\) and Reduction formulas for \\( \pi/2 - \alpha \\). Work through the definitions, worked examples and practice checks below.

## Using reference angles to rewrite angles

Given an angle \( \theta \) in standard position on the unit circle, the acute angle formed between its terminal side and the horizontal axis is called the reference angle of \( \theta \), and is usually denoted by \( \alpha \). The reference angle provides a direct link between the trigonometric functions of a generic angle and those of an acute angle in the first quadrant, where all values are positive and computable from elementary geometric considerations.

![Reference angles on unit circle](/diagrams/algebrica/reference-angles.svg)

The identities that realize this link are known as reduction formulas. Each of them expresses a trigonometric function of \( \theta \) in terms of the same function, or its cofunction, evaluated at \( \alpha \), with a sign fixed by the quadrant in which \( \theta \) lies. The angle forms that appear most frequently are the following:

\[
\frac{\pi}{2}\pm\alpha,\quad \pi\pm\alpha,\quad \frac{3\pi}{2}\pm\alpha,\quad 2\pi-\alpha
\]

Every other case reduces to one of these by adding or subtracting an integer multiple of \( 2\pi \).


For each of these forms, two pieces of information completely determine the corresponding reduction formula: the quadrant of the angle, which fixes the signs of the four trigonometric functions, and the axis used as reference, which determines whether the reduction preserves each function or swaps it with its cofunction.

Angles written as deviations from \( \pi/2\) or \(3\pi/2\) are measured from a vertical axis, and their reduction involves the exchange of sine with cosine and of tangent with cotangent. Angles written as deviations from \( \pi \) or \( 2\pi \) are measured from a horizontal axis, and their reduction keeps each function unchanged. The table below gathers this information for all the forms considered on this page, listing the quadrant, the sign of each trigonometric function, and whether a cofunction swap occurs.


| Form | Quadrant | \( \sin \) | \( \cos \) | \( \tan \) | \( \cot \) | Cofunction swap |
| --- | --- | --- | --- | --- | --- | --- |
| \( \pi/2-\alpha \) | 1° | \( + \) | \( + \) | \( + \) | \( + \) | yes |
| \( \pi/2+\alpha \) | 2° | \( + \) | \( - \) | \( - \) | \( - \) | yes |
| \( \pi-\alpha \) | 2° | \( + \) | \( - \) | \( - \) | \( - \) | no |
| \( \pi+\alpha \) | 3° | \( - \) | \( - \) | \( + \) | \( + \) | no |
| \( 3\pi/2-\alpha \) | 3° | \( - \) | \( - \) | \( + \) | \( + \) | yes |
| \( 3\pi/2+\alpha \) | 4° | \( - \) | \( + \) | \( - \) | \( - \) | yes |
| \( 2\pi-\alpha \) | 4° | \( - \) | \( + \) | \( - \) | \( - \) | no |

> The sections that follow derive each identity geometrically, starting from the position of the terminal side on the unit circle and reading the sign of the coordinates directly from the figure.

## Reduction formulas for \( \pi/2 + \alpha \)

Consider an angle of the form \(\pi/2+\alpha\) where \( \alpha \) denotes an acute angle measured from the positive \( x \)-axis. Starting from \( \frac{\pi}{2} \), which corresponds to the vertical direction, the addition of \( \alpha \) rotates the terminal side slightly to the left of the vertical axis, as shown in the figure below. The resulting angle lies strictly between \( \frac{\pi}{2} \) and \( \pi \), and therefore its terminal side falls in the second quadrant of the Cartesian plane.

A direct geometric analysis of the right triangle determined by the terminal side yields the following identities for sine and cosine:
\[
\begin{align}
\sin\left(\frac{\pi}{2}+\alpha\right) &= \cos\alpha \\\\[6pt]
\cos\left(\frac{\pi}{2}+\alpha\right) &= -\sin\alpha
\end{align}
\]
The geometric meaning of these identities is transparent. The sine of \( \alpha \), which measures the vertical segment associated with the acute angle in the first quadrant, coincides in length with the cosine of \( \frac{\pi}{2}+\alpha \), which measures the horizontal segment associated with the corresponding angle in the second quadrant. The only difference is the sign, since the latter segment extends to the left of the vertical axis and therefore carries a negative value. The identities for tangent and cotangent follow at once from the definitions:

\[
\begin{align}
\tan\alpha &= \frac{\sin\alpha}{\cos\alpha} \\\\[6pt]
\cot\alpha &= \frac{\cos\alpha}{\sin\alpha}
\end{align}
\]

Substituting the expressions obtained above into these definitions gives:

\[
\begin{align}
\tan\left(\frac{\pi}{2}+\alpha\right) &= \frac{\cos\alpha}{-\sin\alpha} = -\cot\alpha \\\\[6pt]
\cot\left(\frac{\pi}{2}+\alpha\right) &= \frac{-\sin\alpha}{\cos\alpha} = -\tan\alpha
\end{align}
\]

The tangent and cotangent of \( \pi/2+\alpha \) therefore differ from the cotangent and tangent of \( \alpha \) only by a change of sign, consistently with the fact that both functions are negative in the second quadrant.

## Reduction formulas for \( \pi/2 - \alpha \)

Consider now an angle of the form \(\frac{\pi}{2}-\alpha\) where \( \alpha \) denotes an acute angle in the first quadrant. This angle is obtained by rotating counterclockwise from the positive \( x \)-axis up to \( \frac{\pi}{2} \), and then turning back by \( \alpha \). The backward rotation brings the terminal side to the right of the vertical axis, keeping it between 0 and \( \frac{\pi}{2} \). The resulting angle therefore lies in the first quadrant of the Cartesian plane.

A geometric analysis of the right triangle associated with the terminal side yields the following identities for sine and cosine:
\[
\begin{align}
\sin\left(\frac{\pi}{2}-\alpha\right) &= \cos\alpha \\\\[6pt]
\cos\left(\frac{\pi}{2}-\alpha\right) &= \sin\alpha
\end{align}
\]
In this case both functions retain a positive sign, consistently with the fact that the angle lies in the first quadrant, and the cofunction swap exchanges sine with cosine in a perfectly symmetric way. The identities for tangent and cotangent follow directly from their definitions as ratios:
\[
\begin{align}
\tan\left(\frac{\pi}{2}-\alpha\right) &= \frac{\cos\alpha}{\sin\alpha} = \cot\alpha \\\\[6pt]
\cot\left(\frac{\pi}{2}-\alpha\right) &= \frac{\sin\alpha}{\cos\alpha} = \tan\alpha
\end{align}
\]
The tangent of \( \pi/2-\alpha \) therefore coincides with the cotangent of \( \alpha \), and viceversa, in agreement with the general rule that angles measured from a vertical axis produce a cofunction swap.

## Theorem (Reference angles and the sign pattern)

For any angle $\theta$, write it as $\theta = k\cdot\frac{\pi}{2} \pm \alpha$ with $0 \le \alpha \le \pi/2$. Then the trigonometric functions of $\theta$ equal those of $\alpha$ up to a sign, determined by the quadrant: $\sin$ and $\csc$ are positive in quadrants I and II, $\cos$ and $\sec$ in I and IV, and $\tan$ and $\cot$ in I and III.

## Proof

Each quadrant is reached from the first by reflection in an axis or through the origin, which changes the coordinates of the unit-circle point by signs only. Reflection in the $y$-axis negates $x$, reflection in the $x$-axis negates $y$, and the half-turn negates both, giving exactly the stated sign pattern. The magnitude of each coordinate is that of the reference point in the first quadrant.

## Worked example

Evaluate $\sin(5\pi/6)$ and $\cos(5\pi/6)$.

**Step 1.** $5\pi/6 = \pi - \pi/6$, so the reference angle is $\pi/6$.

**Step 2.** Quadrant II has $\sin > 0$ and $\cos < 0$.

**Step 3.** Hence $\sin(5\pi/6) = 1/2$ and $\cos(5\pi/6) = -\sqrt3/2$.

**Answer.** The values are $1/2$ and $-\sqrt3/2$.

**Check.** The point $(-\sqrt3/2, 1/2)$ lies on the unit circle and is at angle $150^\circ$, confirming both signs.

### Counterexample

The reference angle alone does not determine the function value, so dropping the sign is a standard error. Both $\pi/6$ and $5\pi/6$ have reference angle $\pi/6$, yet $\cos(\pi/6) = \sqrt3/2$ while $\cos(5\pi/6) = -\sqrt3/2$. The quadrant is part of the data, and a computation that returns $\sqrt3/2$ for the second angle is wrong by sign.

## Definition

Given an angle \( \theta \) in standard position on the unit circle, the acute angle formed between its terminal side and the horizontal axis is called the reference angle of \( \theta \), and is usually denoted by \( \alpha \).

### Common mistake

A common mistake when working with Exact values for 30°, 45°, 60° is to skip the step "Measure theta against the nearest horizontal axis" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Unit circle: sine and cosine of standard angles and provides the foundation for Reference angles and quadrants, Cofunction identities and Linear trigonometric equations.
