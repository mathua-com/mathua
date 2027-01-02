# Dot product and angle between vectors

This lesson covers Dot product and angle between vectors in precalculus, focusing on Geometric representation, Components and coordinate representation and Vector operations. Work through the definitions, worked examples and practice checks below.

## Geometric representation

A vector is a quantity characterised by both a magnitude and a direction, in contrast to a scalar, which is described by magnitude alone. This distinction arises naturally in geometry and physics, where quantities such as displacement, velocity, and force require directional information that a single real number cannot encode.

The formal treatment developed here is algebraic and applies to vectors in the Euclidean spaces \(\mathbb{R}^2\) and \(\mathbb{R}^3\), which are sufficient for most basic applications in calculus, geometry, and mechanics. A vector in the plane or in three-dimensional space is represented as a directed line segment, that is, a segment with a specified initial point and a terminal point. The direction of the segment indicates the orientation of the vector, and its length represents the magnitude.

Two directed segments that have the same length and the same direction are considered to represent the same vector, regardless of their position in space. This equivalence is the basis for the notion of a free vector, which is entirely characterised by its direction and magnitude, independently of where it is drawn.

It is standard to denote vectors using boldface letters such as \(\mathbf{v}\), or alternatively with an arrow notation \(\vec{v}\). The zero vector, denoted \(\mathbf{0}\), has zero magnitude and no defined direction; it plays the role of the additive identity in vector arithmetic.

![Vector arrow in plane](/diagrams/algebrica/vector-arrow.svg)

## Components and coordinate representation

In a Cartesian coordinate system, every vector in \(\mathbb{R}^n\) can be expressed in terms of its components along the coordinate axes. A vector \(\mathbf{v}\) in \(\mathbb{R}^2\) is written as an ordered pair:

\[\mathbf{v} = (v_1,\\, v_2) \in \mathbb{R}^2\]

A vector in \(\mathbb{R}^3\) is written as an ordered triple.

\[ \mathbf{v} = (v_1,\\, v_2,\\, v_3) \in \mathbb{R}^3\]

The real numbers \(v_1, v_2, v_3\) are called the components of \(\mathbf{v}\) with respect to the chosen coordinate system. The standard basis vectors in \(\mathbb{R}^3\) are defined as follows.

\[
\mathbf{i} = (1,\\,0,\\,0) \qquad \mathbf{j} = (0,\\,1,\\,0) \qquad \mathbf{k} = (0,\\,0,\\,1)
\]

Every vector in \(\mathbb{R}^3\) can be expressed as a linear combination of these basis vectors.

\[
\mathbf{v} = v_1\\,\mathbf{i} + v_2\\,\mathbf{j} + v_3\\,\mathbf{k}
\]
In this expression, each scalar coefficient selects the contribution of the corresponding basis vector: \(v_1\) scales \(\mathbf{i}\) along the \(x\)-axis, \(v_2\) scales \(\mathbf{j}\) along the \(y\)-axis, and \(v_3\) scales \(\mathbf{k}\) along the \(z\)-axis. The sum of these three scaled basis vectors reconstructs \(\mathbf{v}\) exactly. For example, the vector \((3, -1, 2)\) is written as \(3\\,\mathbf{i} - \mathbf{j} + 2\\,\mathbf{k}\), meaning a displacement of three units in the \(x\)-direction, one unit in the negative \(y\)-direction, and two units in the \(z\)-direction. This representation makes explicit the decomposition of \(\mathbf{v}\) into contributions along each coordinate direction.

## Vector operations

The basic algebraic operations on vectors are addition, subtraction, and scalar multiplication. These operations are defined component-wise and admit clear geometric interpretations. Given two vectors \(\mathbf{u} = (u_1, u_2, u_3)\) and \(\mathbf{v} = (v_1, v_2, v_3)\) in \(\mathbb{R}^3\), their sum is defined as follows.

\[
\mathbf{u} + \mathbf{v} = (u_1+v_1,\\; u_2+v_2,\\; u_3+v_3)
\]

Geometrically, vector addition corresponds to placing the initial point of \(\mathbf{v}\) at the terminal point of \(\mathbf{u}\). The resulting vector connects the initial point of \(\mathbf{u}\) to the terminal point of \(\mathbf{v}\). This construction is known as the triangle rule.

An equivalent formulation, the parallelogram rule, places both vectors at a common initial point and identifies their sum with the diagonal of the parallelogram they determine.

Scalar multiplication by a real number \(\lambda \in \mathbb{R}\) scales each component uniformly.

\[
\lambda\\,\mathbf{v} = (\lambda v_1,\\; \lambda v_2,\\; \lambda v_3)
\]

When \(\lambda > 0\), the resulting vector has the same direction as \(\mathbf{v}\) and magnitude scaled by \(\lambda\). When \(\lambda < 0\), the direction is reversed. When \(\lambda = 0\), the result is the zero vector. Subtraction is defined by combining the two preceding operations: \(\mathbf{u} - \mathbf{v} = \mathbf{u} + (-1)\mathbf{v}\), which yields \((u_1-v_1,\\, u_2-v_2,\\, u_3-v_3)\).

## Theorem (a vector and its magnitude)

A vector $\mathbf v=(x,y)$ in the plane has magnitude $|\mathbf v|=\sqrt{x^2+y^2}$, and $|\mathbf v|=0$ exactly when $\mathbf v=\mathbf 0$.

## Proof

Place the tail of $\mathbf v$ at the origin. The displacement of $x$ along the first axis and $y$ along the second is the leg pair of a right triangle with hypotenuse $|\mathbf v|$, so Pythagoras gives $|\mathbf v|^2=x^2+y^2$. Since a sum of squares is a sum of non-negative terms, it vanishes only when $x=y=0$.

## Worked example

Take $\mathbf v=(3,-4)$.

**Step 1.** Square each component: $3^2=9$ and $(-4)^2=16$.

**Step 2.** Add and take the square root: $|\mathbf v|=\sqrt{9+16}=\sqrt{25}=5$.

**Answer.** $|\mathbf v|=5$.

**Check.** The triangle with legs 3 and 4 is the 3-4-5 triangle, closed exactly when the hypotenuse is 5.

### Common mistake

Adding the components, $3+(-4)=-1$, is not a length. The magnitude adds squares, not entries.

## Theorem (the dot product measures an angle)

For nonzero $\mathbf u,\mathbf v$ with angle $\theta$ between them,
$$\mathbf u\cdot\mathbf v=|\mathbf u||\mathbf v|\cos\theta .$$

## Related concepts

This lesson builds on Vector operations: addition, subtraction, scalar multiplication and Sine and cosine definitions in right triangles and provides the foundation for Decomposing a vector into orthogonal components and Work from the dot product.
