# Stationary states and the time-independent Schrodinger equation

Whenever a potential $V(x)$ is independent of time, the time-dependent Schrodinger equation separates cleanly into spatial and temporal factors. The resulting spatial eigenvalue ODE—the time-independent Schrodinger equation (TISE)—fixes the quantized energy levels $E_n$ and stationary eigenfunctions $\psi_n(x)$ of atoms, molecules and quantum wells. Although the full wavefunction $\psi_n(x)e^{-iE_n t/\hbar}$ rotates in complex phase, every observable probability density and expectation value stays strictly frozen in time, explaining why ground-state atomic electrons remain stable.

## Separation of variables and stationary states


![Stationary energy eigenstates for n = 1, 2 and 3 inside an infinite potential well.](/diagrams/physics/particle-in-box-levels.svg)

Setting $\Psi(x,t) = \psi(x)\phi(t)$ splits the TDSE into $\phi(t) = e^{-iEt/\hbar}$ and $-\frac{\hbar^2}{2m}\psi''(x) + V(x)\psi(x) = E\psi(x)$. Because $|\Psi(x,t)|^2 = |\psi(x)|^2$ is static, every measurement of energy in $\Psi_n$ yields $E_n$ with zero variance ($\sigma_E = 0$).

## Curvature, turning points and nodes

Writing $\psi''(x) = [2m/\hbar^2][V(x) - E]\psi(x)$ shows that $\psi$ oscillates toward the axis with wavenumber $k(x) = \sqrt{2m(E - V)}/\hbar$ in classically allowed regions ($E > V$) and decays exponentially with $\kappa(x) = \sqrt{2m(V - E)}/\hbar$ in forbidden regions ($E < V$).

## Boundary matching and discrete energy spectra

At every finite potential step, both $\psi$ and $\psi'$ are continuous. Requiring $\psi(\pm\infty) = 0$ quantizes bound energies ($E < V(\pm\infty)$) into discrete levels ordered by interior node count: the $n$-th bound state has $n - 1$ nodes.

## Definition

For mass $m > 0$ ($\mathrm{kg}$) and static potential $V(x)$ ($\mathrm{J}$ or $\mathrm{eV}$), the 1D TISE is
$$-\frac{\hbar^2}{2m}\frac{\mathrm{d}^2\psi}{\mathrm{d}x^2} + V(x)\psi(x) = E\psi(x)$$
with real energy eigenvalue $E$ ($\mathrm{J}$ or $\mathrm{eV}$) and spatial eigenfunction $\psi(x)$ ($\mathrm{m^{-1/2}}$). Local wavenumber and decay constant ($\mathrm{m^{-1}}$) are
$$k(x) = \frac{\sqrt{2m(E - V(x))}}{\hbar} \quad (E > V), \qquad \kappa(x) = \frac{\sqrt{2m(V(x) - E)}}{\hbar} \quad (E < V).$$

## Derivation

Insert $\Psi(x,t) = \psi(x)\phi(t)$ into the TDSE and divide by $\psi(x)\phi(t)$:
$$i\hbar\frac{\phi'(t)}{\phi(t)} = -\frac{\hbar^2}{2m}\frac{\psi''(x)}{\psi(x)} + V(x) = E.$$
The separated time ODE gives $\phi(t) = e^{-iEt/\hbar}$ while the spatial ODE gives $-\frac{\hbar^2}{2m}\psi'' + V\psi = E\psi$. Integrating $\psi^*\hat{H}\psi$ by parts proves $E = \frac{\hbar^2}{2m}\int|\psi'|^2\,\mathrm{d}x + \int V|\psi|^2\,\mathrm{d}x > V_{\min}$ strictly for every normalizable bound state.

## Worked example

An electron sits in constant potential $V_0 = 5.0\,\mathrm{eV}$ with $\hbar^2/(2m_e) = 0.0381\,\mathrm{eV\cdot nm^2}$. Find $k$ for $E = 8.81\,\mathrm{eV}$ and $\kappa$ for $E = 1.19\,\mathrm{eV}$.

1. Allowed ($E - V_0 = 3.81\,\mathrm{eV}$): $k = \sqrt{3.81/0.0381} = \sqrt{100} = 10.0\,\mathrm{nm^{-1}}$. Unit check: $\sqrt{\mathrm{eV}/(\mathrm{eV\cdot nm^2})} = \mathrm{nm^{-1}}$.
2. Forbidden ($V_0 - E = 3.81\,\mathrm{eV}$): $\kappa = \sqrt{3.81/0.0381} = 10.0\,\mathrm{nm^{-1}}$, giving $1/e$ penetration depth $1/\kappa = 0.10\,\mathrm{nm}$.

## Limiting cases and validity

For $V \equiv 0$, $E = \hbar^2 k^2/(2m) \ge 0$ forms a continuous scattering spectrum. Every purely attractive 1D well supports at least one bound state ($E < V(\pm\infty)$). Time-dependent potentials $V(x,t)$ admit no stationary states and require solving the full TDSE.

### Common mistake

Learners often think $E$ can equal $V_{\min}$ or imagine a stationary-state particle sits motionless at rest. Zero-point kinetic curvature always forces $E > V_{\min}$ strictly while stationary means constant $|\Psi|^2$ rather than $\langle p^2\rangle = 0$.

## Related concepts

This lesson builds on Time-dependent Schrodinger equation and Eigenvalues and eigenvectors concept. It leads directly to Expectation values and Ehrenfest's theorem, Infinite square well and quantized energies and Hilbert space and Dirac bra-ket notation.
