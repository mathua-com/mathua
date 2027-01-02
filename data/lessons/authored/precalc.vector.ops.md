# Vector operations: addition, subtraction, scalar multiplication

This lesson covers Vector operations: addition, subtraction, scalar multiplication in precalculus, focusing on Definition, Coordinate representation and Matrix–Vector interpretation. Work through the definitions, worked examples and practice checks below.

## Definition

In linear algebra, a linear combination is the fundamental operation that relates vectors to one another within a given collection. Each vector is scaled by a real coefficient, and the scaled vectors are then summed to produce a new vector. Simple as this construction is, it generates the core concepts of the subject: span, linear independence, rank, and dimension. It also gives rise to the geometric objects that structure \( \mathbb{R}^n \), including lines, planes, and higher-dimensional subspaces. Let \( V = \mathbb{R}^n \) and consider a finite collection of vectors:

\[
v_1, v_2, \dots, v_k \in \mathbb{R}^n
\]

A linear combination of these vectors is any vector of the form:

\[
c_1 v_1 + c_2 v_2 + \dots + c_k v_k
\]

where \(c_1, c_2, \dots, c_k \in \mathbb{R} \) are real scalars. Each vector \( v_i \) is multiplied by a scalar coefficient \( c_i \), and the resulting scaled vectors are then added. The scalars determine how strongly each vector contributes to the final result. Although the definition is elementary, it captures the fundamental mechanism through which vectors interact inside \( \mathbb{R}^n \).

![Vector addition parallelogram](/diagrams/algebrica/vector-addition.svg)


A linear combination carries a concrete geometric meaning. Consider two vectors \( v, w \in \mathbb{R}^n \). By forming expressions of the type:

\[
a v + b w
\]

with \( a, b \in \mathbb{R} \), we allow each vector to be independently scaled and then combined through vector addition. Varying the coefficients \( a \) and \( b \) produces an entire collection of vectors, all obtained from the same two building blocks.

+ If the vectors \( v \) and \( w \) are not scalar multiples of one another, these combinations sweep out a plane passing through the origin. Every point of that plane can be reached by a suitable choice of the coefficients.
+ If, on the other hand, the two vectors are collinear, all linear combinations collapse onto a single line through the origin, since one vector can already be expressed in terms of the other.

> In this way, linear combinations naturally generate geometric objects such as lines and planes, and more generally subsets of \( \mathbb{R}^n \) that exhibit a linear structure. The dimension of the object obtained depends entirely on how the vectors relate to one another and on whether they contribute genuinely independent directions.

## Coordinate representation

To understand more concretely how linear combinations operate, it is helpful to express everything in coordinates. Since vectors in \( \mathbb{R}^n \) are represented as ordered \( n \)-tuples of real numbers, every operation on vectors can be described component by component. Suppose each vector \( v_i \in \mathbb{R}^n \) has components:

\[
v_i =
\begin{pmatrix}
v_{i1} \\\\
v_{i2} \\\\
\vdots \\\\
v_{in}
\end{pmatrix}
\]

When we form a linear combination of these vectors, the operation unfolds coordinatewise. Indeed, we obtain:

\[
c_1 v_1 + \dots + c_k v_k
=
\begin{pmatrix}
c_1 v_{11} + \dots + c_k v_{k1} \\\\
c_1 v_{12} + \dots + c_k v_{k2} \\\\
\vdots \\\\
c_1 v_{1n} + \dots + c_k v_{kn}
\end{pmatrix}
\]

Each entry of the resulting vector is therefore a linear combination of real numbers drawn from the corresponding entries of the original vectors. In other words, scalar multiplication and vector addition are performed independently in each coordinate. This explicit description confirms that the concept of linear combination is fully compatible with the coordinate structure of \( \mathbb{R}^n \). The global operation of combining vectors reduces to familiar arithmetic carried out entry by entry.

## Matrix–Vector interpretation

The relationship between linear combinations and matrices becomes especially clear when we look at matrix–vector multiplication more closely. Consider a matrix whose columns are the vectors \( v_1, \dots, v_k \):

\[
A =
\begin{pmatrix}
| & | & & | \\\\
v_1 & v_2 & \dots & v_k \\\\
| & | & & |
\end{pmatrix}
\]

Now take a vector of scalars:

\[
c =
\begin{pmatrix}
c_1 \\\\
c_2 \\\\
\vdots \\\\
c_k
\end{pmatrix}
\]

When we compute the product \( A c \) what happens is remarkably simple: each column of \( A \) is multiplied by the corresponding entry of \( c \), and the resulting vectors are added together. Writing this explicitly, we obtain:

\[
A c = c_1 v_1 + c_2 v_2 + \dots + c_k v_k
\]

In other words, multiplying a matrix by a vector is nothing more than forming a linear combination of its columns. The entries of the vector \( c \) play the role of coefficients that determine how strongly each column contributes to the result.

