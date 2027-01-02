# Divide complex numbers

This lesson covers Divide complex numbers in complex numbers, focusing on Introduction, Sum and difference of complex numbers and Product of complex numbers. Work through the definitions, worked examples and practice checks below.

## Introduction

A complex number \( z \) is an expression of the form \( z = a + bi \), where \( a \) and \( b \) are real numbers and \( i \) is the imaginary unit, characterized by the defining relation \( i^2 = -1 \).

The real number \( a \) is called the real part of \( z \) and is denoted \( \operatorname{Re}(z) \). The real number \( b \) is called the imaginary part and is denoted \( \operatorname{Im}(z) \). The set of all complex numbers is defined as follows:

\[
\mathbb{C} := \\{\\, z = a + bi \mid a,\\, b \in \mathbb{R} \\,\\}
\]

Every real number \( a \in \mathbb{R} \) can be identified with the complex number \( a + 0i \), so \( \mathbb{R} \) embeds naturally into \( \mathbb{C} \) as a subfield.


The set \( \mathbb{C} \), equipped with the addition and multiplication defined in the sections below, forms a field. Before examining each operation individually, it is useful to recall the field axioms that govern the arithmetic of complex numbers.

+ Closure: for any \( z_1, z_2 \in \mathbb{C} \), the sum \( z_1 + z_2 \) and the product \( z_1 \cdot z_2 \) both belong to \( \mathbb{C} \).

+ Commutativity and associativity: addition and multiplication are commutative and associative, in strict analogy with \( \mathbb{R} \).

+ Neutral elements: the number \( 0 = 0 + 0i \) is the additive identity, and \( 1 = 1 + 0i \) is the multiplicative identity.

+ Additive inverse: for every \( z = a + bi \), the additive inverse is \( -z = -a - bi \), and one has \( z + (-z) = 0 \).

+ Multiplicative inverse: for every \( z \neq 0 \), there exists a unique \( z^{-1} \in \mathbb{C} \) such that \( z \cdot z^{-1} = 1 \). Its explicit form is derived in the section on division below.

+ Distributivity: for all \( z_1, z_2, z_3 \in \mathbb{C} \), the following identity holds:
\[
z_1 \cdot (z_2 + z_3) = z_1 \cdot z_2 + z_1 \cdot z_3
\]

Two structural properties distinguish \( \mathbb{C} \) from \( \mathbb{R} \). Unlike \( \mathbb{R} \), the field \( \mathbb{C} \) is not an ordered field. There is no total order on \( \mathbb{C} \) compatible with its field operations, and expressions such as \( z_1 < z_2 \) are therefore undefined for general complex numbers.

More remarkably, \( \mathbb{C} \) is algebraically closed. Every nonconstant polynomial with coefficients in \( \mathbb{C} \) has at least one root in \( \mathbb{C} \). This result, known as the fundamental theorem of algebra, has no analogue in \( \mathbb{R} \), where polynomials such as \( x^2 + 1 \) admit no real roots.

## Sum and difference of complex numbers

The sum and difference of two complex numbers are defined componentwise, by operating separately on the real and imaginary parts. Given \( z_1 = a + bi \) and \( z_2 = c + di \), the definitions are the following.

\[
z_1 + z_2 = (a + c) + (b + d)i
\]
\[
z_1 - z_2 = (a - c) + (b - d)i
\]


Let \( z_1 = 2 - 3i \) and \( z_2 = 3 + 5i \). To compute \( z_1 - z_2 \), we subtract the real parts and the imaginary parts separately. Subtracting \( z_2 \) is equivalent to adding the additive inverse \( -z_2 = -3 - 5i \), so the operation reduces to a componentwise subtraction.

\[
\begin{align}
z_1 - z_2 &= (2 - 3i) - (3 + 5i) \\\\[6pt]
&= (2 - 3) + (-3 - 5)i \\\\[6pt]
&= -1 - 8i
\end{align}
\]

Let \( z_1 = -4 + 2i \) and \( z_2 = 6 - 7i \). To compute \( z_1 + z_2 \), we add the real parts and the imaginary parts separately, since addition in \( \mathbb{C} \) acts componentwise by definition.

