# Coulomb's law and superposition of point charges

Stationary electric charges exert long-range forces on one another across empty space without physical contact. Coulomb's law quantifies that pairwise interaction as an inverse-square central force directed along the line joining the two charges, attractive for opposite signs and repulsive for like signs. Because Maxwell's equations are linear in the electromagnetic fields, the total force on any test charge in a multi-charge assembly equals the vector sum of the independent pairwise forces. This electrostatic description holds whenever all source charges remain at rest in the chosen inertial frame and separations exceed nuclear length scales.

## Force magnitude between two point charges


![Electric field lines leaving a positive charge +q and entering a negative charge -q.](/diagrams/physics/coulomb-electric-field.svg)

Two point charges $q_1$ and $q_2$ separated by a center-to-center distance $r > 0$ in vacuum interact with force magnitude
$$F = k_e \frac{|q_1 q_2|}{r^2}, \qquad k_e = \frac{1}{4\pi\varepsilon_0} \approx 8.988 \times 10^9\text{ N}\cdot\text{m}^2/\text{C}^2,$$
where $\varepsilon_0 \approx 8.854 \times 10^{-12}\text{ C}^2/(\text{N}\cdot\text{m}^2)$ is the vacuum permittivity. Doubling the separation cuts the force by a factor of four, while doubling either charge doubles the force.

## Collinear superposition and net force

When charges lie along a single coordinate axis such as the $x$-axis, each pairwise force reduces to a signed scalar component $F_x$. Fixing $+x$ to the right, a charge $q_i$ at $x_i$ pushes a test charge $q_0$ at $x_0$ with component
$$F_{0i,x} = k_e \frac{q_0 q_i}{(x_0 - x_i)^2}\,\operatorname{sgn}(x_0 - x_i).$$
Summing over $i$ yields the net force directly. An equilibrium point where $F_{\text{net},x} = 0$ occurs where competing inverse-square contributions cancel in magnitude and point oppositely.

## Two-dimensional vector superposition

For charges distributed in a plane, resolve each pairwise vector $\mathbf{F}_{0i}$ into orthogonal Cartesian components $(F_{0i,x}, F_{0i,y})$ using the unit vector $\hat{\mathbf{r}}_{0i} = (\mathbf{r}_0 - \mathbf{r}_i)/|\mathbf{r}_0 - \mathbf{r}_i|$. Add the $x$-components separately from the $y$-components, then reconstruct the resultant magnitude $F_{\text{net}} = \sqrt{F_x^2 + F_y^2}$ and direction angle $\theta = \operatorname{atan2}(F_y, F_x)$.

## Definition

The electrostatic force exerted by point charge $q_1$ at position $\mathbf{r}_1$ on point charge $q_2$ at position $\mathbf{r}_2$ in vacuum is
$$\mathbf{F}_{12} = \frac{1}{4\pi\varepsilon_0}\frac{q_1 q_2}{|\mathbf{r}_2 - \mathbf{r}_1|^2}\,\hat{\mathbf{r}}_{12}, \qquad \hat{\mathbf{r}}_{12} = \frac{\mathbf{r}_2 - \mathbf{r}_1}{|\mathbf{r}_2 - \mathbf{r}_1|}.$$
Charge $q$ has SI unit coulomb ($\text{C}$, dimension $\text{I}\cdot\text{T}$), separation $r$ has unit meter ($\text{m}$, dimension $\text{L}$) and force $\mathbf{F}$ has unit newton ($\text{N} = \text{kg}\cdot\text{m}/\text{s}^2$, dimension $\text{M}\cdot\text{L}\cdot\text{T}^{-2}$). The sign convention defines $\hat{\mathbf{r}}_{12}$ pointing from source $q_1$ toward target $q_2$, so $q_1 q_2 > 0$ produces repulsion along $+\hat{\mathbf{r}}_{12}$ and $q_1 q_2 < 0$ produces attraction along $-\hat{\mathbf{r}}_{12}$.

## Derivation

Consider a point charge $q_1$ at the origin in an isotropic homogeneous three-dimensional space where field lines neither terminate nor originate outside charges. By rotational symmetry the radial force on a test charge $q_2$ depends only on distance $r$; conserving flux across concentric spheres of area $4\pi r^2$ requires the interaction strength to scale as $1/(4\pi r^2)$. Proportionality to both $q_1$ and $q_2$ follows from additivity of charge at a point and Newton's third law $\mathbf{F}_{12} = -\mathbf{F}_{21}$. Introducing the vacuum scale factor $1/\varepsilon_0$ yields $\mathbf{F}_{12} = q_1 q_2 \hat{\mathbf{r}}_{12}/(4\pi\varepsilon_0 r^2)$; linearity of the underlying electrostatic field equation guarantees $\mathbf{F}_{\text{net}} = \sum_i \mathbf{F}_{i0}$.

## Worked example

Place $q_0 = +2\,\mu\text{C}$ at the origin, $q_1 = +4\,\mu\text{C}$ at $(-0.20\text{ m}, 0)$ and $q_2 = +3\,\mu\text{C}$ at $(0, -0.30\text{ m})$. Take $k_e = 9 \times 10^9\text{ N}\cdot\text{m}^2/\text{C}^2$.

1. Force from $q_1$ on $q_0$ pushes in the $+x$ direction:
$$F_x = (9 \times 10^9)\frac{(4 \times 10^{-6})(2 \times 10^{-6})}{(0.20)^2} = \frac{72 \times 10^{-3}}{0.04} = 1.80\text{ N}.$$
2. Force from $q_2$ on $q_0$ pushes in the $+y$ direction:
$$F_y = (9 \times 10^9)\frac{(3 \times 10^{-6})(2 \times 10^{-6})}{(0.30)^2} = \frac{54 \times 10^{-3}}{0.09} = 0.60\text{ N}.$$
3. Resultant magnitude:
$$F_{\text{net}} = \sqrt{1.80^2 + 0.60^2} = \sqrt{3.24 + 0.36} = \sqrt{3.60} \approx 1.90\text{ N}.$$
Unit check: $(\text{N}\cdot\text{m}^2/\text{C}^2)\cdot\text{C}^2/\text{m}^2 = \text{N}$.

## Limiting cases and validity

- **Far-field limit ($r \to \infty$):** Any localized distribution with nonzero net charge $Q_{\text{tot}}$ behaves as a single point charge with $F \propto Q_{\text{tot}} q_0 / r^2$; if $Q_{\text{tot}} = 0$, the leading force falls off faster (as $1/r^3$ or $1/r^4$).
- **Quasistatic boundary:** When charges move at speeds $v$ comparable to $c$ or accelerate rapidly, magnetic forces and finite propagation delay modify the interaction; Coulomb's law is strictly exact only in the static limit $v/c \to 0$.

### Common mistake

Adding the magnitudes $F_1 + F_2$ directly for non-collinear charges instead of summing vector components. Even in one dimension, dropping the direction sign of $\hat{\mathbf{r}}_{12}$ and inserting raw negative charges into $k_e q_1 q_2 / r^2$ without checking which side the source sits on frequently flips the sign of a force component.

## Related concepts

This lesson builds on Newton's second law and equation of motion and Vector addition and scalar multiplication. It provides the foundation for Electric field and field lines.
