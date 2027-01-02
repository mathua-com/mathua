# Static and kinetic dry friction

Slide a heavy toolbox across a workshop floor and two distinct physical regimes appear immediately: a stubborn threshold force is needed just to break the box loose from rest, and once it glides, a slightly smaller steady resistive force opposes the motion. Coulomb's empirical model of dry friction captures both regimes through two dimensionless coefficients multiplying the normal contact force. Although microscopic surface asperities and adhesion underlie the phenomenon, this macroscopic law accurately predicts vehicle braking, ramp slip angles and belt drives.

## Definition


![Inclined plane showing friction opposing down-slope motion alongside normal force N and weight mg.](/diagrams/physics/free-body-inclined-plane.svg)

Let two dry solid surfaces press together with normal force $N \ge 0$ ($\text{N}$, dimension $[M][L][T]^{-2}$). The dimensionless coefficient of static friction is $\mu_s \ge 0$ and the dimensionless coefficient of kinetic friction is $\mu_k \ge 0$, typically satisfying $\mu_k \le \mu_s$. Static friction $f_s$ adjusts in magnitude and direction to prevent relative slipping up to a maximum ceiling:
$$0 \le f_s \le f_{s,\max} = \mu_s N.$$
Once the surfaces slide relative to each other, kinetic friction opposes the relative velocity with constant magnitude
$$f_k = \mu_k N.$$

## Static friction threshold and slip onset

A stationary object does not automatically experience $f_s = \mu_s N$. Instead, static friction equals whatever tangential force is needed to maintain zero relative motion, provided that force does not exceed $\mu_s N$. On an incline tilted at angle $\theta$, static equilibrium requires $f_s = mg\sin\theta \le \mu_s mg\cos\theta$, so slipping begins precisely at the critical angle of repose $\tan\theta_c = \mu_s$.

## Kinetic friction and sliding acceleration

Once an applied force exceeds $f_{s,\max}$ (or the body is already sliding), the contact force switches to kinetic friction $f_k = \mu_k N$ opposing the velocity. For a block sliding down an incline at angle $\theta$, Newton's second law along the ramp gives
$$a = g(\sin\theta - \mu_k\cos\theta).$$
For a block pulled horizontally across a level floor by force $F$ at angle $\phi$ above horizontal, $N = mg - F\sin\phi$ and $a = (F\cos\phi - \mu_k(mg - F\sin\phi))/m$.

## Braking distance and two-block traction

During locked-wheel braking on a level road, $f_k = \mu_k mg$ produces deceleration $a = -\mu_k g$, independent of vehicle mass, giving stopping distance $d = v_0^2/(2\mu_k g)$. When a small block of mass $m_1$ rides atop a larger block $m_2$ pulled across a smooth floor, the maximum acceleration of the stack without top-block slip is set by static friction between the blocks: $a_{\max} = \mu_s g$, corresponding to a maximum external pull $F_{\max} = \mu_s (m_1 + m_2)g$.

## Derivation

Consider a block of mass $m$ resting on a plane whose tilt angle $\theta$ is slowly raised. Choosing $+x$ down the ramp and $+y$ normal to it, equilibrium gives $N - mg\cos\theta = 0$ and $mg\sin\theta - f_s = 0$. Imposing Coulomb's static bound $f_s \le \mu_s N$ yields
$$mg\sin\theta \le \mu_s mg\cos\theta \implies \tan\theta \le \mu_s.$$
Thus slip initiates at $\theta_c = \arctan(\mu_s)$, independent of $m$ and $g$. Once sliding down the ramp begins, $f_s$ is replaced by $f_k = \mu_k N = \mu_k mg\cos\theta$ pointing up the ramp, giving $m a = mg\sin\theta - \mu_k mg\cos\theta$, hence $a = g(\sin\theta - \mu_k\cos\theta)$.

## Worked example

A steel crate of mass $m = 10\text{ kg}$ rests on a flat concrete floor ($g = 10\text{ m/s}^2$) with $\mu_s = 0.5$ and $\mu_k = 0.3$. A horizontal push of $F = 60\text{ N}$ is applied. Determine whether the crate moves, and find its acceleration.

First compute the normal force on the level floor: $N = mg = (10\text{ kg})(10\text{ m/s}^2) = 100\text{ N}$. The maximum static friction is $f_{s,\max} = \mu_s N = 0.5(100\text{ N}) = 50\text{ N}$. Because $F = 60\text{ N} > 50\text{ N}$, static friction is overcome and the crate accelerates. Once moving, kinetic friction acts with magnitude $f_k = \mu_k N = 0.3(100\text{ N}) = 30\text{ N}$. Newton's second law gives
$$a = \frac{F - f_k}{m} = \frac{60 - 30}{10} = 3\text{ m/s}^2.$$
Dimensional check: $\mu_k$ is dimensionless, so $f_k$ is in newtons and $(F - f_k)/m$ has units $\text{m/s}^2$.

## Limiting cases and validity

Setting $\mu_s = \mu_k = 0$ recovers frictionless motion ($a = F/m$ on a flat floor and $a = g\sin\theta$ on a ramp). If $F \le f_{s,\max}$ (for instance $F = 40\text{ N}$ in the example above), the crate stays at rest with $a = 0$ and actual static friction $f_s = 40\text{ N}$, not $50\text{ N}$. Coulomb's model is an empirical approximation: it neglects apparent contact-area deformation in soft polymers, velocity weakening at high speeds and hydrodynamic lubrication.

### Common mistake

Students routinely substitute $f_s = \mu_s N$ automatically even when the applied force is smaller than $\mu_s N$, predicting that friction accelerates a stationary block backward! Always test $F_{\text{applied}} \le \mu_s N$ first: if true, $a = 0$ and $f_s = F_{\text{applied}}$.

## Related concepts

This lesson builds on Free-body diagrams and force decomposition. It connects to Linear and quadratic fluid drag, Rigid-body rotation and rolling without slipping and Mechanical work and the work-energy theorem.
