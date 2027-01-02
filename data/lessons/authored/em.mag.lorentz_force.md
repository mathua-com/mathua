# Magnetic Lorentz force and cyclotron motion

Unlike an electric field that accelerates stationary charges, a magnetic field exerts a force only on moving charges—and always perpendicular to both the particle's velocity and the magnetic field vector. Because this cross-product force is everywhere perpendicular to displacement, a static magnetic field performs strictly zero mechanical work and cannot change a particle's speed or kinetic energy. Instead, it deflects trajectories into circular or helical orbits whose radius and orbital frequency govern particle accelerators, mass spectrometers and auroral electron motion in Earth's magnetosphere. Combining electric and magnetic fields yields the complete Lorentz force law.

## Magnetic force magnitude and right-hand rule


![Positive charge +q moving in uniform magnetic field B into the page following a circular cyclotron orbit.](/diagrams/physics/magnetic-lorentz-force.svg)

A particle with charge $q$ moving at velocity $\mathbf{v}$ through a magnetic field $\mathbf{B}$ experiences the magnetic force
$$\mathbf{F}_B = q(\mathbf{v} \times \mathbf{B}), \qquad F_B = |q| v B \sin\theta,$$
where $\theta$ is the angle between $\mathbf{v}$ and $\mathbf{B}$. Point the fingers of the right hand along $\mathbf{v}$ and curl toward $\mathbf{B}$: the thumb gives the direction of $\mathbf{v} \times \mathbf{B}$, which is the force direction for $q > 0$ and opposite to the force direction for $q < 0$.

## Cyclotron radius and angular frequency

When a non-relativistic particle of mass $m$ and charge $q$ enters a uniform magnetic field $\mathbf{B}$ perpendicularly ($\mathbf{v} \perp \mathbf{B}$), the magnetic force provides the centripetal force for uniform circular motion:
$$|q| v B = \frac{m v^2}{r} \implies r = \frac{m v}{|q| B}, \qquad \omega_c = \frac{v}{r} = \frac{|q| B}{m}.$$
Remarkably, the cyclotron angular frequency $\omega_c$ and orbital period $T = 2\pi m / (|q| B)$ are independent of particle speed $v$ and orbit radius $r$ in the non-relativistic regime.

## Crossed electric and magnetic velocity selector

When uniform perpendicular electric ($\mathbf{E}$) and magnetic ($\mathbf{B}$) fields act simultaneously on a beam moving perpendicular to both, the total Lorentz force $\mathbf{F} = q(\mathbf{E} + \mathbf{v} \times \mathbf{B})$ vanishes when $q E = q v B$, selecting a unique undeflected speed
$$v = \frac{E}{B},$$
completely independent of the particle's charge $q$ and mass $m$.

## Definition

The total electromagnetic Lorentz force on point charge $q$ moving with velocity $\mathbf{v}$ at $(\mathbf{r}, t)$ is
$$\mathbf{F} = q\bigl(\mathbf{E}(\mathbf{r}, t) + \mathbf{v} \times \mathbf{B}(\mathbf{r}, t)\bigr).$$
Magnetic field $\mathbf{B}$ (magnetic flux density) has SI unit tesla ($\text{T} = \text{N}/(\text{A}\cdot\text{m}) = \text{kg}/(\text{A}\cdot\text{s}^2)$, dimension $\text{M}\cdot\text{T}^{-2}\cdot\text{I}^{-1}$). Velocity $\mathbf{v}$ has unit $\text{m/s}$, charge $q$ has unit $\text{C}$ and cyclotron frequency $\omega_c$ has unit $\text{rad/s}$. Orientation follows a right-handed Cartesian coordinate system $(\hat{\mathbf{x}}, \hat{\mathbf{y}}, \hat{\mathbf{z}})$ with $\hat{\mathbf{x}}\times\hat{\mathbf{y}} = \hat{\mathbf{z}}$.

