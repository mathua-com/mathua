# Fundamental exponential limit

This lesson covers Fundamental exponential limit in calc1, focusing on Exponential fundamental limit, Exponential-defining limits and Logarithmic companion. Work through the definitions, worked examples and practice checks below.

## The exponential fundamental limit

The exponential function exhibits first-order behaviour near the origin: the deviation from the constant 1 is linear in \(x\):
\[
\lim_{x \to 0} \frac{e^x - 1}{x} = 1
\]
This limit reflects the fact that the derivative of \(e^x\) at the origin equals one:
\[
\left.\frac{d}{dx}e^x\right|_{x=0} = 1
\]
This result follows directly from the Taylor expansion of \(e^x\) near the origin:
\[
e^x = 1 + x + \frac{x^2}{2!} + o(x^2)
\]
from which dividing by \(x\) and taking the limit immediately yields 1, as all higher-order terms vanish. More generally, for any real constant \(a\) we have:
\[
\lim_{x \to 0} \frac{e^{ax} - 1}{x} = a
\]
which follows by substituting \(u = ax\) and reducing to the standard form.

> Here \(n!\) denotes the factorial of \(n\), defined as the product of all positive integers up to \(n\); in particular, \(2! = 2\).

## The logarithmic fundamental limit

For the natural logarithm, the following limit holds:
\[
\lim_{x \to 0} \frac{\ln(1+x)}{x} = 1
\]
This result corresponds to the derivative of \(\ln x\) evaluated at \(x = 1\):
\[
\left.\frac{d}{dx}\ln x\right|_{x=1} = 1
\]
More generally, for any real constant \(a\) we have:
\[
\lim_{x \to 0} \frac{\ln(1+ax)}{x} = a
\]

## Limits defining exponential functions

A standard limit that defines Euler's number is given by:
\[
\lim_{x \to 0} (1 + x)^{\frac{1}{x}} = e
\]
or equivalently, in its discrete form:
\[
\lim_{n \to \infty} \left(1 + \frac{1}{n}\right)^n = e
\]

> The discrete form is obtained by restricting \(x\) to values of the form \(\frac{1}{n}\), where \(n\) is a positive integer, so that \(x \to 0\) corresponds to \(n \to \infty\). Substituting yields the sequence \(\left(1 + \frac{1}{n}\right)^n\), whose limit as \(n \to \infty\) coincides with that of the continuous form.

More generally, for any real constant \(a\) we have:
\[
\lim_{x \to 0} (1 + ax)^{\frac{1}{x}} = e^{a}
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

The exponential function exhibits first-order behaviour near the origin: the deviation from the constant 1 is linear in \(x\): \[ \lim_{x \to 0} \frac{e^x - 1}{x} = 1 \] This limit reflects the fact that the derivative of \(e^x\) at the origin equals one: \[ \left.\frac{d}{dx}e^x\right|_{x=0} = 1 \] This result follows directly from the Taylor expansion of \(e^x\) near the origin: \[ e^x = 1 + x + \frac{x^2}{2!} + o(x^2) \] from which dividing by \(x\) and taking the limit.

## Related concepts

This lesson builds on Concept of a limit and applies them to Fundamental exponential limit.
