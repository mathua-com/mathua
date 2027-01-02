# Fermat's principle, mirrors and thin lenses

When light propagates through apertures much larger than its wavelength, diffraction is negligible and electromagnetic energy travels along rays. Fermat's principle unifies geometric optics into one variational law: a light ray between two fixed points follows a path of stationary optical path length. From this principle follow the law of reflection, Snell's law of refraction, total internal reflection and the paraxial imaging equations for spherical mirrors and thin lenses used in microscopes, cameras and telescopes.

## Fermat's principle and Snell's law


![Converging thin lens ray diagram showing focal points F and F prime, object and inverted real image.](/diagrams/physics/thin-lens-ray-diagram.svg)

The optical path length along a curve is $\mathrm{OPL} = \int n(s)\,\mathrm{d}s = c\,t_{\text{travel}}$. Setting $\delta(\mathrm{OPL}) = 0$ across a planar interface between indices $n_1$ and $n_2$ gives Snell's law $n_1\sin\theta_1 = n_2\sin\theta_2$. When $n_1 > n_2$, no real refracted ray exists above the critical angle $\theta_c = \arcsin(n_2/n_1)$, producing total internal reflection.

## Paraxial thin-lens and mirror equations

For paraxial rays ($\sin\theta \approx \theta$), a thin spherical lens of index $n$ and radii $R_1, R_2$ has focal length given by $1/f = (n - 1)(1/R_1 - 1/R_2)$. Both thin lenses and spherical mirrors ($f = R/2$) relate object distance $s_o$ to image distance $s_i$ via $1/s_o + 1/s_i = 1/f$.

## Lateral magnification and optical power

Transverse magnification is $m = h_i/h_o = -s_i/s_o$: negative $m$ denotes an inverted real image ($s_i > 0$) while positive $m$ denotes an upright virtual image ($s_i < 0$). Two thin lenses in contact add their optical powers $P = 1/f$ (diopters, $\mathrm{m^{-1}}$): $P_{\text{eff}} = 1/f_1 + 1/f_2$.

## Definition

With dimensionless index $n = c/v \ge 1$ and angles $\theta_1, \theta_2 \in [0, \pi/2]$ measured from the surface normal, $\mathrm{OPL} = \int_A^B n\,\mathrm{d}s$ ($\mathrm{m}$, dimension $L$). Under Gaussian signs along the optical axis ($s_o > 0$ real object; $s_i > 0$ real image; $f > 0$ converging lens or concave mirror; $f < 0$ diverging lens or convex mirror; all lengths in $\mathrm{m}$ or $\mathrm{cm}$):
$$n_1\sin\theta_1 = n_2\sin\theta_2, \qquad \frac{1}{s_o} + \frac{1}{s_i} = \frac{1}{f}, \qquad m = -\frac{s_i}{s_o}.$$

## Derivation

Place a planar boundary along the $x$-axis separating $n_1$ (containing $A = (0, y_1)$) and $n_2$ (containing $B = (d, -y_2)$) with crossing point $(x, 0)$. The optical path length is
$$\mathrm{OPL}(x) = n_1\sqrt{x^2 + y_1^2} + n_2\sqrt{(d - x)^2 + y_2^2}.$$
Setting $\mathrm{d}(\mathrm{OPL})/\mathrm{d}x = 0$ yields
$$n_1\frac{x}{\sqrt{x^2 + y_1^2}} - n_2\frac{d - x}{\sqrt{(d - x)^2 + y_2^2}} = 0 \implies n_1\sin\theta_1 = n_2\sin\theta_2.$$
Applying stationary $\mathrm{OPL}$ to a spherical refracting cap with $\sin\theta \approx \theta$ yields $1/s_o + 1/s_i = 1/f$.

## Worked example

An object stands $s_o = 30\,\mathrm{cm}$ in front of a converging thin lens ($f = 12\,\mathrm{cm}$). Find $s_i$, $m$ and optical power $P$.

1. Thin-lens equation: $1/s_i = 1/12 - 1/30 = (5 - 2)/60 = 1/20\,\mathrm{cm^{-1}} \implies s_i = 20\,\mathrm{cm}$ (real). Unit check: $(\mathrm{cm^{-1}})^{-1} = \mathrm{cm}$.
2. Magnification: $m = -s_i/s_o = -20/30 = -0.67$ (inverted and reduced).
3. Power: $f = 0.12\,\mathrm{m} \implies P = 1/0.12 \approx 8.33\,\mathrm{D}$.

## Limiting cases and validity

In the geometric-optics limit $\lambda/D \to 0$, rays stay sharp; when aperture $D$ approaches $\lambda$, Fraunhofer diffraction spreads foci into Airy disks. For $s_o \to \infty$, $s_i \to f$. At large angles, $\sin\theta \approx \theta$ fails and spherical aberration shifts marginal foci inward.

### Common mistake

A common error is using positive $f$ for diverging lenses or convex mirrors, or dropping the minus sign in $m = -s_i/s_o$. Always set $f < 0$ for diverging optics and verify that a single converging lens gives an upright virtual image ($s_i < 0$) only when $0 < s_o < f$.

## Related concepts

This lesson builds on Reflection, refraction and Fresnel equations. It provides the ray limit contrasted with wave interference in Coherence and Young's double-slit interference.
