# Green's Functions

**Green's function:** for an invertible linear boundary value problem $Ly=f$ with homogeneous boundary conditions, the impulse response $G(x,\xi)$ satisfies $L_xG=\delta(x-\xi)$ with the same boundary conditions. It is the kernel of the inverse: $y(x)=\int G(x,\xi)f(\xi)\,d\xi$.

## Worked: the jump across the spike

Integrate $G_{xx} = \delta(x - \xi)$ from $\xi^-$ to $\xi^+$:
1. $G$ itself stays continuous: no jump in value.
2. The signed slope jump is $G_x(\xi^+)-G_x(\xi^-)=+1$, the integral of the unit impulse.
3. Away from $\xi$, $G_{xx} = 0$, so $G$ is two straight segments joined at that kink.

The operator fixes the sign. For $-G_{xx}=\delta(x-\xi)$ the slope jump is $-1$, not $+1$. Both jumps have magnitude one.

## Worked: piecewise G on the unit interval

For $-y'' = f$ with $y(0) = y(1) = 0$:
1. Straight segments vanishing at the ends give $G(x, \xi) = x(1-\xi)$ for $x \le \xi$ and $\xi(1-x)$ for $x \ge \xi$.
2. The right slope minus the left slope is $-\xi - (1-\xi) = -1$, as required by $-G_{xx}=\delta(x-\xi)$.
3. Test with $f = -1$: $y(x) = -\int_0^1 G(x,\xi)\,d\xi = x(x-1)/2$. Then $-y'' = -1$ and $y(0) = y(1) = 0$.

So $G$ spreads each point load $f(\xi)$ into the tent shape the boundaries allow.

## Symmetry and spectra

Self-adjoint $L$ gives reciprocity $G(x, \xi) = G(\xi, x)$, and eigenfunctions expand it as $G = \sum \phi_n(x)\phi_n(\xi)/\lambda_n$, the inverse operator written one mode at a time.

## Theorem (Green's function for the Dirichlet problem)

For $-y''=f$ on $(0,1)$ with $y(0)=y(1)=0$, the Green function is
$$G(x,s)=\begin{cases}s(1-x),&s\le x,\\ x(1-s),&x\le s,\end{cases}$$
and the solution is $y(x)=\int_0^1G(x,s)f(s)\,ds$.

## Proof

For fixed $s$, $G$ is continuous at $x=s$ (both branches give $s(1-s)$), piecewise linear and vanishes at both ends. Its slope is $1-s$ for $x<s$ and $-s$ for $x>s$, so the slope jumps by $-1$ at $x=s$. Hence $-\partial_x^2G=\delta_s$ distributionally, and integrating against $f$ gives a function with $-y''=f$ and zero boundary values.

## Worked example

Take $f\equiv1$.

**Step 1.** $y(x)=\int_0^x s(1-x)\,ds+\int_x^1x(1-s)\,ds$.

**Step 2.** The first integral is $(1-x)x^2/2$ and the second is $x(1-x)^2/2$.

**Step 3.** Sum: $\frac{x(1-x)}{2}\bigl(x+1-x\bigr)=\frac{x(1-x)}{2}$.

**Answer.** $y=x(1-x)/2$, the expected parabola.

**Check.** $y''=-1$ and $y(0)=y(1)=0$.

### Common mistake

Using the same branch on both sides of $x=s$, which destroys the slope jump and the delta function.

## Related concepts

This lesson builds on Fourier transforms and ODEs and provides the foundation for Volterra integral equations, Energy methods for parabolic equations, The heat kernel and Green's identities for the Laplacian.
