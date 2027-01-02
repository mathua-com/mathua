# Tangential and normal acceleration components

When a roller coaster climbs a loop or a race car negotiates a winding chicane, the most informative way to resolve acceleration is not along fixed north-south axes but along the curve itself. Intrinsic (path or Frenet-Serret) coordinates attach a moving unit tangent vector directly along the instantaneous direction of travel and a principal normal vector pointing toward the center of curvature. This decomposition separates acceleration into one piece that changes the particle's speed and a perpendicular piece that bends the trajectory.

## Definition


![Tangential and normal acceleration directions along a curved path.](/diagrams/physics/circular-motion.svg)

Let $s(t)$ be the arc length ($\text{m}$, dimension $[L]$) measured along a smooth space curve $\mathbf{r}(s)$ and let $v(t) = ds/dt > 0$ be the speed ($\text{m/s}$). The unit tangent vector is $\hat{\mathbf{T}} = \mathbf{v}/v = d\mathbf{r}/ds$. Where the path bends, the curvature is $\kappa = \|d\hat{\mathbf{T}}/ds\| \ge 0$ ($\text{m}^{-1}$, dimension $[L]^{-1}$), the radius of curvature is $\rho = 1/\kappa$ ($\text{m}$, dimension $[L]$) and the principal unit normal vector is $\hat{\mathbf{N}} = (1/\kappa)\,d\hat{\mathbf{T}}/ds$, pointing strictly toward the concave side of the bend. Acceleration decomposes as $\mathbf{a} = a_T\hat{\mathbf{T}} + a_N\hat{\mathbf{N}}$ in $\text{m/s}^2$.

## Tangential acceleration and speed change

The tangential component is simply the time derivative of scalar speed:
$$a_T = \frac{dv}{dt} = \frac{\mathbf{a}\cdot\mathbf{v}}{v}.$$
Positive $a_T$ means the particle is speeding up along its path, negative $a_T$ means it is slowing down and $a_T = 0$ means the speed is instantaneously stationary (constant speed or a local extremum of speed).

## Normal acceleration and radius of curvature

The normal component is always nonnegative and depends on speed and local curvature:
$$a_N = \kappa v^2 = \frac{v^2}{\rho} = \frac{\|\mathbf{v} \times \mathbf{a}\|}{v}.$$
Because $\hat{\mathbf{T}} \perp \hat{\mathbf{N}}$, total acceleration satisfies $a^2 = a_T^2 + a_N^2$, which provides the practical algebraic formula $a_N = \sqrt{\|\mathbf{a}\|^2 - a_T^2}$ whenever $\mathbf{v}$ and $\mathbf{a}$ are known in Cartesian components.

## Curvature of planar paths from Cartesian coordinates

For a planar trajectory $y = f(x)$, the local radius of curvature is
$$\rho = \frac{\left[1 + (y')^2\right]^{3/2}}{|y''|}.$$
At a crest or trough where $y' = 0$, this simplifies cleanly to $\rho = 1/|y''|$, allowing immediate evaluation of $a_N = v^2|y''|$ at the apex of a projectile parabola or hilltop.

## Derivation

Write the velocity as $\mathbf{v}(t) = v(t)\hat{\mathbf{T}}(s(t))$. Differentiate with respect to time using the product rule and the chain rule $d/dt = (ds/dt)\,d/ds = v\,d/ds$:
$$\mathbf{a} = \frac{d\mathbf{v}}{dt} = \frac{dv}{dt}\hat{\mathbf{T}} + v\frac{d\hat{\mathbf{T}}}{ds}\frac{ds}{dt} = \frac{dv}{dt}\hat{\mathbf{T}} + v^2(\kappa\hat{\mathbf{N}}) = \frac{dv}{dt}\hat{\mathbf{T}} + \frac{v^2}{\rho}\hat{\mathbf{N}}.$$
Taking the dot product with $\hat{\mathbf{T}} = \mathbf{v}/v$ isolates $a_T = (\mathbf{a}\cdot\mathbf{v})/v$, and taking the cross product with $\mathbf{v} = v\hat{\mathbf{T}}$ yields $\mathbf{v}\times\mathbf{a} = v a_N (\hat{\mathbf{T}}\times\hat{\mathbf{N}})$, so $a_N = \|\mathbf{v}\times\mathbf{a}\|/v$.

## Worked example

At a certain instant, a drone flies with Cartesian velocity $\mathbf{v} = (6, 8, 0)\text{ m/s}$ and acceleration $\mathbf{a} = (5, 0, 0)\text{ m/s}^2$. Find its tangential acceleration $a_T$, normal acceleration $a_N$ and instantaneous radius of curvature $\rho$.

First compute the speed: $v = \sqrt{6^2 + 8^2} = \sqrt{100} = 10\text{ m/s}$. Project $\mathbf{a}$ onto $\hat{\mathbf{T}}$:
$$a_T = \frac{\mathbf{a}\cdot\mathbf{v}}{v} = \frac{5(6) + 0(8)}{10} = \frac{30}{10} = 3\text{ m/s}^2.$$
Compute the normal component from $\|\mathbf{a}\| = 5\text{ m/s}^2$:
$$a_N = \sqrt{a^2 - a_T^2} = \sqrt{5^2 - 3^2} = \sqrt{16} = 4\text{ m/s}^2.$$
Finally, solve $a_N = v^2/\rho$ for the radius of curvature:
$$\rho = \frac{v^2}{a_N} = \frac{10^2}{4} = 25\text{ m}.$$
Dimensional check: $(\text{m/s})^2/(\text{m/s}^2) = \text{m}$.

## Limiting cases and validity

On a straight line, $\kappa = 0$ ($\rho \to \infty$), so $a_N = 0$ and $\mathbf{a} = (dv/dt)\hat{\mathbf{T}}$. On a circle of constant radius $R$, $\rho = R$ everywhere, recovering $a_N = v^2/R$ and $a_T = R\alpha$. The Frenet frame $(\hat{\mathbf{T}}, \hat{\mathbf{N}})$ breaks down at inflection points where $\kappa = 0$ (where $\hat{\mathbf{N}}$ flips discontinuously) and at moments of rest $v = 0$ where $\hat{\mathbf{T}}$ is undefined.

### Common mistake

Students frequently confuse $dv/dt$ (the derivative of scalar speed, which is $a_T$) with $\|d\mathbf{v}/dt\|$ (the magnitude of the acceleration vector, $\sqrt{a_T^2 + a_N^2}$). In uniform circular motion, $dv/dt = 0$ even though $\|d\mathbf{v}/dt\| = v^2/R > 0$.

## Related concepts

This lesson builds on Uniform and nonuniform circular motion and Curvature. It reinforces polar kinematics and rigid-body path constraints across classical mechanics.
