# Higher-order derivatives

This lesson covers Higher-order derivatives in calc1, focusing on Second derivatives, Third and higher orders and Higher-order worked examples. Work through the definitions, worked examples and practice checks below.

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

## Higher-order derivatives

In general, the derivatives we have discussed so far are the first derivatives of a function \( y = f(x) \). The differentiation process can be iterated to compute the higher-order derivatives of a first derivative, such as the second derivative and the third derivative.

For example, let the function \( y = f(x) = 3x^3 - 2x^2 + 1 \).

  * The first derivative of the function is: \[f'(x) = 9x^2 - 4x \]

  * The second derivative is: \[f''(x) = 18x - 4 \]

  * The third derivative \[f^{\prime \prime \prime}(x) = 18 \]


First and second derivatives play a fundamental role in analyzing the local behavior of functions, particularly in identifying [minimum and maximum points](<../maximum-minimum-and-inflection-points/>), as well as inflection points.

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

This lesson builds on Chain rule and provides the foundation for Second derivatives of implicit functions, The Leibniz rule for higher derivatives, Curvature and Evaluating a higher-order derivative.
