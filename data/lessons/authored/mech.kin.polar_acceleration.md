# Acceleration in polar and cylindrical coordinates

Differentiating the polar velocity vector a second time reveals two subtle kinematic terms that never appear in Cartesian coordinates: the inward centripetal term $-r\dot{\theta}^2\hat{\mathbf{r}}$ and the transverse coupling term $2\dot{r}\dot{\theta}\hat{\boldsymbol{\theta}}$, known in rotating-frame language as the Coriolis acceleration. Both arise purely because the basis vectors $\hat{\mathbf{r}}$ and $\hat{\boldsymbol{\theta}}$ rotate with the particle. Mastering polar acceleration is essential for analyzing planetary orbits, beads on spinning rods and constrained motion in cylindrical geometry.

## Definition


![Inward centripetal acceleration pointing toward the center of curvature.](/diagrams/physics/circular-motion.svg)

In cylindrical coordinates $(r, \theta, z)$ with local orthonormal basis $(\hat{\mathbf{r}}, \hat{\boldsymbol{\theta}}, \hat{\mathbf{z}})$, the acceleration vector $\mathbf{a} = d\mathbf{v}/dt = a_r\hat{\mathbf{r}} + a_\theta\hat{\boldsymbol{\theta}} + a_z\hat{\mathbf{z}}$ has dimension $[L][T]^{-2}$ and SI unit $\text{m/s}^2$. Here $r \ge 0$ is radial distance ($\text{m}$), $\dot{r}$ is radial speed ($\text{m/s}$), $\ddot{r}$ is the second time derivative of $r$ ($\text{m/s}^2$), $\dot{\theta}$ is angular velocity ($\text{rad/s}$), $\ddot{\theta}$ is angular acceleration ($\text{rad/s}^2$) and $\ddot{z}$ is axial acceleration ($\text{m/s}^2$). Outward radial and counterclockwise azimuthal directions are positive.

## Radial acceleration and centripetal coupling

The radial component of acceleration is
$$a_r = \ddot{r} - r\dot{\theta}^2.$$
Even when $r$ is constant ($\ddot{r} = 0$), a nonzero angular velocity produces an inward radial acceleration $-r\dot{\theta}^2$. Conversely, a particle moving along a straight line that misses the origin has $\mathbf{a} = \mathbf{0}$, so $\ddot{r} = r\dot{\theta}^2 > 0$: the radial coordinate accelerates outward to cancel the centripetal term.

## Transverse acceleration and the Coriolis term

The azimuthal (transverse) component of acceleration is
$$a_\theta = r\ddot{\theta} + 2\dot{r}\dot{\theta}.$$
The first term $r\ddot{\theta}$ reflects angular acceleration at fixed radius. The second term $2\dot{r}\dot{\theta}$ has two equal contributions: one from the changing radius multiplying $\dot{\theta}$ as the particle moves to a faster or slower transverse circle, and one from the rotating radial velocity vector $\dot{r}\hat{\mathbf{r}}$ turning into the $\hat{\boldsymbol{\theta}}$ direction. Notice the identity $r a_\theta = \frac{d}{dt}(r^2\dot{\theta})$, which connects zero transverse force directly to conservation of angular momentum.

## Cylindrical acceleration magnitude and special motions

Combining all three orthogonal components gives the full cylindrical acceleration:
$$\mathbf{a} = (\ddot{r} - r\dot{\theta}^2)\hat{\mathbf{r}} + (r\ddot{\theta} + 2\dot{r}\dot{\theta})\hat{\boldsymbol{\theta}} + \ddot{z}\hat{\mathbf{z}},$$
with total magnitude $a = \sqrt{a_r^2 + a_\theta^2 + a_z^2}$.

## Derivation

