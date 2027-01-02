# Static equilibrium of rigid assemblies

Bridges, cranes, ladders leaning against walls and cantilevered balconies must remain completely motionless under gravity and external loads. Ensuring zero net force is necessary to stop the structure from translating, yet a see-saw with equal upward and downward forces at opposite ends still spins wildly. Static equilibrium of any extended rigid assembly demands two simultaneous vector conditions: zero net external force and zero net external torque about any reference pivot.

## Definition


![Balanced forces on an inclined plane in static equilibrium.](/diagrams/physics/free-body-inclined-plane.svg)

For a rigid assembly at rest in an inertial frame, let external forces $\mathbf{F}_i$ ($\text{N}$) act at application points $\mathbf{r}_i$ ($\text{m}$) relative to a chosen reference pivot $O$. The torque of force $\mathbf{F}_i$ about $O$ is $\boldsymbol{\tau}_i = \mathbf{r}_i \times \mathbf{F}_i$, with dimension $[M][L]^2[T]^{-2}$ and SI unit newton-meter ($\text{N}\cdot\text{m}$). In planar statics in the $xy$-plane, counterclockwise torques about the $z$-axis are positive and clockwise torques are negative, with scalar magnitude $\tau = r_\perp F = r F\sin\phi$. Static equilibrium holds if and only if
$$\sum_{i} \mathbf{F}_i = \mathbf{0}, \qquad \sum_{i} \boldsymbol{\tau}_i = \mathbf{0}.$$

## Force and torque balance on horizontal beams

A uniform horizontal beam of mass $m_b$ and length $L$ supported by two piers at its ends (or at offset points) with additional point loads $m_k g$ is solved cleanly by taking torques about one support pivot. Choosing the pivot directly on an unknown reaction force gives that force zero lever arm ($r_\perp = 0$), decoupling the equations so the second reaction force is found in one line and vertical force balance $\sum F_y = 0$ immediately yields the first reaction.

## Pivot independence and overhang stability

If $\sum \mathbf{F}_i = \mathbf{0}$ and $\sum \boldsymbol{\tau}_i = \mathbf{0}$ about one pivot $O$, then the net torque vanishes about every other point $O'$ in space as well. When a beam overhangs a fulcrum, tipping begins precisely at the threshold where the normal force from the rear tie-down or second support drops to zero ($N_1 = 0$), leaving the entire load supported at the fulcrum.

## Leaning ladders and hinged struts

For a uniform ladder of mass $m$ and length $L$ leaning at angle $\theta$ to a rough floor against a frictionless vertical wall, three scalar equations govern equilibrium: horizontal balance ($f_s = N_w$), vertical balance ($N_f = mg$) and torque balance about the base ($N_w L\sin\theta = mg(L/2)\cos\theta$). Solving yields the required floor friction $f_s = \frac{1}{2}mg\cot\theta$ and minimum safe coefficient $\mu_{s,\min} = \frac{1}{2}\cot\theta$.

## Derivation

Let a rigid body satisfy $\sum_i \mathbf{F}_i = \mathbf{0}$ and $\sum_i (\mathbf{r}_i - \mathbf{r}_O) \times \mathbf{F}_i = \mathbf{0}$ about a chosen point $\mathbf{r}_O$. Compute the total torque about any other point $\mathbf{r}_{O'}$:
$$\sum_i (\mathbf{r}_i - \mathbf{r}_{O'}) \times \mathbf{F}_i = \sum_i [(\mathbf{r}_i - \mathbf{r}_O) + (\mathbf{r}_O - \mathbf{r}_{O'})] \times \mathbf{F}_i = \sum_i (\mathbf{r}_i - \mathbf{r}_O)\times\mathbf{F}_i + (\mathbf{r}_O - \mathbf{r}_{O'}) \times \sum_i \mathbf{F}_i.$$
The first term is zero by hypothesis and the second vanishes because $\sum_i \mathbf{F}_i = \mathbf{0}$. Hence equilibrium is strictly independent of pivot choice, letting us pick whichever pivot eliminates the most unknowns.

## Worked example

A uniform horizontal footbridge beam of length $L = 8\text{ m}$ and mass $m_b = 40\text{ kg}$ rests on two supports: support $A$ at $x = 0$ and support $B$ at $x = 8\text{ m}$. A hiker of mass $m_h = 60\text{ kg}$ stands at $x = 2\text{ m}$ from support $A$ ($g = 10\text{ m/s}^2$). Find the upward normal forces $N_A$ and $N_B$.

The beam weight $W_b = 400\text{ N}$ acts at its midpoint $x = 4\text{ m}$, and the hiker's weight $W_h = 600\text{ N}$ acts at $x = 2\text{ m}$. Take counterclockwise torques positive about pivot $A$ ($x = 0$):
$$N_B(8\text{ m}) - (400\text{ N})(4\text{ m}) - (600\text{ N})(2\text{ m}) = 0 \implies 8 N_B = 1600 + 1200 = 2800\text{ N}\cdot\text{m}.$$
Thus $N_B = 2800 / 8 = 350\text{ N}$. Vertical force balance gives $N_A + N_B = 400 + 600 = 1000\text{ N}$, so $N_A = 650\text{ N}$. Cross-check torques about pivot $B$: $(400)(4) + (600)(6) - 650(8) = 1600 + 3600 - 5200 = 0$. Dimensional check: $(\text{N}\cdot\text{m})/\text{m} = \text{N}$.

## Limiting cases and validity

If the hiker moves to the midpoint $x = 4\text{ m}$, symmetry gives $N_A = N_B = 500\text{ N}$. If the hiker stands directly over support $A$ ($x = 0$), $N_B = 200\text{ N}$ (half the beam weight) and $N_A = 800\text{ N}$. When a structure has more unknown reaction components than independent equilibrium equations (such as a beam on three rigid supports), it is statically indeterminate: rigid-body statics alone cannot determine the individual reactions without modeling elastic deformation.

### Common mistake

Students often forget to include the beam's own weight acting at its center of mass, or multiply force by the full rod length instead of the perpendicular lever arm $r\sin\phi$. Always list the beam weight explicitly in the free-body diagram and verify that torque about a second pivot also sums to zero.

## Related concepts

This lesson builds on Free-body diagrams and force decomposition and Internal forces and many-particle dynamics. It prepares Torque and angular momentum of a particle and Moment of inertia and parallel-axis theorem.
