# Higher-order partial derivatives

This lesson covers Higher-order partial derivatives in calc3, focusing on Second partials, Mixed partials and Worked higher partials. Work through the definitions, worked examples and practice checks below.

## Definition

Partial derivatives generalise the concept of the [derivative](<../derivatives>) to functions of several real variables. For a [function](<../functions/>) of a single variable, the derivative quantifies the rate of change of the function value along the sole available direction. In the context of multiple variables, it is necessary to specify the variable with respect to which the rate of change is computed, while holding all other variables constant. Formally:

  * Let \( f : A \subseteq \mathbb{R}^n \to \mathbb{R} \) denote a function defined on an open set \( A \).

  * Let \( x_0 = (x_1^0, \ldots, x_n^0) \in A \) be a fixed point.


The partial derivative of \( f \) with respect to the variable \( x_i \) at \( x_0 \) is defined as the following limit:

\[\frac{\partial f}{\partial x_i}(x_0) \;=\; \lim_{h \to 0} \frac{f(x_1^0, \ldots, x_i^0 + h, \ldots, x_n^0) - f(x_0)}{h} \]

This definition applies whenever the [limit](<../limits/>) exists and is finite. In such cases, \( f \) is said to be partially differentiable with respect to \( x_i \) at \( x_0 \).


The notation is analogous to that of the ordinary derivative:

