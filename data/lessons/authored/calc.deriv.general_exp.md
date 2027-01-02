# Derivatives of exponential functions with general base

This lesson covers Derivatives of exponential functions with general base in calc1, focusing on Natural exponential derivative, General base power rule and Worked general-base examples. Work through the definitions, worked examples and practice checks below.

### Derivative of the Exponential Function

Just as when we found the derivatives of other functions, we can find the derivatives of exponential and logarithmic functions using formulas. As we develop these formulas, we need to make certain basic assumptions. The proofs that these assumptions hold are beyond the scope of this course.

First of all, we begin with the assumption that the function $B(x) = b^{x},b > 0,$ is defined for every real number and is continuous. In previous courses, the values of exponential functions for all rational numbers were defined, beginning with the definition of $b^{n},$ where $n$ is a positive integer, as the product of $b$ multiplied by itself $n$ times. Later, we defined $b^{0} = 1,b^{\text{-}n} = \frac{1}{b^{n}},$ for a positive integer $n,$ and $b^{s\text{/}t} = (\sqrt[t]{b})^{s}$ for positive integers $s$ and $t.$ These definitions leave open the question of the value of $b^{r}$ where $r$ is an arbitrary real number. By assuming the *continuity* of $B(x) = b^{x},b > 0,$ we may interpret $b^{r}$ as $\underset{x\rightarrow r}{\text{lim}}b^{x}$ where the values of $x$ as we take the limit are rational. For example, we may view $4^{\pi}$ as the number satisfying

$$
\begin{array}{l}
{4^{3} < 4^{\pi} < 4^{4},4^{3.1} < 4^{\pi} < 4^{3.2},4^{3.14} < 4^{\pi} < 4^{3.15},} \\
{4^{3.141} < 4^{\pi} < 4^{3.142},4^{3.1415} < 4^{\pi} < 4^{3.1416}\text{,}\text{…}.}
\end{array}
$$

As we see in the following table, $4^{\pi} \approx 77.88.$

| $x$       | $4^{x}$     | $x$        | $4^{x}$     |
|-------------|---------------|--------------|---------------|
| 3       | 64            | 3.141593 | 77.8802710486 |
| 3.1     | 73.5166947198 | 3.1416   | 77.8810268071 |
| 3.14    | 77.7084726013 | 3.142    | 77.9242251944 |
| 3.141   | 77.8162741237 | 3.15     | 78.7932424541 |
| 3.1415  | 77.8702309526 | 3.2      | 84.4485062895 |
| 3.14159 | 77.8799471543 | 4        | 256           |

Table 3.6 Approximating a Value of $4^{\pi}$

We also assume that for $B(x) = b^{x},b > 0,$ the value $B'(0)$ of the derivative exists. In this section, we show that by making this one additional assumption, it is possible to prove that the function $B(x)$ is differentiable everywhere.

We make one final assumption: that there is a unique value of $b > 0$ for which $B'(0) = 1.$ We define $e$ to be this unique value, as we did in Introduction to Functions and Graphs. Figure 3.33 provides graphs of the functions $y = 2^{x},y = 3^{x},y = 2.7^{x},$ and $y = 2.8^{x}.$ A visual estimate of the slopes of the tangent lines to these functions at 0 provides evidence that the value of *e* lies somewhere between 2.7 and 2.8. The function $E(x) = e^{x}$ is called the natural exponential function. Its inverse, $L(x) = \text{log}_{e}x = \text{ln} x$ is called the natural logarithmic function.

![The graph of E(x) = e^x is between y = 2^x and y = 3^x.](/diagrams/calculus/exponential-family.svg)

*Figure 3.33 The graph of $E(x) = e^{x}$ is between $y = 2^{x}$ and $y = 3^{x}.$*

For a better estimate of $e,$ we may construct a table of estimates of $B'(0)$ for functions of the form $B(x) = b^{x}.$ Before doing this, recall that

$$
B'(0) = \underset{x\rightarrow 0}{\text{lim}}\frac{b^{x} - b^{0}}{x - 0} = \underset{x\rightarrow 0}{\text{lim}}\frac{b^{x} - 1}{x} \approx \frac{b^{x} - 1}{x}
$$

for values of $x$ very close to zero. For our estimates, we choose $x = 0.00001$ and $x = -0.00001$ to obtain the estimate

