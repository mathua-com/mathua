# Capacitance and capacitor networks

Two isolated conductors carrying equal and opposite charges $+Q$ and $-Q$ establish a potential difference $\Delta V$ proportional to $Q$. Their ratio $C = Q/\Delta V$ is the capacitance, a purely geometric and material property that measures how much charge the system stores per volt applied. Capacitors store electrostatic energy inside the electric field between their plates, smooth voltage fluctuations in power supplies and set timing scales in electronic circuits. When multiple capacitors are wired into networks, charge conservation and equipotential nodes allow the entire array to be reduced to a single equivalent capacitance.

## Parallel-plate capacitance and stored charge


![RC circuit with voltage source V0, resistor R and capacitor C alongside exponential charging curve.](/diagrams/physics/capacitor-rc-circuit.svg)

For two large parallel conducting plates of area $A$ separated by distance $d \ll \sqrt{A}$ and filled with a uniform linear dielectric of dielectric constant $\kappa$, the fringe fields are negligible and the capacitance is
$$C = \frac{\kappa \varepsilon_0 A}{d}, \qquad Q = C \Delta V.$$
Increasing plate area or inserting a higher-$\kappa$ insulator increases capacitance, whereas widening the gap decreases it.

## Equivalent capacitance in series and parallel networks

Capacitors connected in **parallel** share the same voltage $\Delta V$ while their stored charges add ($Q_{\text{tot}} = Q_1 + Q_2$), giving
$$C_{\text{par}} = C_1 + C_2 + \cdots + C_n.$$
Capacitors connected in **series** carry identical charge magnitude $Q$ on each plate while their voltages add ($\Delta V_{\text{tot}} = \Delta V_1 + \Delta V_2$), giving
$$\frac{1}{C_{\text{ser}}} = \frac{1}{C_1} + \frac{1}{C_2} + \cdots + \frac{1}{C_n}.$$
For two series capacitors, $C_{\text{ser}} = C_1 C_2 / (C_1 + C_2)$, which is always smaller than the smallest individual capacitor.

## Stored electrostatic energy in a capacitor

Charging an uncharged capacitor from $q = 0$ to $q = Q$ requires external work against the growing potential difference $v(q) = q/C$. Integrating $dU = v\,dq$ yields three equivalent forms of stored electrostatic energy:
$$U = \frac{1}{2} C (\Delta V)^2 = \frac{Q^2}{2C} = \frac{1}{2} Q \Delta V.$$
At constant voltage (battery connected), inserting a dielectric increases $C$ and increases stored energy $U = \frac{1}{2}C V^2$; at constant charge (isolated capacitor), inserting a dielectric increases $C$ and decreases stored energy $U = Q^2/(2C)$.

## Definition

Capacitance between two conductors carrying $+Q$ and $-Q$ at potential difference $\Delta V = V_+ - V_- > 0$ is $C = Q/\Delta V$. Its SI unit is the farad ($\text{F} = \text{C/V} = \text{A}^2\cdot\text{s}^4/(\text{kg}\cdot\text{m}^2)$, dimension $\text{M}^{-1}\cdot\text{L}^{-2}\cdot\text{T}^4\cdot\text{I}^2$). Because $Q$ and $\Delta V$ always share the same sign by convention, $C$ is strictly positive. Coordinate convention for a parallel-plate capacitor places the negative plate at $z = 0$ and the positive plate at $z = d$, so $\mathbf{E} = -(\Delta V/d)\hat{\mathbf{z}}$.

## Derivation

Consider parallel plates of area $A$ with surface charge densities $+\sigma = +Q/A$ and $-\sigma = -Q/A$ separated by gap $d$ filled with a dielectric of permittivity $\varepsilon = \kappa\varepsilon_0$. By Gauss's law inside the dielectric gap (ignoring edge fringing), the electric field is uniform with magnitude $E = \sigma/\varepsilon = Q/(\kappa\varepsilon_0 A)$. Integrating from the negative plate to the positive plate gives the potential difference
$$\Delta V = \int_0^d E\,dz = \frac{Q d}{\kappa\varepsilon_0 A}.$$
Dividing $Q$ by $\Delta V$ eliminates $Q$ and yields $C = \kappa\varepsilon_0 A / d$. Integrating the incremental charging work $dW = (q/C)\,dq$ from 0 to $Q$ gives $U = Q^2/(2C) = \frac{1}{2}C(\Delta V)^2$, which matches $\frac{1}{2}\varepsilon E^2 (Ad)$.

## Worked example

Two capacitors $C_1 = 6.0\,\mu\text{F}$ and $C_2 = 3.0\,\mu\text{F}$ are wired in series. This series pair is connected in parallel with $C_3 = 4.0\,\mu\text{F}$ across a $12\text{ V}$ battery. Find the equivalent capacitance $C_{\text{eq}}$ and total stored energy $U$.

1. Combine the series branch:
$$C_{12} = \frac{C_1 C_2}{C_1 + C_2} = \frac{(6.0)(3.0)}{6.0 + 3.0} = \frac{18.0}{9.0} = 2.0\,\mu\text{F}.$$
2. Add the parallel capacitor:
$$C_{\text{eq}} = C_{12} + C_3 = 2.0 + 4.0 = 6.0\,\mu\text{F}.$$
3. Compute stored energy:
$$U = \frac{1}{2} C_{\text{eq}} V^2 = \frac{1}{2}(6.0 \times 10^{-6}\text{ F})(12\text{ V})^2 = (3.0 \times 10^{-6})(144) = 4.32 \times 10^{-4}\text{ J} = 432\,\mu\text{J}.$$
Unit check: $\text{F}\cdot\text{V}^2 = (\text{C/V})\cdot\text{V}^2 = \text{C}\cdot\text{V} = \text{J}$.

## Limiting cases and validity

- **Edge-fringing limit ($d/\sqrt{A} \not\ll 1$):** When plate separation approaches plate width, fringing fields bulge outward and increase actual capacitance above $\varepsilon_0 A/d$.
- **Dielectric breakdown limit:** Every physical insulator fails when $E = \Delta V/d$ exceeds its dielectric strength $E_{\max}$ (about $3 \times 10^6\text{ V/m}$ for dry air), capping the maximum voltage and energy a capacitor can sustain.

### Common mistake

Applying the resistor series/parallel rules to capacitors by adding series capacitances directly, or forgetting to check whether the capacitor is disconnected from its battery (constant $Q$) or connected to its battery (constant $V$) when changing plate spacing or inserting a dielectric.

## Related concepts

This lesson builds on Electrostatic equilibrium in conductors and shielding and Electrostatic potential energy and field energy density. It provides the foundation for RC charging and discharging transients.
