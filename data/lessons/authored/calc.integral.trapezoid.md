# Trapezoidal rule for numerical integration

This lesson covers Trapezoidal rule for numerical integration in calc2, focusing on Trapezoidal rule, Quadrature principle and Trapezoid error sense. Work through the definitions, worked examples and practice checks below.

## General principle of a quadrature formula

6.Numerical integration rests on the same construction that defines the [Riemann integral](<../riemann-integrability-criteria/>): the interval of integration is partitioned into a finite number of subintervals, the integrand is replaced on each subinterval by a simpler function whose integral is known exactly, and the total area is approximated by summing the contributions of the individual pieces. The quality of the approximation is determined by two factors: the width of the subintervals and the order of accuracy of the local rule.

![The interval [a, b] has been divided into 6 subintervals of width h , whose sum provides a lower approximation of the area of the curvilinear trapezoid.](/diagrams/algebrica/numerical-integration-1.svg)

7.Consider a uniform partition of the interval $[a,b]$:

$$ a = x_0 < x_1 < \cdots < x_n = b \quad x_k = a + k h $$

8.with constant step size:

$$ h = \frac{b-a}{n} $$

9.A quadrature formula approximates the integral by a finite linear combination of values of the integrand at the nodes of the partition:

$$ F_1 = \int_a^b f(x)\\\\\,dx \approx \sum_{k=0}^{n} w_k\\\\\,f(x_k) $$

10.The coefficients $w_k$ are called weights, and their choice determines the specific method. The simplest schemes arise by interpolating the integrand on each subinterval, or on each group of consecutive subintervals, by a low-degree polynomial, and then integrating that polynomial exactly. The degree of the interpolating polynomial determines both the form of the resulting formula and its order of accuracy.

11.**Definition 1.** A quadrature rule is said to have degree of exactness $m$ if it integrates exactly every polynomial of degree at most $m$.

> 12.
>
> This notion provides a useful theoretical measure of the precision of a method, and it is the starting point for the construction of more refined formulas such as the Gauss quadrature rules.

## The trapezoidal rule

19.A more accurate approximation is obtained by replacing the integrand on each subinterval not by a constant but by an affine function, namely the segment joining the two graph points $(x_{k-1}, f(x_{k-1}))$ and $(x_k, f(x_k))$. The region underneath this segment is a trapezoid, and its area equals the average of the two ordinates multiplied by the base.

![Each subinterval generates a trapezoid: h is the base, while f(x ₖ₋ ₁) and f(x ₖ ) are the two heights used to approximate the area under the curve.](/diagrams/algebrica/numerical-integration-2.svg)

20.The local formula reads:

$$ \int_{x_{k-1}}^{x_k} f(x)\\\\\,dx \approx \frac{h}{2}\bigl[f(x_{k-1}) + f(x_k)\bigr] $$

21.Summing over all subintervals and observing that each internal node belongs to two adjacent subintervals, and therefore appears with multiplicity two in the global sum, one obtains the composite trapezoidal formula:

$$ F_3 = \int_a^b f(x)\\\\\,dx \approx \frac{h}{2}\Bigl[f(a) + f(b) + 2 \sum_{k=1}^{n-1} f(x_k)\Bigr] $$

22.**Theorem 2.** If the integrand is of class $C^2$ on $[a,b]$, the error of the composite trapezoidal formula admits the bound:

$$ \left| \int_a^b f(x)\\\\\,dx - \frac{h}{2}\Bigl[f(a) + f(b) + 2 \sum_{k=1}^{n-1} f(x_k)\Bigr] \right| \le \frac{(b-a)\\\,h^2}{12} \max_{x \in [a,b]} |f''(x)| $$

23.The decay is again of order $h^2$, and the asymptotic behaviour coincides with that of the midpoint rule. The constant appearing in the trapezoidal bound is, however, twice as large as that for the midpoint rule, so the two methods are comparable in convergence order, but the midpoint rule is slightly more accurate in the leading constant.

> 24.
>
> The trapezoidal and midpoint rules share the same degree of exactness, namely one. The reason why the trapezoidal formula carries a larger error constant lies in the fact that it samples the integrand only at the endpoints of each subinterval, where the error of polynomial interpolation tends to be larger, while the midpoint rule samples at the centre, where this error is naturally smaller. This observation already suggests that not all sampling strategies are equally efficient, an idea that lies at the heart of the Gauss quadrature rules.

## Comparison and order of convergence

30.The three formulas just discussed belong to the family of Newton-Cotes rules of low order, characterised by the use of equally spaced nodes and by the integration of a polynomial interpolant of fixed degree. The order of convergence summarises in a single number the rate at which the error decreases as the number of subdivisions grows. The following table collects the relevant information.

Rule| Degree of exactness| Global error
---|---|---
Midpoint| 1| $O(h^2)$
Trapezoidal| 1| $O(h^2)$
Simpson| 3| $O(h^4)$

