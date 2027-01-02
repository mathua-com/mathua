# Determinant of a 3x3 matrix

This lesson covers Determinant of a 3x3 matrix in linear algebra, focusing on Definition, Diagonal and triangular matrices and Laplace expansion. Work through the definitions, worked examples and practice checks below.

## Definition


![Geometric interpretation of the determinant as signed area or volume scaling.](/diagrams/linalg/det-2x2-area.svg)

To every square matrix of order \( n \) one can associate a real number called the determinant of the matrix, denoted \( \\det(A) \) or \( |A| \). The determinant is a scalar-valued function that encodes both algebraic and geometric properties of the associated linear transformation:

\[
\\det : M_n(\\mathbb{R}) \\to \\mathbb{R}
\]

It determines whether the matrix is invertible and measures the factor by which the transformation scales volumes. It appears in the explicit solution of systems of linear equations via Cramer's rule, and plays a central role in the study of eigenvalues and linear transformations.

The determinant of a matrix of order 1 is the element itself:

\[
A = \\begin{pmatrix} a_{11} \\end{pmatrix} \\implies \\det(A) = a_{11}
\]

For a square matrix of order 2, the determinant is the difference between the product of the elements on the main diagonal and the product of the elements on the secondary diagonal:

\[
A = \\begin{pmatrix} a_{11} & a_{12} \\\\[6pt] a_{21} & a_{22} \\end{pmatrix}
\\implies
\\det(A) = a_{11} \\cdot a_{22}-a_{21} \\cdot a_{12}
\]

For example:

\[
A = \\begin{pmatrix} 3 & 2 \\\\[6pt] 1 & 4 \\end{pmatrix}
\\implies
\\det(A) = 3 \\cdot 4-1 \\cdot 2 = 10
\]

## Diagonal and triangular matrices

For a diagonal matrix, that is a square matrix in which all off-diagonal elements are zero, the determinant equals the product of the elements on the main diagonal:

\[
A = \\begin{pmatrix}
a_{11} & 0 & \\cdots & 0 \\\\[6pt]
0 & a_{22} & \\cdots & 0 \\\\[6pt]
\\vdots & \\vdots & \\ddots & \\vdots \\\\[6pt]
0 & 0 & \\cdots & a_{nn}
\\end{pmatrix}
\\implies
\\det(A) = a_{11} \\cdot a_{22} \\cdot \\ldots \\cdot a_{nn}
\]

The same result holds for upper and lower triangular matrices. In both cases, the determinant is the product of the diagonal entries, since all the additional terms in the expansion vanish.

## Laplace expansion

The determinant of a square matrix of order \( n \\geq 3 \) can be computed recursively using the cofactor expansion, also known as Laplace expansion. Given a square matrix \( A = (a_{ij}) \) of order \( n \), the minor \( M_{ij} \) is the determinant of the \( (n-1) \\times (n-1) \) submatrix obtained by deleting the \( i \)-th row and \( j \)-th column of \( A \). The cofactor \( C_{ij} \) is defined as:

\[
C_{ij} = (-1)^{i+j} \\cdot M_{ij}
\]

The sign factor \( (-1)^{i+j} \) is positive when \( i+j \) is even and negative when \( i+j \) is odd. The determinant of \( A \) is then obtained by expanding along any row \( i \):

\[
\\det(A) = \\sum_{k=1}^{n} a_{ik} \\cdot C_{ik} = \\sum_{k=1}^{n} a_{ik} \\cdot (-1)^{i+k} \\cdot M_{ik}
\]

The same result is obtained by expanding along any column \( j \):

\[
\\det(A) = \\sum_{k=1}^{n} a_{kj} \\cdot C_{kj}
\]

The following example illustrates the computation for a matrix of order 3. Consider:

\[
A = \\begin{pmatrix}
2 & 0 & -1 \\\\[6pt]
3 & -2 & 0 \\\\[6pt]
1 & 4 & 1
\\end{pmatrix}
\]

Expanding along the first row, we compute the cofactor contribution of each element.


For \( a_{11} = 2 \), the minor is the determinant of the submatrix obtained by deleting row 1 and column 1:

\[
C_{11} = (-1)^{1+1} \\cdot \\det\\begin{pmatrix} -2 & 0 \\\\[6pt] 4 & 1 \\end{pmatrix} = (+1) \\cdot (-2-0) = -2
\]

The contribution is \( a_{11} \\cdot C_{11} = 2 \\cdot (-2) = -4 \).


For \( a_{12} = 0 \), the minor is:

\[
C_{12} = (-1)^{1+2} \\cdot \\det\\begin{pmatrix} 3 & 0 \\\\[6pt] 1 & 1 \\end{pmatrix} = (-1) \\cdot (3-0) = -3
\]

The contribution is \( a_{12} \\cdot C_{12} = 0 \\cdot (-3) = 0 \).


For \( a_{13} = -1 \), the minor is:

\[
C_{13} = (-1)^{1+3} \\cdot \\det\\begin{pmatrix} 3 & -2 \\\\[6pt] 1 & 4 \\end{pmatrix} = (+1) \\cdot (12+2) = 14
\]

The contribution is \( a_{13} \\cdot C_{13} = (-1) \\cdot 14 = -14 \).


Summing the three contributions we obtain:

\[
\\det(A) = -4 + 0 + (-14) = -18
\]

> The computational cost of Laplace expansion grows factorially with the order of the matrix, resulting in a time complexity of \( O(n!) \). For this reason, the method is impractical for large matrices in numerical applications, where more efficient algorithms such as LU decomposition are preferred.

## Theorem (the 2x2 determinant is signed area)

For $A=\begin{pmatrix}a&b\\c&d\end{pmatrix}$, $\det A=ad-bc$, and $|\det A|$ is the area of the parallelogram spanned by the columns; the sign records whether the pair is positively oriented.

## Proof

The unit square has area 1 and is sent to the parallelogram with columns $(a,c)$ and $(b,d)$. Decompose it into the rectangle of area $ad$ plus the strip $bc$ with opposite orientation, so the signed area is $ad-bc$. Alternatively, the determinant is the unique alternating bilinear function normalised at the identity, and $ad-bc$ has those three properties.

## Worked example

Compute $\det\begin{pmatrix}3&1\\2&4\end{pmatrix}$ and interpret it.

**Step 1.** $ad-bc=3\cdot4-1\cdot2=12-2=10$.

**Step 2.** The columns $(3,2)$ and $(1,4)$ span a parallelogram of area 10.

**Step 3.** The determinant is positive, so the pair is counterclockwise.

**Answer.** $\det A=10$, area 10.

**Check.** The cross product $3\cdot4-1\cdot2=10$ agrees, and $\det A^{\mathsf T}=3\cdot4-2\cdot1=10$.

### Common mistake

Computing $ad+bc$, or subtracting in the wrong order and reporting a negative area as negative size.

## Theorem (cofactor expansion)

For a $3\times3$ matrix, $\det A=\sum_j(-1)^{1+j}a_{1j}M_{1j}$ where $M_{1j}$ is the determinant of the matrix with row 1 and column $j$ deleted; the result does not depend on the row or column used.

## Related concepts

This lesson builds on Determinant of a 2x2 matrix and provides the foundation for Properties of determinants and Vandermonde matrices.
