# Pythagorean word problems

This lesson covers Pythagorean word problems in geometry, focusing on Name the sides in the story, Choose the form of the theorem and Recognise the triangle. Work through the definitions, worked examples and practice checks below.

## Statement

The Pythagorean theorem states that in every right triangle, the square of the hypotenuse is equal to the sum of the squares of the two legs:

\[
a^2 + b^2 = c^2
\]

In this relation \(c\) denotes the hypotenuse, while \(a\) and \(b\) denote the two legs. The theorem applies exclusively to right triangles, that is, triangles containing exactly one angle of \(90^\circ\).

![Pythagorean theorem diagram](/diagrams/algebrica/pythagorean-theorem.svg)

From the identity \(a^2 + b^2 = c^2\) one can isolate each side in turn, obtaining the hypotenuse as a function of the two legs and each leg as a function of the hypotenuse and the other leg:

\[
\begin{align}
c &= \sqrt{a^2 + b^2} \\\\[6pt]
a &= \sqrt{c^2 - b^2} \\\\[6pt]
b &= \sqrt{c^2 - a^2}
\end{align}
\]

The square roots are taken with the positive sign because \(a\), \(b\) and \(c\) represent lengths.The converse of the theorem also holds. If in a triangle with sides \(a\), \(b\) and \(c\) the relation

\[
a^2 + b^2 = c^2
\]

is satisfied, then the triangle is right-angled, and the right angle is the one opposite the side \(c\).

## Applications

The Pythagorean theorem can be applied whenever a figure admits a decomposition that isolates a right triangle. This makes it possible to determine the length of sides, diagonals or other segments belonging to the original figure. A first illustration is provided by the square shown below:
Drawing the diagonal \(\overline{DB}\) partitions the square into two congruent right triangles, each having the diagonal as hypotenuse and two sides of the square as legs. The Pythagorean theorem applied to either of them gives:

\[
\begin{align}
\overline{DB}^2 &= \overline{AB}^2 + \overline{AD}^2 \\\\[6pt]
\overline{DB} &= \sqrt{\overline{AB}^2 + \overline{AD}^2}
\end{align}
\]

The same principle extends to isosceles and equilateral triangles, which can be split into two right triangles by drawing the height from the apex to the base.

Denoting by \(H\) the foot of the height drawn from \(C\) to the base \(AB\), the right triangle \(CHB\) has hypotenuse \(\overline{CB}\) and legs \(\overline{CH}\) and \(\overline{HB}\). Applying the theorem and its inverse forms yields:

\[
\begin{align}
\overline{CB} &= \sqrt{\overline{CH}^2 + \overline{HB}^2} \\\\[6pt]
\overline{CH} &= \sqrt{\overline{CB}^2 - \overline{HB}^2} \\\\[6pt]
\overline{HB} &= \sqrt{\overline{CB}^2 - \overline{CH}^2}
\end{align}
\]

> The same principle extends to any figure that can be partitioned into right triangles, such as rectangles, rhombi or portions of trapezoids.

## Pythagorean triples

A Pythagorean triple is a set of three positive integers \((a, b, c)\) satisfying the relation:

\[
a^2 + b^2 = c^2
\]

The smallest examples are the following:

\[
\begin{align}
&(3,\ 4,\ 5) \\\\[6pt]
&(5,\ 12,\ 13) \\\\[6pt]
&(7,\ 24,\ 25) \\\\[6pt]
&(8,\ 15,\ 17)
\end{align}
\]

A Pythagorean triple whose three entries are pairwise coprime is called a primitive triple. Every non-primitive triple is obtained by multiplying a primitive one by a positive integer, so that \((6, 8, 10)\) and \((9, 12, 15)\) are both non-primitive triples derived from \((3, 4, 5)\). All primitive triples are therefore Pythagorean, but the converse does not hold.

## Theorem (Pythagorean theorem)

In a right triangle with legs a and b and hypotenuse c, a² + b² = c².

## Derivation

Arrange four congruent right triangles inside a square of side a + b, leaving a tilted inner square of side c. The large square has area (a + b)² = a² + 2ab + b², and the four triangles have total area 2ab, so the inner square has area a² + b². Since it is also c², the identity follows.

## Worked example

A right triangle has legs 9 and 12. Find the hypotenuse.

**Step 1.** Square the legs: 81 and 144.

**Step 2.** Add: 225.

**Step 3.** Take the square root: 15.

**Answer.** The hypotenuse is 15.

**Check.** 9-12-15 is a 3-4-5 triangle scaled by 3, and 3² + 4² = 5² confirms the pattern.

## Definition

The Pythagorean theorem states that in every right triangle, the square of the hypotenuse is equal to the sum of the squares of the two legs:.

### Common mistake

A common mistake when working with Pythagorean word problems is to skip the step "Find the right angle in the picture" and treat the result as automatic. Work that step explicitly and check each condition before simplifying or evaluating the answer.

## Related concepts

This lesson builds on Pythagorean theorem and applies them to Pythagorean word problems.
