# Directional derivatives

This lesson covers Directional derivatives in calc3, focusing on Directional derivative formula, Unit directions and Worked directional examples. Work through the definitions, worked examples and practice checks below.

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

## Gradient

If \( f : A \subseteq \mathbb{R}^n \to \mathbb{R} \) is partially differentiable with respect to each variable at a point \( x_0 \in A \), the collection of all partial derivatives forms a [vector](<../vectors/>) known as the gradient of \( f \) at \( x_0 \). This gradient is denoted by \( \nabla f(x_0) \) or \( \operatorname{grad} f(x_0) \):

\[\nabla f(x_0) \;=\; \left( \frac{\partial f}{\partial x_1}(x_0),\; \frac{\partial f}{\partial x_2}(x_0),\; \ldots,\; \frac{\partial f}{\partial x_n}(x_0) \right) \in \mathbb{R}^n \]

The gradient is fundamental in multivariable analysis providing the optimal linear approximation to the variation of \( f \) near \( x_0 \), and its direction indicates the direction of steepest ascent. The precise meaning of this linear approximation is clarified in the definition of differentiability below.

###### This geometric property is also the foundation of gradient descent, the iterative optimization algorithm widely used in machine learning to minimize loss functions by moving in the direction opposite to the gradient.

## Directional derivatives

The partial derivative with respect to \( x_i \) represents a specific instance of the broader concept of the directional derivative, taken in the direction of the \( i \)-th canonical basis vector \( e_i \). For any unit vector \( v \in \mathbb{R}^n \) with \( |v| = 1 \), the directional derivative of \( f \) at \( x_0 \) in the direction of \( v \) is defined as follows:

\[D_{v} f(x_0) \;=\; \lim_{t \to 0} \frac{f(x_0 + tv) - f(x_0)}{t} \]

When \( f \) is differentiable at \( x_0 \), the following formula holds:

\[D_{v} f(x_0) \;=\; \nabla f(x_0) \cdot v \;=\; \sum_{i=1}^n \frac{\partial f}{\partial x_i}(x_0)\, v_i \]

The dot represents the Euclidean inner product on \( \mathbb{R}^n \). Selecting \( v = e_i \) yields \( \frac{\partial f}{\partial x_i}(x_0) \), which aligns with the original definition of the partial derivative. This formula is valid only when \( f \) is differentiable at \( x_0 \), rather than when only the partial derivatives exist.

### Common mistake

A common mistake when working with Directional derivatives is to skip the step "Dot grad f with unit vector u" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Gradient of a multivariable function and applies them to Directional derivatives.