Start from $\mathbf{v} = \dot{r}\hat{\mathbf{r}} + r\dot{\theta}\hat{\boldsymbol{\theta}} + \dot{z}\hat{\mathbf{z}}$ and differentiate with respect to time using $\dot{\hat{\mathbf{r}}} = \dot{\theta}\hat{\boldsymbol{\theta}}$, $\dot{\hat{\boldsymbol{\theta}}} = -\dot{\theta}\hat{\mathbf{r}}$ and $\dot{\hat{\mathbf{z}}} = \mathbf{0}$:
$$\mathbf{a} = \ddot{r}\hat{\mathbf{r}} + \dot{r}(\dot{\theta}\hat{\boldsymbol{\theta}}) + \dot{r}\dot{\theta}\hat{\boldsymbol{\theta}} + r\ddot{\theta}\hat{\boldsymbol{\theta}} + r\dot{\theta}(-\dot{\theta}\hat{\mathbf{r}}) + \ddot{z}\hat{\mathbf{z}}.$$
Collecting coefficients of $\hat{\mathbf{r}}$, $\hat{\boldsymbol{\theta}}$ and $\hat{\mathbf{z}}$ produces
$$\mathbf{a} = (\ddot{r} - r\dot{\theta}^2)\hat{\mathbf{r}} + (r\ddot{\theta} + 2\dot{r}\dot{\theta})\hat{\boldsymbol{\theta}} + \ddot{z}\hat{\mathbf{z}}.$$

## Worked example

A robotic arm extends radially while rotating in a horizontal plane ($\ddot{z} = 0$). At a given instant, $r = 2\text{ m}$, $\dot{r} = 3\text{ m/s}$, $\ddot{r} = 4\text{ m/s}^2$, $\dot{\theta} = 2\text{ rad/s}$ and $\ddot{\theta} = 1\text{ rad/s}^2$. Find $a_r$, $a_\theta$ and the acceleration magnitude.

Evaluate the radial component:
$$a_r = \ddot{r} - r\dot{\theta}^2 = 4 - (2)(2)^2 = 4 - 8 = -4\text{ m/s}^2.$$
Evaluate the transverse component:
$$a_\theta = r\ddot{\theta} + 2\dot{r}\dot{\theta} = (2)(1) + 2(3)(2) = 2 + 12 = 14\text{ m/s}^2.$$
Check dimensions: $\ddot{r}$, $r\dot{\theta}^2$, $r\ddot{\theta}$ and $2\dot{r}\dot{\theta}$ all carry dimension $[L][T]^{-2} = \text{m/s}^2$. The magnitude is $a = \sqrt{(-4)^2 + 14^2} = \sqrt{16 + 196} = \sqrt{212} \approx 14.56\text{ m/s}^2$.

## Limiting cases and validity

When $r = R$ is constant ($\dot{r} = \ddot{r} = 0$) and $\ddot{z} = 0$, $a_r = -R\dot{\theta}^2$ and $a_\theta = R\ddot{\theta}$, recovering nonuniform circular motion. When $\dot{\theta} = \ddot{\theta} = 0$, the formula simplifies to $\mathbf{a} = \ddot{r}\hat{\mathbf{r}} + \ddot{z}\hat{\mathbf{z}}$, straight radial-axial motion. As with polar velocity, the cylindrical basis is singular along the line $r = 0$, where Cartesian coordinates must be used instead.

### Common mistake

Students routinely forget the factor of 2 in the transverse term $2\dot{r}\dot{\theta}$, writing $r\ddot{\theta} + \dot{r}\dot{\theta}$ instead. One contribution $\dot{r}\dot{\theta}$ comes from differentiating $r$ inside $r\dot{\theta}\hat{\boldsymbol{\theta}}$ and the second identical contribution comes from differentiating $\hat{\mathbf{r}}$ inside $\dot{r}\hat{\mathbf{r}}$. Both are mandatory.

## Related concepts

This lesson builds on Velocity in polar and cylindrical coordinates and Product rule. It supports Kinematic constraints and degrees of freedom and Rotating reference frames and fictitious forces.
