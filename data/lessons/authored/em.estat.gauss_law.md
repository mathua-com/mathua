# Gauss's law for electric flux

Electric flux measures how strongly an electric field pierces a given surface, weighting the field component normal to the surface by its area. Gauss's law reveals a deep global conservation property of inverse-square fields: the total outward electric flux through any closed surface depends exclusively on the net electric charge enclosed inside it, regardless of the surface's shape or where charges sit outside. While Gauss's law holds for every electrostatic or electrodynamic field without exception, it becomes a direct algebraic tool for computing $\mathbf{E}$ whenever spherical, cylindrical or planar symmetry makes the normal field uniform over a chosen Gaussian surface.

## Uniform field flux through a tilted surface


![Spherical Gaussian surface of radius r enclosing charge +Q with radial electric flux lines.](/diagrams/physics/gauss-law-flux.svg)

For a flat surface of area $A$ with unit normal $\hat{\mathbf{n}}$ placed in a uniform electric field $\mathbf{E}$, the electric flux is the dot product
$$\Phi_E = \mathbf{E} \cdot (A\hat{\mathbf{n}}) = E A \cos\theta,$$
where $\theta$ is the angle between $\mathbf{E}$ and the surface normal $\hat{\mathbf{n}}$. Flux is maximal when the field is perpendicular to the plane ($\theta = 0^\circ$) and vanishes when the field grazes the surface parallel to it ($\theta = 90^\circ$).

## Enclosed charge and total Gaussian flux

For any closed orientable surface $S$ enclosing net charge $Q_{\text{enc}}$, Gauss's law states
$$\Phi_E = \oint_S \mathbf{E} \cdot d\mathbf{A} = \frac{Q_{\text{enc}}}{\varepsilon_0}.$$
By standard convention, $d\mathbf{A} = \hat{\mathbf{n}}\,dA$ points outward from the enclosed volume. Positive enclosed charge produces net outward flux, negative enclosed charge produces net inward flux and external charges contribute zero net flux because every field line entering the closed surface also exits it.

## Symmetric fields from spherical and planar shells

When symmetry forces $\mathbf{E}$ to be constant in magnitude and parallel to $\hat{\mathbf{n}}$ on a Gaussian surface, the flux integral factors as $E A_{\text{eff}} = Q_{\text{enc}}/\varepsilon_0$. Three canonical results follow immediately:
- **Infinite uniform sheet** with surface density $\sigma$: $E = |\sigma|/(2\varepsilon_0)$ on each side.
- **Uniformly charged sphere** of radius $R$ and volume density $\rho$: inside ($r < R$), $E(r) = \rho r / (3\varepsilon_0)$; outside ($r \ge R$), $E(r) = Q/(4\pi\varepsilon_0 r^2)$.
- **Infinite uniform line** with linear density $\lambda$: $E(s) = |\lambda|/(2\pi\varepsilon_0 s)$.

## Definition

Electric flux through an oriented surface $S$ is $\Phi_E = \int_S \mathbf{E}\cdot d\mathbf{A}$, with SI unit $\text{N}\cdot\text{m}^2/\text{C} = \text{V}\cdot\text{m}$ and dimensions $\text{M}\cdot\text{L}^3\cdot\text{T}^{-3}\cdot\text{I}^{-1}$. The vacuum permittivity $\varepsilon_0 \approx 8.854 \times 10^{-12}\text{ C}^2/(\text{N}\cdot\text{m}^2)$ has dimensions $\text{M}^{-1}\cdot\text{L}^{-3}\cdot\text{T}^4\cdot\text{I}^2$. For closed surfaces, $d\mathbf{A}$ always takes the outward normal orientation. In differential form, Gauss's law is $\nabla \cdot \mathbf{E} = \rho / \varepsilon_0$.

## Derivation

