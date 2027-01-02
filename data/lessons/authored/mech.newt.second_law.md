# Newton's second law and equation of motion

Newton's second law is the central dynamical engine of classical mechanics: it converts physical interactions—gravity, springs, tension, friction and fields—into a second-order differential equation predicting a particle's future trajectory from its initial position and velocity. In an inertial frame, the net external force equals the time rate of change of linear momentum, reducing to $\mathbf{F}_{\text{net}} = m\mathbf{a}$ for any constant-mass body. Knowing the force law lets us solve for acceleration directly or conversely infer unknown forces from observed motion.

## Definition


![Force decomposition on an inclined plane showing normal force N = mg cos theta and down-slope weight.](/diagrams/physics/free-body-inclined-plane.svg)

In an inertial reference frame, let a particle have constant inertial mass $m > 0$ ($\text{kg}$, dimension $[M]$), velocity $\mathbf{v}(t)$ ($\text{m/s}$), linear momentum $\mathbf{p} = m\mathbf{v}$ ($\text{kg}\cdot\text{m/s}$, dimension $[M][L][T]^{-1}$) and net external force $\mathbf{F}_{\text{net}} = \sum_i \mathbf{F}_i$ ($\text{N} = \text{kg}\cdot\text{m/s}^2$, dimension $[M][L][T]^{-2}$). Newton's second law states
$$\mathbf{F}_{\text{net}} = \frac{d\mathbf{p}}{dt} = m\frac{d^2\mathbf{r}}{dt^2} = m\mathbf{a}.$$
In Cartesian coordinates this splits into three scalar equations: $F_x = m\ddot{x}$, $F_y = m\ddot{y}$ and $F_z = m\ddot{z}$, with positive force producing positive acceleration along each axis.

## Vector superposition and component equations

Forces add as vectors before dividing by mass: $\mathbf{a} = (\sum_i \mathbf{F}_i)/m$. Two forces acting along orthogonal axes produce independent accelerations along those axes, and the acceleration magnitude is $a = \sqrt{F_x^2 + F_y^2 + F_z^2}/m$. Doubling the mass under a fixed net force halves the acceleration, while doubling the net force on a fixed mass doubles the acceleration.

## Integrating constant and time-dependent forces

When $\mathbf{F}(t)$ depends only on time, Newton's second law integrates directly by calculus:
$$\mathbf{v}(t) = \mathbf{v}_0 + \frac{1}{m}\int_0^t \mathbf{F}(t')\,dt', \qquad \mathbf{r}(t) = \mathbf{r}_0 + \int_0^t \mathbf{v}(t')\,dt'.$$
For a constant force, this recovers constant-acceleration kinematics immediately with $\mathbf{a} = \mathbf{F}/m$. For a linearly ramping force $F(t) = c t$, velocity grows quadratically as $v_0 + c t^2/(2m)$ and displacement grows cubically as $v_0 t + c t^3/(6m)$.

## Apparent weight and accelerating reference stages

When a person of mass $m$ stands on a scale inside an elevator accelerating vertically at $a_y$ (positive upward), Newton's second law along $+y$ gives $N - mg = m a_y$, so the normal force (apparent weight) is
$$N = m(g + a_y).$$
Upward acceleration increases apparent weight above $mg$, downward acceleration reduces it and free fall ($a_y = -g$) drives $N = 0$.

## Derivation

Starting from the momentum formulation $\mathbf{F}_{\text{net}} = d\mathbf{p}/dt$ with $\mathbf{p} = m\mathbf{v}$, apply the product rule:
$$\mathbf{F}_{\text{net}} = m\frac{d\mathbf{v}}{dt} + \mathbf{v}\frac{dm}{dt}.$$
For any fixed-mass particle or closed rigid body, $dm/dt = 0$, yielding $\mathbf{F}_{\text{net}} = m\mathbf{a}$. Given a separable one-dimensional force law $F(v)$ or $F(t)$, separating variables gives $m\,dv = F(t)\,dt$ or $m\,dv/F(v) = dt$, which integrates uniquely once initial data $(x_0, v_0)$ are specified.

## Worked example

A laboratory sled of mass $m = 6\text{ kg}$ starts from rest at $x = 0$ on a frictionless horizontal track ($+x$ rightward). A motorized actuator applies a time-varying horizontal force $F_x(t) = 12t$ (in newtons, with $t$ in seconds, so the slope is $12\text{ N/s}$). Find the sled's acceleration, velocity and displacement at $t = 3\text{ s}$.

By Newton's second law, $a_x(t) = F_x(t)/m = (12t)/6 = 2t\text{ m/s}^2$. At $t = 3\text{ s}$, $a_x(3) = 6\text{ m/s}^2$. Integrate acceleration from 0 to $t$ with $v_0 = 0$:
$$v_x(t) = \int_0^t 2t'\,dt' = t^2 \implies v_x(3) = 9\text{ m/s}.$$
Integrate velocity from 0 to $t$ with $x_0 = 0$:
$$x(t) = \int_0^t (t')^2\,dt' = \frac{t^3}{3} \implies x(3) = \frac{27}{3} = 9\text{ m}.$$
Dimensional check: $(12\text{ N/s})/(6\text{ kg}) = 2\text{ m/s}^3$, so multiplying by $t^3$ yields meters.

## Limiting cases and validity

When $\mathbf{F}_{\text{net}} = \mathbf{0}$, $\mathbf{a} = \mathbf{0}$ and Newton's first law is recovered inside the inertial frame. For a rocket losing mass ($dm/dt \neq 0$), blindly writing $F = m\,dv/dt + v\,dm/dt$ is invalid because it violates Galilean invariance; one must account for exhaust momentum explicitly via the Tsiolkovsky rocket equation. At speeds approaching $c$, Newtonian momentum $m\mathbf{v}$ must be replaced by relativistic momentum $\gamma m\mathbf{v}$.

### Common mistake

Students often apply $x = \frac{1}{2}a(t)t^2$ to a time-varying force, plugging the final acceleration $a(3) = 6\text{ m/s}^2$ into $\frac{1}{2}(6)(3)^2 = 27\text{ m}$ instead of integrating to obtain $9\text{ m}$. Constant-acceleration formulas fail whenever force depends on time, position or velocity.

## Related concepts

This lesson builds on Inertia and Newton's first law, Acceleration and constant-acceleration kinematics and Separable differential equations. It anchors Action-reaction pairs and Newton's third law, Free-body diagrams and force decomposition, Linear and quadratic fluid drag, Mechanical work and the work-energy theorem and Torque and angular momentum of a particle.
