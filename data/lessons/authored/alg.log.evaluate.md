# Evaluate logarithms

This lesson covers Evaluate logarithms in algebra, focusing on Definition, Basic identities and Properties of logarithms. Work through the definitions, worked examples and practice checks below.

## Definition

If \(a\) and \(b\) are positive real numbers, where \(a \neq 1\), the logarithm of \(b\) to the base \(a\), denoted as \(\log_a(b)\), is defined as the real number \(c\) such that \(a^c = b\).

\[\log_a{b} = c \iff a^c = b \]

The following conditions must be satisfied:

\[a>0 \quad a \neq 1 \quad b > 0 \]

In simpler terms, the logarithm of a number refers to the exponent to which a specified base must be raised to obtain that number. Therefore, the logarithm is the inverse operation of exponentiation.

+ \(a\) is the base of the logarithm.
+ \(b\) is the argument.

> To clarify the concept, let's consider a simple example: \(\log{_2}8 = 3 \to 2^3 =8\).


The condition \( a \neq 1 \) is essential. In fact, when \( a = 1 \), the exponential expression \( a^x \) becomes \( 1^x = 1 \quad \forall \\, x \in \mathbb{R} \) In this case, the exponential function is constant and therefore not invertible. Since the logarithm is defined as the inverse operation of exponentiation, it cannot be defined when the base is equal to 1. For this reason, the base of a logarithm must satisfy \( a > 0 \) and \( a \neq 1 \).

## Basic identities

Understanding logarithms requires a review of the concept of powers, as these two mathematical ideas are closely related. The following identities arise directly from the principle that logarithms are the inverse operation of exponentiation:

\[a^0 = 1 \to \log{_a}1 = 0 \]
\[a^1 = a \to \log{_a}a = 1 \]

Since the exponential is always positive, it is not possible to determine the logarithm of a negative number. In formal terms, \(\nexists\) a number \(c \in \mathbb{R}\) such that \(a^c < 0\).

+ Logarithms with base \(e\), known as natural or Napierian logarithms, are typically denoted as \( \ln a \) without specifying the base, where \(e \approx 2.71828\) is Euler's number, the base of the natural exponential function \(e^x\).

+ Logarithms with the base of the number 10, known as common logarithms, are typically denoted as \( \text{Log} a \) without specifying the base.

> The base-10 logarithm is especially useful when dealing with very large or very small numbers. It helps reduce the scale, making the values easier to interpret and compare. That’s why it’s commonly used in scientific and technical fields, often represented on logarithmic scales.

## Properties of logarithms

Logarithms have properties that facilitate the manipulation of mathematical expressions and equations. These properties are fundamentally linked to those of exponential functions as each logarithmic identity directly results from a corresponding law of exponents.

Because the logarithm is defined as the inverse of the exponential function, the following identities are valid:

\[
a^{\log_a x} = x \qquad \forall x \in (0,+\infty)
\]

\[
\log_a(a^x) = x \qquad \forall x \in \mathbb{R}
\]


The product rule states that the logarithm of a product of two numbers is equal to the sum of their logarithms in the same base: \[\log_a(xy) = \log_ax + \log_ay \]


The quotient rule states that the logarithm of a quotient of two numbers is equal to the difference of the numerator and the denominator: \[ \log_a{\frac{x}{y}} = \log_ax-\log_ay  \] From the previous expression, if the numerator \(x\) is equal to 1, we obtain: \[ \log_a{\frac{1}{y}} = -\log_ay \] This means that the logarithm of the reciprocal of a number \(\frac{1}{y}\) is the opposite of its logarithm, and this is called the co-logarithm, indicated as: \[\text{colog}_a{y} = -log_a{y} = \log_a{\frac{1}{y}}\]


The property of the logarithm of a power states that the logarithm of a power of a number is equal to the product of the exponent and the logarithm of the base number: \[ \log{_a}x^n = n \cdot \log{_a}x \] This property directly follows from the properties of exponentials, as an expression like \( x^n \) can be understood as the result of multiplying \( x \) by itself \( n \) times.


