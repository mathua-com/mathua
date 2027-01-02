# Uniform and nonuniform circular motion

A satellite orbiting a planet, a car rounding a highway curve and a point on a spinning turbine blade all move along circular paths. Even when the speed stays completely constant, the velocity vector continuously turns inward, which requires a nonzero inward acceleration called centripetal acceleration. When the rotation rate itself changes, an additional tangential acceleration acts along the rim. Circular kinematics introduces angular position, angular velocity and angular acceleration so rotational motion can be described cleanly in terms of radius and angle.

## Definition


![Circular orbit showing tangential velocity v perpendicular to centripetal acceleration v squared over r.](/diagrams/physics/circular-motion.svg)

Consider a particle constrained to a circle of constant radius $R > 0$ ($\text{m}$, dimension $[L]$) centered at the origin in the $xy$-plane. Its angular position $\theta(t)$ is measured counterclockwise from the positive $x$-axis in radians (dimensionless). Angular velocity is $\omega = d\theta/dt$ ($\text{rad/s}$, dimension $[T]^{-1}$) and angular acceleration is $\alpha = d\omega/dt = d^2\theta/dt^2$ ($\text{rad/s}^2$, dimension $[T]^{-2}$). Arc length along the circle is $s = R\theta$, linear speed is $v = R|\omega|$, tangential acceleration is $a_t = R\alpha$ and inward centripetal (radial) acceleration has magnitude $a_c = v^2/R = \omega^2 R$ ($\text{m/s}^2$).

## Angular kinematics and linear-angular links

For uniform circular motion ($\omega = \text{const}$, $\alpha = 0$), the period $T = 2\pi/|\omega|$ is the time per revolution and the frequency is $f = 1/T = |\omega|/(2\pi)$ in hertz ($\text{Hz} = \text{s}^{-1}$). Under constant angular acceleration $\alpha$, the angular variables obey exact analogs of one-dimensional linear kinematics:
$$\omega(t) = \omega_0 + \alpha t, \qquad \theta(t) = \theta_0 + \omega_0 t + \frac{1}{2}\alpha t^2, \qquad \omega^2 = \omega_0^2 + 2\alpha\Delta\theta.$$

## Centripetal acceleration in uniform circular motion

At constant speed $v$, the velocity vector rotates through angle $\Delta\theta = \omega\Delta t$ without changing length. Its change points toward the center of the circle with magnitude $a_c = v^2/R = \omega^2 R$. Doubling speed at fixed radius quadruples the required centripetal acceleration, while doubling radius at fixed linear speed halves it.

## Nonuniform circular motion and total acceleration

When the particle speeds up or slows down along the circle, the acceleration decomposes into two orthogonal parts: tangential acceleration $\mathbf{a}_t = R\alpha\hat{\boldsymbol{\theta}}$ (changing speed) and centripetal acceleration $\mathbf{a}_c = -\omega^2 R\hat{\mathbf{r}}$ (changing direction). Because $\hat{\mathbf{r}} \perp \hat{\boldsymbol{\theta}}$, the magnitude of total acceleration is
$$a = \sqrt{a_t^2 + a_c^2} = R\sqrt{\alpha^2 + \omega^4}.$$

## Derivation

Write the position vector as $\mathbf{r}(t) = R\cos\theta(t)\,\hat{\mathbf{i}} + R\sin\theta(t)\,\hat{\mathbf{j}}$. Differentiate using the chain rule with $\dot{\theta} = \omega$:
$$\mathbf{v}(t) = \dot{\mathbf{r}} = R\omega(-\sin\theta\,\hat{\mathbf{i}} + \cos\theta\,\hat{\mathbf{j}}) = R\omega\hat{\boldsymbol{\theta}}.$$
Notice $\mathbf{r}\cdot\mathbf{v} = 0$, confirming velocity is tangent to the circle. Differentiating a second time with the product and chain rules gives:
$$\mathbf{a}(t) = \dot{\mathbf{v}} = R\alpha(-\sin\theta\,\hat{\mathbf{i}} + \cos\theta\,\hat{\mathbf{j}}) - R\omega^2(\cos\theta\,\hat{\mathbf{i}} + \sin\theta\,\hat{\mathbf{j}}) = R\alpha\hat{\boldsymbol{\theta}} - R\omega^2\hat{\mathbf{r}}.$$
The two orthogonal unit vectors directly separate tangential acceleration $R\alpha$ from inward centripetal acceleration $R\omega^2 = v^2/R$.

## Worked example

A centrifuge rotor of radius $R = 0.5\text{ m}$ accelerates uniformly from rest at $\alpha = 6\text{ rad/s}^2$. Find the angular speed, tangential acceleration, centripetal acceleration and total acceleration magnitude of a sample at the rim at $t = 2\text{ s}$.

At $t = 2\text{ s}$, $\omega = 0 + (6\text{ rad/s}^2)(2\text{ s}) = 12\text{ rad/s}$. The tangential acceleration is $a_t = R\alpha = (0.5\text{ m})(6\text{ rad/s}^2) = 3\text{ m/s}^2$. The centripetal acceleration is $a_c = R\omega^2 = (0.5\text{ m})(12\text{ rad/s})^2 = 72\text{ m/s}^2$. Wait: check units: radians are dimensionless, so $\text{m}\cdot\text{s}^{-2} = \text{m/s}^2$. The total acceleration magnitude is $a = \sqrt{3^2 + 72^2} = \sqrt{9 + 5184} = \sqrt{5193} \approx 72.06\text{ m/s}^2$.

## Limiting cases and validity

When $\alpha = 0$, $a_t = 0$ and the acceleration is purely centripetal with $a = v^2/R$. When $R \to \infty$ at fixed $v$, $a_c = v^2/R \to 0$, recovering straight-line motion. If the radius varies with time ($\dot{R} \neq 0$), the path is no longer circular and full polar kinematics with radial velocity and Coriolis-type cross terms is required.

### Common mistake

Students sometimes state that an object moving at constant speed in a circle has zero acceleration, or they treat "centripetal force" as a separate physical interaction added to a free-body diagram. Centripetal acceleration is purely a kinematic consequence of curved motion; real forces such as tension, gravity or friction supply the required inward net force $mv^2/R$.

## Related concepts

This lesson builds on Position, displacement and velocity in mechanics and Derivatives of sine and cosine. It leads directly to Velocity in polar and cylindrical coordinates, Tangential and normal acceleration components and Magnetic Lorentz force and cyclotron motion.
