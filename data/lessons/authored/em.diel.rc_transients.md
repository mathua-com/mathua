# RC charging and discharging transients

When a resistor and capacitor are connected in series with a switch, voltages and currents cannot jump instantaneously to their final values because changing capacitor voltage requires moving finite charge through the resistor. Instead, Kirchhoff's loop rule produces a first-order linear differential equation whose solutions relax exponentially toward equilibrium on a characteristic timescale $\tau = R C$. This single time constant governs digital logic rise times, low-pass audio filters, camera flash recharge cycles and passive membrane dynamics in neurons. The lumped RC model remains valid whenever loop self-inductance is negligible ($L/R \ll RC$) and wiring is short compared to signal wavelengths.

## RC time constant and initial charging current


![RC circuit and exponential capacitor voltage charging curve approaching V0 with time constant RC.](/diagrams/physics/capacitor-rc-circuit.svg)

In a series $RC$ circuit driven by an ideal DC source $\mathcal{E}$, the product of resistance and capacitance defines the **time constant**
$$\tau = R C.$$
Immediately after closing the switch on an uncharged capacitor ($t = 0^+$, $q(0) = 0$), the capacitor voltage is zero, so it acts like a temporary short circuit and the initial current peaks at $I_0 = \mathcal{E}/R$. As $t \to \infty$, the capacitor approaches $V_C = \mathcal{E}$ and current drops to zero.

## Exponential capacitor voltage during charging and discharging

- **Charging** an initially uncharged capacitor from a DC supply $\mathcal{E}$:
$$V_C(t) = \mathcal{E}\bigl(1 - e^{-t/\tau}\bigr), \qquad q(t) = C\mathcal{E}\bigl(1 - e^{-t/\tau}\bigr), \qquad I(t) = \frac{\mathcal{E}}{R} e^{-t/\tau}.$$
- **Discharging** a capacitor initially at voltage $V_0$ through resistance $R$:
$$V_C(t) = V_0 e^{-t/\tau}, \qquad I(t) = -\frac{V_0}{R} e^{-t/\tau}.$$
After one time constant ($t = \tau$), a discharging capacitor retains $e^{-1} \approx 36.8\%$ of its initial voltage while a charging capacitor reaches $1 - e^{-1} \approx 63.2\%$ of $\mathcal{E}$.

## Half-time and energy balance in RC transients

The time for a discharging capacitor's voltage to fall by half (or a charging capacitor to cover half the remaining gap) is
$$t_{1/2} = \tau \ln 2 \approx 0.6931\,\tau.$$
During a complete charging cycle from 0 to $\mathcal{E}$, the battery delivers total work $W_{\text{bat}} = Q_{\text{final}}\mathcal{E} = C\mathcal{E}^2$. Exactly half ($U_C = \frac{1}{2}C\mathcal{E}^2$) is stored in the capacitor; the other half ($E_{\text{diss}} = \frac{1}{2}C\mathcal{E}^2$) is dissipated as Joule heat in the resistor—completely independent of the value of $R$!

## Definition

The RC time constant is $\tau = R C$, with SI unit second ($\text{s}$, dimension $\text{T}$), since $\Omega \cdot \text{F} = (\text{V/A})(\text{C/V}) = \text{C}/(\text{C/s}) = \text{s}$. Instantaneous capacitor charge $q(t)$ has unit $\text{C}$, capacitor voltage $V_C(t) = q(t)/C$ has unit $\text{V}$ and charging current $I(t) = dq/dt$ has unit $\text{A}$ (positive when adding charge to the positive plate).

## Derivation

Apply Kirchhoff's loop rule to a series circuit of battery $\mathcal{E}$, resistor $R$ and capacitor $C$ closed at $t = 0$:
$$\mathcal{E} - I R - \frac{q}{C} = 0.$$
Substitute $I = dq/dt$ and rearrange into standard first-order linear form:
$$\frac{dq}{dt} + \frac{1}{RC}q = \frac{\mathcal{E}}{R}.$$
Separating variables (or multiplying by integrating factor $e^{t/(RC)}$) with initial condition $q(0) = 0$ gives
$$\int_0^q \frac{dq'}{C\mathcal{E} - q'} = \int_0^t \frac{dt'}{RC} \implies -\ln\left(1 - \frac{q}{C\mathcal{E}}\right) = \frac{t}{RC} \implies q(t) = C\mathcal{E}\bigl(1 - e^{-t/(RC)}\bigr).$$
Differentiating gives $I(t) = (\mathcal{E}/R)e^{-t/(RC)}$, and integrating resistive power $\int_0^\infty I(t)^2 R\,dt = \frac{\mathcal{E}^2}{R}\int_0^\infty e^{-2t/(RC)}\,dt = \frac{1}{2}C\mathcal{E}^2$ proves the exact 50/50 energy split.

## Worked example

A $25\,\mu\text{F}$ capacitor initially charged to $V_0 = 40\text{ V}$ discharges through an $8.0\text{ k}\Omega$ resistor. Find the time constant $\tau$, the capacitor voltage at $t = 0.20\text{ s}$ and the half-time $t_{1/2}$.

1. Time constant:
$$\tau = R C = (8.0 \times 10^3\,\Omega)(25 \times 10^{-6}\text{ F}) = 0.20\text{ s}.$$
2. Voltage at $t = 0.20\text{ s} = 1.0\,\tau$:
$$V_C(0.20\text{ s}) = 40 e^{-1} \approx 40(0.3679) = 14.72\text{ V}.$$
3. Half-time:
$$t_{1/2} = \tau \ln 2 = (0.20\text{ s})(0.69315) \approx 0.139\text{ s}.$$
Unit check: $\Omega\cdot\text{F} = \text{s}$; the exponent $-t/\tau$ is dimensionless, so $V_C$ stays in volts.

## Limiting cases and validity

- **Short-time limit ($t \ll \tau$):** Expanding $e^{-t/\tau} \approx 1 - t/\tau$ yields linear voltage growth $V_C(t) \approx (\mathcal{E}/\tau)t$ at nearly constant current $\mathcal{E}/R$.
- **Long-time limit ($t \gg \tau$):** Exponential transients decay below $1\%$ after $t \approx 4.6\,\tau$, leaving DC steady state ($I \to 0$, capacitor acts as an open circuit).
- **Zero-resistance idealization ($R \to 0$):** Sending $R \to 0$ would predict infinite initial current; in reality wire inductance and radiation prevent instantaneous charging, though total energy lost remains $\frac{1}{2}C\mathcal{E}^2$.

### Common mistake

Using the discharging decay formula $V_0 e^{-t/\tau}$ for a charging capacitor instead of $\mathcal{E}(1 - e^{-t/\tau})$, or assuming that halving the resistance $R$ cuts the total heat dissipated during charging in half (it doubles peak power and halves duration, leaving total dissipated heat unchanged at $\frac{1}{2}C\mathcal{E}^2$).

## Related concepts

This lesson builds on Capacitance and capacitor networks, Kirchhoff's junction and loop rules and First-order linear ODEs. It provides the foundation for RLC transient response and damping and Membrane cable equations and Hodgkin-Huxley dynamics.