$$
\frac{b^{-0.00001} - 1}{-0.00001} < B'(0) < \frac{b^{0.00001} - 1}{0.00001}.
$$

See the following table.

| $b$ | $\frac{b^{-0.00001} - 1}{-0.00001} < B'(0) < \frac{b^{0.00001} - 1}{0.00001}$ | $b$ | $\frac{b^{-0.00001} - 1}{-0.00001} < B'(0) < \frac{b^{0.00001} - 1}{0.00001}$ |
|----|----|----|----|
| 2 | $0.693145 < B'(0) < 0.69315$ | 2.7183 | $1.000002 < B'(0) < 1.000012$ |
| 2.7 | $0.993247 < B'(0) < 0.993257$ | 2.719 | $1.000259 < B'(0) < 1.000269$ |
| 2.71 | $0.996944 < B'(0) < 0.996954$ | 2.72 | $1.000627 < B'(0) < 1.000637$ |
| 2.718 | $0.999891 < B'(0) < 0.999901$ | 2.8 | $1.029614 < B'(0) < 1.029625$ |
| 2.7182 | $0.999965 < B'(0) < 0.999975$ | 3 | $1.098606 < B'(0) < 1.098618$ |

Table 3.7 Estimating a Value of $e$

The evidence from the table suggests that $2.7182 < e < 2.7183.$

The graph of $E(x) = e^{x}$ together with the line $y = x + 1$ are shown in Figure 3.34. This line is tangent to the graph of $E(x) = e^{x}$ at $x = 0.$

![The tangent line to E(x) = e^x at x = 0 has slope 1.](/diagrams/calculus/3.34.png)

*Figure 3.34 The tangent line to $E(x) = e^{x}$ at $x = 0$ has slope 1.*

Now that we have laid out our basic assumptions, we begin our investigation by exploring the derivative of $B(x) = b^{x},b > 0.$ Recall that we have assumed that $B'(0)$ exists. By applying the limit definition to the derivative we conclude that

$$
B'(0) = \underset{h\rightarrow 0}{\text{lim}}\frac{b^{0 + h} - b^{0}}{h} = \underset{h\rightarrow 0}{\text{lim}}\frac{b^{h} - 1}{h}.
$$

(3.28)

Turning to $B'(x),$ we obtain the following.

$$
\begin{array}{clccl}
{B'(x)} & {= \underset{h\rightarrow 0}{\text{lim}}\frac{b^{x + h} - b^{x}}{h}} & & & \text{Apply the limit definition of the derivative.} \\
 & {= \underset{h\rightarrow 0}{\text{lim}}\frac{b^{x}b^{h} - b^{x}}{h}} & & & {\text{Note that}\ b^{x + h} = b^{x}b^{h}.} \\
 & {= \underset{h\rightarrow 0}{\text{lim}}\frac{b^{x}(b^{h} - 1)}{h}} & & & {\text{Factor out}\ b^{x}.} \\
 & {= b^{x}\underset{h\rightarrow 0}{\text{lim}}\frac{b^{h} - 1}{h}} & & & \text{Apply a property of limits.} \\
 & {= b^{x}B'(0)} & & & {\text{Use}\ B'(0) = \underset{h\rightarrow 0}{\text{lim}}\frac{b^{0 + h} - b^{0}}{h} = \underset{h\rightarrow 0}{\text{lim}}\frac{b^{h} - 1}{h}.}
\end{array}
$$

We see that on the basis of the assumption that $B(x) = b^{x}$ is differentiable at $0,B(x)$ is not only differentiable everywhere, but its derivative is

$$
B'(x) = b^{x}B'(0).
$$

(3.29)

For $E(x) = e^{x},E'(0) = 1.$ Thus, we have $E'(x) = e^{x}.$ (The value of $B'(0)$ for an arbitrary function of the form $B(x) = b^{x},b > 0,$ will be derived later.)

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

### Example 3.81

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

#### Extending the Power Rule

Find the derivative of $y = x^{r}$ where $r$ is an arbitrary real number.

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

The proofs that these assumptions hold are beyond the scope of this course.

### Common mistake

A common mistake when working with Derivatives of exponential functions with general base is to skip the step "Differentiate e^x to e^x" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Derivatives of e^x and ln(x) and applies them to Derivatives of exponential functions with general base.
