# Initial and final value theorems

The initial and final value theorems read limiting values of a time function from its Laplace transform.

This lesson develops Initial and final value theorems in differential equations. It brings together Read the initial value, Read the final value and Check the limit conditions and connects the key steps through worked examples and checks. Use the definitions and conditions in each section before working the practice problems.

## Read the initial value

For a strictly proper rational transform $F(s)$, the initial value is $f(0^+)=\lim_{s\to\infty}sF(s)$. When the denominator has degree one higher than the numerator, the limit is the ratio of leading coefficients. A gap of two or more gives zero.

## Read the final value

First cancel common factors in $sF(s)$. If all its poles lie in the open left half-plane, then $f(\infty)=\lim_{s\to0^+}sF(s)$. A simple pole of $F$ at zero is allowed because the factor $s$ cancels it.

## Check the limit conditions

Do not confuse the final value with $F(0)$. For $F(s)=2/(s+2)$ the only pole of $sF(s)$ is $-2$. The inverse is $2e^{-2t}$, which tends to zero even though $F(0)=1$.

A complete answer states the governing relation, substitutes the given values and reads the result in the language of the problem. Where a second method is available, compare the two results before moving to the next question. The three sections are one chain, and the practice sequence asks one family from each section so the learner keeps the definition, the computation and the interpretation connected.

## Theorem (initial and final value theorems)

Suppose $f$ is continuous on $[0,\infty)$ and has a strictly proper rational Laplace transform $F$. Then
$$f(0^+)=\lim_{s\to\infty}sF(s).$$
If every pole of $sF(s)$ has $\Re s<0$, then $f(\infty)=\lim_{s\to0^+}sF(s)$.

## Proof

Each partial fraction $c/(s-p)^j$ contributes $ct^{j-1}e^{pt}/(j-1)!$ to $f(t)$. At $t=0^+$ only the terms with $j=1$ contribute, each giving $c$. Multiplying the transform by $s$ and letting $s\to\infty$ gives the same sum.

Under the final-value hypothesis all terms with $p\ne0$ decay because $\Re p<0$. The only other possible term in $F$ is $c/s$, whose inverse is the constant $c$. This is exactly what remains in $sF(s)$ at $s=0$. If there is no such term the limit is zero.

## Worked example

For $F(s)=\frac{1}{s(s+2)}$ find $f(0^+)$ and $f(\infty)$.

**Step 1.** $\lim_{s\to\infty}\frac{s}{s(s+2)}=0=f(0^+)$.

**Step 2.** After cancellation $sF(s)=1/(s+2)$ has only the pole $-2$, so the final value is $\lim_{s\to0^+}1/(s+2)=\frac12$.

**Step 3.** Indeed $\mathcal L^{-1}\{F\}=\frac12(1-e^{-2t})$, whose limit is $\frac12$.

**Answer.** $f(0^+)=0$, $f(\infty)=\frac12$.

**Check.** $\frac12(1-e^{-0})=0$ and $\frac12(1-0)=\frac12$.

### Common mistake

Applying the final value theorem when $sF(s)$ still has a pole on the imaginary axis. For $F=\frac{s}{s^2+1}$ the formula would give 0, but $f=\cos t$ has no limit.

## Definition

The initial value is the limit of s times the transform as s tends to infinity.

## Related concepts

This lesson builds on Laplace transforms and applies them to Initial and final value theorems.
