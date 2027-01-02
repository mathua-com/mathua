# Acceleration and constant-acceleration kinematics

Whenever an object speeds up, slows down or reverses direction along a line, its velocity is changing in time. Acceleration measures that rate of change and provides the direct kinematic bridge to Newtonian dynamics because forces produce accelerations rather than velocities. When the net force on a body is steady, acceleration stays constant and the entire trajectory collapses to a compact algebraic family of equations linking position, velocity, acceleration and elapsed time. These relations govern falling bodies near Earth's surface, braking vehicles and uniformly accelerating trains whenever drag and curvature are negligible.

## Definition


![Constant gravitational acceleration acting along a parabolic trajectory.](/diagrams/physics/projectile-motion.svg)

For one-dimensional motion along an $x$-axis with unit vector $\hat{\mathbf{i}}$, instantaneous acceleration is $a_x(t) = dv_x/dt = d^2x/dt^2$, with dimension $[L][T]^{-2}$ and SI unit $\text{m/s}^2$. Average acceleration over $[t_1, t_2]$ is $a_{\text{avg}} = (v_x(t_2) - v_x(t_1))/(t_2 - t_1)$. We take the positive $x$-direction as fixed beforehand; an object speeds up when $v_x$ and $a_x$ share the same sign and slows down when they carry opposite signs. Initial conditions at $t = 0$ are denoted $x_0 = x(0)$ and $v_0 = v_x(0)$.

## Instantaneous and average acceleration

Average acceleration depends only on the initial and final velocities over $\Delta t$, ignoring intermediate spikes or dips. Instantaneous acceleration is the slope of the velocity-time graph $v_x(t)$ at a specific moment. If position is given as a cubic or higher-degree function of time, differentiating twice yields a time-varying acceleration $a_x(t)$ and only when $x(t)$ is at most quadratic in $t$ is acceleration constant.

## Constant-acceleration kinematic equations

When $a_x = a$ is constant, velocity grows linearly and position grows quadratically in time:
$$v(t) = v_0 + at, \qquad x(t) = x_0 + v_0 t + \frac{1}{2}at^2.$$
Because velocity varies linearly, the average velocity on $[0, t]$ is simply the arithmetic mean $\frac{1}{2}(v_0 + v)$, giving $\Delta x = \frac{1}{2}(v_0 + v)t$.

## Time-independent velocity-displacement relation

Eliminating $t$ between the velocity and position equations connects initial speed, final speed, constant acceleration and net displacement directly:
$$v^2 = v_0^2 + 2a(x - x_0).$$
This identity is especially practical for stopping distances, vertical free-fall apex heights and launch-speed calculations when the travel duration is neither given nor required.

## Derivation

Start from $dv/dt = a$ with constant $a$ and integrate from $t' = 0$ to $t' = t$:
$$v(t) - v_0 = \int_0^t a\,dt' = at \implies v(t) = v_0 + at.$$
Substitute $dx/dt = v_0 + at$ and integrate once more from 0 to $t$:
$$x(t) - x_0 = \int_0^t (v_0 + at')\,dt' = v_0 t + \frac{1}{2}at^2.$$
To eliminate time, solve the first relation for $t = (v - v_0)/a$ (for $a \neq 0$) and substitute into $\Delta x = \frac{1}{2}(v_0 + v)t$:
$$\Delta x = \frac{v^2 - v_0^2}{2a} \implies v^2 = v_0^2 + 2a\Delta x.$$

## Worked example

A commuter train traveling at $v_0 = 24\text{ m/s}$ along a straight track applies uniform braking with $a = -3\text{ m/s}^2$ until it comes to rest. Determine the braking time and the stopping distance.

Set $v = 0$ in $v = v_0 + at$: $0 = 24 + (-3)t$, which yields $t = 24 / 3 = 8\text{ s}$. For the stopping distance, apply $v^2 = v_0^2 + 2a\Delta x$:
$$0 = (24\text{ m/s})^2 + 2(-3\text{ m/s}^2)\Delta x \implies 6\Delta x = 576 \implies \Delta x = 96\text{ m}.$$
Cross-check with the position equation: $\Delta x = 24(8) + \frac{1}{2}(-3)(8)^2 = 192 - 96 = 96\text{ m}$. Dimensional check: $(\text{m/s})^2 / (\text{m/s}^2) = \text{m}$.

## Limiting cases and validity

Setting $a = 0$ recovers uniform motion $v(t) = v_0$ and $x(t) = x_0 + v_0 t$, while setting $v_0 = 0$ gives $\Delta x = \frac{1}{2}at^2$ and $v^2 = 2a\Delta x$, showing stopping distance scales as $v_0^2$. These formulas become invalid whenever acceleration varies with time, position or velocity, such as during fluid drag, harmonic oscillation or variable thrust; in those regimes one must integrate $a = dv/dt$ or $v\,dv/dx = a$ directly.

### Common mistake

Students often equate negative acceleration with deceleration. If a car moves in the negative $x$-direction ($v_x = -15\text{ m/s}$) with $a_x = -2\text{ m/s}^2$, its velocity becomes $-17\text{ m/s}$ after $1\text{ s}$, so its speed increases. Deceleration occurs only when $v_x$ and $a_x$ have opposite signs.

## Related concepts

This lesson builds on Position, displacement and velocity in mechanics and Definite integrals and area. It supports Projectile motion in uniform gravity, Dimensional analysis and physical scaling and Newton's second law and equation of motion.
