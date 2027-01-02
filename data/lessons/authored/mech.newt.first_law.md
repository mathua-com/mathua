# Inertia and Newton's first law

Everyday friction makes coasting objects stop, creating the false impression that sustained force is required to keep a body moving. Galileo and Newton overturned this intuition: in the absence of net external interaction, a body maintains a constant velocity forever—whether at rest or gliding at steady speed along a straight line. Newton's first law does far more than state the special case $\mathbf{F} = \mathbf{0}$ of the second law: it defines the class of inertial reference frames in which the laws of Newtonian dynamics take their canonical form without fictitious forces.

## Definition


![Free-body diagram of a mass on an inclined plane showing weight mg, normal force N and friction f.](/diagrams/physics/free-body-inclined-plane.svg)

A reference frame $S$ is an inertial frame if every free particle (one subject to zero net external force, $\sum \mathbf{F}_{\text{ext}} = \mathbf{0}$) moves with constant velocity $\mathbf{v} = \text{const}$ (zero acceleration $\mathbf{a} = \mathbf{0}$). Force $\mathbf{F}$ has dimension $[M][L][T]^{-2}$ and SI unit newton ($\text{N} = \text{kg}\cdot\text{m/s}^2$). Inertia is the intrinsic resistance of a body to changes in velocity, quantified by its inertial mass $m > 0$ ($\text{kg}$, dimension $[M]$). Translational equilibrium occurs whenever $\sum \mathbf{F} = \mathbf{0}$, which holds both for a body at rest ($\mathbf{v} = \mathbf{0}$) and for a body in uniform rectilinear motion ($\mathbf{v} = \mathbf{v}_0 \neq \mathbf{0}$).

## Inertial frames and force-free motion

Because any frame $S'$ moving at constant velocity $\mathbf{V}$ relative to an inertial frame $S$ preserves $\mathbf{a}' = \mathbf{a} = \mathbf{0}$, inertial frames form an infinite family connected by Galilean transformations. Conversely, an accelerating elevator or a rotating carousel is noninertial: a free puck released on a spinning turntable appears to curve sideways despite zero real horizontal force, signaling that the frame itself accelerates.

## Translational equilibrium and balancing forces

When several concurrent forces $\mathbf{F}_1, \mathbf{F}_2, \dots, \mathbf{F}_k$ act on a particle moving at constant velocity in an inertial frame, Newton's first law requires every Cartesian component to vanish separately:
$$\sum_{i=1}^{k} F_{ix} = 0, \qquad \sum_{i=1}^{k} F_{iy} = 0, \qquad \sum_{i=1}^{k} F_{iz} = 0.$$
Thus any unknown balancing force is uniquely fixed by the negative vector sum of all other forces: $\mathbf{F}_{\text{bal}} = -\sum_{i=1}^{k-1} \mathbf{F}_i$.

## Distinguishing zero net force from zero motion

A common operational test of Newton's first law compares two particles with different speeds: a cargo sled pulled across ice at constant $v = 8\text{ m/s}$ against $120\text{ N}$ of kinetic friction experiences the exact same zero net force as a stationary sled with zero pull. Constant velocity implies zero net force, regardless of how large the speed is.

## Derivation

Suppose a particle is isolated far from all other matter so $\mathbf{F}_{\text{net}} = \mathbf{0}$ in an inertial frame $S$, giving $\mathbf{r}(t) = \mathbf{r}_0 + \mathbf{v}_0 t$. Now transform to a second frame $S'$ moving with arbitrary translational motion $\mathbf{R}(t)$ relative to $S$, so $\mathbf{r}'(t) = \mathbf{r}(t) - \mathbf{R}(t)$. Differentiating twice yields $\ddot{\mathbf{r}}' = -\ddot{\mathbf{R}}(t)$. Hence the free particle obeys Newton's first law ($\ddot{\mathbf{r}}' = \mathbf{0}$) in $S'$ if and only if $\ddot{\mathbf{R}}(t) = \mathbf{0}$, meaning $\mathbf{R}(t) = \mathbf{R}_0 + \mathbf{V}t$ with constant $\mathbf{V}$. This proves the equivalence of Newton's first law and Galilean frame invariance.

## Worked example

An autonomous inspection drone cruises horizontally at constant velocity $\mathbf{v} = (12, 0, 0)\text{ m/s}$ in still air (an inertial frame with $+x$ forward and $+y$ upward). Three forces act on the drone: gravity $\mathbf{W} = (0, -45, 0)\text{ N}$, aerodynamic drag $\mathbf{F}_d = (-18, 0, 0)\text{ N}$ and rotor thrust $\mathbf{T} = (T_x, T_y, 0)\text{ N}$. Find $T_x$, $T_y$ and the magnitude of the thrust.

Because velocity is constant, $\mathbf{a} = \mathbf{0}$ and Newton's first law requires $\sum F_x = 0$ and $\sum F_y = 0$. Along $x$: $T_x - 18 = 0 \implies T_x = 18\text{ N}$. Along $y$: $T_y - 45 = 0 \implies T_y = 45\text{ N}$. The thrust magnitude is
$$\|\mathbf{T}\| = \sqrt{18^2 + 45^2} = \sqrt{324 + 2025} = \sqrt{2349} \approx 48.47\text{ N}.$$
Dimensional check: each term has SI unit $\text{N} = \text{kg}\cdot\text{m/s}^2$, matching $\|\mathbf{T}\|$.

## Limiting cases and validity

If drag vanishes ($F_d \to 0$), horizontal thrust $T_x \to 0$ even though the drone continues cruising at $12\text{ m/s}$ forever. If the drone is instead observed from a truck accelerating forward at $a_0$, a free object accelerates backward at $-a_0$, so the truck is not an inertial frame. On Earth's surface, the laboratory frame is only approximately inertial because planetary rotation introduces tiny Coriolis and centrifugal accelerations of order $0.03\text{ m/s}^2$ or less.

### Common mistake

Students frequently assume a forward net force is needed to maintain constant forward velocity, or conclude that a thrust greater than drag is required to cruise at $12\text{ m/s}$. Excess thrust produces acceleration; steady cruising speed requires thrust to equal drag exactly.

## Related concepts

This lesson builds on Galilean relative velocity and frames. It leads directly to Newton's second law and equation of motion and contrasts with Rotating reference frames and fictitious forces.
