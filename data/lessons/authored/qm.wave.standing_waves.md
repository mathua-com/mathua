# Standing waves and boundary harmonics

Confining a wave between reflecting boundaries converts a continuum of traveling modes into a discrete ladder of resonant frequencies. Plucked guitar strings, organ pipes and laser Fabry-Perot cavities all exhibit stationary nodes of permanently zero displacement and antinodes of maximal oscillation. Standing waves provide the direct classical analog of energy quantization in quantum wells, where boundary conditions on the wavefunction select discrete standing de Broglie modes.

## Interference of counter-propagating waves


![Fixed-end standing waves for n = 1 and n = 2 showing nodes and wavelength relations.](/diagrams/physics/standing-traveling-waves.svg)

Superposing two identical counter-propagating waves produces $y(x,t) = 2A\sin(kx)\cos(\omega t)$. Adjacent nodes are separated by $\lambda/2$. All points between consecutive nodes oscillate in phase with zero net time-averaged energy flux.

## Fixed-end string harmonics

A string of length $L$ clamped at $x = 0$ and $x = L$ obeys $y(0,t) = y(L,t) = 0$. This fixes $k_n = n\pi/L$ ($n = 1, 2, 3, \dots$), giving $\lambda_n = 2L/n$ and $f_n = n v/(2L) = n f_1$. Mode $n$ has $n$ half-wavelength loops and $n - 1$ interior nodes.

## Open-closed pipe resonances

An acoustic tube closed at $x = 0$ (node) and open at $x = L$ (antinode) enforces $\sin(kL) = \pm 1$. Only odd quarter-wavelengths fit: $L = (2m - 1)\lambda/4$ ($m = 1, 2, 3, \dots$), giving $f_m = (2m - 1)v/(4L)$ with all even harmonics absent.

## Definition

On $x \in [0, L]$ ($L > 0$, unit $\mathrm{m}$) with wave speed $v > 0$ ($\mathrm{m/s}$, dimension $L T^{-1}$), a normal mode is $y_n(x,t) = X_n(x)\cos(\omega_n t + \phi_n)$ solving $\partial^2 y/\partial t^2 = v^2 \partial^2 y/\partial x^2$. For clamped ends $X_n(0) = X_n(L) = 0$, $X_n(x) = A_n\sin(k_n x)$ with $k_n = n\pi/L$ ($\mathrm{rad/m}$), $\lambda_n = 2L/n$ ($\mathrm{m}$) and $f_n = nv/(2L)$ ($\mathrm{Hz}$). For closed-open ends $X_m(0) = X_m'(L) = 0$, $k_m = (2m - 1)\pi/(2L)$ and $f_m = (2m - 1)v/(4L)$.

## Derivation

Substitute $y(x,t) = X(x)T(t)$ into $\partial^2 y/\partial t^2 = v^2 \partial^2 y/\partial x^2$ and divide by $v^2 X(x)T(t)$:
$$\frac{1}{v^2}\frac{T''(t)}{T(t)} = \frac{X''(x)}{X(x)} = -k^2.$$
Bounded oscillation requires $k^2 > 0$, giving $X(x) = C\sin(kx) + D\cos(kx)$ and $\omega = vk$. Enforcing $X(0) = 0$ sets $D = 0$. Clamping $X(L) = 0$ with $C \neq 0$ forces $\sin(kL) = 0$, so $kL = n\pi$ ($n \in \mathbb{Z}^+$), hence $\lambda_n = 2L/n$ and $f_n = nv/(2L)$. For a free open end at $x = L$, $X'(L) = Ck\cos(kL) = 0$ selects $kL = (2m - 1)\pi/2$.

## Worked example

A violin string of length $L = 0.60\,\mathrm{m}$ has wave speed $v = 240\,\mathrm{m/s}$. Find $f_1$, $f_4$ and the node spacing in mode $n = 4$.

1. Fundamental: $f_1 = v/(2L) = 240/(2 \times 0.60) = 200\,\mathrm{Hz}$. Unit check: $(\mathrm{m/s})/\mathrm{m} = \mathrm{s^{-1}} = \mathrm{Hz}$.
2. Fourth harmonic: $f_4 = 4 f_1 = 800\,\mathrm{Hz}$.
3. Node spacing: $\Delta x_{\text{node}} = \lambda_4/2 = L/4 = 0.60/4 = 0.15\,\mathrm{m}$.

## Limiting cases and validity

As $L \to \infty$, adjacent mode spacing $\Delta f = v/(2L) \to 0$ merges into the continuous traveling-wave spectrum. Real pipes of radius $r$ require an acoustic end correction $\sim 0.6 r$ at open mouths, so ideal formulas hold when $r \ll L$. Finite wire stiffness adds a fourth-order bending term that shifts high overtones slightly sharp.

### Common mistake

Learners often set the fundamental wavelength of a clamped string to $L$ instead of $2L$, forgetting that one loop between adjacent nodes spans half a wavelength. Including even harmonics in a half-open pipe also violates the open-end antinode condition.

## Related concepts

This lesson builds on Traveling waves and the linear wave equation and Eigenfunction expansions. It leads directly to Infinite square well and quantized energies.