31.The qualitative consequence is striking. To divide the error by a factor of one hundred it is sufficient to roughly triple the number of subdivisions when using Simpson's method, while the trapezoidal rule would require multiplying that number by ten. Since the cost of a quadrature method is dominated by the number of evaluations of the integrand, and since each evaluation can be expensive in real applications, the practical advantage of Simpson's rule is considerable.

> 32.
>
> The qualitative difference between second-order and fourth-order convergence is decisive in any setting where high precision is required from a limited budget of function evaluations. This is why Simpson's rule, and the higher-order Newton-Cotes formulas obtained by analogous constructions, occupy a privileged position among elementary quadrature methods.

## Example 1

33.We illustrate the use of the trapezoidal and Simpson rules on the integral:

$$ \int_0^1 e^{-x^2}\\\\\,dx $$

34.The integrand is the kernel of the Gauss error function and admits no antiderivative expressible in elementary form, so the integral cannot be evaluated by the [Fundamental Theorem of Calculus](<../fundamental-theorem-of-calculus/>) in any direct way. The reference value, obtained with arbitrary precision, is approximately 0.7468241328, and it provides a yardstick against which our approximations can be tested.

35.We choose $n = 4$ subintervals of equal width $h = 1/4$. The nodes of the partition and the corresponding values of the integrand are listed in the following table.

k| $x_k$| $f(x_k) = e^{-x_k^2}$
---|---|---
0| 0.00| 1.000000
1| 0.25| 0.939413
2| 0.50| 0.778801
3| 0.75| 0.569783
4| 1.00| 0.367879

36.Applying the composite trapezoidal formula $(3)$, the endpoint values contribute with weight one and the three interior values contribute with weight two. A direct substitution gives:

$$ \begin{align} T_4 &= \frac{0.25}{2} \, \Bigl[1.000000 + 0.367879 + 2(0.939413 + 0.778801 + 0.569783)\Bigr] \\\\\\\\[0pt] &= 0.125 \, (1.367879 + 4.575994) \\\\\\\\[3pt] &= 0.742984 \end{align} $$

37.The discrepancy with the reference value is approximately $3.84 \times 10^{-3}$, which is consistent with the second-order error bound that governs the trapezoidal rule.

38.Applying the composite Simpson formula $(4)$, the odd-indexed nodes $x_1$ and $x_3$ contribute with weight four and the even-indexed interior node $x_2$ contributes with weight two. A direct substitution gives:

$$\begin{align} S_4 &= \frac{0.25}{3} \, \Bigl[1.000000 + 0.367879 + 4(0.939413 + 0.569783) + 2(0.778801)\Bigr]\\\\\\\\[0pt] &= \frac{1}{12} \, (1.367879 + 6.036784 + 1.557602) \\\\\\\\[3pt] &= 0.746855 \end{align}$$

39.The discrepancy with the reference value is now approximately $3.1 \times 10^{-5}$, more than two orders of magnitude smaller than the trapezoidal error obtained with the same number of nodes. The comparison confirms, in a concrete setting, the theoretical prediction that Simpson's rule produces results of much higher quality than the trapezoidal rule at the same computational cost.

## Derivation

On one subinterval $[x_0,x_0+h]$, the trapezoid rule replaces $f$ by the linear interpolant through the endpoints. The interpolant is

$$\ell(x)=f(x_0)+\frac{f(x_0+h)-f(x_0)}{h}(x-x_0),$$

and integrating it over the subinterval gives

$$\int_{x_0}^{x_0+h}\ell(x)\,dx=\frac{h}{2}\big(f(x_0)+f(x_0+h)\big).$$

Summing over $n$ equal subintervals with $h=(b-a)/n$ gives

$$T_n=\frac{h}{2}\left(f(a)+2\sum_{i=1}^{n-1}f(x_i)+f(b)\right).$$

For Simpson's rule, interpolate $f$ by the quadratic through three equally spaced points $x_0,x_1,x_2$. Integrating the Lagrange basis gives the weights $h/3$, $4h/3$, $h/3$, so on one double panel

$$\int_{x_0}^{x_2}f\approx\frac{h}{3}\big(f_0+4f_1+f_2\big).$$

Summing over $n/2$ double panels with $n$ even produces the composite rule. The error of each rule comes from integrating the interpolation error: the linear interpolant has error $f''(\xi)(x-x_0)(x-x_0-h)/2$, whose integral is $-h^3f''/12$, and the quadratic interpolant has error $f'''(\xi)(x-x_0)(x-x_1)(x-x_2)/6$, whose integral over the panel vanishes, leaving the fourth-order term responsible for Simpson's $h^4$ accuracy.

## Definition

6.Numerical integration rests on the same construction that defines the [Riemann integral](<../riemann-integrability-criteria/>): the interval of integration is partitioned into a finite number of subintervals, the integrand is replaced on each subinterval by a simpler function whose integral is known exactly, and the total area is approximated by summing the contributions of the individual pieces.

### Common mistake

A common mistake when working with Trapezoidal rule for numerical integration is to skip the step "Weight endpoints once, interior twice" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Numerical integration and provides the foundation for Simpson's rule for numerical integration, Error bounds for numerical integration and Romberg extrapolation.
