# Second law of thermodynamics: Kelvin and Clausius

The first law permits energy to move in any direction as long as the total is conserved, yet in nature coffee cools to room temperature and friction turns work into heat while the reverse never happens spontaneously. The second law introduces thermodynamic directionality by placing fundamental limits on converting disordered thermal energy into organized mechanical work. It governs every macroscopic heat engine, refrigerator and irreversible transport process.

## Heat engine energy balance and thermal efficiency


![Reversible Carnot heat engine cycle between hot reservoir T_H and cold reservoir T_C.](/diagrams/physics/carnot-cycle-pv.svg)

A cyclic heat engine absorbs heat $Q_H > 0$ from a hot reservoir at temperature $T_H$, performs net work $W > 0$ and rejects heat $Q_C > 0$ to a cold reservoir at $T_C$. Because $\Delta U_{\text{cycle}} = 0$, energy conservation gives $W = Q_H - Q_C$ and the **thermal efficiency** is
$$\eta = \frac{W}{Q_H} = 1 - \frac{Q_C}{Q_H}.$$

## Kelvin-Planck and Clausius impossibility bounds

Two equivalent empirical postulates define the second law. The **Kelvin-Planck statement** forbids any cyclic device whose sole effect is extracting heat from a single reservoir and converting it completely into work ($\eta < 1$, so $Q_C > 0$ strictly). The **Clausius statement** forbids any cyclic device whose sole effect is transferring heat from a colder body to a hotter body without external work input.

## Spontaneous heat flow and entropy sign

When heat $Q > 0$ flows directly from a hot reservoir at $T_H$ to a cold reservoir at $T_C < T_H$, the total entropy change of the two reservoirs is
$$\Delta S_{\text{tot}} = \frac{Q}{T_C} - \frac{Q}{T_H} = Q\left(\frac{1}{T_C} - \frac{1}{T_H}\right) > 0.$$
Reversing the heat flow without work would give $\Delta S_{\text{tot}} < 0$, which the second law prohibits.

## Definition

**Thermal efficiency** $\eta = W / Q_H$ is dimensionless ($0 \le \eta < 1$), where $Q_H$, $Q_C$ and $W$ are positive magnitudes in joules ($\text{J}$; dimension $\text{M L}^2\text{T}^{-2}$) and $T_H > T_C > 0$ are absolute temperatures ($\text{K}$). The sign convention for the working substance follows $\Delta U = Q_{\text{net}} - W$ with $Q_{\text{net}} = Q_H - Q_C$.

## Derivation

To prove equivalence of the Kelvin-Planck and Clausius statements, suppose a Clausius-violating device transfers heat $Q_C$ spontaneously from $T_C$ to $T_H$ with zero work input. Couple it to an ordinary heat engine operating between $T_H$ and $T_C$ that absorbs $Q_H$, rejects $Q_C$ to the cold reservoir and outputs work $W = Q_H - Q_C$. The cold reservoir experiences zero net heat transfer ($Q_C$ in from the engine and $Q_C$ out via the Clausius violator). The combined cyclic machine extracts net heat $Q_H - Q_C$ solely from the hot reservoir and converts all of it into work $W = Q_H - Q_C$, violating the Kelvin-Planck statement. Conversely, feeding the work output of a Kelvin-Planck violator into a refrigerator produces a Clausius violator. Hence both statements forbid the exact same set of impossible processes.

## Worked example

A power plant absorbs $Q_H = 800\text{ MJ}$ of heat per cycle from a boiler at $T_H = 600\text{ K}$ and delivers $W = 240\text{ MJ}$ of mechanical work while rejecting heat to a river at $T_C = 300\text{ K}$. Find the rejected heat $Q_C$, the actual efficiency $\eta$ and the total reservoir entropy change per cycle.

Energy balance gives
$$Q_C = Q_H - W = 800\text{ MJ} - 240\text{ MJ} = 560\text{ MJ}, \qquad \eta = \frac{240\text{ MJ}}{800\text{ MJ}} = 0.30.$$
The total entropy change of the reservoirs is
$$\Delta S_{\text{tot}} = \frac{Q_C}{T_C} - \frac{Q_H}{T_H} = \frac{560 \times 10^6\text{ J}}{300\text{ K}} - \frac{800 \times 10^6\text{ J}}{600\text{ K}} = 1.867 \times 10^6 - 1.333 \times 10^6 = 5.33 \times 10^5\text{ J/K} > 0.$$
Dimensional check: $\text{J/K}$ for entropy and $\text{MJ}/\text{MJ} = 1$ for $\eta$. Because $\Delta S_{\text{tot}} > 0$, the cycle is irreversible and physically allowed.

## Limiting cases and validity

As $T_C \to T_H$, direct heat transfer approaches equilibrium and $\Delta S_{\text{tot}} = Q(1/T_C - 1/T_H) \to 0$; no net work can be extracted from a single-temperature bath ($\eta \to 0$). In the microscopic limit of very small systems (tens of molecules over short times), statistical fluctuations can produce brief negative entropy trajectories quantified by fluctuation theorems, though the ensemble average always satisfies $\langle \Delta S_{\text{tot}} \rangle \ge 0$.

### Common mistake

Thinking that a single non-cyclic isothermal expansion of an ideal gas (where $Q = W$ and $\Delta U = 0$) violates the Kelvin-Planck statement misses the crucial word *cyclic*. Because the gas volume increased, the system did not return to its initial state; restoring it requires compression work and heat rejection.

## Related concepts

This lesson builds on Heat, internal energy and the first law. It leads directly to Carnot cycle and reversible efficiency and Rankine-Hugoniot jump relations and normal shocks.
