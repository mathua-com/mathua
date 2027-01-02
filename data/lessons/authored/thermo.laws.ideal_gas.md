# Ideal gas equation of state

When a gas is dilute and warm enough that molecules spend almost all their time moving freely between brief collisions, its macroscopic pressure, volume and temperature obey one universal relation independent of molecular species. The ideal gas equation of state links mechanical observables directly to thermal equilibrium and provides the baseline model for thermodynamic cycles and kinetic theory. It holds accurately whenever the average intermolecular spacing far exceeds the molecular diameter and thermal energy far exceeds intermolecular attraction.

## Macroscopic ideal gas state relation


![Pressure-volume diagram comparing isothermal (PV constant) and adiabatic (PV^gamma constant) expansion.](/diagrams/physics/pv-isothermal-adiabatic.svg)

For $n$ moles of an ideal gas occupying volume $V$ at pressure $P$ and absolute temperature $T$, equilibrium states satisfy
$$PV = nRT,$$
where $R = 8.314\text{ J/(mol}\cdot\text{K)}$ is the universal molar gas constant. Because $P$ and $T$ are intensive while $V$ and $n$ are extensive, the equation can be written in intensive molar form $Pv = RT$ with molar volume $v = V/n$.

## Combined gas law across state transitions

For a closed sample with constant mole number $n$, the product $PV/T = nR$ remains constant between any two equilibrium states 1 and 2:
$$\frac{P_1 V_1}{T_1} = \frac{P_2 V_2}{T_2}.$$
Holding $T$ fixed recovers Boyle's law ($P_1 V_1 = P_2 V_2$); holding $P$ fixed recovers Charles's law ($V_1/T_1 = V_2/T_2$); holding $V$ fixed recovers Gay-Lussac's law ($P_1/T_1 = P_2/T_2$).

## Molecular number density and partial pressure

Writing $n = N / N_A$ with Avogadro's constant $N_A = 6.022 \times 10^{23}\text{ mol}^{-1}$ and Boltzmann's constant $k_B = R / N_A = 1.381 \times 10^{-23}\text{ J/K}$ gives
$$P = \frac{N}{V} k_B T = n_{\text{num}} k_B T,$$
where $n_{\text{num}} = N/V$ is the number density. For a mixture of non-interacting ideal gases in the same volume $V$ at temperature $T$, each species exerts its partial pressure $P_i = n_i R T / V$ and Dalton's law gives $P_{\text{tot}} = \sum_i P_i = (\sum_i n_i) R T / V$.

## Definition

An **ideal gas** is a thermodynamic fluid whose equilibrium state variables obey $PV = nRT$ and whose internal energy depends only on temperature. Here $P$ is pressure ($\text{Pa} = \text{N/m}^2$, dimension $\text{M L}^{-1}\text{T}^{-2}$), $V$ is volume ($\text{m}^3$, $\text{L}^3$), $n$ is amount of substance ($\text{mol}$, $\text{N}$) and $T$ is absolute temperature ($\text{K}$, $\Theta$). Thermodynamic work follows $W = \int P\,dV$ and $\Delta U = Q - W$.

## Derivation

Empirical experiments at low pressure show three partial scaling laws for fixed $n$: at constant $T$, $P \propto V^{-1}$ (Boyle); at constant $P$, $V \propto T$ (Charles); at fixed $T$ and $P$, $V \propto n$ (Avogadro). Taking the total differential of $V(T, P, n)$ gives
$$dV = \left(\frac{\partial V}{\partial T}\right)_{P,n} dT + \left(\frac{\partial V}{\partial P}\right)_{T,n} dP + \left(\frac{\partial V}{\partial n}\right)_{T,P} dn = \frac{V}{T}dT - \frac{V}{P}dP + \frac{V}{n}dn.$$
Dividing by $V$ yields $d(\ln V) = d(\ln T) - d(\ln P) + d(\ln n)$, which integrates to $PV/(nT) = \text{const}$. Measuring this constant in the zero-pressure limit yields the universal value $R$ for all gases.

## Worked example

A sealed rigid cylinder of volume $V = 0.040\text{ m}^3$ holds $n = 2.0\text{ mol}$ of nitrogen gas at $T = 300\text{ K}$. Find the gas pressure using $R = 8.314\text{ J/(mol}\cdot\text{K)}$.

Rearrange $PV = nRT$ to solve for $P$:
$$P = \frac{nRT}{V} = \frac{(2.0\text{ mol})(8.314\text{ J/(mol}\cdot\text{K)})(300\text{ K})}{0.040\text{ m}^3} = \frac{4988.4\text{ J}}{0.040\text{ m}^3} = 1.247 \times 10^5\text{ Pa} = 124.7\text{ kPa}.$$
Dimensional check: $\text{mol} \cdot [\text{J/(mol}\cdot\text{K)}] \cdot \text{K} / \text{m}^3 = \text{J/m}^3 = (\text{N}\cdot\text{m})/\text{m}^3 = \text{N/m}^2 = \text{Pa}$.

## Limiting cases and validity

In the dilute high-temperature limit ($v \to \infty$ and $T \to \infty$), intermolecular spacing grows large and kinetic energy dominates attractive potentials, so every real gas asymptotically approaches $PV = nRT$. At high density or near the condensation temperature ($T \to T_c$), finite molecular volume and attractive forces cause measurable departures captured by the van der Waals equation. At ultra-low temperatures where the thermal de Broglie wavelength becomes comparable to interparticle spacing, quantum statistics replace the classical ideal gas law.

### Common mistake

Using Celsius temperatures in $PV = nRT$ or $P_1 V_1 / T_1 = P_2 V_2 / T_2$ produces nonsensical results, including division by zero at $0^{\circ}\text{C}$ and negative pressures below freezing. Always convert temperatures to kelvins before multiplying or taking ratios.

## Related concepts

This lesson builds on Thermal equilibrium and the zeroth law and Dimensional analysis and physical scaling. It leads directly to Real gases and the van der Waals equation, Quasistatic work and indicator diagrams, Isothermal processes and reversible work and Kinetic theory of ideal gas pressure and temperature.
