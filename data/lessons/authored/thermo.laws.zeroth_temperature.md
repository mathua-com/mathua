# Thermal equilibrium and the zeroth law

Two macroscopic bodies brought into contact through a heat-conducting diathermal wall exchange energy until their macroscopic properties stop changing. That stationary state is thermal equilibrium. The zeroth law of thermodynamics elevates this observation into an equivalence relation that defines empirical temperature as a single scalar state variable. This framework governs equilibrium states of macroscopic systems containing enough particles that thermal fluctuations are negligible.

## Transitivity of thermal equilibrium


![Thermal transfer pathways driving systems toward thermal equilibrium.](/diagrams/physics/heat-transfer-modes.svg)

Suppose system $A$ is separated from system $B$ by an adiabatic wall that blocks heat exchange while both interact separately through diathermal walls with a third reference system $C$. The zeroth law asserts that if $A$ is in thermal equilibrium with $C$ and $B$ is in thermal equilibrium with $C$, then $A$ and $B$ are in thermal equilibrium with each other. Reflexivity, symmetry and transitivity partition equilibrium states into equivalence classes called isotherms. Any physical observable $X$ of a thermometer $C$ that varies monotonically with thermal state (such as mercury column length or platinum resistance) defines a linear empirical scale
$$\theta(X) = \theta_1 + (\theta_2 - \theta_1)\frac{X - X_1}{X_2 - X_1}.$$

## Absolute Kelvin and empirical temperature scales

Empirical scales depend on the thermometric substance until tied to universal fixed points and absolute thermodynamics. The Kelvin scale sets the triple point of water at $T_{\text{tr}} = 273.16\text{ K}$ and anchors the Celsius scale by an exact offset:
$$T\text{ (K)} = t\text{ (}^{\circ}\text{C)} + 273.15, \qquad t\text{ (}^{\circ}\text{F)} = \frac{9}{5}t\text{ (}^{\circ}\text{C)} + 32.$$
Crucially, a temperature difference $\Delta T$ in kelvins equals $\Delta t$ in degrees Celsius, whereas $\Delta t_{\text{F}} = \frac{9}{5}\Delta T$.

## Constant-volume gas thermometry

A constant-volume gas thermometer measures pressure $P$ at fixed volume $V$ and compares it to the pressure $P_{\text{tr}}$ at the triple point of water. As the filling density approaches zero, all real gases yield the same limiting ratio:
$$T = 273.16\text{ K} \lim_{P_{\text{tr}} \to 0} \frac{P}{P_{\text{tr}}}.$$
Because this limit removes intermolecular interaction terms, the ideal-gas temperature coincides with the absolute thermodynamic temperature derived later from reversible cycles.

## Definition

**Thermal equilibrium** is the time-independent macroscopic state attained by systems coupled through a diathermal wall. **Temperature** $T$ (SI unit: kelvin, $\text{K}$; dimension: $\Theta$) is the intensive state variable that takes equal values across all subsystems in mutual thermal equilibrium. Throughout classical thermodynamics, we assume local equilibrium states characterized by well-defined intensive coordinates such as $T$ and $P$ with energy sign convention $\Delta U = Q - W$ where $W = \int P\,dV$.

## Derivation

Let equilibrium states of systems $A$, $B$ and $C$ be labeled by mechanical coordinates $(x_A, y_A)$, $(x_B, y_B)$ and $(x_C, y_C)$. Thermal equilibrium between $A$ and $C$ imposes one functional constraint $f_{AC}(x_A, y_A; x_C, y_C) = 0$, which can be solved locally for $y_C = g_{AC}(x_A, y_A; x_C)$. Similarly, equilibrium between $B$ and $C$ gives $y_C = g_{BC}(x_B, y_B; x_C)$. Equating the two gives $g_{AC}(x_A, y_A; x_C) = g_{BC}(x_B, y_B; x_C)$. By the zeroth law, equilibrium between $A$ and $B$ cannot depend on the thermometer variable $x_C$. Therefore $x_C$ must drop out of the equality, implying the existence of separate state functions $\phi_A(x_A, y_A)$ and $\phi_B(x_B, y_B)$ such that $\phi_A(x_A, y_A) = \phi_B(x_B, y_B) = \theta$. That common scalar $\theta$ is empirical temperature.

## Worked example

A platinum resistance thermometer has resistance $R_0 = 100.0\ \Omega$ at the ice point ($0^{\circ}\text{C}$) and $R_{100} = 138.5\ \Omega$ at the steam point ($100^{\circ}\text{C}$). Find the linear empirical Celsius temperature and the corresponding Kelvin temperature when $R = 115.4\ \Omega$.

Substitute into the two-point linear calibration formula:
$$t = 100^{\circ}\text{C} \times \frac{115.4\ \Omega - 100.0\ \Omega}{138.5\ \Omega - 100.0\ \Omega} = 100^{\circ}\text{C} \times \frac{15.4}{38.5} = 40.0^{\circ}\text{C}.$$
Dimensional check: $\Omega / \Omega$ is dimensionless, leaving $^{\circ}\text{C}$. Converting to absolute temperature gives
$$T = 40.0 + 273.15 = 313.15\text{ K}.$$

## Limiting cases and validity

In the low-density limit $P_{\text{tr}} \to 0$, every constant-volume gas thermometer converges to the same ideal-gas temperature independent of chemical species. In the extreme low-temperature limit $T \to 0\text{ K}$, gas thermometers fail because real gases liquefy or solidify and quantum degeneracy sets in; magnetic or noise thermometry must replace them. In strongly driven nonequilibrium flows, a single scalar temperature does not exist unless local thermal equilibrium holds on microscopic collision scales.

### Common mistake

Learners often add 273.15 when converting a temperature *change* $\Delta t$ from degrees Celsius to kelvins. Because the offset cancels in any difference, $\Delta T = (t_2 + 273.15) - (t_1 + 273.15) = t_2 - t_1$. Always verify whether a formula requires an absolute temperature $T$ (as in ratios) or an interval $\Delta T$.

## Related concepts

This lesson builds on Conservation of mechanical energy and turning points. It establishes the foundation for Ideal gas equation of state.
