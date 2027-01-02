# Electrostatic equilibrium in conductors and shielding

An ideal conductor contains an unlimited reservoir of mobile charge carriers free to move under any nonzero electric field. In electrostatic equilibrium, macroscopic charge flow ceases, forcing the interior electric field to vanish identically. This single condition determines every electrostatic property of metals: net excess charge resides exclusively on boundaries, the entire conducting body sits at a uniform potential, exterior electric field lines meet the surface perpendicularly and a closed conducting enclosure shields its interior cavity from external static fields (a Faraday cage). These properties hold on length scales far larger than atomic spacing and times longer than the conductor's charge-relaxation time.

## Surface electric field just outside a conductor


![Gaussian surface enclosing charge +Q illustrating electric flux proportional to enclosed charge.](/diagrams/physics/gauss-law-flux.svg)

Because $\mathbf{E} = \mathbf{0}$ inside the metal and any tangential component would drive surface currents, the electric field immediately outside a conductor with local surface charge density $\sigma$ is strictly normal to the surface with magnitude
$$E_{\perp} = \frac{\sigma}{\varepsilon_0}\hat{\mathbf{n}},$$
where $\hat{\mathbf{n}}$ is the outward unit normal from the conductor into vacuum. Notice the factor of two compared with a standalone insulating sheet ($\sigma/(2\varepsilon_0)$), arising because field lines emerge only on the exterior side.

## Induced charges on cavity and outer surfaces of a conducting shell

Consider a hollow conducting shell carrying net charge $Q_{\text{shell}}$ that encloses a cavity containing a point charge $q_{\text{cav}}$. Drawing a Gaussian surface completely inside the conducting wall where $\mathbf{E} = \mathbf{0}$ forces total enclosed charge to vanish:
$$q_{\text{inner}} + q_{\text{cav}} = 0 \implies q_{\text{inner}} = -q_{\text{cav}}.$$
By charge conservation on the conductor, the remaining charge migrates to the outer surface:
$$q_{\text{outer}} = Q_{\text{shell}} - q_{\text{inner}} = Q_{\text{shell}} + q_{\text{cav}}.$$

## Charge sharing between connected conducting spheres

When two distant conducting spheres of radii $R_1$ and $R_2$ carrying initial charges $Q_1$ and $Q_2$ are connected by a thin conducting wire, charge flows until both spheres share one common potential $V_1 = V_2$. Neglecting mutual induction when their separation greatly exceeds $R_1 + R_2$, $k_e q_1'/R_1 = k_e q_2'/R_2$ with $q_1' + q_2' = Q_{\text{tot}} = Q_1 + Q_2$ yields
$$q_1' = Q_{\text{tot}}\frac{R_1}{R_1 + R_2}, \qquad q_2' = Q_{\text{tot}}\frac{R_2}{R_1 + R_2}.$$
The smaller sphere holds less total charge but higher surface charge density $\sigma \propto 1/R$ and stronger surface electric field.

## Definition

Electrostatic equilibrium in a conductor means the macroscopic current density vanishes ($\mathbf{J} = \mathbf{0}$) throughout the conducting region $\Omega_c$, requiring $\mathbf{E}(\mathbf{r}) = \mathbf{0}$ for all $\mathbf{r} \in \Omega_c$. Surface charge density $\sigma = dQ/dA$ has SI unit $\text{C/m}^2$ (dimension $\text{I}\cdot\text{T}\cdot\text{L}^{-2}$). The outward unit normal $\hat{\mathbf{n}}$ points from metal into surrounding free space, fixing the sign of $\sigma = \varepsilon_0 \mathbf{E}\cdot\hat{\mathbf{n}}$.

## Derivation

Apply Gauss's law to an infinitesimal cylindrical pillbox of cross-sectional area $\Delta A$ straddling a conductor surface, with its bottom face inside the metal and top face just outside. Inside the conductor, $\mathbf{E} = \mathbf{0}$ implies $\rho = \varepsilon_0 \nabla\cdot\mathbf{E} = 0$, so no volume charge exists in the interior. As the pillbox height shrinks to zero, flux through the side wall vanishes and flux through the bottom face is zero because $\mathbf{E}_{\text{in}} = \mathbf{0}$. Only the top face contributes $\Phi_E = E_{\perp}\Delta A$. Equating to $Q_{\text{enc}}/\varepsilon_0 = \sigma \Delta A / \varepsilon_0$ yields $E_{\perp} = \sigma/\varepsilon_0$. Meanwhile, a tiny rectangular loop straddling the surface with $\oint \mathbf{E}\cdot d\mathbf{l} = 0$ forces $E_{\parallel,\text{out}} = E_{\parallel,\text{in}} = 0$, proving the surface is an equipotential.

## Worked example

A neutral hollow conducting sphere ($Q_{\text{shell}} = 0$) encloses a cavity holding $q_{\text{cav}} = +6.0\,\mu\text{C}$. An additional charge of $+4.0\,\mu\text{C}$ is then placed on the shell itself. Find $q_{\text{inner}}$ and $q_{\text{outer}}$. Also find the electric field just outside the outer surface if the outer radius is $R = 0.25\text{ m}$.

1. Inner cavity surface charge: $q_{\text{inner}} = -q_{\text{cav}} = -6.0\,\mu\text{C}$.
2. Outer surface charge: $q_{\text{outer}} = Q_{\text{shell}} + q_{\text{cav}} = 4.0 + 6.0 = +10.0\,\mu\text{C}$.
3. Outer surface charge density: $\sigma_{\text{outer}} = q_{\text{outer}}/(4\pi R^2) = (10.0 \times 10^{-6}) / (4\pi \times 0.0625) = 1.273 \times 10^{-5}\text{ C/m}^2$.
4. Field just outside: $E = \sigma_{\text{outer}}/\varepsilon_0 = k_e q_{\text{outer}}/R^2 = (9 \times 10^9)(10 \times 10^{-6})/0.0625 = 1.44 \times 10^6\text{ N/C}$.
Unit check: $(\text{C/m}^2)/(\text{C}^2/(\text{N}\cdot\text{m}^2)) = \text{N/C}$.

## Limiting cases and validity

- **Empty cavity shielding ($q_{\text{cav}} = 0$):** Any external charge distribution induces surface charges solely on the outer surface; the cavity remains at constant potential with $\mathbf{E} = \mathbf{0}$ everywhere inside (Faraday shielding).
- **Non-static and poor-conductor limits:** Low-frequency magnetic fields penetrate non-ferromagnetic cages, and in finite-conductivity materials with relaxation time $\tau = \varepsilon/\sigma_c$, equilibrium holds only after $t \gg \tau$.

### Common mistake

Using $E = \sigma/(2\varepsilon_0)$ instead of $E = \sigma/\varepsilon_0$ just outside a conductor surface, or assuming that moving $q_{\text{cav}}$ off-center inside a spherical cavity makes the exterior electric field asymmetric (the outer surface charge stays uniform on a spherical shell regardless of where $q_{\text{cav}}$ sits inside).

## Related concepts

This lesson builds on Gauss's law for electric flux and Electric potential and conservative electrostatic fields. It provides the foundation for Uniqueness theorems for electrostatic potentials and Capacitance and capacitor networks.