> Seen from this perspective, matrix multiplication is not just a computational rule involving rows and columns. It is a structured way of assembling vectors from simpler building blocks, and every matrix–vector product can be understood as a controlled linear combination of the columns of the matrix.

## Example

Let us now see how the concept of span works in practice. When we say that a vector belongs to the span of other vectors, we are claiming that it can be constructed as a linear combination of them. In concrete terms, this means that there must exist suitable scalar coefficients that, when applied to the given vectors and added together, reproduce the target vector. Testing whether a vector lies in a span therefore amounts to solving a linear system. We will make this idea explicit through a direct computation.

Consider the vectors in \( \mathbb{R}^3 \):

\[
v_1 =
\begin{pmatrix}
1 \\\
2 \\\
1
\end{pmatrix}
\quad
v_2 =
\begin{pmatrix}
0 \\\
1 \\\
1
\end{pmatrix}
\]

We ask whether the vector:

\[
b =
\begin{pmatrix}
3 \\\\
7 \\\\
5
\end{pmatrix}
\]

belongs to \( \operatorname{span}(v_1, v_2) \). To answer this question, we must determine whether there exist scalars \( c_1, c_2 \in \mathbb{R} \) such that:

\[
c_1 v_1 + c_2 v_2 = b
\]

Writing the linear combination explicitly, we obtain:

\[
c_1
\begin{pmatrix}
1 \\\\
2 \\\\
1
\end{pmatrix}
+
c_2
\begin{pmatrix}
0 \\\\
1 \\\\
1
\end{pmatrix}
=
\begin{pmatrix}
3 \\\\
7 \\\\
5
\end{pmatrix}
\]

Equating the components yields the system:

\[
\begin{cases}
c_1 = 3 \\\\
2c_1 + c_2 = 7 \\\\
c_1 + c_2 = 5
\end{cases}
\]

From the first equation we obtain \( c_1 = 3 \). Substituting into the second equation gives:

\[
2(3) + c_2 = 7 \quad \rightarrow \quad c_2 = 1
\]

However, checking the third equation:

\[
3 + 1 = 4 \neq 5
\]

The system is inconsistent. Therefore, no scalars \( c_1, c_2 \) produce the vector \( b \), and we conclude that \( b \notin \operatorname{span}(v_1, v_2)\).


Now consider instead:

\[
b =
\begin{pmatrix}
3 \\\\
7 \\\\
4
\end{pmatrix}
\]

Repeating the same computation, we obtain:

\[
\begin{cases}
c_1 = 3 \\\\
2c_1 + c_2 = 7 \\\\
c_1 + c_2 = 4
\end{cases}
\]

Substituting \( c_1 = 3 \) into the second equation gives \( c_2 = 1 \), and the third equation becomes:

\[
3 + 1 = 4
\]

which is satisfied. Hence:

\[
b =
3 v_1 + 1 v_2
\]

and therefore \(b \in \operatorname{span}(v_1, v_2)\)

This simple example shows concretely that belonging to a span is not an abstract property but a solvability condition: a vector lies in the span of given vectors if and only if a corresponding linear system admits a solution.

## Theorem (componentwise operations)

For $\mathbf u=(u_1,u_2)$, $\mathbf v=(v_1,v_2)$ and scalar $c$,
$$\mathbf u+\mathbf v=(u_1+v_1,\ u_2+v_2),\qquad c\mathbf u=(cu_1,\ cu_2),$$
and these operations are commutative, associative and distributive, because each component is an ordinary real number.

## Proof

Each identity is proved component by component. For example, $\mathbf u+\mathbf v=(u_1+v_1,u_2+v_2)=(v_1+u_1,v_2+u_2)=\mathbf v+\mathbf u$ since real addition commutes. The distributive law $c(\mathbf u+\mathbf v)=(c\mathbf u+c\mathbf v)$ holds because $c(u_i+v_i)=cu_i+cv_i$ in each coordinate.

## Worked example

Let $\mathbf u=(1,2)$ and $\mathbf w=(-3,5)$.

**Step 1.** Add componentwise: $\mathbf u+\mathbf w=(1-3,\ 2+5)=(-2,7)$.

**Step 2.** Scale twice and subtract: $2\mathbf u=(2,4)$, so $2\mathbf u-\mathbf w=(2,4)-(-3,5)=(2+3,\ 4-5)=(5,-1)$.

**Answer.** $\mathbf u+\mathbf w=(-2,7)$ and $2\mathbf u-\mathbf w=(5,-1)$.

**Check.** In the first result the first coordinate is negative and the second positive, which matches one leftward and seven upward.

### Common mistake

Combining the $x$ entry of one vector with the $y$ entry of the other is not addition. Only matching components combine.

## Related concepts

This lesson builds on Vectors: magnitude and direction and provides the foundation for Dot product and angle between vectors, Resultant vectors, Unit vectors and Vectors in three dimensions.