Place a point charge $q$ inside a closed surface $S$. Each surface patch $d\mathbf{A}$ at displacement $\mathbf{r}$ from $q$ subtends signed solid angle $d\Omega = (\hat{\mathbf{r}} \cdot d\mathbf{A})/r^2$. Substituting Coulomb's field $\mathbf{E} = q\hat{\mathbf{r}}/(4\pi\varepsilon_0 r^2)$ into the surface integral gives
$$\oint_S \mathbf{E} \cdot d\mathbf{A} = \frac{q}{4\pi\varepsilon_0} \oint_S \frac{\hat{\mathbf{r}} \cdot d\mathbf{A}}{r^2} = \frac{q}{4\pi\varepsilon_0} \oint_S d\Omega.$$
Because $q$ lies strictly inside $S$, the closed surface subtends the full solid angle $4\pi\text{ sr}$, yielding $\Phi_E = q/\varepsilon_0$. If $q$ lies outside $S$, every ray from $q$ enters and leaves $S$ an equal number of times with opposite signs of $\hat{\mathbf{r}} \cdot d\mathbf{A}$, so $\oint_S d\Omega = 0$. Summing over all point charges by superposition gives $\oint_S \mathbf{E} \cdot d\mathbf{A} = Q_{\text{enc}}/\varepsilon_0$. Applying the divergence theorem immediately recovers $\nabla \cdot \mathbf{E} = \rho/\varepsilon_0$.

## Worked example

An insulating solid sphere of radius $R = 0.20\text{ m}$ carries uniform volume charge density $\rho = 17.708\,\mu\text{C/m}^3$ (equivalently $\rho/\varepsilon_0 = 2.00 \times 10^6\text{ V/m}^2$). Find the electric field magnitude at $r = 0.12\text{ m}$ inside the sphere.

1. Choose a concentric spherical Gaussian surface of radius $r = 0.12\text{ m} < R$.
2. Enclosed charge is $Q_{\text{enc}} = \rho \cdot \frac{4}{3}\pi r^3$, while the Gaussian surface area is $4\pi r^2$.
3. Gauss's law gives $E(4\pi r^2) = \frac{4\pi \rho r^3}{3\varepsilon_0}$, so
$$E(r) = \frac{\rho r}{3\varepsilon_0} = \frac{(2.00 \times 10^6\text{ V/m}^2)(0.12\text{ m})}{3} = 8.0 \times 10^4\text{ V/m} = 80\text{ kV/m}.$$
Unit check: $(\text{C/m}^3)\cdot\text{m} / (\text{C}^2/(\text{N}\cdot\text{m}^2)) = \text{N/C} = \text{V/m}$.

## Limiting cases and validity

- **Exact universality:** $\oint_S \mathbf{E}\cdot d\mathbf{A} = Q_{\text{enc}}/\varepsilon_0$ remains exact even for moving charges and electromagnetic waves, since $\nabla \cdot \mathbf{E} = \rho/\varepsilon_0$ is one of the full Maxwell equations.
- **Symmetry limit for solving $\mathbf{E}$:** A finite square plate lacks infinite planar symmetry, so $E$ varies across a Gaussian pillbox and cannot be pulled outside the integral; the pillbox approximation becomes valid only at distances $z$ much smaller than the plate width.
- **Continuity across $r = R$:** Setting $r = R$ in the interior formula gives $\rho R/(3\varepsilon_0) = Q/(4\pi\varepsilon_0 R^2)$, matching the exterior point-charge field continuously.

### Common mistake

Using the angle between $\mathbf{E}$ and the surface plane instead of the angle between $\mathbf{E}$ and the surface normal $\hat{\mathbf{n}}$ in $\Phi_E = E A \cos\theta$, or concluding that $\Phi_E = 0$ implies $\mathbf{E} = \mathbf{0}$ everywhere on the Gaussian surface rather than merely zero net enclosed charge.

## Related concepts

This lesson builds on Electric field and field lines and The divergence theorem. It provides the foundation for Poisson and Laplace equations in electrostatics, Electrostatic equilibrium in conductors and shielding, Electric displacement D and linear dielectrics, Electric current density and charge continuity and Maxwell equations in differential form.
