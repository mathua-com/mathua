# Velocity in polar and cylindrical coordinates

Many physical systems—a planet orbiting a star, a bead sliding along a rotating wire or fluid swirling inside a pipe—exhibit natural symmetry about an axis or central point. Describing such motion in Cartesian coordinates mixes radial expansion with angular rotation into tangled coupled expressions. Polar coordinates $(r, \theta)$ in the plane and cylindrical coordinates $(r, \theta, z)$ in three dimensions align the basis vectors directly with the local radial, azimuthal and axial directions, separating stretching motion from turning motion cleanly.

## Definition


![Radial and tangential velocity vectors on a circular path.](/diagrams/physics/circular-motion.svg)

In cylindrical coordinates, a point is located by radial distance $r \ge 0$ ($\text{m}$, dimension $[L]$) from the $z$-axis, azimuth angle $\theta$ (dimensionless, radians) measured counterclockwise from the $+x$-axis and axial height $z$ ($\text{m}$). The local right-handed orthonormal triad is
$$\hat{\mathbf{r}} = \cos\theta\,\hat{\mathbf{i}} + \sin\theta\,\hat{\mathbf{j}}, \qquad \hat{\boldsymbol{\theta}} = -\sin\theta\,\hat{\mathbf{i}} + \cos\theta\,\hat{\mathbf{j}}, \qquad \hat{\mathbf{z}} = \hat{\mathbf{k}}.$$
Unlike Cartesian unit vectors, $\hat{\mathbf{r}}$ and $\hat{\boldsymbol{\theta}}$ rotate as the particle's azimuth $\theta(t)$ changes. The position vector is $\mathbf{r} = r\hat{\mathbf{r}} + z\hat{\mathbf{z}}$ and the velocity vector $\mathbf{v} = v_r\hat{\mathbf{r}} + v_\theta\hat{\boldsymbol{\theta}} + v_z\hat{\mathbf{z}}$ has SI units $\text{m/s}$ and dimension $[L][T]^{-1}$.

## Rotating polar basis vectors

Because $\hat{\mathbf{r}}$ and $\hat{\boldsymbol{\theta}}$ depend on $\theta(t)$, their time derivatives are nonzero whenever $\dot{\theta} \neq 0$:
$$\frac{d\hat{\mathbf{r}}}{dt} = \dot{\theta}\hat{\boldsymbol{\theta}}, \qquad \frac{d\hat{\boldsymbol{\theta}}}{dt} = -\dot{\theta}\hat{\mathbf{r}}, \qquad \frac{d\hat{\mathbf{z}}}{dt} = \mathbf{0}.$$
Differentiating a unit vector always produces a vector perpendicular to itself because $\hat{\mathbf{u}}\cdot\hat{\mathbf{u}} = 1$ implies $\hat{\mathbf{u}}\cdot\dot{\hat{\mathbf{u}}} = 0$.

## Radial, transverse and axial velocity components

Differentiating $\mathbf{r} = r\hat{\mathbf{r}} + z\hat{\mathbf{z}}$ yields the cylindrical velocity:
$$\mathbf{v} = \dot{r}\hat{\mathbf{r}} + r\dot{\theta}\hat{\boldsymbol{\theta}} + \dot{z}\hat{\mathbf{z}}.$$
Thus $v_r = \dot{r}$ measures the rate of outward radial motion, $v_\theta = r\dot{\theta}$ measures the transverse swinging speed perpendicular to the radius vector and $v_z = \dot{z}$ measures vertical motion along the symmetry axis.

## Speed and Cartesian component conversion

Since $\{\hat{\mathbf{r}}, \hat{\boldsymbol{\theta}}, \hat{\mathbf{z}}\}$ is orthonormal at every point, the squared speed is simply the sum of squared components:
$$v^2 = \dot{r}^2 + (r\dot{\theta})^2 + \dot{z}^2.$$
Cartesian velocity components follow by projecting onto $\hat{\mathbf{i}}$ and $\hat{\mathbf{j}}$: $v_x = \dot{r}\cos\theta - r\dot{\theta}\sin\theta$ and $v_y = \dot{r}\sin\theta + r\dot{\theta}\cos\theta$.

