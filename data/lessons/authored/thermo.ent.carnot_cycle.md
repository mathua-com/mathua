# Carnot cycle and reversible efficiency

Sadi Carnot proved a remarkable universality theorem: no heat engine operating between two thermal reservoirs at temperatures $T_H$ and $T_C$ can surpass the efficiency of a reversible engine, and every reversible engine between the same two reservoirs has the exact same efficiency regardless of whether its working substance is an ideal gas, steam or a magnetic salt. The Carnot cycle realizes this ideal limit by alternating two reversible isotherms with two reversible adiabats.

## Carnot efficiency from reservoir temperatures


![Carnot cycle on a PV diagram with isothermal and adiabatic stages and efficiency 1 - T_C/T_H.](/diagrams/physics/carnot-cycle-pv.svg)

A reversible Carnot engine operating between a hot reservoir at absolute temperature $T_H$ and a cold reservoir at $T_C < T_H$ achieves the theoretical maximum efficiency
$$\eta_C = 1 - \frac{T_C}{T_H}.$$
Any real irreversible engine operating between the same reservoirs satisfies $\eta \le \eta_C$, with equality holding strictly for completely reversible operation.

## Reversible heat ratio and work output

Because the Carnot cycle is reversible, its heat transfers satisfy $Q_C / Q_H = T_C / T_H$. Consequently, for a given heat absorption $Q_H$, the maximum work and minimum heat rejection are
$$W_{\max} = Q_H\left(1 - \frac{T_C}{T_H}\right), \qquad Q_{C,\min} = Q_H \frac{T_C}{T_H}.$$
Along the four legs (isothermal expansion at $T_H$, adiabatic expansion $T_H \to T_C$, isothermal compression at $T_C$, adiabatic compression $T_C \to T_H$), the two adiabatic works cancel for an ideal gas.

## Composite and cascaded Carnot engines

When Carnot engine 1 runs from $T_H$ to $T_M$ (efficiency $\eta_1 = 1 - T_M/T_H$) and its rejected heat feeds Carnot engine 2 running from $T_M$ to $T_C$ (efficiency $\eta_2 = 1 - T_C/T_M$), the combined efficiency is
$$\eta_{\text{tot}} = 1 - (1 - \eta_1)(1 - \eta_2) = 1 - \frac{T_M}{T_H}\frac{T_C}{T_M} = 1 - \frac{T_C}{T_H},$$
independent of $T_M$. Equal efficiencies require the geometric mean $T_M = \sqrt{T_H T_C}$; equal work outputs require the arithmetic mean $T_M = (T_H + T_C)/2$.

## Definition

The **Carnot cycle** consists of two reversible isothermal legs ($T_H$ and $T_C$) joined by two reversible adiabatic legs ($Q = 0$). **Carnot efficiency** $\eta_C = 1 - T_C/T_H$ is dimensionless, with absolute temperatures $T_H > T_C > 0$ in $\text{K}$ and energies $Q_H, Q_C, W$ in $\text{J}$ obeying $W = Q_H - Q_C$.

## Derivation

Consider $n$ moles of an ideal gas executing a Carnot cycle with volumes $V_1 \to V_2$ (isothermal at $T_H$), $V_2 \to V_3$ (adiabatic $T_H \to T_C$), $V_3 \to V_4$ (isothermal at $T_C$) and $V_4 \to V_1$ (adiabatic $T_C \to T_H$). Along the isotherms,
$$Q_H = n R T_H \ln\!\left(\frac{V_2}{V_1}\right), \qquad Q_C = n R T_C \ln\!\left(\frac{V_3}{V_4}\right).$$
Along the two reversible adiabats, $T_H V_2^{\gamma - 1} = T_C V_3^{\gamma - 1}$ and $T_H V_1^{\gamma - 1} = T_C V_4^{\gamma - 1}$. Dividing these two equations eliminates $T_H$ and $T_C$:
$$\left(\frac{V_2}{V_1}\right)^{\gamma - 1} = \left(\frac{V_3}{V_4}\right)^{\gamma - 1} \implies \frac{V_2}{V_1} = \frac{V_3}{V_4}.$$
Hence the logarithms cancel in the ratio $Q_C / Q_H = T_C / T_H$, giving $\eta_C = 1 - Q_C/Q_H = 1 - T_C/T_H$.

## Worked example

A Carnot engine operates between $T_H = 750\text{ K}$ and $T_C = 300\text{ K}$ and absorbs $Q_H = 1200\text{ J}$ per cycle. Find $\eta_C$, the work output $W$ and the rejected heat $Q_C$.

Substitute Kelvin temperatures into the Carnot formula:
$$\eta_C = 1 - \frac{300\text{ K}}{750\text{ K}} = 1 - 0.40 = 0.60.$$
Then
$$W = \eta_C Q_H = 0.60 \times 1200\text{ J} = 720\text{ J}, \qquad Q_C = Q_H - W = 1200\text{ J} - 720\text{ J} = 480\text{ J}.$$
Check the reversible ratio: $Q_C/Q_H = 480/1200 = 0.40 = 300/750 = T_C/T_H$, and all units are consistent ($\text{K}/\text{K} = 1$, $\text{J}$ for energy).

## Limiting cases and validity

As $T_C \to T_H$, $\eta_C \to 0$, confirming that no work is possible from a single temperature. As $T_C \to 0\text{ K}$, $\eta_C \to 1$, but the third law forbids reaching $0\text{ K}$, keeping $\eta_C < 1$ strictly. A Carnot engine operating reversibly runs infinitely slowly, so its power output approaches zero; practical engines trade some efficiency for finite power (often analyzed by the Curzon-Ahlborn endoreversible efficiency $1 - \sqrt{T_C/T_H}$).

### Common mistake

Plugging Celsius temperatures into $\eta_C = 1 - T_C / T_H$ produces wildly wrong efficiencies (for instance $T_C = 20^{\circ}\text{C}$ and $T_H = 100^{\circ}\text{C}$ gives a bogus $80\%$ instead of the true $1 - 293.15/373.15 = 21.4\%$). Always convert to Kelvin first.

## Related concepts

This lesson builds on Second law of thermodynamics: Kelvin and Clausius, Isothermal processes and reversible work and Adiabatic processes and polytropic relations. It leads to Refrigerators, heat pumps and coefficients of performance, Clausius inequality and thermodynamic entropy and Otto, Diesel and Brayton thermodynamic cycles.
