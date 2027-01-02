# Heat, internal energy and the first law

Mechanical work is not the only channel through which a macroscopic body exchanges energy with its environment; energy also crosses a diathermal boundary as heat driven by a temperature difference. The first law of thermodynamics unifies heat and mechanical work into a single conservation principle by introducing internal energy $U$, a state function encompassing all microscopic kinetic and potential energies of the system. It holds universally across reversible and irreversible processes alike.

## Energy balance in thermodynamic processes


![Thermodynamic cycle in the PV plane showing heat input Q_H, heat rejection Q_C and net work W.](/diagrams/physics/carnot-cycle-pv.svg)

For any closed system transitioning between two equilibrium states, the change in internal energy equals the net heat absorbed by the system minus the net work done by the system:
$$\Delta U = Q - W.$$
In our sign convention, $Q > 0$ means heat flows into the system, $Q < 0$ means heat leaves the system, $W > 0$ means the system does work on its surroundings and $W < 0$ means work is done on the system.

## Path independence of internal energy

Although $Q$ and $W$ individually depend on the thermodynamic path, their difference $Q - W$ depends solely on the initial state $i$ and final state $f$. Thus for any two paths $A$ and $B$ joining $i$ to $f$,
$$Q_A - W_A = U_f - U_i = Q_B - W_B.$$
This makes $dU$ an exact differential ($\oint dU = 0$), whereas $\delta Q$ and $\delta W$ are inexact differentials whose values depend on the intermediate trajectory.

## Closed-cycle energy conservation

Over any closed cycle that returns to its starting state, the net change in internal energy vanishes:
$$\Delta U_{\text{cycle}} = 0 \implies Q_{\text{net}} = W_{\text{net}}.$$
Consequently, a cyclic engine cannot produce net mechanical work without absorbing an equal amount of net heat from its surroundings.

## Definition

**Internal energy** $U$ (SI unit: joule, $\text{J}$; dimension $\text{M L}^2\text{T}^{-2}$) is the extensive state function representing the total microscopic energy of a system in its center-of-mass rest frame. **Heat** $Q$ ($\text{J}$) is energy transferred across a boundary due to a temperature difference. The **first law** states $dU = \delta Q - \delta W$ in differential form and $\Delta U = Q - W$ in finite form, with $W = \int P\,dV$ for quasistatic mechanical boundary work.

## Derivation

Joule's paddle-wheel experiments established that the adiabatic work $W_{\text{ad}}$ required to take a thermally insulated system from state $i$ to state $f$ depends only on the endpoints $i$ and $f$, regardless of whether the work is mechanical, electrical or stirring. This endpoint-only property defines the state function $U$ via $U_f - U_i = -W_{\text{ad}}$. When the same transition $i \to f$ is performed non-adiabatically with measured work $W \neq W_{\text{ad}}$, the energy discrepancy is defined as the heat absorbed:
$$Q \equiv (U_f - U_i) + W = \Delta U + W.$$
Rearranging gives $\Delta U = Q - W$. Because $U$ is defined purely by equilibrium endpoints, the law applies equally to reversible quasistatic steps and violent irreversible processes.

## Worked example

Along path $A$ from state $i$ to state $f$, a gas absorbs $Q_A = 950\text{ J}$ of heat and performs $W_A = 350\text{ J}$ of work. Along a different path $B$ connecting the same states $i$ and $f$, the gas performs $W_B = 220\text{ J}$ of work. Find $\Delta U$ and the heat $Q_B$.

From path $A$,
$$\Delta U = Q_A - W_A = 950\text{ J} - 350\text{ J} = 600\text{ J}.$$
Because $U$ is a state function, $\Delta U$ along path $B$ is also $600\text{ J}$. Therefore
$$Q_B = \Delta U + W_B = 600\text{ J} + 220\text{ J} = 820\text{ J}.$$
Dimensional check: every term carries joules ($\text{J}$), and the smaller work output on path $B$ requires correspondingly less heat input to achieve the same $\Delta U$.

## Limiting cases and validity

In an isolated system ($Q = 0$ and $W = 0$), the first law reduces to $\Delta U = 0$, recovering conservation of total energy. In a rigid container ($W = 0$), $\Delta U = Q$, so all heat input raises internal energy directly. For open systems that exchange matter across boundaries, the closed-system form must be generalized to include enthalpy and chemical potential fluxes ($dU = \delta Q - \delta W + \mu\,dN$).

### Common mistake

Many chemistry textbooks define $W_{\text{on}}$ as work done *on* the system and write $\Delta U = Q + W_{\text{on}}$, while physics textbooks define $W$ as work done *by* the system and write $\Delta U = Q - W$. Mixing the two conventions in the same problem flips the sign of $W$ and yields the wrong $\Delta U$. Always state the sign convention before substituting numbers.

## Related concepts

This lesson builds on Quasistatic work and indicator diagrams and Mechanical work and the work-energy theorem. It underpins Heat capacities at constant volume and pressure, Isothermal processes and reversible work, Conduction, convection and thermal diffusion, Second law of thermodynamics: Kelvin and Clausius, Fundamental thermodynamic identity and Continuum internal energy and viscous dissipation.