## Derivation

Express the planar position vector as $\mathbf{r}(t) = r(t)\hat{\mathbf{r}}(\theta(t))$ with $\hat{\mathbf{r}} = \cos\theta\,\hat{\mathbf{i}} + \sin\theta\,\hat{\mathbf{j}}$. Applying the product rule gives
$$\mathbf{v} = \frac{d}{dt}(r\hat{\mathbf{r}}) = \dot{r}\hat{\mathbf{r}} + r\frac{d\hat{\mathbf{r}}}{dt}.$$
Differentiating $\hat{\mathbf{r}}$ via the chain rule yields
$$\frac{d\hat{\mathbf{r}}}{dt} = (-\sin\theta\,\hat{\mathbf{i}} + \cos\theta\,\hat{\mathbf{j}})\dot{\theta} = \dot{\theta}\hat{\boldsymbol{\theta}}.$$
Substituting back and adding the fixed axial term $\frac{d}{dt}(z\hat{\mathbf{z}}) = \dot{z}\hat{\mathbf{z}}$ gives $\mathbf{v} = \dot{r}\hat{\mathbf{r}} + r\dot{\theta}\hat{\boldsymbol{\theta}} + \dot{z}\hat{\mathbf{z}}$.

## Worked example

A bead slides outward along a horizontal rotating rod while the rod turns at constant angular velocity $\dot{\theta} = 4\text{ rad/s}$. At the instant when $r = 3\text{ m}$, the bead slides radially outward at $\dot{r} = 5\text{ m/s}$ and climbs no vertical axis ($\dot{z} = 0$). Compute the radial velocity, transverse velocity and total speed of the bead.

The radial component is $v_r = \dot{r} = 5\text{ m/s}$. The transverse component is $v_\theta = r\dot{\theta} = (3\text{ m})(4\text{ rad/s}) = 12\text{ m/s}$. Because $\hat{\mathbf{r}}$ and $\hat{\boldsymbol{\theta}}$ are orthogonal, the total speed is
$$v = \sqrt{v_r^2 + v_\theta^2} = \sqrt{5^2 + 12^2} = \sqrt{25 + 144} = \sqrt{169} = 13\text{ m/s}.$$
Dimensional check: $r\dot{\theta}$ has dimension $[L][T]^{-1} = \text{m/s}$, matching $\dot{r}$.

## Limiting cases and validity

When $r = R$ is constant ($\dot{r} = 0$) and $\dot{z} = 0$, the expression reduces to $\mathbf{v} = R\dot{\theta}\hat{\boldsymbol{\theta}}$, recovering circular motion. When $\dot{\theta} = 0$ and $\dot{z} = 0$, the particle moves purely radially along a fixed ray with $\mathbf{v} = \dot{r}\hat{\mathbf{r}}$. At the coordinate singularity $r = 0$, the azimuth $\theta$ and unit vectors $\hat{\mathbf{r}}, \hat{\boldsymbol{\theta}}$ are undefined, so trajectories passing directly through the origin are best analyzed in Cartesian coordinates near $r = 0$.

### Common mistake

A frequent error is writing $\mathbf{v} = \dot{r}\hat{\mathbf{r}} + \dot{\theta}\hat{\boldsymbol{\theta}}$, omitting the factor of $r$ in the transverse component. Check dimensions immediately: $\dot{\theta}$ has units $\text{s}^{-1}$, not $\text{m/s}$, so it can never be a linear velocity without multiplying by the radial distance $r$.

## Related concepts

This lesson builds on Uniform and nonuniform circular motion and The slope of a polar curve. It directly prepares Acceleration in polar and cylindrical coordinates.
