# Parabolas as conic sections: focus and directrix

This lesson covers Parabolas as conic sections: focus and directrix in precalculus, focusing on Introduction to Conic Sections, Each coefficient carries specific geometric information about the conic. and Degenerate conic. Work through the definitions, worked examples and practice checks below.

## Introduction to Conic Sections

When a plane intersects a cone, the shape formed at the intersection, when projected onto the plane, can be a [circumference](<../circumference>), a parabola, an [ellipse](<../ellipse>), or a [hyperbola](<../hyperbola>). These curves are collectively known as conic sections, or simply conics. In more formal terms, a conic is a second-degree plane algebraic curve, defined as the set of points \( (x, y) \in \mathbb{R}^2 \) satisfying a quadratic equation in the variables \( x \) and \( y \):

\[f(x, y) = a_{11}x^2 + 2a_{12}xy + a_{22}y^2 + 2a_{13}x + 2a_{23}y + a_{33} = 0 \]

where the coefficients \( a_{ij} \in \mathbb{R} \), with \( a_{11} \) and \( a_{22} \) both nonzero to ensure the equation is genuinely quadratic.

## Each coefficient carries specific geometric information about the conic.

  * \( a_{11} \), \( a_{22} \) determine the curvature along the x-axe and y-axe, respectively. They influence the shape (ellipse, hyperbola, parabola) and orientation of the conic.
  * \( a_{12} \) controls the rotation of the conic. If \( a_{12} = 0 \), the conic is aligned with the coordinate axes.
  * \( a_{13} \), \( a_{23} \) affect the position of the conic in the plane. They act as translation terms along the x-axis and y-axis.
  * \( a_{33} 1\)determines the overall position of the curve with respect to the origin; it can be viewed as a constant term shifting the graph up/down or left/right depending on context.

## Degenerate conic

If the polynomial \( f(x, y)\ \) can be factored as a product of two linear polynomials:

\[f(x, y) = (ax + by + c)(a'x + b'y + c') = 0 \]

where \(a, b, c, a', b', c' \in \mathbb{C}\), then the conic is said to be degenerate.


##### A degenerate conic does not represent a proper curved figure such as a parabola, ellipse, or hyperbola. Instead, it corresponds to simpler geometric objects like a pair of lines, a single line, or in some cases the empty set.

## Example

Determine the equations of any lines passing through \( P(3, -6) \) and tangent to the parabola described by the equation \( y = x^2 - 4 \).


The general equation of the pencil of lines is:

\[y - y_0 = m(x - x_0)\]

By substituting the values \( x_0 = 3 \) and \( y_0 = -6 \) of the point \( P(3, -6) \), we obtain:

\[y + 6 = m(x - 3)\]


The system becomes:

\[\begin{cases} y = x^2 - 4 \\\\[0.5em] y + 6 = m(x - 3) \end{cases} \]

We obtain: \[x^2 - 4 = m(x-3) - 6 \rightarrow x^2 -mx +3m -2 = 0 \]


Let’s now determine the value of \( \Delta \) considering that \( a = 1 \), \( b = -m \), and \( c = 3m - 2 \). We have:

\[\Delta = m^2 -12m - 8\]


We apply the condition of tangency by setting \( \Delta = 0 \) and solving the second degree equation.

\[m^2 -12m - 8 = 0 \rightarrow m_1, m_2 = \frac{12 \pm \sqrt{144+32}}{2}\]

By simplifying the expression, we obtain:

\[m_1 = 6 - 2\sqrt{11}, \quad m_2 = 6 + 2\sqrt{11} \]


By substituting these values into the equation of the pencil of lines, we obtain:

\[y = \left(6 - 2\sqrt{11}\right)\left(x - 3\right) -6 \] \[y = \left(6 + 2\sqrt{11}\right)\left(x - 3\right) - 6\]

Therefore, the equations of the two tangent lines are given by:

\[\begin{align*} y &= \left(6 - 2\sqrt{11}\right)x + 6\sqrt{11} - 24 \\\\[0.5em] y &= \left(6 + 2\sqrt{11}\right)x - 6\sqrt{11} - 24 \end{align*} \]

## Theorem (the parabola as a focus-directrix locus)

A point $(x,y)$ is equidistant from the focus $(p,0)$ and the directrix $x=-p$ exactly when $y^2=4px$.

## Proof

The distance to the focus is $\sqrt{(x-p)^2+y^2}$ and the distance to the line $x=-p$ is $|x+p|$. Squaring the equality gives $(x-p)^2+y^2=(x+p)^2$, and the $x^2$ terms cancel, leaving $y^2=4px$. Every step is reversible for $x\ge -p$, which is the region the locus occupies.

## Worked example

Take $y^2=12x$, so $4p=12$ and $p=3$.

**Step 1.** Focus: $(3,0)$. Directrix: $x=-3$.

**Step 2.** Test the point $(3,6)$, which satisfies $36=12\cdot3$.

**Step 3.** Distance to the focus: $\sqrt{0^2+6^2}=6$. Distance to the directrix: $|3+3|=6$.

**Answer.** The two distances agree, as the theorem requires.

**Check.** The vertex $(0,0)$ is 3 from the focus and 3 from the directrix, and a second point $(1/3,2)$ gives $\sqrt{(1/3-3)^2+4}=\sqrt{64/9+36/9}=10/3$ against $1/3+3=10/3$.

### Common mistake

Reading $p$ as the whole coefficient: in $y^2=12x$ the focus is $(3,0)$, not $(12,0)$, because the standard form is $4p$.

## Definition

These curves are collectively known as conic sections, or simply conics.

## Related concepts

This lesson builds on Quadratic functions and parabolas and Completing the square and provides the foundation for Ellipses: standard form, vertices, and foci, Hyperbolas: standard form and foci and Classifying a general conic.
