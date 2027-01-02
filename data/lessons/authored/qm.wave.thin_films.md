# Thin-film interference and phase shifts

Iridescent soap bubbles, oil slicks on wet roads and antireflection lens coatings all arise from interference between light reflected from the front and back surfaces of a thin dielectric layer. Thin films combine two phase sources: the optical path difference $2 n_2 t\cos\theta_t$ inside the film of index $n_2$ and thickness $t$, plus a $\pi$ phase inversion whenever light reflects off a higher-index medium. Counting boundary phase flips accurately is the key step in every thin-film calculation.

## Boundary reflection phase shifts


![Constructive interference condition when optical path difference equals an integer multiple of wavelength.](/diagrams/physics/double-slit-interference.svg)

At near-normal incidence, reflection from medium $n_a$ against medium $n_b$ adds a $\pi$ phase shift ($\lambda/2$ equivalent path) if $n_b > n_a$ and 0 if $n_b < n_a$. For a stack $n_1 | n_2 | n_3$, count flips at each interface: zero or two flips give net $\Delta\phi_{\text{refl}} = 0$ while exactly one flip gives net $\Delta\phi_{\text{refl}} = \pi$.

## Normal-incidence constructive and destructive conditions

At normal incidence ($\theta_t = 0$), the round-trip optical path is $2 n_2 t$. With one net $\pi$ flip (soap film in air, $n_1 = 1 < n_2 > n_3 = 1$), constructive reflection obeys $2 n_2 t = (m + \frac{1}{2})\lambda$ and destructive obeys $2 n_2 t = m\lambda$. With zero or two flips (antireflection coating $n_1 < n_2 < n_3$), destructive reflection occurs at $2 n_2 t = (m + \frac{1}{2})\lambda$, giving quarter-wave minimum thickness $t_{\min} = \lambda/(4 n_2)$.

## Oblique incidence and wedge fringes

At internal angle $\theta_t$, path difference shrinks to $2 n_2 t\cos\theta_t$, shifting reflected hues toward shorter wavelengths as viewing angle increases. In an air wedge of small angle $\alpha$ between glass plates ($n = 1$, one flip), dark fringes appear with spacing $\Delta x = \lambda/(2\alpha)$.

## Definition

A film of thickness $t > 0$ ($\mathrm{m}$, dimension $L$) and index $n_2$ lies between $n_1$ and $n_3$ under wavelength $\lambda > 0$ ($\mathrm{m}$) at internal angle $\theta_t$. Set $\Delta\phi_{\text{refl}} = \pi$ when exactly one of $n_2 > n_1$ or $n_3 > n_2$ holds; otherwise set $\Delta\phi_{\text{refl}} = 0$. Total phase ($\mathrm{rad}$) is $\Delta\phi = (4\pi n_2 t\cos\theta_t)/\lambda + \Delta\phi_{\text{refl}}$; constructive reflection obeys $\Delta\phi = 2\pi m$ and destructive obeys $(2m + 1)\pi$.

## Derivation

An incident ray at $\theta_i$ refracts via $n_1\sin\theta_i = n_2\sin\theta_t$, travels $2t/\cos\theta_t$ inside the film while the front ray travels $2t\tan\theta_t\sin\theta_i$ in $n_1$:
$$\Delta(\mathrm{OPL}) = \frac{2 n_2 t}{\cos\theta_t} - 2 n_1 t\tan\theta_t\sin\theta_i = \frac{2 n_2 t}{\cos\theta_t}(1 - \sin^2\theta_t) = 2 n_2 t\cos\theta_t.$$
Multiplying by $2\pi/\lambda$ and adding $\Delta\phi_{\text{refl}}$ gives $\Delta\phi$.

## Worked example

An $\text{MgF}_2$ coating ($n_2 = 1.38$) on glass ($n_3 = 1.52$) in air ($n_1 = 1.00$) suppresses green light ($\lambda = 552\,\mathrm{nm}$) at normal incidence. Find $t_{\min}$.

1. Phase flips: air-to-$\text{MgF}_2$ ($1.00 < 1.38$, flip) and $\text{MgF}_2$-to-glass ($1.38 < 1.52$, flip). Two flips cancel ($\Delta\phi_{\text{refl}} = 0$).
2. Destructive condition $2 n_2 t = (m + \frac{1}{2})\lambda$ at $m = 0$:
$$t_{\min} = \frac{\lambda}{4 n_2} = \frac{552\,\mathrm{nm}}{4 \times 1.38} = 100\,\mathrm{nm}.$$
Unit check: $\mathrm{nm}$ divided by dimensionless $n_2$ gives $\mathrm{nm}$.

## Limiting cases and validity

As $t \to 0$ on a soap film in air, $2 n_2 t \to 0$ and the single $\pi$ flip gives complete destructive interference, making ultrathin soap regions look black. When $2 n_2 t$ exceeds source coherence length $L_c$, fringes wash out. High-reflectance dielectric stacks require summing all multiple internal reflections rather than just two rays.

### Common mistake

Students frequently omit $n_2$ from $2 n_2 t$ or apply the soap-film rule $2 n t = m\lambda$ for dark reflection to an antireflection coating on glass. Always check both boundaries for $n_{\text{next}} > n_{\text{prev}}$ first.

## Related concepts

This lesson builds on Coherence and Young's double-slit interference and Reflection, refraction and Fresnel equations.
