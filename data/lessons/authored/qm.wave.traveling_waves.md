# Traveling waves and the linear wave equation

Mechanical disturbances on taut strings, acoustic pressure ripples in air and transverse electromagnetic pulses in vacuum transport energy and momentum without net transport of matter. Whenever restoring forces are linear in displacement and dispersion is negligible, the field obeys the one-dimensional linear wave equation. Measurements on stretched strings, acoustic waveguides and microwave transmission lines confirm that arbitrary small-amplitude profiles travel undistorted at a medium-fixed speed $v$, providing the foundation for both classical optics and quantum matter waves.

## Harmonic wave parameters and phase speed


![First and second harmonic wave modes on a fixed string showing nodes and wavelengths.](/diagrams/physics/standing-traveling-waves.svg)

A monochromatic plane wave moving in $+x$ has phase $\phi(x,t) = kx - \omega t + \phi_0$, with wavenumber $k = 2\pi/\lambda$ and angular frequency $\omega = 2\pi f$. Holding phase constant ($\mathrm{d}\phi = 0$) gives phase speed $v = \omega/k = f\lambda$. Changing the temporal sign to $kx + \omega t + \phi_0$ reverses propagation to $-x$.

## Wave speed from medium stiffness and inertia

For a taut string of tension $T$ and linear mass density $\mu$, Newton's second law fixes $v = \sqrt{T/\mu}$. In a fluid of bulk modulus $B$ and mass density $\rho$, longitudinal sound travels at $v = \sqrt{B/\rho}$. In every linear medium, $v^2$ equals an elastic restoring modulus divided by an inertial density.

## Energy transport and wave power

Each string element oscillates transversely with peak speed $\omega A$. Averaging kinetic plus elastic potential energy over one period gives time-averaged power $P = \frac{1}{2}\mu v \omega^2 A^2$, scaling quadratically with both amplitude $A$ and angular frequency $\omega$.

## Definition

In 1D space $x \in \mathbb{R}$ and time $t \ge 0$, transverse displacement $y(x,t)$ (SI unit $\mathrm{m}$, dimension $L$) obeys
$$\frac{\partial^2 y}{\partial t^2} = v^2 \frac{\partial^2 y}{\partial x^2}$$
with wave speed $v > 0$ ($\mathrm{m/s}$, dimension $L T^{-1}$). Harmonic waves $y(x,t) = A\cos(kx - \omega t + \phi_0)$ carry amplitude $A > 0$ ($\mathrm{m}$), wavenumber $k = 2\pi/\lambda$ ($\mathrm{rad/m}$), angular frequency $\omega = 2\pi f$ ($\mathrm{rad/s}$) and phase constant $\phi_0$ ($\mathrm{rad}$). Positive $k, \omega$ with minus sign denote $+x$ motion.

## Derivation

For a string segment of length $\Delta x$ and mass $\mu\Delta x$ under tension $T$ at small slope $|\partial y/\partial x| \ll 1$, vertical tension gives $F_y = T[\sin\theta(x+\Delta x) - \sin\theta(x)] \approx T(\partial^2 y/\partial x^2)\Delta x$. Equating to $(\mu\Delta x)\partial^2 y/\partial t^2$ gives $\partial^2 y/\partial t^2 = (T/\mu)\partial^2 y/\partial x^2$, fixing $v = \sqrt{T/\mu}$. Substituting $y = A\cos(kx - \omega t)$ yields $\omega = vk$.

## Worked example

A steel wire ($\mu = 0.004\,\mathrm{kg/m}$) under tension $T = 160\,\mathrm{N}$ carries a harmonic wave at $f = 250\,\mathrm{Hz}$. Find $v$ and $\lambda$.

1. Speed: $v = \sqrt{T/\mu} = \sqrt{160/0.004} = \sqrt{40000} = 200\,\mathrm{m/s}$. Unit check: $\sqrt{(\mathrm{kg\cdot m/s^2})/(\mathrm{kg/m})} = \mathrm{m/s}$.
2. Wavelength: $\lambda = v/f = 200/250 = 0.80\,\mathrm{m}$. Unit check: $(\mathrm{m/s})/\mathrm{s^{-1}} = \mathrm{m}$.

## Limiting cases and validity

When $|\partial y/\partial x| \sim 1$, small-angle linearization fails and nonlinear steepening appears. As $\omega \to 0$ (static limit), $\partial^2 y/\partial x^2 = 0$ gives a straight equilibrium string. At wavelengths near atomic spacing, discrete lattice dispersion makes $v$ depend on $k$.

### Common mistake

A common error is assuming that doubling frequency $f$ doubles wave speed $v$ on a fixed string. Because $v = \sqrt{T/\mu}$ depends only on tension and mass density, doubling $f$ halves $\lambda = v/f$ while $v$ stays unchanged.

## Related concepts

This lesson builds on Simple harmonic oscillator dynamics and Wave equation and d'Alembert solution. It prepares Standing waves and boundary harmonics, Wave superposition and beat frequencies and Acoustic and relativistic Doppler shifts.
