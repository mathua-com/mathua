# Quasistatic work and indicator diagrams

When a gas expands against a movable piston slowly enough that pressure remains spatially uniform throughout the cylinder at every instant, the sequence of equilibrium states traces a smooth curve on the pressure-volume ($P$-$V$) plane. That curve is an indicator diagram and the signed area beneath it equals the mechanical energy transferred by the system to its surroundings. Work depends on the entire path taken, not merely the initial and final states.

## Isobaric expansion and compression work


![PV indicator diagram showing shaded quasistatic work W = integral of P dV under expansion.](/diagrams/physics/pv-isothermal-adiabatic.svg)

For a quasistatic process at constant pressure $P$, pressure factors out of the work integral:
$$W = \int_{V_1}^{V_2} P\,dV = P(V_2 - V_1).$$
If the gas expands ($V_2 > V_1$), $W > 0$ because the system transfers energy outward. If compressed ($V_2 < V_1$), $W < 0$. Along an isochoric (constant-volume) segment where $dV = 0$, the boundary work is identically zero regardless of how much pressure changes.

## Linear path work on a P-V indicator diagram

When pressure varies linearly from $(V_1, P_1)$ to $(V_2, P_2)$, the area beneath the line segment is a trapezoid:
$$W = \int_{V_1}^{V_2} P(V)\,dV = \frac{1}{2}(P_1 + P_2)(V_2 - V_1).$$
Two different paths between $(V_1, P_1)$ and $(V_2, P_2)$ enclose different areas, proving mathematically that the differential $\delta W = P\,dV$ is an inexact differential rather than the change of any state function.

## Cyclic net work from closed indicator loops

A thermodynamic cycle returns the system to its initial equilibrium state, forming a closed loop on the $P$-$V$ diagram. Summing the signed works along every leg yields the enclosed area:
$$W_{\text{cycle}} = \oint P\,dV.$$
A clockwise loop produces positive net work ($W_{\text{cycle}} > 0$, a heat engine), because expansion happens at higher pressure than compression. A counterclockwise loop has $W_{\text{cycle}} < 0$, requiring net work input (a refrigerator or heat pump).

## Definition

**Quasistatic boundary work** done *by* a hydrostatic system is defined as $W = \int_{V_1}^{V_2} P\,dV$ (SI unit: joule, $\text{J} = \text{Pa}\cdot\text{m}^3$; dimension $\text{M L}^2\text{T}^{-2}$). The symbol $\delta W$ denotes an infinitesimal path-dependent transfer, paired with the first-law convention $\Delta U = Q - W$. The formula $P\,dV$ requires mechanical equilibrium at the moving boundary so the external pressure equals the internal gas pressure $P$.

## Derivation

Consider a fluid in a cylinder of cross-sectional area $A$ capped by a frictionless piston. The fluid exerts force $F = P A$ on the piston face. If the piston moves outward by an infinitesimal displacement $dx$ quasistatically, the mechanical work done by the fluid is
$$\delta W = F\,dx = (PA)\,dx = P\,(A\,dx) = P\,dV.$$
Because the volume swept is $dV = A\,dx$ independent of container geometry (the same derivation holds for an arbitrary deformable surface via $\iint P\,\mathbf{n}\cdot d\mathbf{r}\,dA = P\,dV$), integrating along any quasistatic curve $\gamma$ in the $P$-$V$ plane yields $W[\gamma] = \int_{\gamma} P\,dV$.

## Worked example

A gas undergoes a quasistatic linear expansion from $V_1 = 0.020\text{ m}^3$, $P_1 = 120\text{ kPa}$ to $V_2 = 0.050\text{ m}^3$, $P_2 = 240\text{ kPa}$. Compute the work done by the gas.

Using the trapezoidal area formula with $P_1 = 1.20 \times 10^5\text{ Pa}$ and $P_2 = 2.40 \times 10^5\text{ Pa}$:
$$W = \frac{1}{2}(1.20 \times 10^5 + 2.40 \times 10^5)\text{ Pa} \times (0.050 - 0.020)\text{ m}^3 = (1.80 \times 10^5\text{ Pa})(0.030\text{ m}^3) = 5400\text{ J}.$$
Dimensional check: $\text{Pa}\cdot\text{m}^3 = (\text{N/m}^2)\cdot\text{m}^3 = \text{N}\cdot\text{m} = \text{J}$. Since $V_2 > V_1$, the positive sign confirms net work done by the gas.

## Limiting cases and validity

In the isochoric limit $V_2 \to V_1$, $\Delta V \to 0$ and $W \to 0$ even for arbitrarily large pressure changes. In the opposite rapid-expansion limit of free expansion into a vacuum ($P_{\text{ext}} = 0$), the gas is not in mechanical equilibrium during expansion, so $\int P_{\text{int}}\,dV$ is invalid; the actual work done against the surroundings is $W = \int P_{\text{ext}}\,dV = 0$ even though $V$ increases. Similarly, piston friction adds irreversible dissipation not captured by $P\,dV$ alone.

### Common mistake

Applying $W = \int P_{\text{gas}}\,dV$ to a rapid free expansion into an evacuated chamber falsely yields positive work. The expression $P\,dV$ using the internal gas pressure applies only to quasistatic processes where $P_{\text{gas}} = P_{\text{ext}}$ at every instant.

## Related concepts

This lesson builds on Ideal gas equation of state and Definite integrals and area. It prepares directly for Heat, internal energy and the first law.