From the previous property and the property of radicals, it follows that the logarithm of a radical is equal to the quotient between the logarithm of the radicand and the index of the root: \[\log_a\sqrt[n]{b} = \frac{1}{n}\log_ab \]

## Example 1

Let's simplify the following logarithmic expression using the properties of logarithms:

\[
\log_a \left( \frac{x^3 \cdot y}{z^2} \right)
\]

First, we apply the quotient rule, which states that the logarithm of a quotient is the difference between the logarithms of the numerator and the denominator:

\[
\log_a \left( \frac{x^3 \cdot y}{z^2} \right) = \log_a(x^3 \cdot y) - \log_a(z^2)
\]

Next, we apply the product rule, which tells us that the logarithm of a product is the sum of the logarithms of the factors:

\[
\log_a(x^3 \cdot y) = \log_a(x^3) + \log_a(y)
\]

Thus, the expression becomes:

\[
\log_a \left( \frac{x^3 \cdot y}{z^2} \right) = \log_a(x^3) + \log_a(y) - \log_a(z^2)
\]

Now, we apply the power rule, which states that the logarithm of a power is the exponent times the logarithm of the base:

\[
\log_a(x^3) = 3 \log_a(x) \quad \text{and} \quad \log_a(z^2) = 2 \log_a(z)
\]

Finally, we substitute and simplify, obtaining the expression:

\[
\log_a \left( \frac{x^3 \cdot y}{z^2} \right) = 3 \log_a(x) + \log_a(y) - 2 \log_a(z)
\]

## Example 2

Let's use a simple example to demonstrate the formula for changing the base of the logarithms. According to the definition of logarithm, the logarithm in base \(a\) of a number \(x\), denoted as \(\log_a(x)\), represents the exponent to which we must raise the base \(a\) to get the number \(x\). We can write the change of base property as:

\[\log_a(x) = \frac{\log_b(x)}{\log_b(a)}\]

Let's consider the substitution \( y = \log_a(x) \), which means, according to the definition of logarithm, \( a^y = x \). We have:

\[\log_b(a^y) = \log_b(x)\]


For the property of the power of a logarithm, we obtain:

\[y \cdot \log_b(a) = \log_b(x)\]


Now, dividing both sides by \(\log_b(a) \) we obtain:

\[y = \frac{\log_b(x)}{\log_b(a)}\]

While \( y = \log_a(x) \), we have proved that:

\[\log_a(x) = \frac{\log_b(x)}{\log_b(a)}\]

## Theorem (logarithms are inverse to exponentials)

For $b>0$, $b\neq1$, $\log_b x$ is defined for $x>0$ by $b^{\log_b x}=x$; it is the inverse of $b^x$, so $\log_b(b^x)=x$ for all real $x$.

## Proof

The exponential $b^x$ is strictly monotone with range $(0,\infty)$, hence bijective onto that range; every strictly monotone bijection has an inverse, and the inverse is by definition $\log_b$. The two identities are the defining equations of an inverse pair.

## Worked example

**Step 1.** $\log_2 8=3$ because $2^3=8$.
**Step 2.** $\log_{10}0.01=-2$ because $10^{-2}=0.01$.
**Step 3.** $\log_5 1=0$ because $5^0=1$.

**Answer.** 3, $-2$ and 0.

**Check.** $2^{3}=8$, $10^{-2}=0.01$, $5^0=1$, each confirming the definition.

### Common mistake

taking the logarithm of a negative number, which is undefined over the reals.

## Theorem (the logarithm laws)

For positive $x,y$ and base $b>0$, $b\neq1$: $\log_b(xy)=\log_bx+\log_by$, $\log_b(x/y)=\log_bx-\log_by$, and $\log_b(x^p)=p\log_bx$.

## Theorem (evaluating logarithms exactly)

Exact values come from writing the argument as a power of the base; $\log_b b=1$, $\log_b1=0$, and $\log_b(b^k)=k$.

## Related concepts

This lesson builds on What is a logarithm and provides the foundation for Properties of logarithms, Change of base, Graphs of logarithmic functions and Logarithmic scales and orders of magnitude.
