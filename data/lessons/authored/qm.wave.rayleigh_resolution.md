# Circular apertures and the Rayleigh resolution criterion

Every telescope objective, microscope lens, camera iris and human pupil is a finite circular aperture. Diffraction prevents even a perfect lens from focusing a distant point star into a mathematical point; instead it forms a bright central Airy disk surrounded by faint concentric rings. When two point sources lie very close in angle, their Airy disks merge until indistinguishable. Lord Rayleigh's benchmark declares two equal-brightness incoherent point sources just resolved when the central peak of one Airy disk falls on the first dark ring of the other.

## Airy disk and circular diffraction rings


![Optical imaging geometry through a converging lens showing focal length and image formation.](/diagrams/physics/thin-lens-ray-diagram.svg)

The 2D Fraunhofer transform of a circular pupil of diameter $D$ yields $I(\theta) = I_0[2 J_1(x)/x]^2$ with $x = (\pi D\sin\theta)/\lambda$ and first-order Bessel function $J_1$. The smallest positive zero $x_1 \approx 3.8317$ places the first dark ring at $\sin\theta_1 = (x_1/\pi)(\lambda/D) \approx 1.22\,\lambda/D$.

## Rayleigh angular resolution limit

Rayleigh's criterion fixes the minimum resolvable small-angle separation at $\theta_{\min} = 1.22\,\lambda/D$ ($\mathrm{rad}$). At range $L$, minimum resolvable linear separation is $s_{\min} = L\theta_{\min} = 1.22\,\lambda L/D$. Sharper resolution demands larger diameter $D$ or shorter wavelength $\lambda$.

## Microscope numerical aperture and Abbe limit

For a microscope objective collecting light over half-angle $\alpha$ in refractive index $n$, numerical aperture is $\mathrm{NA} = n\sin\alpha$ and lateral resolution is $d_{\min} = 0.61\,\lambda/\mathrm{NA}$. Oil immersion boosts $n$ from 1.0 to $\approx 1.5$, shrinking $d_{\min}$ proportionally.

## Definition

For a circular aperture of diameter $D > 0$ ($\mathrm{m}$, dimension $L$) and wavelength $\lambda > 0$ ($\mathrm{m}$), set $x = (\pi D\sin\theta)/\lambda$. The Airy pattern and small-angle Rayleigh resolution limits ($\theta_{\min}$ in $\mathrm{rad}$, $s_{\min}, d_{\min}$ in $\mathrm{m}$) are
$$I(\theta) = I_0\left[\frac{2 J_1(x)}{x}\right]^2, \qquad \theta_{\min} = 1.22\,\frac{\lambda}{D}, \qquad s_{\min} = 1.22\,\frac{\lambda L}{D}, \qquad d_{\min} = \frac{0.61\,\lambda}{\mathrm{NA}}.$$

## Derivation

In polar coordinates $(\rho, \phi)$ ($0 \le \rho \le D/2$), $E(\theta) = \frac{E_0}{\pi(D/2)^2}\int_0^{D/2}\rho\,\mathrm{d}\rho\int_0^{2\pi} e^{-i k\rho\sin\theta\cos\phi}\,\mathrm{d}\phi$. Using $\int_0^{2\pi} e^{-iu\cos\phi}\,\mathrm{d}\phi = 2\pi J_0(u)$ and $\int_0^x u J_0(u)\,\mathrm{d}u = x J_1(x)$ ($x = \pi D\sin\theta/\lambda$) gives $I(\theta) = I_0[2 J_1(x)/x]^2$. The first zero $x_1 = 3.8317$ gives $\sin\theta_1 \approx 1.22\,\lambda/D$.

## Worked example

A space telescope ($D = 2.44\,\mathrm{m}$) observes $\lambda = 500\,\mathrm{nm}$ light from a binary star at distance $L = 4.0 \times 10^{16}\,\mathrm{m}$. Find $\theta_{\min}$ and $s_{\min}$.

1. Angular resolution ($\lambda = 5.0 \times 10^{-7}\,\mathrm{m}$):
$$\theta_{\min} = 1.22\cdot\frac{5.0 \times 10^{-7}}{2.44} = 2.5 \times 10^{-7}\,\mathrm{rad}.$$
Unit check: $\mathrm{m}/\mathrm{m}$ gives dimensionless radians.
2. Linear separation: $s_{\min} = L\theta_{\min} = (4.0 \times 10^{16}\,\mathrm{m})(2.5 \times 10^{-7}) = 1.0 \times 10^{10}\,\mathrm{m}$.

## Limiting cases and validity

As $\lambda/D \to 0$, $\theta_{\min} \to 0$ recovers ideal geometric-optics point imaging. Rayleigh's limit assumes aberration-free optics and equal-brightness incoherent point sources; atmospheric seeing limits ground telescopes well above $1.22\,\lambda/D$ without adaptive optics while nonlinear fluorescence super-resolution bypasses linear diffraction bounds.

### Common mistake

Students frequently omit the circular Bessel factor 1.22 (using rectangular slit formula $\lambda/D$) or treat $\theta_{\min} = 1.22\,\lambda/D$ as degrees rather than radians when multiplying by target distance $L$.

## Related concepts

This lesson builds on Single-slit and grating Fraunhofer diffraction and parallels transverse localization in Heisenberg position-momentum uncertainty relation.
