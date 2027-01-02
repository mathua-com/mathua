# Magnetic force and torque on current loops

Electric current in a metallic wire consists of countless mobile charge carriers drifting together through the lattice. When the wire sits in a magnetic field, the Lorentz force on each moving carrier transfers via collisions to the conductor as a whole, producing a macroscopic magnetic force on the wire. While a closed current loop in a uniform magnetic field experiences zero net translational force, opposite sides of the loop are pushed in opposite directions, creating a net magnetic torque. This torque is the working principle of electric motors, galvanometers and magnetic compass needles.

## Magnetic force on a straight current-carrying wire


![Magnetic Lorentz force F = q v x B perpendicular to both velocity and magnetic field.](/diagrams/physics/magnetic-lorentz-force.svg)

A straight rigid wire segment of displacement vector $\mathbf{L}$ (directed along the conventional current $I$) immersed in a uniform magnetic field $\mathbf{B}$ experiences the Laplace magnetic force
$$\mathbf{F} = I (\mathbf{L} \times \mathbf{B}), \qquad F = I L B \sin\theta,$$
where $\theta$ is the angle between $\mathbf{L}$ and $\mathbf{B}$. For a curved wire in a nonuniform field, integrate $d\mathbf{F} = I\,d\mathbf{l} \times \mathbf{B}$ along the path.

## Magnetic dipole moment and torque on a current loop

A planar coil of $N$ turns, area $A$ and current $I$ has magnetic dipole moment $\boldsymbol{\mu} = N I A \hat{\mathbf{n}}$, where the area unit normal $\hat{\mathbf{n}}$ is given by curling the right-hand fingers along the current direction. In a uniform magnetic field $\mathbf{B}$, the loop feels a twisting torque
$$\boldsymbol{\tau} = \boldsymbol{\mu} \times \mathbf{B}, \qquad \tau = N I A B \sin\theta,$$
where $\theta$ is the angle between the loop normal $\hat{\mathbf{n}}$ and $\mathbf{B}$. Torque vanishes when the loop normal aligns with $\mathbf{B}$ ($\theta = 0^\circ$) and peaks when the plane of the loop is parallel to $\mathbf{B}$ ($\theta = 90^\circ$).

## Force per unit length between parallel current-carrying wires

Two long, straight parallel wires separated by distance $d$ carrying steady currents $I_1$ and $I_2$ exert equal and opposite magnetic forces per unit length:
$$\frac{F}{L} = \frac{\mu_0 I_1 I_2}{2\pi d}, \qquad \mu_0 = 4\pi \times 10^{-7}\text{ T}\cdot\text{m/A}.$$
Parallel currents flowing in the same direction **attract** each other; antiparallel currents flowing in opposite directions **repel**.

## Definition

The magnetic force element on steady current $I$ along path element $d\mathbf{l}$ is $d\mathbf{F} = I\,d\mathbf{l}\times\mathbf{B}$ (SI unit $\text{N}$). The magnetic dipole moment $\boldsymbol{\mu} = N I \mathbf{A}$ has SI unit $\text{A}\cdot\text{m}^2 = \text{J/T}$ (dimension $\text{I}\cdot\text{L}^2$). Magnetic torque $\boldsymbol{\tau} = \boldsymbol{\mu}\times\mathbf{B}$ has unit $\text{N}\cdot\text{m}$ ($\text{M}\cdot\text{L}^2\cdot\text{T}^{-2}$). Orientation convention: $\hat{\mathbf{n}}$ obeys the right-hand circulation rule with respect to conventional current $I$.

## Derivation

Consider a straight wire of cross-sectional area $A_w$ and length $L$ containing mobile carrier density $n$ with charge $q$ and drift velocity $\mathbf{v}_d$ along $\hat{\mathbf{L}}$. The number of carriers inside is $N_c = n A_w L$, and each feels magnetic force $q(\mathbf{v}_d \times \mathbf{B})$. Summing over all carriers gives
$$\mathbf{F} = (n A_w L)\,q(\mathbf{v}_d \times \mathbf{B}) = (n q v_d A_w)(\mathbf{L}\times\mathbf{B}) = I(\mathbf{L}\times\mathbf{B}).$$
Now place a rectangular loop of width $a$ and height $b$ carrying current $I$ in uniform $\mathbf{B}$ with loop normal $\hat{\mathbf{n}}$ at angle $\theta$ from $\mathbf{B}$. The two vertical sides of length $b$ experience equal and opposite forces $F = I b B$ separated by lever arm $a\sin\theta$, producing torque magnitude $\tau = (I b B)(a\sin\theta) = I(ab)B\sin\theta = I A B\sin\theta$. Multiplying by $N$ tightly wound turns yields $\boldsymbol{\tau} = N I \mathbf{A}\times\mathbf{B} = \boldsymbol{\mu}\times\mathbf{B}$.

## Worked example

A rectangular coil of $N = 20$ turns, width $a = 0.15\text{ m}$ and height $b = 0.20\text{ m}$ carries $I = 4.0\text{ A}$ in a uniform magnetic field $B = 0.35\text{ T}$. The normal to the coil makes angle $\theta = 30^\circ$ with $\mathbf{B}$. Find the magnetic dipole moment $\mu$ and torque magnitude $\tau$.

1. Loop area: $A = ab = (0.15\text{ m})(0.20\text{ m}) = 0.030\text{ m}^2$.
2. Magnetic dipole moment:
$$\mu = N I A = (20)(4.0\text{ A})(0.030\text{ m}^2) = 2.40\text{ A}\cdot\text{m}^2.$$
3. Magnetic torque magnitude:
$$\tau = \mu B \sin 30^\circ = (2.40\text{ A}\cdot\text{m}^2)(0.35\text{ T})(0.5) = 0.42\text{ N}\cdot\text{m}.$$
Unit check: $(\text{A}\cdot\text{m}^2)(\text{N}/(\text{A}\cdot\text{m})) = \text{N}\cdot\text{m}$.

## Limiting cases and validity

- **Arbitrary closed loop in uniform $\mathbf{B}$:** Because $\mathbf{F}_{\text{net}} = I\left(\oint d\mathbf{l}\right)\times\mathbf{B} = \mathbf{0}$, any closed planar or nonplanar current loop feels zero net force in a uniform magnetic field (only torque).
- **Nonuniform field limit:** If $\mathbf{B}$ has a spatial gradient, the loop also experiences a net translational force $\mathbf{F} = \nabla(\boldsymbol{\mu}\cdot\mathbf{B})$—the principle behind the Stern-Gerlach experiment.
- **Finite-wire parallel force:** $F/L = \mu_0 I_1 I_2/(2\pi d)$ requires wire length $L \gg d$ so end effects are negligible.

### Common mistake

Using the angle between the *plane* of the loop and $\mathbf{B}$ in $\tau = N I A B \sin\theta$ instead of the angle between the *area normal* $\hat{\mathbf{n}}$ and $\mathbf{B}$ (when the loop plane is parallel to $\mathbf{B}$, $\theta = 90^\circ$ and torque is maximum, not zero!).

## Related concepts

This lesson builds on Magnetic Lorentz force and cyclotron motion and Torque and angular momentum of a particle. It underlies electric motor design, galvanometers and magnetic dipole mechanics.