## Derivation

Take $\mathbf{B} = B\hat{\mathbf{z}}$ uniform and constant, with initial velocity $\mathbf{v}(0) = v_\perp \hat{\mathbf{x}} + v_\parallel \hat{\mathbf{z}}$. The rate of change of kinetic energy is
$$\frac{dK}{dt} = \mathbf{F}_B \cdot \mathbf{v} = q(\mathbf{v}\times\mathbf{B})\cdot\mathbf{v} = 0,$$
confirming that speed $v$ is strictly conserved. Newton's second law $m\dot{\mathbf{v}} = q(\mathbf{v}\times\mathbf{B})$ separates into $m\dot{v}_z = 0$ (constant drift $v_\parallel$ along $\hat{\mathbf{z}}$) and coupled planar equations $\dot{v}_x = \Omega v_y$, $\dot{v}_y = -\Omega v_x$ where $\Omega = qB/m$. Differentiating gives $\ddot{v}_x + \Omega^2 v_x = 0$, describing circular motion in the $xy$-plane at angular frequency $\omega_c = |q|B/m$ and radius $r = v_\perp/\omega_c = m v_\perp / (|q|B)$, combined with uniform translation along $\mathbf{B}$ into a helix of pitch $2\pi v_\parallel/\omega_c$.

## Worked example

A singly ionized carbon-12 ion ($m = 2.0 \times 10^{-26}\text{ kg}$, $q = +1.6 \times 10^{-19}\text{ C}$) passes straight through a velocity selector with $E = 2.4 \times 10^4\text{ V/m}$ and $B_1 = 0.080\text{ T}$, then enters a uniform magnetic chamber $B_2 = 0.50\text{ T}$ perpendicular to its velocity. Find the selected speed $v$ and the circular orbit radius $r$ in the chamber.

1. Selected speed:
$$v = \frac{E}{B_1} = \frac{2.4 \times 10^4\text{ V/m}}{0.080\text{ T}} = 3.0 \times 10^5\text{ m/s}.$$
2. Cyclotron radius in $B_2$:
$$r = \frac{m v}{q B_2} = \frac{(2.0 \times 10^{-26}\text{ kg})(3.0 \times 10^5\text{ m/s})}{(1.6 \times 10^{-19}\text{ C})(0.50\text{ T})} = \frac{6.0 \times 10^{-21}}{8.0 \times 10^{-20}} = 0.075\text{ m} = 7.5\text{ cm}.$$
Unit check: $(\text{V/m})/\text{T} = (\text{N/C})/(\text{N}\cdot\text{s}/(\text{C}\cdot\text{m})) = \text{m/s}$, and $(\text{kg}\cdot\text{m/s})/(\text{C}\cdot\text{kg}/(\text{C}\cdot\text{s})) = \text{m}$.

## Limiting cases and validity

- **Parallel motion ($\theta = 0^\circ$ or $180^\circ$):** $\mathbf{v}\times\mathbf{B} = \mathbf{0}$, so the particle coasts in a straight line unaffected by $\mathbf{B}$.
- **Relativistic limit ($v \to c$):** Relativistic momentum $\mathbf{p} = \gamma m\mathbf{v}$ replaces $m\mathbf{v}$, giving $r = \gamma m v / (|q|B)$ and slowing the orbital frequency to $\omega_c = |q|B/(\gamma m)$, which requires synchrotrons to ramp $B$ or modulate RF frequency as particles accelerate.

### Common mistake

Assuming a static magnetic field speeds up a charged particle because the force magnitude $|q|vB$ is large, or forgetting to reverse the right-hand-rule thumb direction when the moving charge is negative (such as an electron).

## Related concepts

This lesson builds on Electric field and field lines and Uniform and nonuniform circular motion. It provides the foundation for Magnetic force and torque on current loops, Biot-Savart law for steady currents and Lenz's law and motional EMF.
