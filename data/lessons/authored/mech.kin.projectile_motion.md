# Projectile motion in uniform gravity

Tossing a stone across a field traces a graceful symmetric arch because gravity pulls purely downward while no horizontal force acts once the stone leaves your hand. Projectile motion illustrates the superposition principle of kinematics: two-dimensional motion under a constant vertical gravitational field decouples completely into constant-velocity horizontal motion and constant-acceleration vertical motion sharing the same time parameter. This idealization accurately predicts trajectories of dense, slow-moving projectiles over short ranges where air resistance, Earth's curvature and planetary rotation are negligible.

## Definition


![Projectile motion trajectory showing initial speed v0, launch angle theta, maximum height and range.](/diagrams/physics/projectile-motion.svg)

Choose a Cartesian coordinate system with horizontal axis $x$ along the launch azimuth and vertical axis $y$ pointing upward, origin at the launch point $(x_0, y_0) = (0, 0)$ unless an initial elevation $h$ is stated. A projectile launches at $t = 0$ with initial speed $v_0$ ($\text{m/s}$, dimension $[L][T]^{-1}$) at elevation angle $\theta$ above the horizontal ($0 \le \theta \le \pi/2$). The constant gravitational acceleration is $\mathbf{g} = -g\hat{\mathbf{j}}$ with $g > 0$ ($\text{m/s}^2$, dimension $[L][T]^{-2}$). The initial velocity components are $v_{0x} = v_0\cos\theta$ and $v_{0y} = v_0\sin\theta$.

## Independent horizontal and vertical components

Because $a_x = 0$ and $a_y = -g$, the two coordinate equations evolve independently:
$$x(t) = (v_0\cos\theta)t, \qquad y(t) = y_0 + (v_0\sin\theta)t - \frac{1}{2}gt^2.$$
The velocity components are $v_x(t) = v_0\cos\theta$ (constant throughout flight) and $v_y(t) = v_0\sin\theta - gt$. At the highest point (apex), $v_y = 0$, while $v_x$ remains $v_0\cos\theta$.

## Flight time, apex height and horizontal range

On level ground ($y_0 = 0$), the projectile reaches its apex at $t_{\text{apex}} = (v_0\sin\theta)/g$ with maximum height
$$H = \frac{v_0^2\sin^2\theta}{2g}.$$
Returning to $y = 0$ takes total flight time $T = 2t_{\text{apex}} = (2v_0\sin\theta)/g$. Multiplying $T$ by the constant horizontal speed gives the level-ground horizontal range:
$$R = v_{0x}T = \frac{v_0^2\sin(2\theta)}{g}.$$

## Parabolic trajectory equation

Eliminating $t = x / (v_0\cos\theta)$ from $y(t)$ yields the spatial path for $y_0 = 0$:
$$y(x) = x\tan\theta - \frac{g}{2v_0^2\cos^2\theta}x^2.$$
This quadratic in $x$ proves that every ideal projectile trajectory in uniform gravity is a downward-opening parabola, and it directly gives the projectile's height at any target horizontal distance $x$.

## Derivation

Start from Newton's kinematic description $\ddot{x} = 0$ and $\ddot{y} = -g$ with initial data $x(0) = 0$, $y(0) = 0$, $\dot{x}(0) = v_0\cos\theta$ and $\dot{y}(0) = v_0\sin\theta$. Integrating once gives $\dot{x}(t) = v_0\cos\theta$ and $\dot{y}(t) = v_0\sin\theta - gt$. Integrating again yields $x(t) = v_0 t\cos\theta$ and $y(t) = v_0 t\sin\theta - \frac{1}{2}gt^2$. Setting $y(T) = 0$ for $T > 0$ gives $T(v_0\sin\theta - \frac{1}{2}gT) = 0$, hence $T = 2v_0\sin\theta / g$. Substituting $T$ into $x(T)$ and applying $2\sin\theta\cos\theta = \sin(2\theta)$ produces $R = v_0^2\sin(2\theta)/g$.

## Worked example

A launch ramp fires a steel sphere from level ground with components $v_{0x} = 15\text{ m/s}$ and $v_{0y} = 20\text{ m/s}$ in uniform gravity $g = 10\text{ m/s}^2$. Find the maximum height, total flight time and horizontal range.

The apex occurs when $v_y = 0$: $t_{\text{apex}} = v_{0y}/g = 20 / 10 = 2\text{ s}$. Maximum height is $H = v_{0y}^2/(2g) = 400 / 20 = 20\text{ m}$. On level ground, the total flight time is $T = 2t_{\text{apex}} = 4\text{ s}$. The horizontal range is $R = v_{0x}T = (15\text{ m/s})(4\text{ s}) = 60\text{ m}$. Check via $R = 2v_{0x}v_{0y}/g = 2(15)(20)/10 = 60\text{ m}$. Dimensional check: $(\text{m/s})^2/(\text{m/s}^2) = \text{m}$.

## Limiting cases and validity

At $\theta = 0$ (horizontal launch from $y_0 = 0$), $T = 0$ and $R = 0$; at $\theta = \pi/2$ (straight up), $R = 0$ and $H = v_0^2/(2g)$. Range peaks at $\theta = \pi/4$ where $\sin(2\theta) = 1$ and complementary angles $\theta$ and $\pi/2 - \theta$ produce identical level-ground ranges. For elevated launches ($y_0 > 0$), $R = v_0^2\sin(2\theta)/g$ no longer holds and the optimal angle drops below $45^\circ$. Aerodynamic drag breaks trajectory symmetry, shortening the descent leg and reducing both $H$ and $R$.

### Common mistake

Learners frequently apply $R = v_0^2\sin(2\theta)/g$ when a projectile launches from a cliff of height $h > 0$ onto lower ground. That formula requires $y_{\text{final}} = y_{\text{initial}}$. For an elevated launch, always solve $y_0 + v_{0y}T - \frac{1}{2}gT^2 = 0$ for the positive root $T$ before computing $x(T) = v_{0x}T$.

## Related concepts

This lesson builds on Acceleration and constant-acceleration kinematics and Vector addition and scalar multiplication. It provides physical preparation for Newton's second law and equation of motion and Linear and quadratic fluid drag.
