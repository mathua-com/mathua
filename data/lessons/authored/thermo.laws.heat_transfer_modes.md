# Conduction, convection and thermal diffusion

Classical equilibrium thermodynamics tells us how much heat must flow between two reservoirs, but it never says how *fast* energy moves. Heat transfer bridges equilibrium laws with transport dynamics: conduction carries energy via microscopic collisions and lattice vibrations down a temperature gradient, convection couples conduction to bulk fluid motion and transient thermal diffusion governs how quickly temperature profiles equilibrate inside a body. These continuum laws hold whenever length scales far exceed the microscopic mean free path.

## Steady-state Fourier conduction and thermal resistance


![Three modes of heat transfer: conduction, convection and thermal radiation.](/diagrams/physics/heat-transfer-modes.svg)

Fourier's law states that conductive heat flux is proportional to the negative temperature gradient: $\mathbf{q} = -k \nabla T$. For steady one-dimensional conduction across a slab of thickness $L$, cross-sectional area $A$ and thermal conductivity $k$, the heat current $\dot{Q}$ is
$$\dot{Q} = \frac{k A (T_1 - T_2)}{L} = \frac{T_1 - T_2}{R_{\text{th}}}, \qquad R_{\text{th}} = \frac{L}{k A}.$$
Just like electrical resistors, slabs in series share the same heat current $\dot{Q}$ and have additive thermal resistances $R_{\text{tot}} = \sum_i R_i$.

## Newtonian convective cooling

When a fluid at bulk ambient temperature $T_\infty$ flows past a solid surface at temperature $T_s$, convective heat transfer is modeled by **Newton's law of cooling**:
$$\dot{Q} = h A (T_s - T_\infty), \qquad R_{\text{conv}} = \frac{1}{h A},$$
where $h$ is the convective heat transfer coefficient. Series combinations of wall conduction and surface convection add resistances: $R_{\text{tot}} = R_{\text{cond}} + R_{\text{conv}}$.

## Thermal diffusivity and diffusion timescale

Combining Fourier's law with local energy conservation yields the heat diffusion equation $\partial T/\partial t = \alpha \nabla^2 T$, where the **thermal diffusivity** is
$$\alpha = \frac{k}{\rho c_p}.$$
Dimensional scaling gives the characteristic time for heat to diffuse across distance $L$ as $\tau \sim L^2 / \alpha$, so penetration depth grows as $\sqrt{\alpha t}$.

## Definition

**Heat current** $\dot{Q} = dQ/dt$ has SI unit watt ($\text{W} = \text{J/s}$; dimension $\text{M L}^2\text{T}^{-3}$). **Thermal conductivity** $k$ has units $\text{W/(m}\cdot\text{K)}$, **convective coefficient** $h$ has units $\text{W/(m}^2\cdot\text{K)}$, **thermal resistance** $R_{\text{th}}$ has units $\text{K/W}$ and **thermal diffusivity** $\alpha$ has units $\text{m}^2/\text{s}$ (dimension $\text{L}^2\text{T}^{-1}$), where $\rho$ is mass density ($\text{kg/m}^3$) and $c_p$ is specific heat ($\text{J/(kg}\cdot\text{K)}$).

## Derivation

Consider a thin slice of solid of area $A$ and thickness $\Delta x$ along the $x$-axis with no internal heat sources. The net rate of heat entering the slice is $\dot{Q}(x) - \dot{Q}(x + \Delta x) \approx -A(\partial q_x/\partial x)\Delta x$. By the first law at constant pressure, this net heat inflow raises the slice's thermal energy at rate $(\rho A \Delta x) c_p (\partial T / \partial t)$. Substituting Fourier's law $q_x = -k (\partial T / \partial x)$ for constant $k$ yields
$$\rho c_p \frac{\partial T}{\partial t} = k \frac{\partial^2 T}{\partial x^2} \implies \frac{\partial T}{\partial t} = \alpha \frac{\partial^2 T}{\partial x^2}, \qquad \alpha = \frac{k}{\rho c_p}.$$
In steady state ($\partial T/\partial t = 0$), $\partial^2 T/\partial x^2 = 0$, so $T(x)$ is linear across a uniform slab and $\dot{Q} = k A (T_1 - T_2)/L$.

## Worked example

An aluminum plate of thickness $L = 0.020\text{ m}$ and area $A = 0.50\text{ m}^2$ has thermal conductivity $k = 200\text{ W/(m}\cdot\text{K)}$, density $\rho = 2700\text{ kg/m}^3$ and specific heat $c_p = 900\text{ J/(kg}\cdot\text{K)}$. If its faces are held at $T_1 = 350\text{ K}$ and $T_2 = 310\text{ K}$, find the steady heat current $\dot{Q}$ and the thermal diffusion timescale $\tau = L^2/\alpha$.

For steady conduction,
$$\dot{Q} = \frac{k A (T_1 - T_2)}{L} = \frac{200 \times 0.50 \times (350 - 310)}{0.020} = \frac{4000}{0.020} = 2.00 \times 10^5\text{ W}.$$
The thermal diffusivity is
$$\alpha = \frac{k}{\rho c_p} = \frac{200}{2700 \times 900} = 8.23 \times 10^{-5}\text{ m}^2/\text{s}.$$
Thus the diffusion timescale across $L = 0.020\text{ m}$ is
$$\tau = \frac{L^2}{\alpha} = \frac{(0.020)^2}{8.23 \times 10^{-5}} = 4.86\text{ s}.$$
Dimensional check: $[\text{W/(m}\cdot\text{K)}]/[(\text{kg/m}^3)(\text{J/(kg}\cdot\text{K)})] = \text{m}^2/\text{s}$, so $\text{m}^2/(\text{m}^2/\text{s}) = \text{s}$.

## Limiting cases and validity

In the steady-state limit $t \gg L^2/\alpha$, transient temperature curvature decays exponentially and Fourier's linear resistance formula holds. In the thin-wall or high-conductivity limit ($L/k \ll 1/h$, small Biot number $\text{Bi} = hL/k \ll 1$), internal conduction resistance is negligible and the solid cools as a spatially uniform lumped body. At high temperatures or in vacuum, thermal radiation ($\propto T^4$) becomes essential alongside conduction and convection.

### Common mistake

Averaging the thermal conductivities of two slabs in *series* directly as $(k_1 + k_2)/2$ gives the wrong heat current; conductivities add in parallel, whereas thermal *resistances* $L_i/(k_i A)$ add in series, meaning an insulating layer with small $k$ dominates the total resistance.

## Related concepts

This lesson builds on Heat, internal energy and the first law and Heat equation and separation of variables.
