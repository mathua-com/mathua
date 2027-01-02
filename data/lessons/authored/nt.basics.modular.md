# Modular arithmetic

This lesson covers Modular arithmetic in number theory, focusing on Definition, Modulo of a negative integer and Congruence modulo n. Work through the definitions, worked examples and practice checks below.

## Definition

The modulo operator is one of the most frequently used operations in integer arithmetic. Given two integers, it returns the remainder left over after dividing the first by the second. This operator plays a central role in number theory, computer science, and the construction of several algebraic structures. In formal terms, fiven two integers \(a\) and \(n\) with \(n > 0\), the modulo operator is defined as follows:

\[
a \bmod n = r
\]

\(r\) is the unique integer satisfying \(0 \le r < n\) and \(a = qn + r\) for some integer \(q\). The integer \(q\) is the quotient of the division of \(a\) by \(n\), and \(r\) is the remainder. The existence and uniqueness of this decomposition is guaranteed by the division algorithm for integers. The number \(n\) is called the modulus. When \(a\) is positive, the value of \(a \bmod n\) coincides with the intuitive notion of the remainder learned in elementary arithmetic. For example, \(17 \bmod 5 = 2\), since \(17 = 3 \cdot 5 + 2\). The quotient is 3 and the remainder is 2.

> The modulo operator is sometimes written as \(a \\, \mathrm{mod} \\, n\) in textbooks and as "a % n" in many programming languages, although the behaviour for negative operands may differ between the mathematical definition and specific programming implementations.

## Modulo of a negative integer

A subtle point arises when \(a\) is negative. The mathematical definition requires the remainder to satisfy \(0 \le r < n\), so the result is always a non-negative integer strictly smaller than the modulus. Consider \(-7 \bmod 5\). Writing \(-7 = q \cdot 5 + r\) with \(0 \le r < 5\), one finds \(q = -2\) and \(r = 3\), since \(-7 = (-2) \cdot 5 + 3\). Therefore \(-7 \bmod 5 = 3\), not \(-2\) as one might naively expect.

This convention is not universal. In several programming languages the `%` operator follows the sign of the dividend, so that `-7 % 5` returns \(-2\) rather than 3. In a purely mathematical context, however, the remainder is always taken to be non-negative.

## Congruence modulo n

Closely related to the modulo operator is the notion of congruence. Two integers \(a\) and \(b\) are said to be congruent modulo \(n\) if they leave the same remainder when divided by \(n\), or equivalently if their difference is a multiple of \(n\). This relation is written as follows:

\[
a \equiv b \pmod{n}
\]

The equivalent characterisation in terms of divisibility states that \(a \equiv b \pmod{n}\) if and only if \(n \mid (a - b)\). For example, \(17 \equiv 2 \pmod 5\) because \(17 - 2 = 15\) is divisible by 5, and equivalently because both 17 and 2 leave remainder 2 when divided by 5.

It is important to distinguish the operator \(a \bmod n\), which produces a specific integer, from the congruence \(a \equiv b \pmod n\), which is a relation between two integers. The first is a function of \(a\) and \(n\); the second is a statement that can be true or false depending on the integers involved. Congruence modulo \(n\) is an equivalence relation on the integers.

+ It is reflexive, since \(a \equiv a \pmod n\) for every integer \(a\).
+ It is symmetric, since \(a \equiv b \pmod n\) implies \(b \equiv a \pmod n\).
+ It is transitive, since \(a \equiv b \pmod n\) and \(b \equiv c \pmod n\) together imply \(a \equiv c \pmod n\).

## Theorem (congruence is an equivalence relation compatible with arithmetic)

For a modulus $m\ge 1$, $a\equiv b\pmod m$ means $m\mid(a-b)$. This relation is reflexive, symmetric and transitive, and if $a\equiv b$ and $c\equiv d$ then $a+c\equiv b+d$ and $ac\equiv bd\pmod m$.

## Proof

Reflexivity: $m\mid 0$. Symmetry: $m\mid(a-b)$ implies $m\mid(b-a)$. Transitivity: $m\mid(a-b)$ and $m\mid(b-c)$ give $m\mid(a-c)$ by adding. For products, $ac-bd = a(c-d)+d(a-b)$, and both terms are multiples of $m$.

## Worked example

**Step 1.** $38\equiv 2\pmod{12}$ because $38-2=36=3\cdot 12$.

**Step 2.** Multiply: $38\cdot 7 = 266$ and $2\cdot 7 = 14$, and $266-14 = 252 = 21\cdot 12$, so $266\equiv 14\equiv 2\pmod{12}$.

**Step 3.** Reduce the second factor first: $14\equiv 2$, so $38\cdot 7\equiv 2\cdot 2 = 4\pmod{12}$; and indeed $266 = 22\cdot 12+2$, consistent with $2\cdot 7 = 14\equiv 2$.

**Answer.** $38\cdot 7\equiv 2\pmod{12}$.

**Check.** Direct division gives remainder 2 both ways.

### Common mistake

Cancelling a factor without checking coprimality with $m$: $4\cdot 3\equiv 1\cdot 3\pmod 6$ but $4\not\equiv 1\pmod 6$, because $\gcd(3,6)\neq 1$.

## Theorem (complete residue systems)

Every integer is congruent modulo $m$ to exactly one of $0,1,\dots,m-1$, so arithmetic modulo $m$ can be done on that finite set with the results reduced into range.

## Related concepts

This lesson builds on Divisibility rules and Multiply and divide with negatives and provides the foundation for Definition of a group, Congruence relations, Pisano periods and Gaussian integers.
