# Coherence and Young's double-slit interference

Thomas Young's 1801 double-slit experiment confirmed the wave nature of light by projecting alternating bright and dark fringes from two narrow slits lit by one coherent source. The exact same interference pattern builds up dot by dot when single electrons, neutrons or molecules traverse a double slit, demonstrating that quantum probability amplitudes interfere like waves. Steady fringes require both temporal coherence (narrow spectral width) and spatial coherence (fixed phase relation across both slits).

## Double-slit fringe positions and spacing


![Young double-slit geometry with slit separation d, screen distance L and constructive path difference.](/diagrams/physics/double-slit-interference.svg)

Two narrow slits separated by $d$ illuminate a screen at distance $L \gg d$ with wavelength $\lambda$. Extra path length $\Delta r = d\sin\theta$ produces bright fringes at $d\sin\theta = m\lambda$ ($m \in \mathbb{Z}$) and dark fringes at $d\sin\theta = (m + \frac{1}{2})\lambda$. For small angles ($\sin\theta \approx y/L$), bright fringes have uniform spacing $\Delta y = \lambda L/d$.

## Double-slit intensity distribution

With equal single-slit intensities $I_0$ and negligible slit width, phase difference $\phi = (2\pi d\sin\theta)/\lambda$ gives complex field $E_0(1 + e^{i\phi})$ and intensity $I(\theta) = 4 I_0\cos^2(\phi/2) = 4 I_0\cos^2[(\pi d\sin\theta)/\lambda]$.

## Temporal coherence length and fringe visibility

A source of bandwidth $\Delta\lambda$ has coherence length $L_c \approx \lambda^2/\Delta\lambda$; clear fringes require $\Delta r \ll L_c$. For unequal beam intensities $I_1$ and $I_2$, fringe contrast is measured by visibility $V = (I_{\max} - I_{\min})/(I_{\max} + I_{\min}) = 2\sqrt{I_1 I_2}/(I_1 + I_2)$.

## Definition

For slit separation $d > 0$ ($\mathrm{m}$), screen distance $L \gg d$ ($\mathrm{m}$) and wavelength $\lambda > 0$ ($\mathrm{m}$, dimension $L$), phase offset is $\phi = 2\pi d\sin\theta/\lambda$ ($\mathrm{rad}$). Bright orders $m \in \mathbb{Z}$, paraxial spacing $\Delta y$ ($\mathrm{m}$), intensity $I(\theta)$ ($\mathrm{W/m^2}$) and visibility $V \in [0, 1]$ obey
$$d\sin\theta_m = m\lambda, \qquad \Delta y = \frac{\lambda L}{d}, \qquad I(\theta) = 4 I_0\cos^2\!\left(\frac{\phi}{2}\right), \qquad V = \frac{I_{\max} - I_{\min}}{I_{\max} + I_{\min}}.$$

## Derivation

In the far field ($L \gg d$), rays from the two slits are nearly parallel with path difference $\Delta r = d\sin\theta$ and phase difference $\phi = (2\pi/\lambda)d\sin\theta$. Summing complex electric-field phasors gives
$$E_P = E_0(1 + e^{i\phi}) = E_0 e^{i\phi/2}\left(e^{-i\phi/2} + e^{i\phi/2}\right) = 2 E_0 e^{i\phi/2}\cos\!\left(\frac{\phi}{2}\right).$$
Since $I \propto |E_P|^2$ and $I_0 \propto |E_0|^2$, we obtain $I(\theta) = 4 I_0\cos^2(\phi/2)$. Averaging $\cos^2(\phi/2) = \frac{1}{2}$ across fringes yields $\langle I\rangle = 2 I_0$, conserving total energy.

## Worked example

Light of $\lambda = 600\,\mathrm{nm}$ passes through two slits ($d = 0.30\,\mathrm{mm}$) onto a screen $L = 2.0\,\mathrm{m}$ away. Find $\Delta y$, $y_3$ and $I/I_{\max}$ at $y = 1.0\,\mathrm{mm}$.

1. Fringe spacing: $\Delta y = (6.0 \times 10^{-7}\,\mathrm{m})(2.0\,\mathrm{m})/(3.0 \times 10^{-4}\,\mathrm{m}) = 4.0\,\mathrm{mm}$. Unit check: $\mathrm{m^2/m} = \mathrm{m}$.
2. Third bright order: $y_3 = 3\Delta y = 12.0\,\mathrm{mm}$.
3. At $y = 1.0\,\mathrm{mm} = \Delta y/4$, $\phi/2 = \pi/4$, so $I/I_{\max} = \cos^2(\pi/4) = 0.50$.

## Limiting cases and validity

As $\lambda/d \to 0$, $\Delta y \to 0$ and fringes blur into uniform geometric light. If $d < \lambda$, only $m = 0$ satisfies $|\sin\theta| \le 1$. At wide angles ($y \sim L$), the small-angle approximation fails and $y_m = L\tan[\arcsin(m\lambda/d)]$ must replace $m\lambda L/d$.

### Common mistake

Students often set $I_{\max} = 2 I_0$ instead of $4 I_0$. Constructive addition doubles field amplitude to $2 E_0$, quadrupling peak intensity to $4 I_0$ while dark fringes fall to zero.

## Related concepts

This lesson builds on Wave superposition and beat frequencies and Plane electromagnetic waves and polarization. It leads directly to Thin-film interference and phase shifts, Single-slit and grating Fraunhofer diffraction and de Broglie matter waves and electron diffraction.
