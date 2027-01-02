# Multipole expansion and electric dipoles

Observed from distances much larger than its physical extent, the fine spatial structure of a localized charge distribution blurs into a hierarchy of multipole terms ordered by powers of $1/r$. The monopole term ($1/r$) reflects total net charge; when the system is electrically neutral, as in atoms and polar molecules, the leading long-range potential is the dipole term ($1/r^2$), followed by quadrupole ($1/r^3$) and higher moments. Understanding the electric dipole moment, its far field and its mechanical response to external electric fields lays the direct foundation for dielectric polarization in matter and radiation from oscillating antennas.

## Electric dipole moment and axial far-field potential


![Electric dipole field geometry produced by opposite charges +q and -q.](/diagrams/physics/coulomb-electric-field.svg)

A physical dipole consists of charges $+q$ and $-q$ separated by displacement vector $\mathbf{d}$ pointing from $-q$ to $+q$, defining the electric dipole moment $\mathbf{p} = q\mathbf{d}$. For a general localized charge distribution, $\mathbf{p} = \sum_i q_i \mathbf{r}_i$ (independent of origin whenever total charge $Q = 0$). At distance $r \gg d$ and polar angle $\theta$ measured from $\mathbf{p}$, the dipole potential is
$$V_{\text{dip}}(r, \theta) = \frac{1}{4\pi\varepsilon_0}\frac{\mathbf{p}\cdot\hat{\mathbf{r}}}{r^2} = \frac{k_e p \cos\theta}{r^2}.$$

## Axial and equatorial dipole electric field magnitudes

Taking $\mathbf{E} = -\nabla V_{\text{dip}}$ in spherical coordinates yields the dipole electric field:
$$\mathbf{E}_{\text{dip}}(r, \theta) = \frac{k_e p}{r^3}\bigl(2\cos\theta\,\hat{\mathbf{r}} + \sin\theta\,\hat{\boldsymbol{\theta}}\bigr).$$
Along the dipole axis ($\theta = 0$), the field points parallel to $\mathbf{p}$ with magnitude $E_{\text{axial}} = 2k_e p / r^3$. Along the equatorial bisector ($\theta = 90^\circ$), the field points antiparallel to $\mathbf{p}$ with half the strength: $E_{\text{eq}} = k_e p / r^3$.

## Torque and potential energy of a dipole in a uniform field

Placed in a uniform external electric field $\mathbf{E}$, a dipole experiences zero net force because $+q\mathbf{E}$ and $-q\mathbf{E}$ cancel, yet it feels a restoring torque tending to align $\mathbf{p}$ with $\mathbf{E}$:
$$\boldsymbol{\tau} = \mathbf{p} \times \mathbf{E}, \qquad \tau = p E \sin\theta,$$
and stores orientational potential energy
$$U = -\mathbf{p}\cdot\mathbf{E} = -p E \cos\theta.$$
Alignment ($\theta = 0^\circ$) minimizes energy at $U = -pE$, whereas antialignment ($\theta = 180^\circ$) is an unstable equilibrium at $U = +pE$.

## Definition

The electric dipole moment of a discrete distribution is $\mathbf{p} = \sum_i q_i \mathbf{r}_i$, with SI unit coulomb-meter ($\text{C}\cdot\text{m}$, dimension $\text{I}\cdot\text{T}\cdot\text{L}$). Sign convention: for a two-charge dipole, $\mathbf{p}$ points strictly from the negative charge toward the positive charge. Torque $\boldsymbol{\tau}$ has unit $\text{N}\cdot\text{m}$ ($\text{M}\cdot\text{L}^2\cdot\text{T}^{-2}$) with direction set by the right-hand rule for $\mathbf{p} \times \mathbf{E}$; $U$ has unit $\text{J}$.

## Derivation

Place $+q$ at $(0, 0, +d/2)$ and $-q$ at $(0, 0, -d/2)$ along the $z$-axis. Evaluate the exact potential at spherical coordinates $(r, \theta)$ where $r_\pm = \sqrt{r^2 \mp r d\cos\theta + d^2/4}$. Factoring out $r$ and expanding $(1 + \epsilon)^{-1/2} = 1 - \frac{1}{2}\epsilon + O(\epsilon^2)$ for $d/r \ll 1$:
$$\frac{1}{r_\pm} = \frac{1}{r}\left(1 \pm \frac{d}{2r}\cos\theta + O\left(\frac{d^2}{r^2}\right)\right).$$
Subtracting $1/r_-$ from $1/r_+$ cancels the $1/r$ monopole term and leaves
$$V(r, \theta) = k_e q\left(\frac{1}{r_+} - \frac{1}{r_-}\right) = \frac{k_e (q d)\cos\theta}{r^2} + O\left(\frac{d^3}{r^4}\right).$$
Applying $-\nabla V = -(\partial_r V)\hat{\mathbf{r}} - (r^{-1}\partial_\theta V)\hat{\boldsymbol{\theta}}$ immediately yields $\mathbf{E}_{\text{dip}} = (k_e p / r^3)(2\cos\theta\,\hat{\mathbf{r}} + \sin\theta\,\hat{\boldsymbol{\theta}})$.

## Worked example

An electric dipole of moment $p = 4.0 \times 10^{-9}\text{ C}\cdot\text{m}$ sits in a uniform electric field $E = 2.5 \times 10^4\text{ N/C}$ at angle $\theta = 30^\circ$. Find the torque magnitude $\tau$ and the work required to rotate the dipole from $\theta = 30^\circ$ to $\theta = 90^\circ$.

1. Torque magnitude:
$$\tau = p E \sin 30^\circ = (4.0 \times 10^{-9})(2.5 \times 10^4)(0.5) = 5.0 \times 10^{-5}\text{ N}\cdot\text{m} = 50\,\mu\text{N}\cdot\text{m}.$$
2. Potential energies: $U(30^\circ) = -pE\cos 30^\circ \approx -(1.0 \times 10^{-4})(0.8660) = -86.6\,\mu\text{J}$; $U(90^\circ) = 0$.
3. External work: $W = U(90^\circ) - U(30^\circ) = +86.6\,\mu\text{J}$.
Unit check: $(\text{C}\cdot\text{m})(\text{N/C}) = \text{N}\cdot\text{m} = \text{J}$.

## Limiting cases and validity

- **Ideal (point) dipole limit ($d \to 0, q \to \infty$ with $p = qd$ fixed):** Higher multipole corrections vanish identically, making the $1/r^2$ potential and $1/r^3$ field exact everywhere for $r > 0$.
- **Near-field breakdown ($r \sim d$):** When observation distance is comparable to charge separation, quadrupole and higher terms are non-negligible and the two-charge exact superposition must be used.
- **Nonuniform external field:** If $\mathbf{E}$ varies in space, the dipole also experiences a net translational force $\mathbf{F} = (\mathbf{p}\cdot\nabla)\mathbf{E}$, pulling aligned dipoles toward regions of stronger field.

### Common mistake

Pointing the electric dipole moment vector $\mathbf{p}$ from the positive charge to the negative charge (reversing the physics convention) or forgetting the minus sign in $U = -\mathbf{p}\cdot\mathbf{E}$, which wrongly makes the aligned state the highest-energy orientation.

## Related concepts

This lesson builds on Electric potential and conservative electrostatic fields and Taylor series. It provides the foundation for Dielectric polarization and bound charges and Magnetic dipole moments and far fields.
