# Kirchhoff's junction and loop rules

Complex electrical networks with multiple voltage sources and cross-linked branches cannot always be simplified by series and parallel resistor reductions. Kirchhoff's two circuit laws provide a universal algebraic framework for solving any lumped-element DC or quasistatic network. The junction rule expresses local conservation of electric charge at every wire node, while the loop rule expresses the conservative nature of electrostatic potential around every closed path. Together they transform a physical circuit schematic into a linear system of equations for all unknown branch currents.

## Kirchhoff's junction rule for branch currents


![Single-loop RC circuit showing voltage source V0, resistor R and capacitor C.](/diagrams/physics/capacitor-rc-circuit.svg)

At any circuit node (junction) where conducting branches meet and no charge accumulates, the sum of currents entering the node equals the sum of currents leaving it:
$$\sum I_{\text{in}} = \sum I_{\text{out}}, \qquad \text{equivalently } \sum_k I_k = 0$$
with entering currents taken positive and leaving currents taken negative. For a circuit with $N$ nodes, exactly $N - 1$ junction equations are linearly independent.

## Single-loop circuit current and terminal voltage

Around a single closed loop containing batteries with electromotive forces $\mathcal{E}_k$, internal resistances $r_k$ and external load resistors $R_j$, traverse the loop in one chosen direction (clockwise or counterclockwise):
- Crossing a battery from $-$ to $+$ adds $+\mathcal{E}$; from $+$ to $-$ subtracts $\mathcal{E}$.
- Crossing a resistor in the assumed direction of current subtracts $I R$; against current adds $+I R$.
For a battery of EMF $\mathcal{E}$ and internal resistance $r$ driving load $R$, $I = \mathcal{E}/(R + r)$ and the measurable terminal voltage is $V_{\text{term}} = \mathcal{E} - I r$.

## Two-loop DC network current analysis

In a two-loop circuit sharing a central branch, assign three branch currents $I_1, I_2, I_3$ with arbitrary reference arrows. Write one independent junction equation (for example $I_1 + I_2 = I_3$) and two independent closed-loop equations $\sum \Delta V = 0$. Solving the resulting $2 \times 2$ or $3 \times 3$ linear system yields every branch current; a negative numeric result simply means the actual current flows opposite to the initially drawn arrow.

## Definition

Kirchhoff's **junction rule** (KCL) states $\sum_k I_k = 0$ at every node (SI unit $\text{A}$). Kirchhoff's **loop rule** (KVL) states $\sum_j \Delta V_j = 0$ around every closed circuit loop (SI unit $\text{V}$). Electromotive force $\mathcal{E}$ has SI unit volt ($\text{V} = \text{J/C}$) and represents work done per unit charge by a non-electrostatic source. Passive sign convention: traversing a resistor along the reference current arrow registers a potential drop $-I R$.

## Derivation

1. **Junction rule from charge continuity:** Enclose a circuit node inside a small closed surface $S$. The continuity equation gives $\oint_S \mathbf{J}\cdot d\mathbf{A} = -dQ_{\text{node}}/dt$. In the lumped steady-current limit, wire junctions hold negligible capacitance so $dQ_{\text{node}}/dt = 0$, leaving $\sum I_{\text{out}} - \sum I_{\text{in}} = 0$.
2. **Loop rule from conservative fields:** In static or low-frequency circuits where changing magnetic flux through the loop area is negligible ($\partial\Phi_B/\partial t \approx 0$), Faraday's law reduces to $\oint \mathbf{E}\cdot d\mathbf{l} = 0$. Summing potential changes across every lumped battery and resistor around the closed path therefore gives $\sum \Delta V_j = 0$.

## Worked example

Consider a two-loop circuit with a shared central resistor $R_3 = 4\,\Omega$. The left branch has battery $\mathcal{E}_1 = 18\text{ V}$ and series resistor $R_1 = 2\,\Omega$; the right branch has battery $\mathcal{E}_2 = 6\text{ V}$ and series resistor $R_2 = 6\,\Omega$. Both batteries have their positive terminals at the top node. Find the current $I_3$ flowing downward through $R_3$.

1. Let $I_1$ flow upward through the left branch, $I_2$ flow upward through the right branch and $I_3 = I_1 + I_2$ flow downward through the center $R_3$.
2. Left loop (clockwise): $18 - 2 I_1 - 4 I_3 = 0 \implies I_1 = 9 - 2 I_3$.
3. Right loop (counterclockwise): $6 - 6 I_2 - 4 I_3 = 0 \implies I_2 = 1 - \frac{2}{3} I_3$.
4. Substitute into the junction rule $I_1 + I_2 = I_3$:
$$(9 - 2 I_3) + \left(1 - \frac{2}{3} I_3\right) = I_3 \implies 10 = \frac{11}{3} I_3 \implies I_3 = \frac{30}{11} \approx 2.73\text{ A}.$$
Unit check: $\text{V}/\Omega = \text{A}$. Checking $I_1 = 9 - 60/11 = 39/11\text{ A}$ and $I_2 = 1 - 20/11 = -9/11\text{ A}$ (meaning $9/11\text{ A}$ actually enters the $6\text{ V}$ battery, charging it) confirms $I_1 + I_2 = 30/11 = I_3$.

## Limiting cases and validity

- **Short-circuit and open-circuit limits:** Setting $R \to 0$ across a battery gives maximum short-circuit current $I_{\text{sc}} = \mathcal{E}/r$ and $V_{\text{term}} = 0$; setting $R \to \infty$ gives $I = 0$ and $V_{\text{term}} = \mathcal{E}$.
- **Quasistatic breakdown:** When circuit dimensions approach a significant fraction of the electromagnetic wavelength $\lambda = c/f$ or when strong time-varying magnetic flux threads the loop, $\oint \mathbf{E}\cdot d\mathbf{l} = -d\Phi_B/dt \neq 0$ and distributed transmission-line analysis replaces simple KVL.

### Common mistake

Inconsistently flipping sign conventions mid-loop when traversing a resistor against the assumed current direction, or writing a redundant third outer-loop equation that is merely the sum of the two inner-loop equations instead of using the junction rule.

## Related concepts

This lesson builds on Ohm's law, resistivity and Joule heating and Solving systems with matrices. It provides the foundation for RC charging and discharging transients.
