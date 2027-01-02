# Isothermal processes and reversible work

When a gas expands or compresses slowly while remaining in continuous diathermal contact with a large thermal reservoir at fixed temperature $T$, heat flows across the walls fast enough to keep the gas temperature constant. Because an ideal gas stores internal energy solely in thermal motion, its internal energy does not change along an isotherm: every joule of work done during expansion must be supplied immediately as heat from the reservoir. This process forms two of the four legs of the reversible Carnot cycle.

## Boyle relation along an isotherm


![Isothermal PV curve with shaded work integral compared against a steeper adiabatic curve.](/diagrams/physics/pv-isothermal-adiabatic.svg)

Holding temperature $T$ and mole count $n$ constant in $PV = nRT$ gives a hyperbola in the $P$-$V$ plane:
$$P_1 V_1 = P_2 V_2 = nRT.$$
Because $U = U(T)$ for an ideal gas, $\Delta U = 0$ along any isothermal transition between equilibrium states at temperature $T$.

## Reversible isothermal work and heat

Integrating $P(V) = nRT/V$ along a quasistatic isotherm from $V_1$ to $V_2$ gives the reversible work done by the gas:
$$W = \int_{V_1}^{V_2} \frac{nRT}{V}\,dV = nRT \ln\!\left(\frac{V_2}{V_1}\right) = nRT \ln\!\left(\frac{P_1}{P_2}\right).$$
By the first law ($\Delta U = Q - W = 0$), the heat absorbed from the reservoir equals the work performed: $Q = W$. Expansion ($V_2 > V_1$) gives $W = Q > 0$; compression ($V_2 < V_1$) gives $W = Q < 0$.

## Isothermal bulk modulus and compressibility

The stiffness of a fluid against constant-temperature compression is measured by the **isothermal bulk modulus** $B_T$ and its reciprocal, the **isothermal compressibility** $\kappa_T$:
$$B_T = -V\left(\frac{\partial P}{\partial V}\right)_T, \qquad \kappa_T = \frac{1}{B_T} = -\frac{1}{V}\left(\frac{\partial V}{\partial P}\right)_T.$$
For an ideal gas, differentiating $P = nRT/V$ yields $B_T = P$ and $\kappa_T = 1/P$.

## Definition

An **isothermal process** is a thermodynamic transformation carried out at constant temperature $T$ ($\text{K}$). For a quasistatic isothermal path, mechanical work is $W = \int P\,dV$ ($\text{J}$), isothermal compressibility $\kappa_T$ has SI units $\text{Pa}^{-1}$ (dimension $\text{M}^{-1}\text{L}\text{T}^2$) and bulk modulus $B_T$ has SI units $\text{Pa}$. The first law remains $\Delta U = Q - W$.

## Derivation

Along a reversible isotherm of an ideal gas, $T$ is constant and $P(V) = nRT / V$ at every point of the path. Substituting into the boundary work integral gives
$$W = \int_{V_1}^{V_2} P\,dV = nRT \int_{V_1}^{V_2} \frac{dV}{V} = nRT \left[\ln V\right]_{V_1}^{V_2} = nRT \ln\!\left(\frac{V_2}{V_1}\right).$$
Since $P_1 V_1 = P_2 V_2$, we may replace $V_2/V_1$ by $P_1/P_2$. Finally, because $dU = n C_V\,dT = 0$ for an ideal gas at constant $T$, the first law $dU = \delta Q - \delta W$ reduces to $\delta Q = \delta W$, integrating to $Q = W$.

## Worked example

Two moles ($n = 2.0\text{ mol}$) of an ideal gas at $T = 300\text{ K}$ expand reversibly and isothermally from $V_1 = 0.010\text{ m}^3$ to $V_2 = 0.020\text{ m}^3$. Using $R = 8.314\text{ J/(mol}\cdot\text{K)}$ and $\ln 2 \approx 0.69315$, find $W$ and $Q$.

Substitute directly into the isothermal work formula:
$$W = nRT\ln\!\left(\frac{V_2}{V_1}\right) = (2.0\text{ mol})(8.314\text{ J/(mol}\cdot\text{K)})(300\text{ K})\ln 2 = 4988.4 \times 0.69315 = 3457.7\text{ J}.$$
Since $\Delta U = 0$, the heat absorbed from the thermal reservoir is $Q = W = 3457.7\text{ J}$. Dimensional check: $\text{mol}\cdot[\text{J/(mol}\cdot\text{K)}]\cdot\text{K} = \text{J}$ and $\ln(V_2/V_1)$ is dimensionless.

## Limiting cases and validity

In the small-expansion limit $\Delta V = V_2 - V_1 \ll V_1$, $\ln(1 + \Delta V / V_1) \approx \Delta V / V_1$, so $W \approx (nRT/V_1)\Delta V = P_1 \Delta V$, smoothly matching constant-pressure work. In the opposite rapid-compression limit, heat cannot cross the container walls fast enough to keep $T$ fixed, so the process becomes nearly adiabatic rather than isothermal. For non-ideal (real) gases, $(\partial U/\partial V)_T \neq 0$, so $\Delta U \neq 0$ even at constant $T$ and $Q \neq W$.

### Common mistake

Using base-10 logarithm $\log_{10}(V_2/V_1)$ instead of the natural logarithm $\ln(V_2/V_1)$ underestimates isothermal work by a factor of $\ln 10 \approx 2.303$. Another frequent error is assuming $\Delta U = 0$ during an isothermal phase change (such as boiling water), where latent heat alters microscopic potential energy at constant $T$.

## Related concepts

This lesson builds on Heat, internal energy and the first law and Ideal gas equation of state. It is essential for Carnot cycle and reversible efficiency.
