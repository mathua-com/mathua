# Free-body diagrams and force decomposition

Solving realistic Newtonian dynamics problems hinges on one disciplined habit: isolate a single body mentally from its surroundings, draw every external force acting directly on it and resolve those forces onto coordinates aligned with the motion. On a tilted ramp or under an angled pulling rope, choosing axes parallel and perpendicular to the surface eliminates cross-coupled accelerations and exposes the true normal force—which rarely equals $mg$ when slopes or angled tensions are present.

## Definition


![Free-body diagram of a block on an inclined ramp with gravity, normal force and friction.](/diagrams/physics/free-body-inclined-plane.svg)

A free-body diagram (FBD) represents one chosen body of mass $m$ ($\text{kg}$) as a point or schematic outline together with all external forces acting on it: weight $\mathbf{W} = m\mathbf{g}$, normal contact force $\mathbf{N}$, rope tension $\mathbf{T}$, friction $\mathbf{f}$ and applied pushes $\mathbf{F}_{\text{app}}$ (all in newtons $\text{N}$). For a rigid incline tilted at angle $\theta$ above horizontal ($0 \le \theta < \pi/2$), we choose $+x$ down (or up) the ramp parallel to the surface and $+y$ perpendicular and outward from the ramp, so the constraint of staying on the ramp sets $a_y = 0$.

## Weight decomposition on an inclined plane

Resolving the vertical weight $\mathbf{W}$ of magnitude $mg$ onto rotated ramp coordinates gives
$$W_\parallel = mg\sin\theta, \qquad W_\perp = mg\cos\theta.$$
With no other perpendicular forces and no lift-off ($a_y = 0$), the normal force from the ramp is $N = mg\cos\theta$. On a frictionless incline with no external pull, the block accelerates down the ramp at $a_\parallel = g\sin\theta$, independent of its mass $m$.

## Angled pulling forces and modified normal force

When a force $F$ pulls a block of mass $m$ along a horizontal floor at angle $\phi$ above the horizontal, its components are $F_x = F\cos\phi$ and $F_y = F\sin\phi$. Vertical equilibrium ($a_y = 0$, provided $F\sin\phi \le mg$) gives
$$N = mg - F\sin\phi.$$
Pulling upward lightens the normal force; pushing downward at angle $\phi$ below horizontal increases it to $N = mg + F\sin\phi$.

## Multi-force vector decomposition in two dimensions

For any planar system with forces $\mathbf{F}_i$ at angles $\theta_i$ measured from $+x$, projecting each vector via dot products with $\hat{\mathbf{i}}$ and $\hat{\mathbf{j}}$ gives
$$F_{\text{net},x} = \sum_i F_i\cos\theta_i = m a_x, \qquad F_{\text{net},y} = \sum_i F_i\sin\theta_i = m a_y.$$
When a hanging sign or chandelier is supported by two cables at angles $\theta_1$ and $\theta_2$ to the horizontal ceiling, horizontal balance $T_1\cos\theta_1 = T_2\cos\theta_2$ and vertical balance $T_1\sin\theta_1 + T_2\sin\theta_2 = mg$ determine both tensions uniquely.

## Derivation

Align unit vector $\hat{\mathbf{e}}_\parallel$ down a ramp at angle $\theta$ below the horizontal $+X$-axis and $\hat{\mathbf{e}}_\perp$ outward normal to the ramp:
$$\hat{\mathbf{e}}_\parallel = \cos\theta\,\hat{\mathbf{I}} - \sin\theta\,\hat{\mathbf{J}}, \qquad \hat{\mathbf{e}}_\perp = \sin\theta\,\hat{\mathbf{I}} + \cos\theta\,\hat{\mathbf{J}}.$$
Taking dot products with vertical gravity $\mathbf{W} = -mg\hat{\mathbf{J}}$ yields
$$W_\parallel = \mathbf{W}\cdot\hat{\mathbf{e}}_\parallel = mg\sin\theta, \qquad W_\perp = \mathbf{W}\cdot\hat{\mathbf{e}}_\perp = -mg\cos\theta.$$
Applying Newton's second law along $\hat{\mathbf{e}}_\perp$ with $a_\perp = 0$ gives $N - mg\cos\theta = 0 \implies N = mg\cos\theta$, and along $\hat{\mathbf{e}}_\parallel$ with no friction gives $mg\sin\theta = ma_\parallel \implies a_\parallel = g\sin\theta$.

## Worked example

A crate of mass $m = 10\text{ kg}$ sits on a frictionless ramp inclined at angle $\theta$ where $\sin\theta = 3/5$ and $\cos\theta = 4/5$, with $g = 10\text{ m/s}^2$. A winch pulls straight up the ramp with tension $T = 90\text{ N}$. Find the normal force $N$ and the crate's acceleration up the ramp.

Take $+x$ up the ramp and $+y$ outward normal to the ramp. The weight components are $W_\parallel = mg\sin\theta = (10)(10)(3/5) = 60\text{ N}$ down the ramp and $W_\perp = mg\cos\theta = (10)(10)(4/5) = 80\text{ N}$ into the ramp. Since $a_y = 0$, $N = W_\perp = 80\text{ N}$. Along $+x$:
$$F_{\text{net},x} = T - W_\parallel = 90 - 60 = 30\text{ N} \implies a_x = \frac{30\text{ N}}{10\text{ kg}} = 3\text{ m/s}^2.$$
Dimensional check: $\text{N}/\text{kg} = \text{m/s}^2$.

## Limiting cases and validity

As $\theta \to 0$ (flat ground), $\sin\theta \to 0$ and $\cos\theta \to 1$, recovering $N = mg$ and $a_\parallel = 0$. As $\theta \to \pi/2$ (vertical wall), $N \to 0$ and $a_\parallel \to g$ (free fall). For an angled upward pull on level ground, the formula $N = mg - F\sin\phi$ holds only while $F\sin\phi \le mg$; if $F\sin\phi > mg$, the block lifts off the floor ($N = 0$) and acquires upward acceleration $a_y = (F\sin\phi - mg)/m$.

### Common mistake

Students routinely assume $N = mg$ on every surface, forgetting that on a ramp $N = mg\cos\theta$ and under an angled pull $N = mg - F\sin\phi$. Another frequent error is swapping $\sin\theta$ and $\cos\theta$ on a ramp; always check the $\theta \to 0$ limit where the down-ramp component must vanish ($\sin 0 = 0$) and the normal force must equal $mg$ ($\cos 0 = 1$).

## Related concepts

This lesson builds on Newton's second law and equation of motion and Dot product of two vectors. It directly prepares Static and kinetic dry friction, Atwood machines and constrained dynamics, Static equilibrium of rigid assemblies and Traction vector and Cauchy stress tensor.
