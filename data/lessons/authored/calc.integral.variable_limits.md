# Differentiation of integrals with variable limits

This lesson covers Differentiation of integrals with variable limits in calc2, focusing on Variable limits of integration, First theorem refresher and Worked variable-limit examples. Work through the definitions, worked examples and practice checks below.

## The First Fundamental Theorem of Calculus

Let \( f \) be continuous on a closed interval \( [a,b] \). Define the function:

\[
F(x) = \int_a^x f(t)\\,dt
\]

for \( x \in [a,b] \). Then \( F \) is continuous on \( [a,b] \), differentiable on \( (a,b) \), and:

\[
F'(x) = f(x)
\]

This statement asserts that the function defined by accumulation of area from a fixed lower bound up to a variable upper limit is differentiable, and its derivative coincides with the original integrand. To justify this result, consider the difference quotient:

\[
\frac{F(x+h) - F(x)}{h}
= \frac{1}{h} \left( \int_a^{x+h} f(t)\\,dt - \int_a^x f(t)\\,dt \right)
\]

Definite integrals satisfy the additivity property over adjacent intervals:

\[
\int_a^b f(t)\\,dt + \int_b^c f(t)\\,dt = \int_a^c f(t)\\,dt
\]

Applying this to our case, we obtain:

\[
\frac{1}{h} \int_x^{x+h} f(t)\\,dt
\]

Since \( f \) is continuous on \( [x, x+h] \), the mean value theorem for integrals guarantees the existence of a point \( c \) between \( x \) and \( x+h \) such that:

\[
\int_x^{x+h} f(t)\\,dt = f\(c\)\\,h
\]

Hence:

\[
\frac{F(x+h) - F(x)}{h} = f\(c\)
\]

As \( h \to 0 \), the point \( c \\to x \). By continuity of \( f \), it follows that:

\[
\lim_{h \to 0} \frac{F(x+h) - F(x)}{h} = f(x)
\]

