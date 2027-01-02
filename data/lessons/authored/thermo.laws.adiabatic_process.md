# Adiabatic processes and polytropic relations

When a gas expands or compresses inside a thermally insulated cylinder — or so rapidly that negligible heat has time to cross the walls — the process is adiabatic ($Q = 0$). Without heat inflow, every joule of expansion work must be paid directly out of the gas's own internal energy, causing its temperature to drop and its pressure to fall faster than along an isotherm. Polytropic laws $PV^n = \text{const}$ generalize adiabats to cover real engine strokes with partial heat exchange.

## Adiabatic pressure-volume and temperature-volume scaling


![Steeper adiabatic expansion curve PV^gamma = constant below an isothermal PV curve.](/diagrams/physics/pv-isothermal-adiabatic.svg)

For a reversible adiabatic process of an ideal gas with constant adiabatic index $\gamma = C_P/C_V$, the state variables satisfy three equivalent invariants:
$$P_1 V_1^{\gamma} = P_2 V_2^{\gamma}, \qquad T_1 V_1^{\gamma - 1} = T_2 V_2^{\gamma - 1}, \qquad T_1^{\gamma} P_1^{1-\gamma} = T_2^{\gamma} P_2^{1-\gamma}.$$
Because $\gamma > 1$, the slope $(\partial P/\partial V)_S = -\gamma P/V$ is steeper by a factor of $\gamma$ than the isothermal slope $-P/V$ through the same state.

## Reversible adiabatic work and internal energy change

Setting $Q = 0$ in the first law gives $W = -\Delta U$. For an ideal gas with constant $C_V = R/(\gamma - 1)$,
$$W = -\Delta U = n C_V (T_1 - T_2) = \frac{P_1 V_1 - P_2 V_2}{\gamma - 1}.$$
During expansion ($V_2 > V_1$), $T_2 < T_1$ and $W > 0$; during compression ($V_2 < V_1$), $T_2 > T_1$ and $W < 0$.

## Polytropic molar heat capacity

A **polytropic process** follows $PV^n = \text{const}$ with polytropic exponent $n$. Its boundary work for $n \neq 1$ is $W = (P_1 V_1 - P_2 V_2)/(n - 1)$, and its effective constant molar heat capacity is
$$C_n = C_V + \frac{R}{1 - n}.$$
Setting $n = 0$ recovers $C_P$, $n = 1$ gives $C_n \to \infty$ (isothermal), $n = \gamma$ yields $C_\gamma = 0$ (adiabatic) and $n \to \infty$ yields $C_V$ (isochoric).

## Definition

An **adiabatic process** satisfies $Q = 0$ (no heat transfer across the system boundary). A **reversible adiabatic (isentropic)** ideal-gas curve obeys $PV^\gamma = \text{const}$, where $\gamma = C_P/C_V$ is dimensionless and $P$ ($\text{Pa}$), $V$ ($\text{m}^3$), $T$ ($\text{K}$) follow $\Delta U = Q - W$ with $W = \int P\,dV$.

## Derivation

For a reversible adiabatic step of an ideal gas, $\delta Q = 0$, so the first law reads
$$dU = -P\,dV \implies n C_V\,dT = -\frac{nRT}{V}\,dV.$$
Separating variables and using $R/C_V = (C_P - C_V)/C_V = \gamma - 1$ gives
$$\frac{dT}{T} = -(\gamma - 1)\frac{dV}{V}.$$
Assuming constant $\gamma$, integrating from state 1 to state 2 yields $\ln(T_2/T_1) = -(\gamma - 1)\ln(V_2/V_1)$, so $T V^{\gamma - 1} = \text{const}$. Substituting $T = PV/(nR)$ produces $PV^\gamma = \text{const}$. Integrating $W = \int_{V_1}^{V_2} C V^{-\gamma}\,dV$ with $C = P_1 V_1^\gamma = P_2 V_2^\gamma$ directly yields $W = (P_1 V_1 - P_2 V_2)/(\gamma - 1)$.

## Worked example

A monatomic ideal gas ($\gamma = 5/3$) initially at $P_1 = 320\text{ kPa}$, $V_1 = 0.010\text{ m}^3$ and $T_1 = 400\text{ K}$ expands reversibly and adiabatically to $V_2 = 0.080\text{ m}^3$ (an 8-fold volume increase). Find $T_2$, $P_2$ and $W$.

First evaluate $(V_1/V_2)^{\gamma - 1} = (1/8)^{2/3} = (1/2)^2 = 1/4$:
$$T_2 = T_1 \left(\frac{V_1}{V_2}\right)^{2/3} = 400\text{ K} \times \frac{1}{4} = 100\text{ K}.$$
Next evaluate $(V_1/V_2)^{\gamma} = (1/8)^{5/3} = 1/32$:
$$P_2 = P_1 \left(\frac{V_1}{V_2}\right)^{5/3} = 320\text{ kPa} \times \frac{1}{32} = 10\text{ kPa}.$$
Finally compute the adiabatic work:
$$W = \frac{P_1 V_1 - P_2 V_2}{\gamma - 1} = \frac{(320 \times 10^3)(0.010) - (10 \times 10^3)(0.080)}{5/3 - 1} = \frac{3200 - 800}{2/3} = 3600\text{ J}.$$
Dimensional check: $\text{Pa}\cdot\text{m}^3 / 1 = \text{J}$, and $T_2 < T_1$ confirms cooling during adiabatic expansion.

## Limiting cases and validity

As $\gamma \to 1$ (a gas with infinitely many internal degrees of freedom so $C_V \gg R$), $T_2 = T_1(V_1/V_2)^{\gamma-1} \to T_1$ and the adiabat merges into an isotherm. For irreversible adiabatic processes such as free expansion into a vacuum ($Q = 0$, $W = 0$), $PV^\gamma = \text{const}$ fails completely because $T$ stays constant for an ideal gas while $V$ increases. At high temperatures where vibrational modes change $C_V(T)$, $\gamma$ varies with $T$ and the differential equation must be integrated numerically.

### Common mistake

Applying $P_1 V_1^\gamma = P_2 V_2^\gamma$ to an *irreversible* adiabatic process (like Joule free expansion or rapid compression by a heavy dropped piston) gives the wrong final state. The relation $PV^\gamma = \text{const}$ requires both adiabaticity ($Q = 0$) and reversibility (quasistatic equilibrium).

## Related concepts

This lesson builds on Heat capacities at constant volume and pressure and Separable differential equations. It directly supports Carnot cycle and reversible efficiency, Otto, Diesel and Brayton thermodynamic cycles and Compressible gas dynamics and sound speed.
