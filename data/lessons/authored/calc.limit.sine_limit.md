# Fundamental trigonometric limit sin(x)/x

This lesson covers Fundamental trigonometric limit sin(x)/x in calc1, focusing on Sine fundamental limit, Cosine companion and Remarkable limits summary. Work through the definitions, worked examples and practice checks below.

## The trigonometric fundamental limit

The most fundamental and structurally significant trigonometric limit is given by:

\[
\lim_{x \to 0} \frac{\sin x}{x} = 1
\]

This result characterizes the local linearity of the sine function at the origin and is equivalent to the following statement:

\[
\left.\frac{d}{dx}\sin x\right|_{x=0} = 1
\]

From this limit, it follows directly that for any real constant a we have:

\[\lim_{x \to 0} \frac{\sin(ax)}{ax} = 1\]
\[\lim_{x \to 0} \frac{\sin(ax)}{x} = a\]

## The cosine limit

Quadratic, or second-order, behaviour emerges in the evaluation of this limit:

\[
\lim_{x \to 0} \frac{1 - \cos x}{x^2} = \frac{1}{2}
\]

In this case, the numerator vanishes quadratically with respect to \(x\), rather than linearly. The cosine function is tangent to the horizontal line \(y = 1\) at the origin: its first derivative at \(x = 0\) is zero, and the first non-vanishing term in its Taylor expansion is of order \(x^2\). Indeed:
\[
\cos x = 1 - \frac{x^2}{2} + o(x^2)
\]

> Here \( o(x^2) \) denotes the little-o notation, meaning a term that becomes negligible compared to \( x^2 \) as \( x \to 0 \).

Dividing by \(x^2\) isolates the leading quadratic term and yields the limit. More generally we have:

\[
\lim_{x \to 0} \frac{1 - \cos(ax)}{x^2} = \frac{a^2}{2}
\]

## Summary of the main remarkable limits

|  |  |
|------------------|-------------------|
| \[\lim_{x \to 0} \frac{\sin x}{x}\] | \[1\] |
| \[\lim_{x \to 0} \frac{\sin(ax)}{ax}\] | \[1\] |
| \[\lim_{x \to 0} \frac{\sin(ax)}{x}\] | \[a\] |
| \[\lim_{x \to 0} \frac{\tan x}{x}\] | \[1\] |
| \[\lim_{x \to 0} \frac{\tan(ax)}{x}\] | \[a\] |
| \[\lim_{x \to 0} \frac{1-\cos x}{x^2}\] | \[\frac{1}{2}\] |
| \[\lim_{x \to 0} \frac{1-\cos(ax)}{x^2}\] | \[\frac{a^2}{2}\] |
| \[\lim_{x \to 0} \frac{e^x - 1}{x}\] | \[1\] |
| \[\lim_{x \to 0} \frac{e^{ax} - 1}{x}\] | \[a\] |
| \[\lim_{x \to 0} \frac{\ln(1+x)}{x}\] | \[1\] |
| \[\lim_{x \to 0} \frac{\ln(1+ax)}{x}\] | \[a\] |
| \[\lim_{x \to 0}(1 + x)^{1/x}\] | \[e\] |
| \[\lim_{n\to\infty}\left(1+\frac{1}{n}\right)^n\] | \[e\] |
| \[\lim_{x\to 0}(1+ax)^{1/x}\] | \[e^a\] |
| \[\lim_{x \to 0} \frac{(1+x)^\alpha - 1}{x}\] | \[\alpha\] |

## Theorem (the sine limit and the cosine limit)

\[
\lim_{x\to 0}\frac{\sin x}{x}=1,
\qquad
\lim_{x\to 0}\frac{1-\cos x}{x^{2}}=\frac12.
\]

## Proof

Work in radians and take \(0<|x|<\pi/2\). Comparing the areas of the
triangle with vertices \((0,0)\), \((\cos x,\sin x)\), \((1,0)\), the circular
sector of angle \(x\), and the triangle with vertices \((0,0)\), \((1,0)\),
\((1,\tan x)\) gives
\[
\tfrac12\sin x<\tfrac12 x<\tfrac12\tan x.
\]
Dividing by \(\tfrac12\sin x>0\) yields
\[
1<\frac{x}{\sin x}<\frac{1}{\cos x},
\]
so \(\cos x<\dfrac{\sin x}{x}<1\). Since \(\cos x\to 1\) as \(x\to 0\), the
squeeze theorem gives the first limit.

For the second, multiply by the conjugate:
\[
\frac{1-\cos x}{x^{2}}
=\frac{1-\cos^{2}x}{x^{2}(1+\cos x)}
=\left(\frac{\sin x}{x}\right)^{2}\frac{1}{1+\cos x}.
\]
The first factor tends to 1 and the second to \(1/2\).

## Worked example

Evaluate \(\displaystyle\lim_{x\to 0}\frac{\sin(3x)}{x}\).

Put \(u=3x\). Then \(x=u/3\) and
\[
\frac{\sin(3x)}{x}=\frac{\sin u}{u/3}=3\,\frac{\sin u}{u}.
\]
As \(x\to 0\), also \(u\to 0\), so the limit is \(3\cdot 1=3\).

**Answer.** 3.

**Check.** At \(x=0.001\), \(\sin(0.003)/0.001\approx 2.9999955\), which is within
\(5\times 10^{-6}\) of 3.

### Common mistake

\(\sin x/x\) does not tend to 0 because \(\sin x\) tends to 0. The
numerator and denominator vanish together, and their ratio tends to 1. The
value 1 also depends on measuring angles in radians; in degrees the same
quotient tends to \(\pi/180\).

## Definition

The most fundamental and structurally significant trigonometric limit is given by:.

## Related concepts

This lesson builds on Concept of a limit and provides the foundation for Trigonometric limits.
