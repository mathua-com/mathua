# A-stability

A-stability asks that a method's stability region contain the whole left half-plane. That is exactly the requirement for a method to step through a stiff decaying mode without being forced to shrink the step.

## The test equation

The scalar equation $y'=\lambda y$ models a decaying mode when $\operatorname{Re}\lambda<0$. Combine the step size $h$ and the rate into the test parameter $z=h\lambda$.

## Stability function

For a one-step method, $y_{n+1}=R(z)y_n$. The numerical solution stays bounded when $|R(z)|\le1$. A multistep method uses more than one past value. Check all roots of its test equation recurrence: each must have modulus at most one and any root on the unit circle must be simple.

## Stability on the half-plane

The condition must hold for every complex number with negative real part. Backward Euler and the trapezoidal rule satisfy it, and no explicit Runge-Kutta method can, because a polynomial cannot stay bounded on the whole half-plane.

To check your understanding, write the scalar test problem, apply one step and state the half-plane condition.

A-stability is the dividing line between methods that can take long steps through stiff decay and methods that cannot.

## Theorem (A-stability and the Dahlquist barrier)

A one-step method is A-stable if its stability region $\{z:|R(z)|\le1\}$ contains the whole left half-plane. Implicit Euler and the trapezoidal rule are A-stable. Dahlquist's second barrier states that no A-stable linear multistep method has order above two.

## Proof

For $\operatorname{Re}z<0$, implicit Euler has $R(z)=1/(1-z)$ with $|1-z|>1$. The trapezoidal rule has $R(z)=(1+z/2)/(1-z/2)$ with $|1-z/2|^2-|1+z/2|^2=-2\operatorname{Re}z>0$. Thus both methods have $|R(z)|<1$ throughout the open left half-plane. The order barrier is a separate result, not a guarantee that every method of order two is A-stable.

## Worked example

Compare on $y'=-100y$, $h=0.1$ ($z=-10$).

**Step 1.** Implicit Euler: $R=1/(1+10)=1/11$, decaying.

**Step 2.** Trapezoidal: $R=(1-5)/(1+5)=-2/3$, also bounded but alternating in sign.

**Step 3.** Two-step Adams-Bashforth gives $y_{n+1}=y_n+(z/2)(3y_n-y_{n-1})=-14y_n+5y_{n-1}$. The characteristic equation is $\xi^2+14\xi-5=0$. The roots are $-7\pm3\sqrt{6}$, so one mode grows in magnitude.

**Answer.** Both one-step methods remain bounded. The growing mode at $z=-10$ rules out A-stability for two-step Adams-Bashforth.

**Check.** The trapezoidal value has modulus below 1, so stability holds even though the sign alternates.

### Common mistake

Reading A-stability as "the method will look right". Boundedness is all it promises; a stiff transient can still be reproduced with the wrong sign and the wrong decay rate.

## Definition

That is exactly the requirement for a method to step through a stiff decaying mode without being forced to shrink the step.

## Related concepts

This lesson builds on The stiffness ratio and provides the foundation for L-stability, The trapezoidal rule, Backward differentiation formulas and Stability regions.
