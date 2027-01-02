# Wave superposition and beat frequencies

Linear wave equations obey the superposition principle: any linear combination of solutions is again a solution. When two harmonic waves of equal frequency overlap with a fixed phase offset, their resultant amplitude depends strictly on that phase difference. When their frequencies differ slightly, the relative phase drifts steadily in time to produce periodic loudness swellings called beats. Musicians tune strings by driving the beat rate to zero while optical heterodyne receivers measure tiny laser frequency shifts from photodiode beat signals.

## Phasor addition of equal-frequency waves


![Superposed counter-propagating waves forming standing wave harmonics with stationary nodes.](/diagrams/physics/standing-traveling-waves.svg)

Two waves of equal frequency with amplitudes $A_1, A_2$ and phase difference $\Delta\phi$ add like 2D vectors. By the law of cosines, $A_{\text{res}} = \sqrt{A_1^2 + A_2^2 + 2 A_1 A_2\cos\Delta\phi}$. In-phase alignment ($\Delta\phi = 0$) gives $A_1 + A_2$; antiphase ($\Delta\phi = \pi$) gives $|A_1 - A_2|$.

## Beat frequency and carrier modulation

Superposing equal-amplitude waves of nearby frequencies $f_1, f_2$ produces a rapid carrier at $f_{\text{avg}} = (f_1 + f_2)/2$ modulated by a slow envelope $\cos[\pi(f_1 - f_2)t]$. Because intensity depends on the squared envelope, two maxima occur per envelope period, setting $f_{\text{beat}} = |f_1 - f_2|$.

## Path-length phase differences

Coherent in-phase sources emitting wavelength $\lambda$ across path lengths $r_1, r_2$ arrive with phase difference $\Delta\phi = (2\pi/\lambda)\Delta r$ ($\Delta r = r_2 - r_1$). Constructive interference occurs at $\Delta r = m\lambda$ ($m \in \mathbb{Z}$) while destructive interference occurs at $\Delta r = (m + \frac{1}{2})\lambda$.

## Definition

For harmonic signals $y_j(t) = A_j\cos(2\pi f_j t + \phi_j)$ (unit $\mathrm{m}$ or $\mathrm{Pa}$) with frequencies $f_j > 0$ ($\mathrm{Hz}$, dimension $T^{-1}$), linear superposition gives $y(t) = y_1(t) + y_2(t)$. For $f_1 = f_2$ with $\Delta\phi = \phi_2 - \phi_1$ ($\mathrm{rad}$):
$$A_{\text{res}} = \sqrt{A_1^2 + A_2^2 + 2 A_1 A_2 \cos\Delta\phi}.$$
For $A_1 = A_2 = A$ and distinct frequencies:
$$f_{\text{avg}} = \frac{f_1 + f_2}{2}, \qquad f_{\text{beat}} = |f_1 - f_2|, \qquad T_{\text{beat}} = \frac{1}{|f_1 - f_2|}.$$

## Derivation

Apply $\cos\alpha + \cos\beta = 2\cos(\frac{\alpha - \beta}{2})\cos(\frac{\alpha + \beta}{2})$ to $A\cos(2\pi f_1 t) + A\cos(2\pi f_2 t)$:
$$y(t) = 2A\cos[\pi(f_1 - f_2)t]\cos[\pi(f_1 + f_2)t].$$
The envelope reaches peak magnitude $2A$ whenever $\pi|f_1 - f_2|t = n\pi$, spaced by $T_{\text{beat}} = 1/|f_1 - f_2|$, proving $f_{\text{beat}} = |f_1 - f_2|$.

## Worked example

Two equal-amplitude tuning forks emit $f_1 = 440\,\mathrm{Hz}$ and $f_2 = 446\,\mathrm{Hz}$. Separately, two coherent $500\,\mathrm{Hz}$ waves of amplitudes $A_1 = 6\,\mathrm{mm}$ and $A_2 = 8\,\mathrm{mm}$ overlap at $\Delta\phi = \pi/2$. Find $f_{\text{beat}}$, $f_{\text{avg}}$ and $A_{\text{res}}$.

1. Beats: $f_{\text{beat}} = |446 - 440| = 6\,\mathrm{Hz}$; carrier: $f_{\text{avg}} = (440 + 446)/2 = 443\,\mathrm{Hz}$. Unit check: both in $\mathrm{Hz}$.
2. Quadrature phasor sum ($\cos(\pi/2) = 0$): $A_{\text{res}} = \sqrt{6^2 + 8^2 + 0} = \sqrt{100} = 10\,\mathrm{mm}$.

## Limiting cases and validity

As $f_2 \to f_1$, $f_{\text{beat}} \to 0$ and $T_{\text{beat}} \to \infty$, recovering steady constant-amplitude interference. When $|f_1 - f_2|$ approaches $f_{\text{avg}}$, the envelope oscillates as fast as the carrier and the ear hears two separate pitches rather than rhythmic beats. In nonlinear media, superposition fails and mixing directly creates sum and difference tones $f_1 \pm f_2$.

### Common mistake

A classic factor-of-two mistake is writing $f_{\text{beat}} = |f_1 - f_2|/2$ by reading $\pi(f_1 - f_2)t$ directly. Both positive and negative crests of the cosine envelope yield maximum wave intensity, doubling the audible beat rate to $|f_1 - f_2|$.

## Related concepts

This lesson builds on Traveling waves and the linear wave equation. It leads directly to Dispersion relations, phase velocity and group velocity and Coherence and Young's double-slit interference.