which proves \( F'(x) = f(x) \). Conceptually, this theorem shows that accumulation produces a function whose instantaneous rate of change recovers the original density. From a geometric point of view, the First Fundamental Theorem interprets the function:

\[
F(x) = \int_a^x f(t)\\,dt
\]

as accumulated signed area. The derivative \( F'(x) \) represents the instantaneous rate at which this area grows. If \( f(x) > 0 \), the area increases and if \( f(x) < 0 \), it decreases.

![IMG. 1](/diagrams/algebrica/fundamental-theorem-of-calculus-1.svg)

> As \(x\) moves to the right, the accumulated area evolves continuously, increasing where \(f(t)\) is positive and decreasing where \(f(t)\) is negative, so the local behavior of the curve determines how \(F(x)\) changes.

## Extension to variable limits of integration

The First Fundamental Theorem covers the case in which the upper limit of integration coincides with the variable \( x \) and the lower limit is a constant. A natural generalization arises when both limits depend on \( x \) through differentiable functions \( a(x) \) and \( b(x) \). Consider the function:

\[
\Phi(x) = \int_{a(x)}^{b(x)} f(t)\\,dt
\]

where \( f \) is continuous on an interval containing the range of \( a(x) \) and \( b(x) \), and both \( a(x) \) and \( b(x) \) are differentiable. The derivative of \( \Phi \) is given by:

\[
\Phi'(x) = f(b(x))\\,b'(x) - f(a(x))\\,a'(x)
\]

This identity is often called the Leibniz rule for differentiation under the integral sign in its simplest form. It reduces to the First Fundamental Theorem when \( a(x) = a \) is constant and \( b(x) = x \), since in that case \( a'(x) = 0 \) and \( b'(x) = 1 \). To justify the formula, fix a constant \( c \) in the domain of \( f \) and decompose the integral using the additivity property over adjacent intervals:

\[
\int_{a(x)}^{b(x)} f(t)\\,dt = \int_c^{b(x)} f(t)\\,dt - \int_c^{a(x)} f(t)\\,dt
\]

Define the auxiliary function:

\[
F(u) = \int_c^u f(t)\\,dt
\]

By the First Fundamental Theorem, \( F'(u) = f(u) \). The original function can then be written as:

\[
\Phi(x) = F(b(x)) - F(a(x))
\]

Applying the chain rule to each term yields:

\[
\Phi'(x) = F'(b(x))\\,b'(x) - F'(a(x))\\,a'(x) = f(b(x))\\,b'(x) - f(a(x))\\,a'(x)
\]

which is the stated formula. As an application, consider the function:

\[
\Phi(x) = \int_{x}^{x^2} \sin(t^2)\\,dt
\]

The integrand \( \sin(t^2) \) is continuous on all of \( \mathbb{R} \), and both limits of integration are differentiable functions of \( x \). The lower limit is \( a(x) = x \), with derivative \( a'(x) = 1 \). The upper limit is \( b(x) = x^2 \), with derivative \( b'(x) = 2x \). Applying the Leibniz rule:

\[
\Phi'(x) = \sin\!\left((x^2)^2\right) \cdot 2x - \sin(x^2) \cdot 1 = 2x\\,\sin(x^4) - \sin(x^2)
\]

The integrand \( \sin(t^2) \) admits no elementary antiderivative, yet the derivative of the integral is expressed in closed form through the Leibniz rule alone.

> The Leibniz rule expresses a principle of conservation: the rate of change of an accumulated quantity equals the rate at which area enters through the moving upper boundary, minus the rate at which area leaves through the moving lower boundary. Each boundary contributes the integrand evaluated at that point, weighted by the speed of the boundary itself.

## The Second Fundamental Theorem of Calculus

Let \( f \) be continuous on \( [a,b] \), and suppose \( F \) is any antiderivative of \( f \), meaning:

\[
F'(x) = f(x)
\]
\[
\int_a^b f(x)\\,dx = F(b) - F(a)
\]

This second statement converts the evaluation of a definite integral into the computation of a difference of antiderivative values. To see the structural connection with the first part, define:

\[
G(x) = \int_a^x f(t)\\,dt
\]

From the First Fundamental Theorem, \( G'(x) = f(x) \). Since both \( F \) and \( G \) have the same derivative, their difference is constant:

\[
F(x) = G(x) + c
\]

Evaluating at \( x = a \) gives:

\[
F(a) = G(a) + c
\]

Because \( G(a) = 0 \), we obtain \( c = F(a) \), and therefore:

\[
G(x) = F(x) - F(a)
\]

Setting \( x = b \) yields:

\[
\int_a^b f(x)\\,dx = G(b) = F(b) - F(a)
\]

Thus the definite integral measures the net change of any primitive over the interval. The Second Fundamental Theorem has a geometric side worth pausing on. Given a continuous function \( f \) on \( [a, b] \) and any antiderivative \( F \), the definite integral measures the net signed area between the graph of \( f \) and the horizontal axis. The theorem tells us that this area equals \( F(b) - F(a) \), nothing more than the net change in \( F \) across the interval.

The construction does not require reconstructing the area piece by piece. The antiderivative \( F \) already carries that information inside it, accumulated continuously. Evaluating it at the two endpoints and taking the difference is enough. The entire geometry of the curve between \( a \) and \( b \) collapses into a single arithmetic operation.

## Example 1

Consider the following integral:

\[
\int_0^1 3x^2\\,dx
\]

An antiderivative of \( 3x^2 \) is \( F(x) = x^3 \). By the Second Fundamental Theorem we have:

\[
\int_0^1 3x^2\\,dx = F(1) - F(0) = 1^3 - 0^3 = 1
\]

The area under the curve \( 3x^2 \) over the interval \([0, 1]\) is therefore exactly 1, obtained through the evaluation of an antiderivative at the endpoints, without any geometric argument.

As a second illustration, define:

\[
H(x) = \int_1^x \ln t\\,dt
\]

Note that \( H(1) = 0 \), since the integral over a degenerate interval is zero. Since \( \ln t \) is continuous for \( t > 0 \), the function \( H \) is defined for \( x > 0 \), and the First Fundamental Theorem implies:

\[
H'(x) = \ln x
\]

The derivative of the accumulation function recovers the integrand exactly, confirming that integration and differentiation are inverse operations in the precise sense established by the theorem.

## Example 2

Apply the First Fundamental Theorem of Calculus to find the following derivative:

\[
\frac{d}{dx} \int_1^x e^{-t^2}\\,dt
\]

+ The integrand here is \( f(t) = e^{-t^2} \), a continuous function on all of \( \mathbb{R} \).
+ The lower bound of integration is the constant 1, and the upper bound is the variable \( x \).

This is precisely the setting of the First Fundamental Theorem: if \( F(x) = \int_a^x f(t)\\,dt \), then \( F'(x) = f(x) \). Applying this directly we obtain:

\[
\frac{d}{dx} \int_1^x e^{-t^2}\\,dt = e^{-x^2}
\]

The result follows immediately from the theorem, with no integration required.

> The derivative of the accumulation function recovers the integrand evaluated at \( x \). Note that \( e^{-t^2} \) has no closed-form antiderivative in terms of elementary functions, yet the First Fundamental Theorem allows us to differentiate the integral without ever computing it explicitly.

## Definition

Then \( F \) is continuous on \( [a,b] \), differentiable on \( (a,b) \), and:.

### Common mistake

A common mistake when working with Differentiation of integrals with variable limits is to skip the step "Apply FTC1 to d/dx ∫_0^x" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Fundamental Theorem of Calculus and provides the foundation for Differentiation under the integral sign.
