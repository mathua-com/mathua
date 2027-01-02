# Matrix multiplication

This lesson covers Matrix multiplication in linear algebra, focusing on Introduction, Vectors and the zero matrix and Square matrices and special types. Work through the definitions, worked examples and practice checks below.

## Introduction


![Matrix product C = AB where entry cij equals the dot product of row i of A and column j of B.](/diagrams/linalg/matrix-multiplication-dot.svg)

A matrix is a rectangular array of real numbers arranged in rows and columns. A matrix with \( m \) rows and \( n \) columns is said to have dimensions \( m \\times n \), and is called an \( m \\times n \) matrix. For example, a \( 3 \\times 2 \) matrix has 3 rows and 2 columns. Each number appearing in a matrix is called an element. Elements are identified by two subscript indices: the first indicates the row and the second the column. Thus \( a_{2,3} \) denotes the element in the second row and third column. A matrix \( A \) of dimensions \( m \\times n \) is written as follows:

\[
A = \\begin{pmatrix}
a_{11} & a_{12} & \\cdots & a_{1n} \\\\[6pt]
a_{21} & a_{22} & \\cdots & a_{2n} \\\\[6pt]
\\vdots & \\vdots & \\ddots & \\vdots \\\\[6pt]
a_{m1} & a_{m2} & \\cdots & a_{mn}
\\end{pmatrix}
\]

This is also written in compact form as \( A = (a_{ij}) \), where \( a_{ij} \) denotes the element in the \( i \)-th row and \( j \)-th column, with \( 1 \\leq i \\leq m \) and \( 1 \\leq j \\leq n \).

> The set of all \( m \\times n \) matrices with real entries forms an abelian group under addition. When restricted to square matrices of order \( n \), the additional structure of matrix multiplication makes \( M_{n\\times n}(\\mathbb{R}) \) a ring. The subset of invertible matrices of order \( n \) forms a group under multiplication, known as the general linear group \( GL(n, \\mathbb{R}) \).

## Vectors and the zero matrix

A matrix consisting of a single row is called a row vector, and a matrix consisting of a single column is called a column vector. The following are a row vector \( A \) with 3 columns and a column vector \( B \) with 3 rows:

\[
A = \\begin{pmatrix} a\_1 & a\_2 & a_3 \\end{pmatrix}
\\qquad
B = \\begin{pmatrix} b\_1 \\\\[6pt] b\_2 \\\\[6pt] b\_3 \\end{pmatrix}
\]

A matrix in which every element is equal to zero is called the zero matrix, denoted \( O \). The zero matrix plays the role of the additive identity in matrix addition, as discussed below.

> Row and column vectors are matrices in the usual sense and obey all the same algebraic rules. They are treated as special cases here for clarity, but are studied more extensively in the context of linear combinations and vector spaces.

## Square matrices and special types

A matrix is called square when its number of rows equals its number of columns, that is, when it has dimensions \( n \\times n \). The integer \( n \) is called the order of the matrix. In a square matrix, the elements \( a_{ij} \) for which \( i = j \) form the main diagonal. The elements for which \( i + j = n+1 \) form the secondary diagonal:

\[
A = \\begin{pmatrix}
\\boldsymbol{a_{11}} & a_{12} & a_{13} \\\\[6pt]
a_{21} & \\boldsymbol{a_{22}} & a_{23} \\\\[6pt]
a_{31} & a_{32} & \\boldsymbol{a_{33}}
\\end{pmatrix}
\]

A square matrix in which all elements outside the main diagonal are zero is called a diagonal matrix. The following is an example of a \( 3 \\times 3 \) diagonal matrix:

\[
D = \\begin{pmatrix}
4 & 0 & 0 \\\\[6pt]
0 & 5 & 0 \\\\[6pt]
0 & 0 & 6
\\end{pmatrix}
\]

A square matrix is called upper triangular if all elements below the main diagonal are zero, and lower triangular if all elements above the main diagonal are zero:

\[
U = \\begin{pmatrix}
2 & -1 & 3 \\\\[6pt]
0 & 5 & 4 \\\\[6pt]
0 & 0 & 7
\\end{pmatrix}
\\qquad
L = \\begin{pmatrix}
3 & 0 & 0 \\\\[6pt]
-2 & 6 & 0 \\\\[6pt]
5 & 1 & 4
\\end{pmatrix}
\]

A square matrix \( A \) is called symmetric if it equals its own transpose, that is, if \( A = A^{\\mathrm{T}} \). This means that \( a_{ij} = a_{ji} \) for all \( i \) and \( j \): the element in row \( i \) and column \( j \) equals the element in row \( j \) and column \( i \). The following is a \( 3 \\times 3 \) symmetric matrix:

\[
S = \\begin{pmatrix}
1 & 3 & -2 \\\\[6pt]
3 & 0 & 5 \\\\[6pt]
-2 & 5 & 4
\\end{pmatrix}
\]

> Symmetric matrices arise naturally in many areas of mathematics, including quadratic forms, inner product spaces, and spectral theory. Every real symmetric matrix has real eigenvalues and an orthogonal basis of eigenvectors, a result known as the spectral theorem.

## Theorem (matrices are linear maps)

An $m\times n$ matrix $A$ defines a map $T_A:\mathbb R^n\to\mathbb R^m$ by $x\mapsto Ax$, and $T_A$ is linear; conversely every linear map between these spaces arises from a unique matrix, its columns being the images of the standard basis.

## Proof

Linearity follows from distributivity of matrix–vector multiplication: $A(x+y)=Ax+Ay$ and $A(cx)=cAx$. For the converse, let $T$ be linear and let $a_j=T(e_j)$; then for $x=\sum x_je_j$, linearity gives $T(x)=\sum x_jT(e_j)=Ax$ with $A=[a_1\,\cdots\,a_n]$. Uniqueness holds because $T(e_j)$ determines column $j$.

## Worked example

Let $A=\begin{pmatrix}2&-1\\0&3\end{pmatrix}$ and $x=(4,1)$.

**Step 1.** First coordinate: $2(4)+(-1)(1)=7$.

**Step 2.** Second coordinate: $0(4)+3(1)=3$.

**Step 3.** Linearity check with $y=(1,1)$: $Ay=(1,3)$, and $A(x+y)=A(5,2)=(8,6)=(7,3)+(1,3)$.

**Answer.** $Ax=(7,3)$.

**Check.** The columns $(2,0)$ and $(-1,3)$ give $4(2,0)+1(-1,3)=(7,3)$, the same result.

### Common mistake

Multiplying entrywise. The product of matrices is not the array of entrywise products; that object is the Hadamard product and is a different operation.

## Theorem (associativity and non-commutativity)

Matrix multiplication is associative, $(AB)C=A(BC)$, and distributive, but it is not commutative in general.

## Theorem (matrix addition is componentwise)

For $A,B$ of the same shape, $(A+B)_{ij}=a_{ij}+b_{ij}$, and this operation makes the set of $m\times n$ matrices a vector space of dimension $mn$.

## Definition

A matrix is a rectangular array of real numbers arranged in rows and columns.

## Related concepts

This lesson builds on Matrix addition and scalar multiplication and Dot product of two vectors and provides the foundation for Identity matrix and matrix inverses, Determinant of a 2x2 matrix, Linear transformations and LU decomposition.
