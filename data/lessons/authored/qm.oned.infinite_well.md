# Infinite square well and quantized energies

The infinite square well—a particle trapped between two impenetrable walls separated by width $L$—is the simplest exactly solvable bound-state model in quantum mechanics. It captures the core physics of delocalized $\pi$-electrons in conjugated molecules and carriers in semiconductor quantum wells. Imposing $\psi(0) = \psi(L) = 0$ quantizes de Broglie standing waves into discrete energy levels $E_n = n^2\pi^2\hbar^2/(2 m L^2)$, exhibiting zero-point energy, quadratic level spacing, alternating parity and complete orthonormal eigenstates.

## Quantized energies and transition spectra


![Infinite square well wavefunctions for n = 1, 2 and 3 with quantized energies E_n proportional to n squared.](/diagrams/physics/particle-in-box-levels.svg)

Inside $0 < x < L$ ($V = 0$), standing-wave quantization $k_n L = n\pi$ ($n = 1, 2, 3, \dots$) gives $E_n = n^2 E_1$ with $E_1 = \pi^2\hbar^2/(2mL^2) = h^2/(8mL^2) > 0$. Adjacent spacing grows linearly as $E_{n+1} - E_n = (2n + 1)E_1$ while a transition $n_i \to n_f$ emits photon energy $\Delta E = (n_i^2 - n_f^2)E_1$.

## Normalized eigenfunctions, nodes and parity

Normalized eigenstates on $[0, L]$ are $\psi_n(x) = \sqrt{2/L}\sin(n\pi x/L)$. State $\psi_n$ has $n - 1$ interior nodes at $x = jL/n$ ($j = 1, \dots, n - 1$) and $n$ antinodes; about the midpoint $L/2$, odd $n$ has even parity and even $n$ has odd parity.

## Expectation values and interval probabilities

By symmetry, every eigenstate satisfies $\langle x\rangle = L/2$ and $\langle p\rangle = 0$, with $\langle p^2\rangle = (n\pi\hbar/L)^2$ and $\langle x^2\rangle = L^2[\frac{1}{3} - \frac{1}{2n^2\pi^2}]$. Integrating $(2/L)\sin^2(n\pi x/L)$ yields exact interval probabilities such as $P(0 \le x \le L/2) = 1/2$ for all $n$.

## Definition

Define $V(x) = 0$ for $0 < x < L$ ($L > 0$, unit $\mathrm{m}$) and $V(x) = +\infty$ otherwise. For mass $m > 0$ ($\mathrm{kg}$) and Dirichlet ends $\psi(0) = \psi(L) = 0$, eigenvalues ($n \in \mathbb{Z}^+$, $\mathrm{J}$ or $\mathrm{eV}$) and eigenfunctions ($\mathrm{m^{-1/2}}$) are
$$E_n = \frac{n^2 \pi^2 \hbar^2}{2 m L^2} = n^2 E_1, \qquad \psi_n(x) = \sqrt{\frac{2}{L}}\sin\!\left(\frac{n\pi x}{L}\right) \quad (0 \le x \le L).$$

## Derivation

Inside $(0, L)$, $\psi'' + k^2\psi = 0$ ($k = \sqrt{2mE}/\hbar > 0$) has general solution $\psi(x) = A\sin(kx) + B\cos(kx)$. Continuity with $\psi = 0$ outside forces $B = 0$ at $x = 0$ and $A\sin(kL) = 0$ at $x = L$. Nontrivial solutions require $kL = n\pi$ ($n = 1, 2, \dots$), yielding $E_n = \hbar^2 k_n^2/(2m) = n^2\pi^2\hbar^2/(2mL^2)$. Normalizing $|A|^2\int_0^L\sin^2(n\pi x/L)\,\mathrm{d}x = |A|^2(L/2) = 1$ gives $A = \sqrt{2/L}$.

## Worked example

An electron in a 1D infinite well ($L = 1.00\,\mathrm{nm}$) has $E_1 = 0.376\,\mathrm{eV}$. Find $E_3$, the $3 \to 1$ photon energy and ground-state $P(0 \le x \le L/4)$.

1. Energy $E_3 = 9(0.376) = 3.384\,\mathrm{eV}$; transition $\Delta E = (9 - 1)(0.376) = 3.008\,\mathrm{eV}$. Unit check: dimensionless $n^2$ times $\mathrm{eV}$ gives $\mathrm{eV}$.
2. Ground-state interval probability:
$$P\left(0 \le x \le \frac{L}{4}\right) = \frac{2}{L}\int_0^{L/4}\sin^2\!\left(\frac{\pi x}{L}\right)\mathrm{d}x = \frac{1}{4} - \frac{1}{2\pi} \approx 0.0908.$$

## Limiting cases and validity

As $n \to \infty$ (correspondence principle), $\langle x^2\rangle = L^2(\frac{1}{3} - \frac{1}{2n^2\pi^2}) \to L^2/3$ matches a uniform classical density $1/L$ while $\Delta E/E_n \approx 2/n \to 0$. As $L \to \infty$, $E_1 \to 0$ recovers the free continuum. Real finite-barrier quantum wells leak exponentially into the walls and support only finitely many bound states.

### Common mistake

Students often index the ground state as $n = 0$ (which gives $\psi \equiv 0$) or assume uniform probability so $P(0 \le x \le L/4) = 0.25$. Because $\psi_1$ peaks at $L/2$ and vanishes at the walls, the outer quarter holds only $9.1\%$ of the probability.

## Related concepts

This lesson builds on Stationary states and the time-independent Schrodinger equation and Standing waves and boundary harmonics. It leads directly to Finite square well and bound-state parity and Quantum harmonic oscillator analytic eigenfunctions.
