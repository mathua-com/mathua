# Position, displacement and velocity in mechanics

Tracking how an object moves through space begins by anchoring a coordinate origin and measuring where the object sits at each instant of time. Position locates a particle relative to that chosen reference point, displacement captures the directed straight-line change between two positions and velocity quantifies how rapidly position changes in magnitude and direction. These kinematic quantities describe motion purely geometrically without yet invoking forces or mass and they remain exact throughout classical mechanics provided the object is well approximated as a point particle moving far below the speed of light.

## Definition


![Parabolic projectile trajectory showing launch velocity, apex velocity components, gravity and range.](/diagrams/physics/projectile-motion.svg)

Let $\mathbf{r}(t) = x(t)\hat{\mathbf{i}} + y(t)\hat{\mathbf{j}} + z(t)\hat{\mathbf{k}}$ denote the position vector of a particle at time $t$ in a fixed Cartesian inertial frame with origin $O$. Position has dimension $[L]$ and SI unit meter ($\text{m}$), while time $t$ has dimension $[T]$ and SI unit second ($\text{s}$). Over an interval $[t_1, t_2]$ with $\Delta t = t_2 - t_1 > 0$, the displacement vector is $\Delta \mathbf{r} = \mathbf{r}(t_2) - \mathbf{r}(t_1)$ in meters. The average velocity is $\mathbf{v}_{\text{avg}} = \Delta \mathbf{r} / \Delta t$ and the instantaneous velocity is the time derivative $\mathbf{v}(t) = d\mathbf{r}/dt$, both with dimension $[L][T]^{-1}$ and SI unit $\text{m/s}$. Along a single axis, positive $x$ points in the chosen reference direction, so negative $v_x$ indicates motion toward decreasing $x$.

## Position vectors and path displacement

A particle can travel a long curved path yet finish with a small or zero displacement because displacement depends only on the initial and final coordinates. Distance traveled is a nonnegative scalar equal to the arc length $\int_{t_1}^{t_2} \|\mathbf{v}(t)\|\,dt$, whereas displacement $\Delta\mathbf{r}$ is a vector that can vanish whenever the particle returns to its starting location. Shifting the coordinate origin by a constant vector $\mathbf{r}_0$ changes $\mathbf{r}(t)$ to $\mathbf{r}(t) - \mathbf{r}_0$ while leaving every displacement $\Delta\mathbf{r}$ strictly invariant.

## Average and instantaneous velocity

Average velocity gives the constant velocity that would produce the same net displacement over $\Delta t$. Shrinking $\Delta t$ toward zero focuses on the particle's immediate motion at instant $t$, yielding the tangent vector $\mathbf{v}(t) = \dot{x}\hat{\mathbf{i}} + \dot{y}\hat{\mathbf{j}} + \dot{z}\hat{\mathbf{k}}$. Speed is the scalar magnitude $v(t) = \|\mathbf{v}(t)\| = \sqrt{v_x^2 + v_y^2 + v_z^2} \ge 0$. Average speed equals total distance divided by $\Delta t$, which exceeds $\|\mathbf{v}_{\text{avg}}\|$ whenever the velocity direction changes during the interval.

## Integrating velocity to recover displacement

Because velocity is the time derivative of position, the fundamental theorem of calculus reconstructs net displacement from a known velocity history:
$$\mathbf{r}(t_2) - \mathbf{r}(t_1) = \int_{t_1}^{t_2} \mathbf{v}(t)\,dt.$$
In one dimension, the signed area between the $v_x(t)$ curve and the time axis equals $\Delta x$, with regions below the axis contributing negative displacement.

## Derivation

Consider a particle at position $\mathbf{r}(t)$ at time $t$ and at $\mathbf{r}(t + \Delta t)$ a brief interval $\Delta t$ later. Forming the difference quotient $\Delta\mathbf{r}/\Delta t$ yields a vector parallel to the secant chord connecting the two points on the trajectory. Expanding each Cartesian component in a Taylor series gives $x(t + \Delta t) = x(t) + \dot{x}(t)\Delta t + O(\Delta t^2)$, and likewise for $y$ and $z$. Subtracting $\mathbf{r}(t)$, dividing by $\Delta t$ and taking $\Delta t \to 0$ eliminates all higher-order terms and leaves $\mathbf{v}(t) = \dot{x}\hat{\mathbf{i}} + \dot{y}\hat{\mathbf{j}} + \dot{z}\hat{\mathbf{k}}$, which is tangent to the path at $\mathbf{r}(t)$.

## Worked example

A robotic cart moves along a straight horizontal track (positive $x$ to the right) with position $x(t) = 3t^2 - 4t + 5$, where $x$ is in meters and $t$ is in seconds. Find the cart's displacement from $t_1 = 1\text{ s}$ to $t_2 = 4\text{ s}$, its average velocity on that interval and its instantaneous velocity at $t = 4\text{ s}$.

Evaluate the endpoints: $x(1) = 3(1)^2 - 4(1) + 5 = 4\text{ m}$ and $x(4) = 3(4)^2 - 4(4) + 5 = 48 - 16 + 5 = 37\text{ m}$. The displacement is $\Delta x = 37 - 4 = 33\text{ m}$. Over $\Delta t = 4 - 1 = 3\text{ s}$, the average velocity is $v_{\text{avg}} = 33\text{ m} / 3\text{ s} = 11\text{ m/s}$. Differentiating term by term gives $v_x(t) = dx/dt = 6t - 4$, where the coefficient 6 has units $\text{m/s}^2$ and $-4$ has units $\text{m/s}$. At $t = 4\text{ s}$, $v_x(4) = 6(4) - 4 = 20\text{ m/s}$. Dimensional check: $(\text{m/s}^2)(\text{s}) = \text{m/s}$.

## Limiting cases and validity

When velocity is constant ($\mathbf{v}(t) = \mathbf{v}_0$), the integral reduces to $\Delta\mathbf{r} = \mathbf{v}_0\Delta t$ and instantaneous velocity equals average velocity on every interval. As $\Delta t \to 0$ on any smooth trajectory, the secant chord approaches the tangent and $\mathbf{v}_{\text{avg}} \to \mathbf{v}(t)$. The point-particle description breaks down if the body's finite size or rotation affects the measured location and the classical trajectory assumption breaks down at atomic scales where quantum uncertainty prevents assigning exact simultaneous position and momentum.

### Common mistake

Students frequently equate average speed with the magnitude of average velocity. On a round trip of $100\text{ m}$ out and $100\text{ m}$ back in $20\text{ s}$, the average velocity is $0\text{ m/s}$ because $\Delta x = 0$, whereas the average speed is $200 / 20 = 10\text{ m/s}$. Always check whether the direction reverses before taking an average.

## Related concepts

This lesson builds on Derivative as slope of tangent line and Vectors: magnitude and direction. It supports Acceleration and constant-acceleration kinematics, Uniform and nonuniform circular motion, Galilean relative velocity and frames and Lagrangian and Eulerian flow descriptions.
