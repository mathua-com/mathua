# Logarithmic differentiation

This lesson covers Logarithmic differentiation in calc1, focusing on Logarithmic differentiation strategy, Worked log-diff examples and When to use logarithmic differentiation. Work through the definitions, worked examples and practice checks below.

### Theorem 3.14

### Example 3.74

#### Solution

Using the derivative formula and the chain rule,

$$
\begin{array}{cl}
{f'(x)} & {= e^{\text{tan}{({2x})}}\frac{d}{dx}\left( {\text{tan}\left( {2x} \right)} \right)} \\
 & {= e^{\text{tan}(2x)}\text{sec}^{2}\left( {2x} \right) \cdot 2.}
\end{array}
$$

### Example 3.75

#### Solution

Use the derivative of the natural exponential function, the quotient rule, and the chain rule.

$$
\begin{array}{clccl}
y' & {= \frac{\left( {e^{x^{2}} \cdot 2} \right)x \cdot x - 1 \cdot e^{x^{2}}}{x^{2}}} & & & \text{Apply the quotient rule.} \\
 & {= \frac{e^{x^{2}}\left( {2x^{2} - 1} \right)}{x^{2}}} & & & \text{Simplify.}
\end{array}
$$

### Example 3.76

#### Solution

First find $A'(t).$ By using the chain rule, we have $A'(t) = 300e^{0.3t}.$ Thus, the ratio of the rate of change of the population to the population is given by

$$
\frac{A^{'}(t)}{A(t)} = \frac{300e^{0.3t}}{1000e^{0.3t}} = 0.3.
$$

The ratio of the rate of change of the population to the population is the constant 0.3.

### Theorem 3.15

#### Proof

If $x > 0$ and $y = \text{ln} x,$ then $e^{y} = x.$ Differentiating both sides of this equation results in the equation

$$
e^{y}\frac{dy}{dx} = 1.
$$

Solving for $\frac{dy}{dx}$ yields

$$
\frac{dy}{dx} = \frac{1}{e^{y}}.
$$

Finally, we substitute $x = e^{y}$ to obtain

$$
\frac{dy}{dx} = \frac{1}{x}.
$$

We may also derive this result by applying the inverse function theorem, as follows. Since $y = g(x) = \text{ln} x$ is the inverse of $f(x) = e^{x},$ by applying the inverse function theorem we have

$$
\frac{dy}{dx} = \frac{1}{f'\left( {g(x)} \right)} = \frac{1}{e^{\text{ln} x}} = \frac{1}{x}.
$$

Using this result and applying the chain rule to $h(x) = \text{ln}\left( {g(x)} \right)$ yields

$$
h'(x) = \frac{1}{g(x)}g'(x).
$$

□

The graph of $y = \text{ln} x$ and its derivative $\frac{dy}{dx} = \frac{1}{x}$ are shown in Figure 3.35.

![The function y = ln x is increasing on (0,+∞). Its derivative y' = 1/x is greater than zero on (0,+∞).](/diagrams/calculus/3.35.png)

*Figure 3.35 $\text{The function}\ y = \text{ln} x$ is increasing on $(0,\text{+}\infty).$ Its derivative $y' = \frac{1}{x}$ is greater than zero on $(0,\text{+}\infty).$*

### Example 3.77

#### Solution

Use Equation 3.31 directly.

$$
\begin{array}{clccl}
{f'(x)} & {= \frac{1}{x^{3} + 3x - 4} \cdot \left( {3x^{2} + 3} \right)} & & & {\text{Use}\ g(x) = x^{3} + 3x - 4\ \text{in}\ h'(x) = \frac{1}{g(x)}g'(x).} \\
 & {= \frac{3x^{2} + 3}{x^{3} + 3x - 4}} & & & \text{Rewrite.}
\end{array}
$$

### Example 3.78

#### Solution

At first glance, taking this derivative appears rather complicated. However, by using the properties of logarithms prior to finding the derivative, we can make the problem much simpler.

$$
\begin{array}{rllccl}
{f(x)} & = & {\text{ln}\left( \frac{x^{2}\text{sin} x}{2x + 1} \right) = 2\text{ln} x + \text{ln}\left( {\text{sin} x} \right) - \text{ln}\left( {2x + 1} \right)} & & & \text{Apply properties of logarithms.} \\
{f'(x)} & = & {\frac{2}{x} + \text{cot} x - \frac{2}{2x + 1}} & & & {\text{Apply sum rule and}\ h'(x) = \frac{1}{g(x)}g'(x).}
\end{array}
$$

### Theorem 3.16

#### Proof

If $y = \text{log}_{b}x,$ then $b^{y} = x.$ It follows that $\text{ln}\left( b^{y} \right) = \text{ln}\ x.$ Thus $y\ \text{ln}\ b = \text{ln}\ x.$ Solving for $y,$ we have $y = \frac{\text{ln} x}{\text{ln} b}.$ Differentiating and keeping in mind that $\text{ln} b$ is a constant, we see that

$$
\frac{dy}{dx} = \frac{1}{x\text{ln} b}.
$$

The derivative in Equation 3.32 now follows from the chain rule.

If $y = b^{x},$ then $\text{ln}\ y = x\text{ln} b.$ Using implicit differentiation, again keeping in mind that $\text{ln} b$ is constant, it follows that $\frac{1}{y}\ \frac{dy}{dx} = \text{ln} b.$ Solving for $\frac{dy}{dx}$ and substituting $y = b^{x},$ we see that

$$
\frac{dy}{dx} = y\text{ln} b = b^{x}\text{ln} b.
$$

The more general derivative (Equation 3.35) follows from the chain rule.

□

### Example 3.79

#### Solution

Use the quotient rule and Derivatives of General Exponential and Logarithmic Functions.

$$
\begin{array}{clccl}
{h'(x)} & {= \frac{3^{x}\text{ln} 3\left( {3^{x} + 2} \right) - 3^{x}\text{ln} 3\left( 3^{x} \right)}{\left( {3^{x} + 2} \right)^{2}}} & & & \text{Apply the quotient rule.} \\
 & {= \frac{2 \cdot 3^{x}\text{ln} 3}{\left( {3^{x} + 2} \right)^{2}}} & & & \text{Simplify.}
\end{array}
$$

### Example 3.80

#### Solution

To find the slope, we must evaluate $\frac{dy}{dx}$ at $x = 1.$ Using Equation 3.33, we see that

$$
\frac{dy}{dx} = \frac{3}{\left( {3x + 1} \right)\text{ln} 2}.
$$

By evaluating the derivative at $x = 1,$ we see that the tangent line has slope

$$
\frac{dy}{dx}{\left| \begin{array}{l}
 \\
{}_{x = 1}
\end{array} \right. = \frac{3}{4\text{ln} 2} = \frac{3}{\text{ln} 16}.}
$$

### Logarithmic Differentiation

At this point, we can take derivatives of functions of the form $y = \left( {g(x)} \right)^{n}$ for certain values of $n,$ as well as functions of the form $y = b^{g(x)},$ where $b > 0$ and $b \neq 1.$ Unfortunately, we still do not know the derivatives of functions such as $y = x^{x}$ or $y = x^{\pi}.$ These functions require a technique called logarithmic differentiation, which allows us to differentiate any function of the form $h(x) = g(x)^{f(x)}.$ It can also be used to convert a very complex differentiation problem into a simpler one, such as finding the derivative of $y = \frac{x\sqrt{2x + 1}}{e^{x}\text{sin}^{3}x}.$ We outline this technique in the following problem-solving strategy.

### Problem-Solving Strategy

#### Using Logarithmic Differentiation

1.  To differentiate $y = h(x)$ using logarithmic differentiation, take the natural logarithm of both sides of the equation to obtain $\text{ln}\ y = \text{ln}\left( {h(x)} \right).$
2.  Use properties of logarithms to expand $\text{ln}\left( {h(x)} \right)$ as much as possible.
3.  Differentiate both sides of the equation. On the left we will have $\frac{1}{y}\ \frac{dy}{dx}.$
4.  Multiply both sides of the equation by $y$ to solve for $\frac{dy}{dx}.$
5.  Replace $y$ by $h(x).$

### Example 3.81

#### Using Logarithmic Differentiation

Find the derivative of $y = \left( {2x^{4} + 1} \right)^{\text{tan} x}.$

#### Solution

Use logarithmic differentiation to find this derivative.

$$
\begin{array}{rllccl}
{\text{ln} y} & = & {\text{ln}\left( {2x^{4} + 1} \right)^{\text{tan} x}} & & & \text{Step 1. Take the natural logarithm of both sides.} \\
{\text{ln} y} & = & {\text{tan} x\text{ln}\left( {2x^{4} + 1} \right)} & & & \text{Step 2. Expand using properties of logarithms.} \\
{\frac{1}{y}\ \frac{dy}{dx}} & = & {\text{sec}^{2}x\text{ln}\left( {2x^{4} + 1} \right) + \frac{8x^{3}}{2x^{4} + 1} \cdot \text{tan} x} & & & \begin{array}{l}
\text{Step 3. Differentiate both sides. Use the} \\
\text{product rule on the right.}
\end{array} \\
\frac{dy}{dx} & = & {y \cdot \left( {\text{sec}^{2}x\text{ln}\left( {2x^{4} + 1} \right) + \frac{8x^{3}}{2x^{4} + 1} \cdot \text{tan} x} \right)} & & & {\text{Step 4. Multiply by}\ y\ \text{on both sides.}} \\
\frac{dy}{dx} & = & {\left( {2x^{4} + 1} \right)^{\text{tan} x}\left( {\text{sec}^{2}x\text{ln}\left( {2x^{4} + 1} \right) + \frac{8x^{3}}{2x^{4} + 1} \cdot \text{tan} x} \right)} & & & {\text{Step 5. Substitute}\ y = \left( {2x^{4} + 1} \right)^{\text{tan} x}.}
\end{array}
$$

### Example 3.82

#### Using Logarithmic Differentiation

Find the derivative of $y = \frac{x\sqrt{2x + 1}}{e^{x}\text{sin}^{3}x}.$

#### Solution

This problem really makes use of the properties of logarithms and the differentiation rules given in this chapter.

$$
\begin{array}{rllccl}
{\text{ln} y} & = & {\text{ln}\ \frac{x\sqrt{2x + 1}}{e^{x}\text{sin}^{3}x}} & & & \text{Step 1. Take the natural logarithm of both sides.} \\
{\text{ln} y} & = & {\text{ln} x + \frac{1}{2}\text{ln}\left( {2x + 1} \right) - x\text{ln} e - 3\text{ln}\text{sin} x} & & & \text{Step 2. Expand using properties of logarithms.} \\
{\frac{1}{y}\ \frac{dy}{dx}} & = & {\frac{1}{x} + \frac{1}{2x + 1} - 1 - 3\frac{\text{cos} x}{\text{sin} x}} & & & \text{Step 3. Differentiate both sides.} \\
\frac{dy}{dx} & = & {y\left( {\frac{1}{x} + \frac{1}{2x + 1} - 1 - 3\text{cot} x} \right)} & & & {\text{Step 4. Multiply by}\ y\ \text{on both sides.}} \\
\frac{dy}{dx} & = & {\frac{x\sqrt{2x + 1}}{e^{x}\text{sin}^{3}x}\left( {\frac{1}{x} + \frac{1}{2x + 1} - 1 - 3\text{cot} x} \right)} & & & {\text{Step 5. Substitute}\ y = \frac{x\sqrt{2x + 1}}{e^{x}\text{sin}^{3}x}.}
\end{array}
$$

### Example 3.83

#### Solution

The process is the same as in Example 3.82, though with fewer complications.

$$
\begin{array}{rllccl}
{\text{ln} y} & = & {\text{ln}x^{r}} & & & \text{Step 1. Take the natural logarithm of both sides.} \\
{\text{ln} y} & = & {r\text{ln} x} & & & \text{Step 2. Expand using properties of logarithms.} \\
{\frac{1}{y}\ \frac{dy}{dx}} & = & {r\frac{1}{x}} & & & \text{Step 3. Differentiate both sides.} \\
\frac{dy}{dx} & = & {y\frac{r}{x}} & & & {\text{Step 4. Multiply by}\ y\ \text{on both sides.}} \\
\frac{dy}{dx} & = & {x^{r}\frac{r}{x}} & & & {\text{Step 5. Substitute}\ y = x^{r}.} \\
\frac{dy}{dx} & = & {rx^{r - 1}} & & & \text{Simplify.}
\end{array}
$$

## Definition

First find $A'(t).$ By using the chain rule, we have $A'(t) = 300e^{0.3t}.$ Thus, the ratio of the rate of change of the population to the population is given by.

### Common mistake

A common mistake when working with Logarithmic differentiation is to skip the step "Take ln of both sides first" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Derivatives of e^x and ln(x) and Implicit differentiation and provides the foundation for Derivatives of composite power functions f(x)^g(x).
