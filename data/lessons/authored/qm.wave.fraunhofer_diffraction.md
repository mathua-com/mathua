# Single-slit and grating Fraunhofer diffraction

Whenever a wavefront passes through a finite aperture, Huygens-Fresnel secondary wavelets spread around the edges and interfere. In the Fraunhofer (far-field) limit $L \gg a^2/\lambda$ for aperture width $a$, the far-field screen amplitude is the spatial Fourier transform of the aperture transmission function. Single-slit diffraction explains why narrower apertures spread waves wider and modulates double-slit fringes, while multi-slit diffraction gratings disperse wavelengths with high chromatic resolving power for atomic spectroscopy.

## Single-slit diffraction minima and central width


![Far-field wave interference geometry from slits separated by d onto a distant screen.](/diagrams/physics/double-slit-interference.svg)

Pairing strips separated by $a/2$ across a slit of width $a$ shows complete cancellation whenever $a\sin\theta = m\lambda$ ($m = \pm 1, \pm 2, \dots$; $m = 0$ is the central peak). The central bright lobe has twice the width of secondary lobes, spanning $W = 2\lambda L/a$ at small angles.

## Single-slit Fraunhofer intensity profile

Integrating wavelets across $[-a/2, a/2]$ yields $I(\theta) = I_0(\sin\beta/\beta)^2$ with $\beta = (\pi a\sin\theta)/\lambda$. Because the first side peak near $\beta \approx 1.43\pi$ reaches only $4.7\%$ of $I_0$, most power stays inside the central peak.

## Diffraction gratings and chromatic resolving power

An $N$-slit grating of period $d$ produces sharp principal maxima at $d\sin\theta = m\lambda$ ($m \in \mathbb{Z}$) with peak intensity $N^2 I_1$. Because the adjacent zero lies at phase shift $\pi/N$, the chromatic resolving power in order $m$ is $R = \lambda/\Delta\lambda = m N$.

## Definition

For slit width $a > 0$ ($\mathrm{m}$), grating spacing $d > 0$ ($\mathrm{m}$), illuminated slit count $N \ge 2$ and wavelength $\lambda > 0$ ($\mathrm{m}$, dimension $L$), define $\beta = (\pi a\sin\theta)/\lambda$ ($\mathrm{rad}$). In the Fraunhofer regime $L \gg a^2/\lambda$:
$$I_{\text{slit}}(\theta) = I_0\left(\frac{\sin\beta}{\beta}\right)^2, \qquad a\sin\theta_m = m\lambda \quad (m \in \mathbb{Z}\setminus\{0\}),$$
$$d\sin\theta_m = m\lambda \quad (\text{grating maxima}), \qquad R = \frac{\lambda}{\Delta\lambda} = m N.$$

## Derivation

Integrating uniform amplitude $E_0/a$ over $u \in [-a/2, a/2]$ with phase $-k u\sin\theta$ yields
$$E(\theta) = \frac{E_0}{a}\int_{-a/2}^{a/2} e^{-i k u\sin\theta}\,\mathrm{d}u = E_0\frac{\sin\beta}{\beta}, \qquad \beta = \frac{\pi a\sin\theta}{\lambda}.$$
Thus $I(\theta) = I_0(\sin\beta/\beta)^2$ vanishes at $a\sin\theta = m\lambda$ ($m \neq 0$). For $N$ slits spaced by $d$, geometric summation multiplies $I_{\text{slit}}$ by $(\sin N\alpha/\sin\alpha)^2$ ($\alpha = \pi d\sin\theta/\lambda$); matching first zero width $\Delta\alpha = \pi/N$ to order-$m$ dispersion gives $R = mN$.

## Worked example

A grating has $500\,\text{lines/mm}$ illuminated across $4.0\,\mathrm{mm}$ by normal-incidence light ($\lambda = 600\,\mathrm{nm}$). Find $d$, $\theta_1$, $m_{\max}$ and third-order $R$.

1. Spacing $d = 1\,\mathrm{mm}/500 = 2000\,\mathrm{nm}$; slit count $N = 4.0 \times 500 = 2000$.
2. First order: $\sin\theta_1 = \lambda/d = 600/2000 = 0.30 \implies \theta_1 \approx 17.46^\circ$.
3. Max order: $m_{\max} = \lfloor 2000/600 \rfloor = 3$.
4. Resolving power: $R = 3 \times 2000 = 6000$, resolving $\Delta\lambda = 600/6000 = 0.10\,\mathrm{nm}$. Unit check: dimensionless $R$.

## Limiting cases and validity

When $a \gg \lambda$, $\theta_1 \approx \lambda/a \to 0$ recovers the sharp geometric shadow. When $a \le \lambda$, no dark minima exist and light spreads over the full forward hemisphere. At near distances $L \lesssim a^2/\lambda$ (Fresnel diffraction), quadratic phase terms break the simple Fourier-transform formula.

### Common mistake

Students often mistake the single-slit minimum equation $a\sin\theta = m\lambda$ ($m \neq 0$) for bright fringes because it mirrors the grating maximum formula $d\sin\theta = m\lambda$. Single-slit integer multiples locate dark zeros whereas grating integer multiples locate bright principal peaks.

## Related concepts

This lesson builds on Coherence and Young's double-slit interference and Fourier transforms and ODEs. It leads directly to Circular apertures and the Rayleigh resolution criterion.
