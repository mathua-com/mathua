# Derivatives of tangent, secant, cosecant, cotangent

This lesson covers Derivatives of tangent, secant, cosecant, cotangent in calc1, focusing on Tangent and cotangent derivatives, Secant and cosecant derivatives and Chain-rule trig composites. Work through the definitions, worked examples and practice checks below.

## Example 1

Let’s calculate the derivative of the function \( f(x) = 2x^2-3x \) at \( c = 2 \) using the definition of the derivative.

\[f'(2) = \lim_{h \to 0} \frac{f(2+h) - f(2)}{h} \]


Let’s calculate the value of \( f(2+h) \):

\[\begin{aligned} f(2+h) &= 2(2+h)^2 - 3(2+h) \\\\[0.5em] &= 2(4 + 4h + h^2)-3(2 + h) \\\\[0.5em] &= 8 + 8h + 2h^2-6-3h \\\\[0.5em] &= 2 + 5h + 2h^2 \end{aligned} \]


Now, calculate the value of \( f(2) \):

\[f(2) = 2(2^2)-3(2) = 8-6 = 2 \]


Next, calculate the difference \( f(2+h)-f(2) \):

\[f(2+h)-f(2) = (2 + 5h + 2h^2)-2 = 5h + 2h^2 \]

Now, calculate the difference quotient:

\[\frac{f(2+h)-f(2)}{h} = \frac{5h + 2h^2}{h} = 5 + 2h \]


Finally, calculate the limit:

\[\lim_{h \to 0} (5 + 2h) = 5\]

Thus, the derivative of \( f(x) = 2x^2 - 3x \) at \( c = 2 \) is: \[f'(2) = 5 \]

## Fundamental derivatives

  * \[f(x) = c \quad f'(x) = 0 \]

  * \[f(x) = x \quad f'(x) = 1 \]

  * \[f(x) = x^a \quad a \in \mathbb{R}, x > 0 \quad f'(x) = ax^{a-1} \]

  * \[f(x) = \sqrt{x} \quad x > 0 \quad f'(x) = \frac{1}{2\sqrt{x}} \]

  * \[f(x) = a^x \quad f'(x) = a^x \ln(a) \]

  * \[f(x) = \log_a(x) \quad f'(x) = \frac{1}{x \log(a)} \]

  * \[f(x) = \ln(x) \quad f'(x) = \frac{1}{x} \]

  * \[f(x) = e^x \quad f'(x) = e^x \]

  * \[f(x) = \sin(x) \quad f'(x) = \cos(x) \]

  * \[f(x) = \cos(x) \quad f'(x) = -\sin(x) \]

  * \[f(x) = \tan(x) \quad f'(x) = 1 + \tan^2(x) \]

  * \[f(x) = \cot(x) \quad f'(x) = -(1 + \cot^2(x)) \]

  * \[f(x) = \arcsin(x) \quad f'(x) = \frac{1}{\sqrt{1 - x^2}} \]

  * \[f(x) = \arccos(x) \quad f'(x) = \frac{-1}{\sqrt{1 - x^2}} \]

  * \[f(x) = \arctan(x) \quad f'(x) = \frac{1}{1 + x^2} \]

  * \[f(x) = \text{arccot}(x) \quad f'(x) = \frac{-1}{1 + x^2} \]


##### \( f(x) = c \); Derivative: \( f'(x) = 0 \), since a line \( y = c \) is parallel to the x-axis, its slope \( m \) is equal to 0.

##### \( f(x) = x \); Derivative: \( f'(x) = 1 \). The function \( y = x \) is the bisector of the first and third quadrants, and its slope \( m \) is equal to 1.

##### \( f(x) = x^a \), \( a \in \mathbb{R}, x > 0 \); Derivative: \( f'(x) = ax^{a-1} \)

## Operations with derivatives

The derivative of the product of a constant \( c \) and a differentiable function \( f(x) \) is equal to the product of the constant and the derivative of the function. This is expressed as:

\[D[c \cdot f(x)] = c \cdot f'(x) \]

For example, if \( c = 3 \) and \( f(x) = x^2 \), then:

\[D[3 \cdot x^2] = 3 \cdot f'[x^2] = 3 \cdot 2x = 6x \]


The derivative of the sum of two functions \( f(x) \) and \( g(x) \) is equal to the sum of their derivatives. This is expressed as:

\[D[f(x) + g(x)] = f'(x) + g'(x) \]

For example, if \( f(x) = x^2 \) and \( g(x) = 3x \), then:

\[D[x^2 + 3x] = f'(x^2) + g'(3x) = 2x + 3 \]


The derivative of the product of two functions \( f(x) \) and \( g(x) \) is given by the product rule. This is expressed as:

\[D[f(x) \cdot g(x)] = f'(x) \cdot g(x) + f(x) \cdot g'(x) \]

For example, if \( f(x) = x^2 \) and \( g(x) = 3x \), then:

\[\begin{aligned} D[x^2 \cdot 3x] &= f'(x^2) \cdot g(3x) + f(x^2) \cdot g'(3x)\\\\[0.5em] & = 2x \cdot 3x + x^2 \cdot 3 \\\\[0.5em] & = 6x^2 + 3x^2 = 9x^2\\\ \end{aligned} \]


The derivative of the quotient of two functions \( f(x) \) and \( g(x) \), where \( g(x) \neq 0 \), is given by the quotient rule. This is expressed as:

\[D\left[\frac{f(x)}{g(x)}\right] = \frac{f'(x) \cdot g(x)-f(x) \cdot g'(x)}{g^2(x)} \]

For example, if \( f(x) = x^2 \) and \( g(x) = 3x + 1 \), then:

\[\begin{aligned} D\left[\frac{x^2}{3x + 1}\right] &= \frac{2x \cdot (3x + 1)-x^2 \cdot 3}{(3x + 1)^2}\\\\[0.5em] &= \frac{6x^2 + 2x-3x^2}{(3x + 1)^2} \\\\[0.5em] &= \frac{3x^2 + 2x}{(3x + 1)^2}\\\\[0.5em] \end{aligned} \]


The derivative of the reciprocal of a function \( f(x) \), where \( f(x) \neq 0 \), is given by:

\[D\left[\frac{1}{f(x)}\right] = -\frac{f'(x)}{f^2(x)} \]

For example, if \( f(x) = 3x + 1 \), then:

\[D\left[\frac{1}{3x + 1}\right] = -\frac{3}{(3x + 1)^2} \]


When differentiating a composition of two functions, these rules are not sufficient. In that case, it is necessary to apply the [derivative of a composite function](<../the-derivative-of-a-composite-function/>), also known as the chain rule.

## Example 2

Let us consider the [parabola](<../parabola>) defined by the equation \( y = 2x^2 + 3x \), and determine the tangent line at the point \( P(1, 5) \).


First, we compute the derivative \( f'(x) \), and we obtain:

\[2x+3\]

We compute the slope of the tangent line at \( x = 1 \):

\[f'(1) = 2(1) + 3 = 5 \]

Therefore, the slope of the tangent line is \( m = 5 \). We have:

\[y - f(1) = f{\prime}(1)(x - 1) \rightarrow y - 5 = 5(x - 1)\]

Completing the calculations, we obtain the equation of the tangent line:

\[y = 5x \]

## Theorem (algebraic rules for derivatives)

Let \(f\) and \(g\) be differentiable at \(x\). Then
\((f+g)'(x)=f'(x)+g'(x)\), \((fg)'(x)=f'(x)g(x)+f(x)g'(x)\), and, when
\(g(x)\neq 0\),
\[
\left(\frac{f}{g}\right)'(x)=\frac{f'(x)g(x)-f(x)g'(x)}{g(x)^{2}}.
\]
If \(g\) is differentiable at \(x\) and \(f\) is differentiable at \(g(x)\),
then
\[
(f\circ g)'(x)=f'(g(x))\,g'(x).
\]

## Proof

Differentiability at \(x\) means
\(f(x+h)=f(x)+f'(x)h+o(h)\) and \(g(x+h)=g(x)+g'(x)h+o(h)\) as \(h\to 0\).
Multiplying the two expansions gives
\[
f(x+h)g(x+h)=f(x)g(x)+h\bigl(f'(x)g(x)+f(x)g'(x)\bigr)+o(h),
\]
because the \(h^{2}\) term and the products of the error terms are \(o(h)\).
Dividing by \(h\) and letting \(h\to 0\) proves the product rule.

For the reciprocal, write \(g(x+h)=g(x)+g'(x)h+o(h)\). Then
\[
\frac{1}{g(x+h)}-\frac{1}{g(x)}
=\frac{g(x)-g(x+h)}{g(x+h)g(x)}
=-\frac{g'(x)h+o(h)}{g(x+h)g(x)}.
\]
Since \(g\) is continuous at \(x\) and \(g(x)\neq 0\), the denominator tends to
\(g(x)^{2}\), so the difference quotient tends to \(-g'(x)/g(x)^{2}\). The
quotient rule follows by applying the product rule to \(f\cdot(1/g)\).

For the chain rule, differentiability of \(f\) at \(g(x)\) gives
\[
f(g(x+h))-f(g(x))
=\bigl(f'(g(x))+r(h)\bigr)\bigl(g(x+h)-g(x)\bigr),
\]
where \(r(h)\to 0\) as \(h\to 0\), because \(g(x+h)\to g(x)\) by continuity of
\(g\). Divide by \(h\) and use \((g(x+h)-g(x))/h\to g'(x)\).

### Common mistake

The chain rule is not \((f\circ g)'=f'g'\). For \(f(u)=\sin u\) and
\(g(x)=x^{2}\), the correct derivative is \(2x\cos(x^{2})\). The product
\(f'(x)g'(x)\) would give \(2x\cos x\), which misses the inner factor.
Differentiate from the outside in, and multiply by the derivative of what is
inside.

## Definition

Thus, the derivative of \( f(x) = 2x^2 - 3x \) at \( c = 2 \) is: \[f'(2) = 5 \].

## Related concepts

This lesson builds on Derivatives of sine and cosine and applies them to Derivatives of tangent, secant, cosecant, cotangent.