\[
\begin{align}
z_1 + z_2 &= (-4 + 2i) + (6 - 7i) \\\\[6pt]
&= (-4 + 6) + (2 - 7)i \\\\[6pt]
&= 2 - 5i
\end{align}
\]

> The sum and difference of complex numbers inherit from the field structure of \( \mathbb{C} \) all the algebraic properties that hold in \( \mathbb{R} \): commutativity, associativity, and distributivity with respect to multiplication.

- ---

From a geometric point of view, complex numbers can be interpreted as vectors in the complex plane, where the horizontal axis represents the real part and the vertical axis represents the imaginary part. Given two complex numbers \( z_1 \) and \( z_2 \), represented as vectors from the origin, their sum \( z_1 + z_2 \) corresponds to vector addition by the parallelogram rule.

+ The vector corresponding to \( z_2 \) is translated so that its tail coincides with the tip of the vector corresponding to \( z_1 \).

+ The vector drawn from the origin to the new tip represents the resulting complex number \( z_1 + z_2 \).

The two constructions together provide a complete geometric interpretation of addition and subtraction in the complex plane.

The difference \( z_1 - z_2 \) is obtained by adding \( z_1 \) to the additive inverse \( -z_2 \), whose vector is the reflection of \( z_2 \) through the origin. Geometrically, \( z_1 - z_2 \) corresponds to the vector from the tip of \( z_2 \) to the tip of \( z_1 \), when both vectors originate at the origin.

## Product of complex numbers

The product of two complex numbers is defined by applying the distributive property and the fundamental relation \( i^2 = -1 \). Given \( z_1 = a + bi \) and \( z_2 = c + di \), expanding the product yields the following.

\[
(a + bi)(c + di) = (ac - bd) + (ad + bc)i
\]

This formula need not be memorized as a rule: it is simply the result of distributing the multiplication and substituting \( i^2 = -1 \), as shown in the examples below.

An important property of multiplication in \( \mathbb{C} \) is the multiplicativity of the modulus. Recalling that the modulus of \( z = a + bi \) is defined as \( |z| = \sqrt{a^2 + b^2} \), one can verify that for any \( z_1, z_2 \in \mathbb{C} \) the following identity holds.

\[
|z_1 \cdot z_2| = |z_1| \cdot |z_2|
\]

This means that multiplication scales the moduli of the two factors. The same identity extends to division: for any \( z_1, z_2 \in \mathbb{C} \) with \( z_2 \neq 0 \), one has the following.

\[
\left|\frac{z_1}{z_2}\right| = \frac{|z_1|}{|z_2|}
\]

The geometric significance of both identities becomes fully transparent in the trigonometric representation, where multiplication adds the arguments and division subtracts them.

## Worked example

Compute $(7 - 3i) - (2 + 5i) + (-1 + i)$.

**Step 1.** Subtract componentwise: $(7 - 2) + (-3 - 5)i = 5 - 8i$.

**Step 2.** Add the third term: $(5 - 1) + (-8 + 1)i = 4 - 7i$.

**Step 3.** Nothing needs reducing, since the result is already in $a + bi$ form.

**Answer.** $4 - 7i$.

**Check.** Compute the real parts separately: $7 - 2 - 1 = 4$; imaginary parts: $-3 - 5 + 1 = -7$. Both agree.

## Derivation

Addition is defined by $(a + bi) + (c + di) = (a + c) + (b + d)i$. Since 1 and $i$ are fixed, every coefficient comparison is a computation in $\mathbb{R}$, so the operation is commutative, associative, has identity $0 + 0i$, and every $z$ has an inverse $-z$. Identifying $a + bi$ with the pair $(a, b)$ makes addition exactly vector addition in $\mathbb{R}^2$, which is the geometric reading: complex addition is translation.

### Common mistake

A common mistake when working with Divide complex numbers is to skip the step "Split dividend and divisor into a + bi" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Complex conjugate and provides the foundation for Polar form of complex numbers, The reciprocal of a complex number, Linear equations over the complex numbers and Complex geometric series.
