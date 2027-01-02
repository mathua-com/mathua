# Finite square well and bound-state parity

Real confining potentials—semiconductor quantum wells, nuclear potentials and optical traps—have finite depth $V_0$ instead of infinite walls. Lowering the walls from $\infty$ to $V_0$ changes confinement in three ways: wavefunctions leak exponentially into the classically forbidden barriers ($|x| > a$), this extra spread lowers every bound energy below the infinite-well level and only finitely many bound states fit before $E$ enters the scattering continuum.

## Symmetric well parity and evanescent tails


![Bound-state quantum wavefunctions and quantized energy levels in a one-dimensional potential well.](/diagrams/physics/particle-in-box-levels.svg)

Centering the well of width $2a$ on $[-a, a]$ with $V(x) = -V_0$ inside and 0 outside preserves inversion symmetry $V(-x) = V(x)$. Nondegenerate bound states alternate between even parity ($\cos(kx)$ inside) and odd parity ($\sin(kx)$ inside), matched smoothly to $e^{-\kappa|x|}$ tails outside.

## Transcendental quantization conditions

Setting $z = ka$ and $z_0 = a\sqrt{2mV_0}/\hbar$ with $k = \sqrt{2m(E + V_0)}/\hbar$ and $\kappa = \sqrt{-2mE}/\hbar$ gives $z^2 + (\kappa a)^2 = z_0^2$. Continuity of $\psi$ and $\psi'$ at $x = a$ yields $\tan z = \sqrt{(z_0/z)^2 - 1}$ (even) and $-\cot z = \sqrt{(z_0/z)^2 - 1}$ (odd).

## Bound-state counting and threshold depths

Because $\tan z$ starts at 0 at $z = 0$ while $\sqrt{(z_0/z)^2 - 1} \to +\infty$, at least one even bound state ALWAYS exists for any $z_0 > 0$. Each time $z_0$ passes an integer multiple of $\pi/2$, another bound state enters, giving total count $N = \lceil 2z_0/\pi \rceil$ (for non-integer $2z_0/\pi$).

## Definition

For $V(x) = -V_0 < 0$ on $|x| < a$ ($a > 0$, unit $\mathrm{m}$) and 0 on $|x| > a$, bound states obey $-V_0 < E < 0$ with $z_0 = a\sqrt{2mV_0}/\hbar$ (dimensionless) and $z = ka \in (0, z_0)$ solving
$$\tan z = \frac{\sqrt{z_0^2 - z^2}}{z} \quad (\text{even}), \qquad -\cot z = \frac{\sqrt{z_0^2 - z^2}}{z} \quad (\text{odd}),$$
with $E = -V_0(1 - z^2/z_0^2)$ ($\mathrm{J}$ or $\mathrm{eV}$) and bound-state count $N = \lceil 2z_0/\pi \rceil$.

## Derivation

For an even state, set $\psi = A\cos(kx)$ ($|x| < a$) and $\psi = C e^{-\kappa|x|}$ ($|x| > a$). Matching $\psi$ and $\psi'$ at $x = a$ gives $A\cos(ka) = C e^{-\kappa a}$ and $-kA\sin(ka) = -\kappa C e^{-\kappa a}$. Dividing eliminates $A, C$ to yield $k\tan(ka) = \kappa$. Substituting $\kappa a = \sqrt{z_0^2 - z^2}$ gives $\tan z = \sqrt{(z_0/z)^2 - 1}$. Repeating with $\psi = B\sin(kx)$ yields $-\cot z = \sqrt{(z_0/z)^2 - 1}$.

## Worked example

A symmetric finite well has $z_0 = 5.0$ and $V_0 = 25.0\,\mathrm{eV}$ with ground root $z_1 = 1.306$. Find bound-state count $N$, ground energy $E_1$ and $\kappa_1 a$.

1. Count: $2z_0/\pi = 10.0/3.1416 \approx 3.183 \implies N = \lceil 3.183 \rceil = 4$ bound states (2 even and 2 odd).
2. Energy: $E_1 = -25.0(1 - 1.306^2/25.0) = -25.0 + 1.706 = -23.29\,\mathrm{eV}$. Unit check: dimensionless ratio times $\mathrm{eV}$ gives $\mathrm{eV}$.
3. Penetration: $\kappa_1 a = \sqrt{25.0 - 1.706} = \sqrt{23.294} \approx 4.83$.

## Limiting cases and validity

As $V_0 \to \infty$ ($z_0 \to \infty$), roots approach $z = m\pi/2$ ($k(2a) = m\pi$), recovering the infinite well of width $2a$ with zero barrier penetration. As $z_0 \ll 1$, $\tan z \approx z$ gives $z_1 \approx z_0$ and binding energy $|E_1| \approx \frac{1}{2}m(2aV_0)^2/\hbar^2$ (delta-well limit). In 3D spherical wells, however, $z_0 > \pi/2$ is required for even one bound state.

### Common mistake

Students often claim a shallow 1D finite well holds zero bound states or substitute $z_1 = \pi/2$ as if the walls were rigid. Every 1D attractive finite well holds at least one even bound state with $z_1 < \pi/2$.

## Related concepts

This lesson builds on Infinite square well and quantized energies. It leads directly to Step potentials, reflection and transmission, Delta-function well and barrier potentials and Double-well tunneling and level splitting.
