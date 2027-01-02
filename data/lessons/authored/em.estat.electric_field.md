# Electric field and field lines

Rather than treating electrostatic interaction as instantaneous action at a distance, electromagnetism describes every charge distribution as creating a vector electric field throughout surrounding space. A test charge placed at any point responds locally to the field value at that location. Field lines provide a geometric map of this vector field: their tangent gives the direction of the force on a positive charge; their local density indicates field magnitude. In electrostatics, field lines originate on positive charges, terminate on negative charges or extend to infinity without ever crossing or forming closed loops.

## Point-charge electric field strength


![Electric dipole field lines showing direction of the electric field E from +q to -q.](/diagrams/physics/coulomb-electric-field.svg)

A single source charge $q$ located at position $\mathbf{r}'$ establishes an electric field at observation point $\mathbf{r}$ given by
$$\mathbf{E}(\mathbf{r}) = \frac{1}{4\pi\varepsilon_0}\frac{q}{|\mathbf{r} - \mathbf{r}'|^2}\hat{\mathbf{R}}, \qquad \hat{\mathbf{R}} = \frac{\mathbf{r} - \mathbf{r}'}{|\mathbf{r} - \mathbf{r}'|}.$$
For $q > 0$ the field points radially outward; for $q < 0$ it points radially inward. Superposition lets us compute the field of $N$ point charges as $\mathbf{E}(\mathbf{r}) = \sum_{i=1}^N \mathbf{E}_i(\mathbf{r})$.

## Test-charge force and acceleration in a uniform field

Once $\mathbf{E}(\mathbf{r})$ is known, the electrostatic force on a particle of charge $q_0$ and mass $m$ placed at $\mathbf{r}$ is $\mathbf{F} = q_0 \mathbf{E}(\mathbf{r})$. Inside a uniform field $\mathbf{E} = E_0 \hat{\mathbf{x}}$ where non-electric forces are negligible, Newton's second law gives constant acceleration
$$a_x = \frac{q_0 E_0}{m}.$$
A positive charge accelerates along $\mathbf{E}$, whereas a negative charge such as an electron accelerates opposite to $\mathbf{E}$.

## Electric field of a finite charged ring on axis

Continuous charge distributions replace discrete sums with integrals over linear density $\lambda$, surface density $\sigma$ or volume density $\rho$. For a thin ring of radius $R$ carrying total uniform charge $Q$ in the $xy$-plane centered at the origin, symmetry cancels all radial field components at a point $(0, 0, z)$ on the $z$-axis, leaving only
$$E_z(z) = \frac{1}{4\pi\varepsilon_0}\frac{Q z}{(z^2 + R^2)^{3/2}}.$$

## Definition

The electric field at point $\mathbf{r}$ is defined operationally as the limiting force per unit test charge:
$$\mathbf{E}(\mathbf{r}) = \lim_{q_0 \to 0} \frac{\mathbf{F}(\mathbf{r})}{q_0}.$$
Its SI unit is newton per coulomb ($\text{N/C}$), identically equal to volt per meter ($\text{V/m}$), with dimensions $\text{M}\cdot\text{L}\cdot\text{T}^{-3}\cdot\text{I}^{-1}$. The limit $q_0 \to 0$ ensures that the probe charge does not redistribute the source charges producing the field. In Cartesian coordinates $(x, y, z)$, field components satisfy $F_i = q_0 E_i$ for each axis $i \in \{x, y, z\}$.

## Derivation

Partition a uniformly charged ring of radius $R$ and linear charge density $\lambda = Q/(2\pi R)$ into infinitesimal arcs of length $ds = R\,d\phi$ carrying charge $dq = \lambda\,ds$. Each element lies at distance $r = \sqrt{z^2 + R^2}$ from the axial point $(0, 0, z)$ and contributes field magnitude $dE = k_e\,dq/(z^2 + R^2)$. Because every arc element at angle $\phi$ pairs with an opposite element at $\phi + \pi$, horizontal components perpendicular to the axis cancel identically. The axial component is $dE_z = dE\cos\alpha$, where $\cos\alpha = z/\sqrt{z^2 + R^2}$. Integrating $\phi$ from 0 to $2\pi$ multiplies by $2\pi R$ and yields
$$E_z(z) = \int_0^{2\pi} k_e \frac{\lambda R\,d\phi}{z^2 + R^2}\frac{z}{\sqrt{z^2 + R^2}} = \frac{k_e Q z}{(z^2 + R^2)^{3/2}}.$$

## Worked example

A thin circular ring of radius $R = 0.40\text{ m}$ carries uniform charge $Q = 5.0\,\mu\text{C}$. Find the axial electric field at $z = 0.30\text{ m}$ using $k_e = 9 \times 10^9\text{ N}\cdot\text{m}^2/\text{C}^2$.

1. Compute the slant distance: $\sqrt{z^2 + R^2} = \sqrt{0.30^2 + 0.40^2} = 0.50\text{ m}$, so $(z^2 + R^2)^{3/2} = (0.50)^3 = 0.125\text{ m}^3$.
2. Substitute into the axial ring formula:
$$E_z = (9 \times 10^9)\frac{(5.0 \times 10^{-6})(0.30)}{0.125} = \frac{1.35 \times 10^4}{0.125} = 1.08 \times 10^5\text{ N/C} = 108\text{ kN/C}.$$
Unit check: $(\text{N}\cdot\text{m}^2/\text{C}^2)\cdot(\text{C}\cdot\text{m})/\text{m}^3 = \text{N/C}$. Because $Q > 0$ and $z > 0$, the field points in the $+z$ direction.

## Limiting cases and validity

- **Ring center ($z \to 0$):** $E_z \to 0$ smoothly as radial pulls from all sides balance symmetrically.
- **Far-field limit ($|z| \gg R$):** $(z^2 + R^2)^{3/2} \approx |z|^3$, so $E_z \approx k_e Q / z^2\,\operatorname{sgn}(z)$, recovering a point charge of total charge $Q$.
- **Maximum axial field:** Differentiating $E_z(z)$ gives extrema at $z = \pm R/\sqrt{2}$, showing why field strength does not decrease monotonically from the center.

### Common mistake

Assuming the electric field of a charged ring is strongest at its geometric center $z = 0$, or forgetting the geometric projection factor $\cos\alpha = z/\sqrt{z^2 + R^2}$ and writing $k_e Q / (z^2 + R^2)$ instead of $k_e Q z / (z^2 + R^2)^{3/2}$.

## Related concepts

This lesson builds on Coulomb's law and superposition of point charges and Triple integrals over a box. It provides the foundation for Gauss's law for electric flux, Electric potential and conservative electrostatic fields and Magnetic Lorentz force and cyclotron motion.