\[f'(c) = \lim_{h \to 0} \frac{f(c+h) - f(c)}{h} \]

For the partial derivative the symbol \( \partial \) indicates that only one coordinate is varied. Common alternative notations include \( \partial_{x_i} f(x_0) \) and \( f_{x_i}(x_0) \). From a computational perspective, evaluating \( \partial f/\partial x_i \) involves differentiating \( f \) with respect to \( x_i \) using standard calculus rules, while treating all other variables as constants.


Consider the setting: \( f : A \subseteq \mathbb{R}^2 \to \mathbb{R} \), where \( A \) is open and \( (x_0, y_0) \in A \). The two partial derivatives are defined as:

\[\frac{\partial f}{\partial x}(x_0, y_0) = \lim_{h \to 0} \frac{f(x_0 + h, y_0) - f(x_0, y_0)}{h} \]

\[\frac{\partial f}{\partial y}(x_0, y_0) = \lim_{h \to 0} \frac{f(x_0, y_0 + h) - f(x_0, y_0)}{h} \]

Geometrically, \( \frac{\partial f}{\partial x}(x_0, y_0) \) represents the slope of the curve formed by intersecting the graph of \( f \) with the plane \( y = y_0 \), while \( \frac{\partial f}{\partial y}(x_0, y_0) \) corresponds to the slope of the intersection with the plane \( x = x_0 \). Along each of these curves, \( f \) becomes a function of a single real variable.

![Partial derivatives.](/diagrams/algebrica/partial-derivatives-1.png)

For example, consider the function of two variables:

\[f(x, y) = x^3 y^2 - \sin(xy) \]

Treating \( y \) and \( x \) as constants in turn yields:

\[\begin{align} \frac{\partial f}{\partial x} &= 3x^2 y^2 - y\cos(xy) \\\\[6pt] \frac{\partial f}{\partial y} &= 2x^3 y - x\cos(xy) \end{align} \]

###### The first expression results from differentiating \( f \) with respect to \( x \) while keeping \( y \) constant. The second expression is obtained by differentiating with respect to \( y \) while keeping \( x \) constant. In both cases, standard differentiation rules such as the power rule and [chain rule](<../the-derivative-of-a-composite-function/>) apply as they do in the single-variable context.

## Example 1

To illustrate the process of partial differentiation, consider a function of three variables instead of two. The inclusion of an additional variable does not introduce conceptual complexity and the procedure remains unchanged. This example clarifies how each variable is treated independently, with the remaining variables regarded as constants. For example, let us compute the partial derivatives of the following function:

\[f(x, y, z) = e^{x^2 z} \ln(1 + y^2 z) \]

Differentiation with respect to \( x \) is straightforward. Here, \( y \) and \( z \) are treated as constants, so \( \ln(1 + y^2 z) \) factors out, and the chain rule is applied to \( e^{x^2 z} \) with the inner function \( x^2 z \):

\[\frac{\partial f}{\partial x} = 2xz\, e^{x^2 z} \ln(1 + y^2 z) \]

The derivative with respect to \( y \) follows a similar structure but operates on the other factor. In this case, \( e^{x^2 z} \) serves as the constant multiplier, and the chain rule is applied to \( \ln(1 + y^2 z) \) with the inner function \( 1 + y^2 z \):

\[\frac{\partial f}{\partial y} = \frac{2yz\, e^{x^2 z}}{1 + y^2 z} \]

The derivative with respect to \( z \) is the most complex of the three cases. Since neither factor is constant in \( z \), the product rule must be applied. The exponential term \( e^{x^2 z} \) yields \( x^2 e^{x^2 z} \) as its derivative, while \( \ln(1 + y^2 z) \) yields \( \frac{y^2}{1 + y^2 z} \):

\[\frac{\partial f}{\partial z} = x^2 e^{x^2 z} \ln(1 + y^2 z) + \frac{y^2\, e^{x^2 z}}{1 + y^2 z} \]

## Higher-order partial derivatives

If the partial derivatives are differentiable functions on \( A \), they can be further differentiated with respect to any variable \( x_j \), resulting in second-order partial derivatives. For a function of two variables \( f(x, y) \), there are four possible second-order partial derivatives:

\[\frac{\partial^2 f}{\partial x^2} \qquad \frac{\partial^2 f}{\partial y^2} \qquad \frac{\partial^2 f}{\partial y \,\partial x} \qquad \frac{\partial^2 f}{\partial x \,\partial y} \]

The last two are called mixed partial derivatives. They differ in the sequence of differentiation:

  * In \( \dfrac{\partial^2 f}{\partial y \,\partial x} \), differentiation is first performed with respect to \( x \), followed by differentiation with respect to \( y \).

  * In \( \dfrac{\partial^2 f}{\partial x \,\partial y} \), the order of differentiation is reversed: differentiation is first performed with respect to \( y \), then with respect to \( x \).


Consider the function \( f(x, y) = x^3 \sin(xy) \) in order to compute all four second-order partial derivatives. Begin by determining the first-order partial derivatives:

\[\begin{align} \frac{\partial f}{\partial x} &= 3x^2 \sin(xy) + x^3 y \cos(xy) \\\\[6pt] \frac{\partial f}{\partial y} &= x^4 \cos(xy) \end{align} \]

The four second-order derivatives are obtained by differentiating each first-order derivative with respect to the relevant variable. Differentiating \( \frac{\partial f}{\partial x} \) with respect to \( x \) requires application of the product rule twice:

\[\begin{align} \frac{\partial^2 f}{\partial x^2} &= 6x \sin(xy) + 3x^2 y \cos(xy) + 3x^2 y \cos(xy) - x^3 y^2 \sin(xy) \\\\[6pt] &= 6x \sin(xy) + 6x^2 y \cos(xy) - x^3 y^2 \sin(xy) \end{align} \]

Differentiating \( \frac{\partial f}{\partial y} \) with respect to \( y \) is more straightforward due to the simpler structure:

\[\frac{\partial^2 f}{\partial y^2} = -x^5 \sin(xy) \]

For the mixed derivatives, differentiating \( \frac{\partial f}{\partial x} \) with respect to \( y \) yields:

\[\begin{align} \frac{\partial^2 f}{\partial y \,\partial x} &= 3x^2 \cdot x\cos(xy) + x^3 \cos(xy) - x^3 y \cdot x \sin(xy) \\\\[6pt] &= 4x^3 \cos(xy) - x^4 y \sin(xy) \end{align} \]

Similarly, differentiating \( \frac{\partial f}{\partial y} \) with respect to \( x \) yields:

\[\frac{\partial^2 f}{\partial x \,\partial y} = 4x^3 \cos(xy) - x^4 y \sin(xy) \]

## Schwarz’s theorem

Schwarz’s theorem addresses whether the order of differentiation affects the computation of mixed partial derivatives. A fundamental result in analysis establishes that, under appropriate regularity conditions, the order does not matter. Specifically, the Schwarz theorem states the following.

Let \( f : A \subseteq \mathbb{R}^2 \to \mathbb{R} \) be a function for which the mixed partial derivatives exist on \( A \) and are [continuous](<../continuous-functions/>) at a point \( (x_0, y_0) \in A \). Then these mixed derivatives are equal at that point: \[\frac{\partial^2 f}{\partial y \,\partial x}(x_0, y_0) \;=\; \frac{\partial^2 f}{\partial x \,\partial y}(x_0, y_0) \]


Continuity of the mixed partial derivatives is the essential hypothesis in Schwarz’s theorem. There are functions for which both mixed derivatives exist but are [discontinuous](<../discontinuities-of-real-functions/>), resulting in different values at certain points. A classical counterexample is provided below.

\[f(x,y) = \begin{cases} xy \,\dfrac{x^2 - y^2}{x^2 + y^2} & (x,y) \neq (0,0) \\\\[8pt] 0 & (x,y) = (0,0) \end{cases} \]

Both mixed partial derivatives exist at the origin and can be computed directly from their definitions. To compute \( \frac{\partial^2 f}{\partial y \,\partial x}(0,0) \), first evaluate

\[\begin{align} \frac{\partial f}{\partial x}(0,y) &= \lim_{h \to 0} \frac{f(h,y) - f(0,y)}{h} \\\\[8pt] &= \lim_{h \to 0} \frac{hy\,\dfrac{h^2 - y^2}{h^2 + y^2}}{h} \\\\[10pt] &= \lim_{h \to 0} y\,\frac{h^2 - y^2}{h^2 + y^2} \\\\[8pt] &= -y \end{align} \]

Next, differentiating with respect to \( y \) at the origin:

\[\frac{\partial^2 f}{\partial y \,\partial x}(0,0) = \frac{\partial}{\partial y}(-y)\bigg|_{y=0} = -1 \]

A similar calculation in the reverse order yields:

\[\frac{\partial f}{\partial y}(x,0) = x \qquad \frac{\partial^2 f}{\partial x \,\partial y}(0,0) = \frac{\partial}{\partial x}(x)\bigg|_{x=0} = +1 \]

Therefore, the two mixed derivatives take opposite values at the origin confirming that the conclusion of Schwarz’s theorem does not hold when the continuity hypothesis is not satisfied:

\[\frac{\partial^2 f}{\partial y \,\partial x}(0,0) = -1 \neq +1 = \frac{\partial^2 f}{\partial x \,\partial y}(0,0) \]

### Common mistake

A common mistake when working with Higher-order partial derivatives is to skip the step "Differentiate fx again for fxx" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Partial derivatives and provides the foundation for Clairaut-Schwarz theorem on mixed partials, The second-derivative test in two variables, Second-order Taylor approximation and Harmonic functions.
