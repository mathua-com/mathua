# Multistep methods

A multistep method uses several previous solution values to advance one step. Adams-Bashforth methods are explicit and Adams-Moulton methods are implicit.

This lesson develops Multistep methods in differential equations. It brings together Apply the multistep formula, Determine the order and Check zero stability and connects the key steps through worked examples and checks. Use the definitions and conditions in each section before working the practice problems.

## Apply the multistep formula

Write $f_j=f(t_j,y_j)$. The two-step Adams-Bashforth method (AB2) uses the current slope $f_n$ and the stored slope $f_{n-1}$. Subtract the stored slope from three times the current slope. Multiply the result by $h/2$ and add it to $y_n$.

## Determine the order

With exact history and a smooth solution, the error in one AB2 step is $O(h^3)$. Over a fixed time interval the global error is $O(h^2)$ with sufficiently accurate starting values. The method has order two.

## Check zero stability

Set the right-hand side to zero and check **all** roots of the first characteristic polynomial. Each must have modulus at most one. Each root on the unit circle must be simple.

For example, $\xi(\xi-1)$ passes: its roots are $0$ and $1$. But $(\xi-1)^2$ fails: the double root at $1$ allows a solution that grows like $n$. Knowing that $1$ is a root does not settle the question.

## Theorem (Adams-Bashforth two-step and zero-stability)

The two-step Adams-Bashforth formula
$$y_{n+1}=y_n+\frac h2\bigl(3f_n-f_{n-1}\bigr)$$
has order two and is zero-stable. **Absolute stability** asks a different question: at a fixed $z=h\lambda$ on $y'=\lambda y$, do all numerical solutions stay bounded? For AB2 both roots of
$$\xi^2-(1+3z/2)\xi+z/2=0$$
must have modulus at most one and any root of modulus one must be simple. Decay to zero for every starting pair requires both moduli to be strictly less than one.

## Proof

On a uniform grid, extrapolate the slope to $t_n+s$ by $f_n+(s/h)(f_n-f_{n-1})$. Integrating from $s=0$ to $s=h$ gives the AB2 formula. The slope error is $O(h^2)$ for smooth exact data, so the local error is $O(h^3)$.

Setting $f=0$ gives $y_{n+1}=y_n$, so the first characteristic polynomial is $\rho(\xi)=\xi(\xi-1)$. It passes the root condition. The Dahlquist equivalence theorem links these checks: for a linear multistep method with convergent starting values, consistency and zero-stability together are necessary and sufficient for convergence under the usual smoothness and Lipschitz assumptions.

For the test equation, substitute $f_j=\lambda y_j$ to get
$$y_{n+1}=(1+3z/2)y_n-(z/2)y_{n-1}.$$
Trying $y_j=\xi^j$ gives the quadratic above. Each root contributes a mode; a double nonzero root also gives $n\xi^n$. This explains why both roots and their multiplicities matter.

At $z=-1$ the roots are $-1$ and $1/2$: solutions stay bounded but can alternate without decaying. At $z=7/2$ the product of the roots is $z/2=7/4$, so at least one has modulus greater than one. This step is unstable.

## Worked example

Take one AB2 step for $y'=-2y$ with $y_0=1$, $h=0.1$ and the exact starting value $y_1=e^{-0.2}$.

**Step 1.** $f_1=-2e^{-0.2}$ and $f_0=-2$.

**Step 2.** $y_2=e^{-0.2}+0.05(-6e^{-0.2}+2)=0.7e^{-0.2}+0.1$.

**Step 3.** The exact value is $e^{-0.4}\approx0.67032$, so the absolute error is about $0.00279$.

**Answer.** $y_2\approx0.67311$.

**Check.** AB2 needs two starting values. Here the exact solution supplies the second one, so the error comes from a single AB2 step.

### Common mistake

Using inaccurate starting values. For AB2 the starting error must be $O(h^2)$ or smaller to retain second-order accuracy. Even one Euler step from exact data achieves this for a smooth solution.

## Definition

Adams-Bashforth methods are explicit and Adams-Moulton methods are implicit.

## Related concepts

This lesson builds on Euler's method and provides the foundation for Backward differentiation formulas.
