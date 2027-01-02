# Action-reaction pairs and Newton's third law

Forces in nature never exist in isolation; every physical push or pull is a mutual interaction between two distinct bodies. When a sprinter's shoe pushes backward against the track, the track pushes forward on the shoe with the exact same magnitude at the exact same instant. Newton's third law enforces this symmetry across contact forces, tension and gravitation, ensuring that internal interactions cancel cleanly in pairs when we analyze systems of many particles and laying the groundwork for conservation of linear momentum.

## Definition


![Contact forces between a block and inclined ramp showing normal force and friction.](/diagrams/physics/free-body-inclined-plane.svg)

For any two bodies $A$ and $B$ interacting mutually, let $\mathbf{F}_{A \text{ on } B}$ denote the force exerted by $A$ on $B$ ($\text{N} = \text{kg}\cdot\text{m/s}^2$, dimension $[M][L][T]^{-2}$). Newton's third law states:
$$\mathbf{F}_{A \text{ on } B} = -\mathbf{F}_{B \text{ on } A}.$$
The two forces have identical magnitude ($\|\mathbf{F}_{A \text{ on } B}\| = \|\mathbf{F}_{B \text{ on } A}\|$), opposite directions, identical physical interaction type (both normal, both gravitational, both electrostatic) and act on two different bodies. The strong form adds that both forces lie along the line connecting the two particles.

## Equal-and-opposite contact forces in coupled blocks

Consider two blocks of masses $m_1$ and $m_2$ pushed across a frictionless horizontal floor by an external horizontal force $F$ applied to $m_1$. Both blocks move together with shared acceleration $a = F/(m_1 + m_2)$. The internal contact force $F_{12}$ exerted by block 1 on block 2 accelerates block 2 alone:
$$F_{12} = m_2 a = \frac{m_2}{m_1 + m_2}F,$$
and by Newton's third law block 2 pushes back on block 1 with $F_{21} = -F_{12}$. Notice that pushing the same pair from the opposite side ($F$ applied to $m_2$) changes the contact force magnitude to $m_1 F/(m_1 + m_2)$ unless $m_1 = m_2$.

## Recoil accelerations and mass-ratio scaling

When two isolated bodies of masses $m_1$ and $m_2$ exert a mutual force $F$ on each other (such as an astronaut pushing off a spacecraft or two carts pushed apart by a compressed spring), their accelerations have opposite directions and magnitudes inversely proportional to their masses:
$$|a_1| = \frac{F}{m_1}, \qquad |a_2| = \frac{F}{m_2}, \qquad \frac{|a_1|}{|a_2|} = \frac{m_2}{m_1}.$$
The lighter body accelerates much more strongly even though both experience the exact same force magnitude.

## Distinguishing third-law pairs from equilibrium forces

Two forces acting on the same body can never be a Newton's third-law pair, even when they are equal and opposite. For a book resting on a table, Earth's downward gravity on the book and the table's upward normal force on the book balance by Newton's first law (equilibrium on one body). The third-law partner of Earth's downward gravity on the book is the book's upward gravitational pull on Earth; the partner of the table's upward normal force on the book is the book's downward normal push on the table.

## Derivation

Write Newton's second law for each of two blocks in contact along the $+x$-axis when an external push $F$ acts on $m_1$ on a frictionless surface:
$$m_1 a = F + F_{21}, \qquad m_2 a = F_{12}.$$
Invoking Newton's third law $F_{21} = -F_{12}$ and adding the two equations cancels the internal contact pair identically:
$$(m_1 + m_2)a = F + F_{21} + F_{12} = F \implies a = \frac{F}{m_1 + m_2}.$$
Substituting $a$ back into the equation for $m_2$ immediately gives $F_{12} = m_2 F/(m_1 + m_2)$, and checking $m_1$ confirms $F - F_{12} = m_1 F/(m_1 + m_2) = m_1 a$.

## Worked example

Three crates of masses $m_1 = 4\text{ kg}$, $m_2 = 6\text{ kg}$ and $m_3 = 10\text{ kg}$ sit in contact in a line on a smooth horizontal warehouse floor ($+x$ to the right). A worker applies a horizontal force $F = 80\text{ N}$ to the left face of crate 1. Find the common acceleration and the contact force between crate 2 and crate 3.

Treat all three crates together as a single system of total mass $M = 4 + 6 + 10 = 20\text{ kg}$. Because internal contact forces cancel in action-reaction pairs,
$$a = \frac{F}{M} = \frac{80\text{ N}}{20\text{ kg}} = 4\text{ m/s}^2.$$
Isolate crate 3 alone: the only horizontal force acting on it is the forward contact force $F_{23}$ from crate 2, so
$$F_{23} = m_3 a = (10\text{ kg})(4\text{ m/s}^2) = 40\text{ N}.$$
By Newton's third law, crate 3 pushes backward on crate 2 with $F_{32} = -40\text{ N}$. Dimensional check: $\text{kg}\cdot\text{m/s}^2 = \text{N}$.

## Limiting cases and validity

If $m_2 \to 0$ in a two-block train pushed on $m_1$, the contact force $F_{12} = m_2 F/(m_1 + m_2) \to 0$ because a massless second block needs no force to accelerate. If $m_2 \gg m_1$, $F_{12} \to F$ because nearly the entire push must transmit through $m_1$ to move $m_2$. Newton's third law for instantaneous action-at-a-distance breaks down in electrodynamics with moving charges, where electromagnetic fields themselves carry momentum and restore overall momentum conservation.

### Common mistake

Students frequently argue that if action and reaction are equal and opposite, they should cancel out so nothing can ever accelerate. Action and reaction never cancel in one body's equation of motion because they act on two separate objects; only forces acting on the same body appear in that body's free-body diagram.

## Related concepts

This lesson builds on Newton's second law and equation of motion. It underpins Center of mass of particle systems, Internal forces and many-particle dynamics and Linear momentum and impulse.
