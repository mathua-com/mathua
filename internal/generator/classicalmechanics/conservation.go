package classicalmechanics

import (
	"fmt"
	"math"
	"math/big"
	"strconv"

	"github.com/chuma-beep/mathua/internal/generator"
)

// 21. mech.cons.work_energy
func consWorkConstant(cid string, kp int) generator.Problem {
	// Work W = F * d * cos(theta)
	F := rInt(10, 140)
	d := rInt(2, 45)
	deg := rInt(15, 75)
	rad := float64(deg) * math.Pi / 180.0
	W := float64(F*d) * math.Cos(rad)
	ansStr := fmtRound2(W)
	q := fmt.Sprintf("A worker pulls a crate straight along a horizontal floor by displacement $d = %d\\text{ m}$ using a constant force $F = %d\\text{ N}$ angled at $\\theta = %d^\\circ$ above the floor. Find the mechanical work $W$ performed by this force in joules. Round to 2 decimal places.", d, F, deg)
	ex := fmt.Sprintf("Mechanical work is $W = F d\\cos\\theta = (%d)(%d)\\cos(%d^\\circ) = %s\\text{ J}$.", F, d, deg, ansStr)
	return mkProblem(cid, kp, "cons_work_const", q, ansStr, ex,
		map[string]string{"F": strconv.Itoa(F), "d": strconv.Itoa(d), "deg": strconv.Itoa(deg)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "positive when force component aligns with displacement",
			coordinates: "2D vertical-horizontal plane", modelValidity: "constant force over straight displacement",
			limitingCase: "theta = 0 gives F*d; theta = 90 deg gives 0",
		})
}

func consWorkSpringVar(cid string, kp int) generator.Problem {
	// Work done BY spring from x1 to x2: W_s = -1/2 * k * (x2^2 - x1^2)
	halfK := rInt(10, 160) // k = 2*halfK in [20..320] N/m
	k := 2 * halfK
	x1 := rInt(1, 8)
	x2 := rInt(1, 10)
	if x1 == x2 {
		x2++
	}
	ws := -halfK * (x2*x2 - x1*x1)
	q := fmt.Sprintf("An ideal Hookean spring of stiffness $k = %d\\text{ N/m}$ (force $F_s = -k x$) is moved from $x_1 = %d\\text{ m}$ to $x_2 = %d\\text{ m}$. What is the work $W_s$ in joules done by the spring force during this displacement? (enter a number)", k, x1, x2)
	ex := fmt.Sprintf("Integrating $F_s = -k x$ gives $W_s = -\\frac{1}{2}k(x_2^2 - x_1^2) = -%d(%d^2 - %d^2) = %d\\text{ J}$.", halfK, x2, x1, ws)
	return mkProblem(cid, kp, "cons_work_spring", q, strconv.Itoa(ws), ex,
		map[string]string{"k": strconv.Itoa(k), "x1": strconv.Itoa(x1), "x2": strconv.Itoa(x2)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "positive when spring pulls along motion",
			coordinates: "1D stretch coordinate x from equilibrium", modelValidity: "ideal linear Hookean spring",
			limitingCase: "x2 = x1 gives W_s = 0",
		})
}

func consWorkEnergySpeed(cid string, kp int) generator.Problem {
	// Work-energy theorem: v2 = sqrt(v1^2 + 2*(F - fk)*d / m)
	m := rInt(2, 24)
	v1 := rInt(2, 16)
	fk := rInt(5, 35)
	F := rInt(fk+6, fk+95)
	d := rInt(2, 28)
	v2 := math.Sqrt(float64(v1*v1) + 2.0*float64((F-fk)*d)/float64(m))
	ansStr := fmtRound2(v2)
	q := fmt.Sprintf("A sled of mass $m = %d\\text{ kg}$ starts at $v_1 = %d\\text{ m/s}$ and slides $d = %d\\text{ m}$ across a horizontal floor under a forward tow force $F = %d\\text{ N}$ opposed by kinetic friction $f_k = %d\\text{ N}$. Use the work-energy theorem to find its final speed $v_2$ in m/s. Round to 2 decimal places.", m, v1, d, F, fk)
	ex := fmt.Sprintf("Net work is $W_{\\text{net}} = (%d - %d)(%d) = %d\\text{ J}$. From $\\frac{1}{2}m(v_2^2 - v_1^2) = W_{\\text{net}}$, $v_2 = \\sqrt{%d^2 + 2(%d)/%d} = %s\\text{ m/s}$.", F, fk, d, (F-fk)*d, v1, (F-fk)*d, m, ansStr)
	return mkProblem(cid, kp, "cons_work_speed", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v1": strconv.Itoa(v1), "d": strconv.Itoa(d), "F": strconv.Itoa(F), "fk": strconv.Itoa(fk)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "positive final speed",
			coordinates: "1D horizontal path (x)", modelValidity: "point particle work-energy theorem, v << c",
			limitingCase: "F = fk gives W_net = 0 and v2 = v1",
		})
}

// 22. mech.cons.power_efficiency (baseline floor = 58 -> high support!)
func consPowerAvg(cid string, kp int) generator.Problem {
	// Average power to accelerate mass m from v1 to v2 over time dt: P_avg = m*(v2^2 - v1^2)/(2*dt)
	m := rInt(4, 60)
	v1 := rInt(0, 15)
	v2 := rInt(v1+4, v1+35)
	dt := rInt(2, 20)
	pAvg := 0.5 * float64(m*(v2*v2-v1*v1)) / float64(dt)
	ansStr := fmtRound2(pAvg)
	q := fmt.Sprintf("An electric cart of mass $m = %d\\text{ kg}$ accelerates on a frictionless level track from $v_1 = %d\\text{ m/s}$ to $v_2 = %d\\text{ m/s}$ in $\\Delta t = %d\\text{ s}$. Find the average mechanical power delivered in watts. Round to 2 decimal places.", m, v1, v2, dt)
	ex := fmt.Sprintf("Kinetic energy gain is $\\Delta K = \\frac{1}{2}(%d)(%d^2 - %d^2) = %.2f\\text{ J}$. Dividing by $\\Delta t = %d\\text{ s}$ gives $P_{\\text{avg}} = %s\\text{ W}$.", m, v2, v1, 0.5*float64(m*(v2*v2-v1*v1)), dt, ansStr)
	return mkProblem(cid, kp, "cons_power_avg", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v1": strconv.Itoa(v1), "v2": strconv.Itoa(v2), "dt": strconv.Itoa(dt)},
		physicsMeta{
			unit: "W", dimension: "M*L^2*T^-3", signConvention: "positive power delivered to cart",
			coordinates: "1D level track (x)", modelValidity: "zero dissipative losses, constant mass",
			limitingCase: "v2 = v1 gives P_avg = 0",
		})
}

func consPowerInstFv(cid string, kp int) generator.Problem {
	// Instantaneous power climbing incline at constant speed v against gravity + drag: P = (m*g*sin(deg) + Fd)*v
	m := rInt(50, 450)
	deg := rInt(5, 35)
	fd := rInt(40, 350)
	v := rInt(3, 25)
	g := 10.0
	rad := float64(deg) * math.Pi / 180.0
	P := (float64(m)*g*math.Sin(rad) + float64(fd)) * float64(v)
	ansStr := fmtRound2(P)
	q := fmt.Sprintf("A vehicle of mass $m = %d\\text{ kg}$ climbs a hill inclined at $\\theta = %d^\\circ$ at constant speed $v = %d\\text{ m/s}$ ($g = 10\\text{ m/s}^2$) against aerodynamic and rolling resistance $F_d = %d\\text{ N}$. Find the instantaneous engine power in watts. Round to 2 decimal places.", m, deg, v, fd)
	ex := fmt.Sprintf("Required drive force is $F = mg\\sin(%d^\\circ) + %d$, so $P = F v = (%d(10)\\sin(%d^\\circ) + %d)(%d) = %s\\text{ W}$.", deg, fd, m, deg, fd, v, ansStr)
	return mkProblem(cid, kp, "cons_power_climb", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "deg": strconv.Itoa(deg), "v": strconv.Itoa(v), "fd": strconv.Itoa(fd), "g": "10"},
		physicsMeta{
			unit: "W", dimension: "M*L^2*T^-3", signConvention: "positive output power along velocity",
			coordinates: "rotated hill coordinate", modelValidity: "constant speed along uniform grade",
			limitingCase: "theta = 0 reduces to P = Fd*v",
		})
}

func consPowerEfficiency(cid string, kp int) generator.Problem {
	// Hoist lifting mass m at speed v with efficiency eta (0.40..0.95) -> P_in = m*g*v / eta
	m := rInt(20, 260)
	v := rInt(1, 12)
	etaPct := rInt(40, 95)
	eta := float64(etaPct) / 100.0
	g := 10.0
	pIn := float64(m*v) * g / eta
	ansStr := fmtRound2(pIn)
	q := fmt.Sprintf("A crane with mechanical efficiency $\\eta = %.2f$ lifts a girder of mass $m = %d\\text{ kg}$ vertically at constant speed $v = %d\\text{ m/s}$ ($g = 10\\text{ m/s}^2$). Find the required electrical input power $P_{\\text{in}}$ in watts. Round to 2 decimal places.", eta, m, v)
	ex := fmt.Sprintf("Useful output power is $P_{\\text{out}} = mgv = %d(10)(%d) = %d\\text{ W}$. Dividing by efficiency $\\eta = %.2f$ gives $P_{\\text{in}} = %s\\text{ W}$.", m, v, m*10*v, eta, ansStr)
	return mkProblem(cid, kp, "cons_power_eff", q, ansStr, ex,
		map[string]string{"eta": fmt.Sprintf("%.2f", eta), "m": strconv.Itoa(m), "v": strconv.Itoa(v), "g": "10"},
		physicsMeta{
			unit: "W", dimension: "M*L^2*T^-3", signConvention: "positive input power",
			coordinates: "1D vertical lift (y)", modelValidity: "constant lifting speed, 0 < eta <= 1",
			limitingCase: "eta = 1 gives P_in = mgv",
		})
}

// 23. mech.cons.conservative_forces
func consForceWorkDiff(cid string, kp int) generator.Problem {
	// Work done by conservative force with U(x,y) = a*x^2 + b*x*y + c*y^2 from (x1,y1) to (x2,y2): W = U(1) - U(2)
	a := rInt(1, 9)
	b := rInt(-6, 8)
	c := rInt(1, 9)
	x1 := rInt(-5, 6)
	y1 := rInt(-5, 6)
	x2 := rInt(-5, 6)
	y2 := rInt(-5, 6)
	if x1 == x2 && y1 == y2 {
		x2 += 2
	}
	u1 := a*x1*x1 + b*x1*y1 + c*y1*y1
	u2 := a*x2*x2 + b*x2*y2 + c*y2*y2
	W := u1 - u2
	q := fmt.Sprintf("A particle moves in a 2D conservative field with potential energy $U(x, y) = %d x^2 + (%d) x y + %d y^2$ (in joules, $x, y$ in meters). What work $W$ in joules is done by the conservative force along any path from $(%d, %d)\\text{ m}$ to $(%d, %d)\\text{ m}$? (enter a number)", a, b, c, x1, y1, x2, y2)
	ex := fmt.Sprintf("Evaluate $U(%d, %d) = %d\\text{ J}$ and $U(%d, %d) = %d\\text{ J}$. By path independence, $W = U_1 - U_2 = %d - (%d) = %d\\text{ J}$.", x1, y1, u1, x2, y2, u2, u1, u2, W)
	return mkProblem(cid, kp, "cons_force_work_u", q, strconv.Itoa(W), ex,
		map[string]string{"a": strconv.Itoa(a), "b": strconv.Itoa(b), "c": strconv.Itoa(c), "x1": strconv.Itoa(x1), "y1": strconv.Itoa(y1), "x2": strconv.Itoa(x2), "y2": strconv.Itoa(y2)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "W = U_initial - U_final = -Delta U",
			coordinates: "2D Cartesian (x, y)", modelValidity: "conservative force F = -grad U, path independent",
			limitingCase: "closed loop (x2, y2) = (x1, y1) yields W = 0",
		})
}

func consForcePotEnergy(cid string, kp int) generator.Problem {
	// Total potential energy U = m*g*y + 1/2*k*x^2
	m := rInt(2, 30)
	y := rInt(1, 25)
	halfK := rInt(5, 90)
	k := 2 * halfK
	x := rInt(1, 8)
	g := 10
	U := m*g*y + halfK*x*x
	q := fmt.Sprintf("A mass $m = %d\\text{ kg}$ sits at height $y = %d\\text{ m}$ above the $U_g = 0$ datum ($g = 10\\text{ m/s}^2$) while attached to a Hookean spring of stiffness $k = %d\\text{ N/m}$ stretched by $x = %d\\text{ m}$ from equilibrium. What is its total potential energy $U$ in joules? (enter a number)", m, y, k, x)
	ex := fmt.Sprintf("Sum gravitational and elastic potential energies: $U = m g y + \\frac{1}{2} k x^2 = %d(10)(%d) + %d(%d)^2 = %d\\text{ J}$.", m, y, halfK, x, U)
	return mkProblem(cid, kp, "cons_force_total_u", q, strconv.Itoa(U), ex,
		map[string]string{"m": strconv.Itoa(m), "y": strconv.Itoa(y), "k": strconv.Itoa(k), "x": strconv.Itoa(x), "g": "10"},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "U_g = 0 at y = 0, U_s = 0 at x = 0",
			coordinates: "vertical height y and spring stretch x", modelValidity: "uniform gravity, linear Hookean spring",
			limitingCase: "x = 0 and y = 0 gives U = 0",
		})
}

func consForceGradient(cid string, kp int) generator.Problem {
	// F_x = -dU/dx for U(x) = a*x^3 + b*x^2 + c*x at x = x0
	a := rInt(1, 9)
	b := rInt(-12, 12)
	c := rInt(-18, 18)
	x0 := rNonZero(-6, 8)
	fx := -(3*a*x0*x0 + 2*b*x0 + c)
	q := fmt.Sprintf("A particle moves in one dimension under potential energy $U(x) = %d x^3 + (%d) x^2 + (%d) x$ (in joules, $x$ in meters). What is the conservative force $F_x$ in newtons at $x = %d\\text{ m}$? (enter a number)", a, b, c, x0)
	ex := fmt.Sprintf("Differentiating with a minus sign gives $F_x(x) = -dU/dx = -(3(%d)x^2 + 2(%d)x + (%d))$. At $x = %d\\text{ m}$, $F_x = %d\\text{ N}$.", a, b, c, x0, fx)
	return mkProblem(cid, kp, "cons_force_grad", q, strconv.Itoa(fx), ex,
		map[string]string{"a": strconv.Itoa(a), "b": strconv.Itoa(b), "c": strconv.Itoa(c), "x0": strconv.Itoa(x0)},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "F_x = -dU/dx points toward lower U",
			coordinates: "1D Cartesian (x)", modelValidity: "smooth 1D conservative potential",
			limitingCase: "constant U gives F_x = 0 everywhere",
		})
}

// 24. mech.cons.energy_conservation (baseline floor = 53)
func consEnergyTrackSpring(cid string, kp int) generator.Problem {
	// Block of mass m sliding from height h at speed v1 onto level track hitting spring k -> max compression x_max = sqrt((m*v1^2 + 2*m*g*h)/k)
	m := rInt(2, 22)
	v1 := rInt(1, 14)
	h := rInt(1, 18)
	k := rInt(40, 400)
	g := 10.0
	E := 0.5*float64(m*v1*v1) + float64(m*h)*g
	xMax := math.Sqrt(2.0 * E / float64(k))
	ansStr := fmtRound2(xMax)
	q := fmt.Sprintf("A block of mass $m = %d\\text{ kg}$ starts at height $h = %d\\text{ m}$ with speed $v_1 = %d\\text{ m/s}$, slides down a frictionless curved ramp ($g = 10\\text{ m/s}^2$) onto a level floor and compresses a horizontal spring of stiffness $k = %d\\text{ N/m}$ to rest. Find the maximum spring compression $x_{\\max}$ in meters. Round to 2 decimal places.", m, h, v1, k)
	ex := fmt.Sprintf("Mechanical energy $E = \\frac{1}{2}m v_1^2 + m g h = %.2f\\text{ J}$ converts completely to $\\frac{1}{2}k x_{\\max}^2$, giving $x_{\\max} = \\sqrt{2(%.2f)/%d} = %s\\text{ m}$.", E, E, k, ansStr)
	return mkProblem(cid, kp, "cons_energy_spring_max", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "h": strconv.Itoa(h), "v1": strconv.Itoa(v1), "k": strconv.Itoa(k), "g": "10"},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "positive compression magnitude",
			coordinates: "height y and spring compression x", modelValidity: "zero friction, ideal Hookean spring, uniform g",
			limitingCase: "k -> infinity gives x_max -> 0",
		})
}

func consEnergyTurningPt(cid string, kp int) generator.Problem {
	// Speed v(x) = sqrt(2*(E - U(x))/m) in potential U(x) = a*x^2 + b*x
	m := rInt(2, 18)
	a := rInt(2, 16)
	b := rInt(-8, 12)
	x := rInt(1, 6)
	uAtX := a*x*x + b*x
	eMin := uAtX + 10
	if eMin < 20 {
		eMin = 20
	}
	E := rInt(eMin, eMin+140)
	v := math.Sqrt(2.0 * float64(E-uAtX) / float64(m))
	ansStr := fmtRound2(v)
	q := fmt.Sprintf("A particle of mass $m = %d\\text{ kg}$ has conserved total mechanical energy $E = %d\\text{ J}$ in the 1D potential $U(x) = %d x^2 + (%d) x$ (in joules, $x$ in meters). Find its speed in m/s as it passes $x = %d\\text{ m}$. Round to 2 decimal places.", m, E, a, b, x)
	ex := fmt.Sprintf("At $x = %d\\text{ m}$, $U(%d) = %d\\text{ J}$, leaving kinetic energy $K = E - U = %d\\text{ J}$. Thus $v = \\sqrt{2(%d)/%d} = %s\\text{ m/s}$.", x, x, uAtX, E-uAtX, E-uAtX, m, ansStr)
	return mkProblem(cid, kp, "cons_energy_speed_u", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "E": strconv.Itoa(E), "a": strconv.Itoa(a), "b": strconv.Itoa(b), "x": strconv.Itoa(x)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "nonnegative speed magnitude",
			coordinates: "1D Cartesian (x)", modelValidity: "classically allowed region E >= U(x), conservative force",
			limitingCase: "E = U(x) is a classical turning point where v = 0",
		})
}

func consEnergyNonCons(cid string, kp int) generator.Problem {
	// Block starts at height h at rest, slides down smooth curve onto rough level floor with mu_k -> stopping distance d = h / mu_k,
	// OR with initial speed v1: d = (v1^2/(2g) + h) / mu_k!
	v1 := rInt(2, 22)
	h := rInt(2, 25)
	mukInt := rInt(15, 80)
	muk := float64(mukInt) / 100.0
	g := 10.0
	d := (float64(v1*v1)/(2.0*g) + float64(h)) / muk
	ansStr := fmtRound2(d)
	q := fmt.Sprintf("A crate starts at height $h = %d\\text{ m}$ with speed $v_1 = %d\\text{ m/s}$, slides down a frictionless ramp ($g = 10\\text{ m/s}^2$) onto a rough horizontal floor with kinetic friction coefficient $\\mu_k = %.2f$ and comes to rest. Find the horizontal stopping distance $d$ on the rough floor in meters. Round to 2 decimal places.", h, v1, muk)
	ex := fmt.Sprintf("Initial specific energy $v_1^2/2 + g h$ is dissipated by friction $\\mu_k g d$, so mass cancels and $d = (%d^2/(20) + %d)/%.2f = %s\\text{ m}$.", v1, h, muk, ansStr)
	return mkProblem(cid, kp, "cons_energy_rough_d", q, ansStr, ex,
		map[string]string{"h": strconv.Itoa(h), "v1": strconv.Itoa(v1), "mu_k": fmt.Sprintf("%.2f", muk), "g": "10"},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "positive sliding distance along floor",
			coordinates: "height h and horizontal distance d", modelValidity: "frictionless ramp, uniform dry kinetic friction on floor",
			limitingCase: "v1 = 0 reduces to d = h / mu_k",
		})
}

// 25. mech.cons.stability_equilibria
func consStabEquilBarrier(cid string, kp int) generator.Problem {
	// Cubic potential U(x) = a*x^3 - 3*a*r^2*x has equilibria at x = -r (max, U = 2*a*r^3) and x = +r (min, U = -2*a*r^3).
	// Barrier height Delta U = 4*a*r^3!
	a := rInt(1, 16)
	r := rInt(1, 10)
	c := 3 * a * r * r
	barrier := 4 * a * r * r * r
	q := fmt.Sprintf("A particle moves in the 1D potential $U(x) = %d x^3 - %d x$ (in joules, $x$ in meters). What is the potential barrier height $\\Delta U = U(x_{\\max}) - U(x_{\\min})$ in joules separating its unstable maximum from its stable minimum? (enter a number)", a, c)
	ex := fmt.Sprintf("Setting $U'(x) = 3(%d)x^2 - %d = 0$ gives $x = \\pm %d\\text{ m}$. With $U''(x) = 6(%d)x$, $x = -%d\\text{ m}$ is the maximum ($U = %d\\text{ J}$) and $x = +%d\\text{ m}$ is the minimum ($U = -%d\\text{ J}$), giving $\\Delta U = %d\\text{ J}$.", a, c, r, a, r, 2*a*r*r*r, r, 2*a*r*r*r, barrier)
	return mkProblem(cid, kp, "cons_stab_barrier", q, strconv.Itoa(barrier), ex,
		map[string]string{"a": strconv.Itoa(a), "c": strconv.Itoa(c)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "positive barrier height U_max - U_min",
			coordinates: "1D Cartesian (x)", modelValidity: "smooth conservative potential with local extrema",
			limitingCase: "c -> 0 merges both extrema into a cubic inflection point with Delta U = 0",
		})
}

func consStabCurvature(cid string, kp int) generator.Problem {
	// Potential U(x) = a*x^2 - b*x + c -> minimum at x0 = b/(2a), effective stiffness U''(x0) = 2a;
	// Better: U(x) = a*x^4 - b*x^2 (double well!) -> minima at x0 = +/- sqrt(b/(2a)), U''(x0) = 12*a*x0^2 - 2*b = 4*b!
	// Even richer: U(x) = A/x^2 - B/x (molecular/orbital-like!) -> U'(x) = -2A/x^3 + B/x^2 = 0 => x0 = 2A/B;
	// U''(x0) = 6A/x0^4 - 2B/x0^3 = B^4/(8 A^3)! Wait: let's keep numbers clean! Pick x0 in [1..8], k in [2..25] => B = k*x0^2?
	// Let's check: U(x) = a*x^3 - b*x (a in 1..15, b in 3..120): stable minimum at x0 = sqrt(b/(3a)), U''(x0) = 6*a*x0 = 2*sqrt(3*a*b)!
	a := rInt(1, 20)
	b := rInt(3, 120)
	kEff := 2.0 * math.Sqrt(3.0*float64(a*b))
	ansStr := fmtRound2(kEff)
	q := fmt.Sprintf("A particle moves in the 1D potential $U(x) = %d x^3 - %d x$ (in joules, $x$ in meters). Find the effective stiffness $k_{\\text{eff}} = U''(x_0)$ in N/m at its stable equilibrium $x_0 > 0$. Round to 2 decimal places.", a, b)
	ex := fmt.Sprintf("Solving $U'(x) = 3(%d)x^2 - %d = 0$ gives $x_0 = \\sqrt{%d/%d}$. Evaluating $U''(x_0) = 6(%d)x_0 = 2\\sqrt{3(%d)(%d)} = %s\\text{ N/m}$.", a, b, b, 3*a, a, a, b, ansStr)
	return mkProblem(cid, kp, "cons_stab_keff", q, ansStr, ex,
		map[string]string{"a": strconv.Itoa(a), "b": strconv.Itoa(b)},
		physicsMeta{
			unit: "N/m", dimension: "M*T^-2", signConvention: "positive curvature U''(x0) > 0 at stable minimum",
			coordinates: "1D Cartesian (x)", modelValidity: "smooth potential around non-degenerate minimum",
			limitingCase: "b -> 0 drives k_eff -> 0 as minimum collapses into inflection",
		})
}

func consStabSmallOsc(cid string, kp int) generator.Problem {
	// Small-oscillation angular frequency around stable minimum of double well U(x) = a*x^4 - b*x^2:
	// U'(x) = 4ax^3 - 2bx = 0 -> stable minima at x0^2 = b/(2a); U''(x0) = 12a(b/(2a)) - 2b = 4b!
	// So omega = sqrt(4*b / m) independent of a! (Great physics insight!)
	a := rInt(1, 15)
	b := rInt(4, 140)
	m := rInt(1, 25)
	omega := math.Sqrt(4.0 * float64(b) / float64(m))
	ansStr := fmtRound2(omega)
	q := fmt.Sprintf("A particle of mass $m = %d\\text{ kg}$ moves in the double-well potential $U(x) = %d x^4 - %d x^2$ (in joules, $x$ in meters). Find the angular frequency $\\omega$ in rad/s of small oscillations around either stable equilibrium. Round to 2 decimal places.", m, a, b)
	ex := fmt.Sprintf("Minima satisfy $4(%d)x_0^2 = 2(%d) \\implies x_0^2 = %d/%d$. Curvature is $U''(x_0) = 12(%d)x_0^2 - 2(%d) = 4(%d) = %d\\text{ N/m}$, giving $\\omega = \\sqrt{%d/%d} = %s\\text{ rad/s}$.", a, b, b, 2*a, a, b, b, 4*b, 4*b, m, ansStr)
	return mkProblem(cid, kp, "cons_stab_omega", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "a": strconv.Itoa(a), "b": strconv.Itoa(b)},
		physicsMeta{
			unit: "rad/s", dimension: "T^-1", signConvention: "positive small-oscillation angular frequency",
			coordinates: "1D Cartesian (x)", modelValidity: "small amplitude |x - x0| << x0 around stable minimum",
			limitingCase: "b -> 0 gives pure quartic well with harmonic omega -> 0",
		})
}

// 26. mech.cons.linear_momentum (baseline floor = 59 -> huge support!)
func consMomImpulseForce(cid string, kp int) generator.Problem {
	// Average force during rebound: F_avg = m*(v2 - v1)/dt with v1 > 0, v2 < 0 (rebound magnitude!)
	m := rInt(1, 20)
	v1 := rInt(5, 40)
	v2 := -rInt(3, 35)
	dtMs := rInt(5, 80) // dt in [0.005..0.080] s -> display in seconds with 3 decimals
	dt := float64(dtMs) / 1000.0
	fAvg := float64(m*(v2-v1)) / dt
	ansStr := fmtRound2(fAvg)
	q := fmt.Sprintf("A ball of mass $m = %d\\text{ kg}$ approaches a rigid wall at $v_1 = %d\\text{ m/s}$ ($+x$ toward the wall) and rebounds at $v_2 = %d\\text{ m/s}$ after contact duration $\\Delta t = %.3f\\text{ s}$. Find the average force $F_{\\text{avg},x}$ in newtons exerted by the wall on the ball. Round to 2 decimal places.", m, v1, v2, dt)
	ex := fmt.Sprintf("Impulse is $J_x = m(v_2 - v_1) = %d(%d - %d) = %d\\text{ N}\\cdot\\text{s}$. Dividing by $\\Delta t = %.3f\\text{ s}$ gives $F_{\\text{avg},x} = %s\\text{ N}$.", m, v2, v1, m*(v2-v1), dt, ansStr)
	return mkProblem(cid, kp, "cons_mom_avg_force", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v1": strconv.Itoa(v1), "v2": strconv.Itoa(v2), "dt": fmt.Sprintf("%.3f", dt)},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "+x toward wall, negative force away from wall",
			coordinates: "1D normal to wall (x)", modelValidity: "impulse-momentum theorem over brief contact dt",
			limitingCase: "v2 = 0 (dead stop) reduces |F_avg| to m*v1/dt",
		})
}

func consMomRecoil(cid string, kp int) generator.Problem {
	// Isolated 1D recoil from initial moving or stationary state: (m1+m2)*v0 = m1*v1 + m2*v2 -> v2 = ((m1+m2)*v0 - m1*v1)/m2
	m1 := rInt(2, 30)
	m2 := rInt(5, 60)
	v0 := rInt(-10, 20)
	v1 := rInt(v0+5, v0+45)
	v2 := float64((m1+m2)*v0-m1*v1) / float64(m2)
	ansStr := fmtRound2(v2)
	q := fmt.Sprintf("A probe of mass $m_1 = %d\\text{ kg}$ and its booster of mass $m_2 = %d\\text{ kg}$ travel together in free space at $v_0 = %d\\text{ m/s}$. An internal spring separates them so the probe moves at $v_1 = %d\\text{ m/s}$. Find the booster's final velocity $v_2$ in m/s. Round to 2 decimal places.", m1, m2, v0, v1)
	ex := fmt.Sprintf("Conserving momentum $(m_1 + m_2)v_0 = m_1 v_1 + m_2 v_2$ gives $v_2 = ((%d + %d)(%d) - %d(%d))/%d = %s\\text{ m/s}$.", m1, m2, v0, m1, v1, m2, ansStr)
	return mkProblem(cid, kp, "cons_mom_recoil", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "v0": strconv.Itoa(v0), "v1": strconv.Itoa(v1)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x forward",
			coordinates: "1D inertial space axis (x)", modelValidity: "isolated two-body system, zero external impulse",
			limitingCase: "v0 = 0 reduces to v2 = -(m1/m2)*v1",
		})
}

func consMomPulseRebound(cid string, kp int) generator.Problem {
	// Triangular force pulse peaking at Fmax over duration T acting on mass m starting at v0 -> v_f = v0 + (Fmax*T)/(2*m)
	m := rInt(2, 25)
	v0 := rInt(-10, 25)
	fMax := rInt(20, 240)
	T := rInt(1, 15)
	vf := float64(v0) + 0.5*float64(fMax*T)/float64(m)
	ansStr := fmtRound2(vf)
	q := fmt.Sprintf("A cart of mass $m = %d\\text{ kg}$ moves at $v_0 = %d\\text{ m/s}$ on a frictionless track when a symmetric triangular force pulse peaking at $F_{\\max} = %d\\text{ N}$ acts forward over total duration $T = %d\\text{ s}$. Find the cart's final velocity $v_f$ in m/s. Round to 2 decimal places.", m, v0, fMax, T)
	ex := fmt.Sprintf("The area of the triangular pulse is $J = \\frac{1}{2} F_{\\max} T = \\frac{1}{2}(%d)(%d) = %.2f\\text{ N}\\cdot\\text{s}$. Thus $v_f = v_0 + J/m = %d + %.2f/%d = %s\\text{ m/s}$.", fMax, T, 0.5*float64(fMax*T), v0, 0.5*float64(fMax*T), m, ansStr)
	return mkProblem(cid, kp, "cons_mom_tri_pulse", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v0": strconv.Itoa(v0), "f_max": strconv.Itoa(fMax), "T": strconv.Itoa(T)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x forward",
			coordinates: "1D frictionless track (x)", modelValidity: "impulse equals integral of F(t) dt, constant mass",
			limitingCase: "F_max = 0 or T = 0 leaves v_f = v0",
		})
}

// 27. mech.cons.elastic_collisions
func consElastRelVel(cid string, kp int) generator.Problem {
	// 1D elastic collision of two moving masses m1, m2 with v1i > v2i -> find v2f = (2*m1*v1i + (m2-m1)*v2i)/(m1+m2)
	m1 := rInt(2, 22)
	m2 := rInt(2, 22)
	v2i := rInt(-15, 10)
	v1i := rInt(v2i+4, v2i+30)
	v2f := float64(2*m1*v1i+(m2-m1)*v2i) / float64(m1+m2)
	ansStr := fmtRound2(v2f)
	q := fmt.Sprintf("Two gliders on a frictionless air track have masses $m_1 = %d\\text{ kg}$ and $m_2 = %d\\text{ kg}$ with initial velocities $v_{1i} = %d\\text{ m/s}$ and $v_{2i} = %d\\text{ m/s}$. They undergo a 1D head-on elastic collision. Find the final velocity $v_{2f}$ of glider 2 in m/s. Round to 2 decimal places.", m1, m2, v1i, v2i)
	ex := fmt.Sprintf("Using momentum conservation and $v_{2f} - v_{1f} = v_{1i} - v_{2i}$, $v_{2f} = (2 m_1 v_{1i} + (m_2 - m_1)v_{2i})/(m_1 + m_2) = %s\\text{ m/s}$.", ansStr)
	return mkProblem(cid, kp, "cons_elast_v2f", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "v1i": strconv.Itoa(v1i), "v2i": strconv.Itoa(v2i)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x rightward",
			coordinates: "1D air track (x)", modelValidity: "isolated 1D elastic collision (e = 1, v1i > v2i)",
			limitingCase: "m1 = m2 swaps velocities so v2f = v1i",
		})
}

func consElast1DFormula(cid string, kp int) generator.Problem {
	// 1D elastic collision hitting stationary target m2 (v2i = 0) -> find v1f = ((m1 - m2)/(m1 + m2))*v1i
	m1 := rInt(2, 30)
	m2 := rInt(2, 30)
	if m1 == m2 {
		m2 += 4
	}
	v1i := rInt(4, 36)
	v1f := float64(m1-m2) * float64(v1i) / float64(m1+m2)
	ansStr := fmtRound2(v1f)
	q := fmt.Sprintf("A steel sphere of mass $m_1 = %d\\text{ kg}$ traveling at $v_{1i} = %d\\text{ m/s}$ strikes a stationary sphere of mass $m_2 = %d\\text{ kg}$ head-on in a perfectly elastic collision. Find the final velocity $v_{1f}$ of the first sphere in m/s (negative if it rebounds). Round to 2 decimal places.", m1, v1i, m2)
	ex := fmt.Sprintf("With $v_{2i} = 0$, $v_{1f} = \\frac{m_1 - m_2}{m_1 + m_2} v_{1i} = \\frac{%d - %d}{%d + %d}(%d) = %s\\text{ m/s}$.", m1, m2, m1, m2, v1i, ansStr)
	return mkProblem(cid, kp, "cons_elast_v1f_rest", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "v1i": strconv.Itoa(v1i)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x along incident motion",
			coordinates: "1D collision line (x)", modelValidity: "isolated 1D elastic impact, target at rest",
			limitingCase: "m1 = m2 gives v1f = 0; m2 >> m1 gives v1f -> -v1i",
		})
}

func consElast2DGlancing(cid string, kp int) generator.Problem {
	// Equal-mass 2D glancing elastic collision with stationary target: v1i^2 = v1f^2 + v2f^2 -> v2f = sqrt(v1i^2 - v1f^2)
	v1i := rInt(10, 60)
	v1f := rInt(3, v1i-2)
	m := rInt(1, 15) // identical mass cancels out
	v2f := math.Sqrt(float64(v1i*v1i - v1f*v1f))
	ansStr := fmtRound2(v2f)
	q := fmt.Sprintf("A billiard ball of mass $m = %d\\text{ kg}$ moving at $v_{1i} = %d\\text{ m/s}$ makes a glancing 2D elastic collision with an identical stationary ball. After impact, the incoming ball moves away at speed $v_{1f} = %d\\text{ m/s}$. Find the outgoing speed $v_{2f}$ of the target ball in m/s. Round to 2 decimal places.", m, v1i, v1f)
	ex := fmt.Sprintf("For equal masses in an elastic collision with a stationary target, kinetic energy conservation yields $v_{1i}^2 = v_{1f}^2 + v_{2f}^2$, so $v_{2f} = \\sqrt{%d^2 - %d^2} = %s\\text{ m/s}$.", v1i, v1f, ansStr)
	return mkProblem(cid, kp, "cons_elast_2d_equal", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v1i": strconv.Itoa(v1i), "v1f": strconv.Itoa(v1f)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "nonnegative outgoing speed",
			coordinates: "2D collision plane (x, y)", modelValidity: "equal masses, zero spin, 2D elastic impact (90 deg opening)",
			limitingCase: "v1f = 0 (head-on) recovers v2f = v1i",
		})
}

// 28. mech.cons.inelastic_collisions (baseline floor = 56)
func consInelastStickLoss(cid string, kp int) generator.Problem {
	// Perfectly inelastic collision (e=0): kinetic energy lost Delta K = 1/2 * (m1*m2/(m1+m2)) * (v1i - v2i)^2
	m1 := rInt(2, 24)
	m2 := rInt(2, 24)
	v1i := rInt(4, 30)
	v2i := rInt(-20, v1i-3)
	return stickingLossProblem(cid, kp, m1, m2, v1i, v2i)
}

func stickingLossProblem(cid string, kp, m1, m2, v1i, v2i int) generator.Problem {
	mu := float64(m1*m2) / float64(m1+m2)
	// Keep half-cent ties exact until rounding the final energy.
	dv := v1i - v2i
	ansStr := big.NewRat(int64(m1*m2*dv*dv), int64(2*(m1+m2))).FloatString(2)
	q := fmt.Sprintf("Two freight cars of masses $m_1 = %d\\text{ kg}$ and $m_2 = %d\\text{ kg}$ move along a straight rail at $v_{1i} = %d\\text{ m/s}$ and $v_{2i} = %d\\text{ m/s}$, then couple together in a perfectly inelastic collision. Find the kinetic energy dissipated $\\Delta K_{\\text{loss}}$ in joules. Round to 2 decimal places.", m1, m2, v1i, v2i)
	ex := fmt.Sprintf("Reduced mass is $\\mu = m_1 m_2/(m_1 + m_2) = %.4f\\text{ kg}$. Perfectly inelastic loss is $\\Delta K_{\\text{loss}} = \\frac{1}{2}\\mu(v_{1i} - v_{2i})^2 = \\frac{1}{2}(%.4f)(%d - (%d))^2 = %s\\text{ J}$.", mu, mu, v1i, v2i, ansStr)
	return mkProblem(cid, kp, "cons_inelast_loss", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "v1i": strconv.Itoa(v1i), "v2i": strconv.Itoa(v2i)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "positive dissipated kinetic energy K_i - K_f",
			coordinates: "1D rail axis (x)", modelValidity: "isolated perfectly inelastic impact (e = 0)",
			limitingCase: "v1i = v2i gives zero loss",
		})
}

func consInelastRestitution(cid string, kp int) generator.Problem {
	// Partially inelastic with restitution e: v2f = (m1*(1+e)*v1i + (m2 - e*m1)*v2i) / (m1 + m2)
	m1 := rInt(2, 22)
	m2 := rInt(2, 22)
	v1i := rInt(5, 32)
	v2i := rInt(-12, v1i-3)
	ePct := rInt(15, 85)
	e := float64(ePct) / 100.0
	v2f := (float64(m1)*(1.0+e)*float64(v1i) + (float64(m2)-e*float64(m1))*float64(v2i)) / float64(m1+m2)
	ansStr := fmtRound2(v2f)
	q := fmt.Sprintf("Cart 1 ($m_1 = %d\\text{ kg}$, $v_{1i} = %d\\text{ m/s}$) collides head-on with cart 2 ($m_2 = %d\\text{ kg}$, $v_{2i} = %d\\text{ m/s}$) with coefficient of restitution $e = %.2f$. Find the final velocity $v_{2f}$ of cart 2 in m/s. Round to 2 decimal places.", m1, v1i, m2, v2i, e)
	ex := fmt.Sprintf("Solving momentum conservation with $v_{2f} - v_{1f} = e(v_{1i} - v_{2i})$ gives $v_{2f} = (m_1(1 + e)v_{1i} + (m_2 - e m_1)v_{2i})/(m_1 + m_2) = %s\\text{ m/s}$.", ansStr)
	return mkProblem(cid, kp, "cons_inelast_rest_v2f", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "v1i": strconv.Itoa(v1i), "m2": strconv.Itoa(m2), "v2i": strconv.Itoa(v2i), "e": fmt.Sprintf("%.2f", e)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x rightward",
			coordinates: "1D collision line (x)", modelValidity: "isolated 1D impact with 0 <= e <= 1",
			limitingCase: "e = 0 gives V_cm; e = 1 recovers elastic v2f",
		})
}

func consInelastBallistic(cid string, kp int) generator.Problem {
	// Ballistic pendulum: bullet m at v0 embeds in stationary block M -> max rise height h = (m*v0/(m+M))^2 / (2*g)
	m := rInt(1, 10)
	M := rInt(15, 120)
	v0 := rInt(40, 260)
	g := 10.0
	vf := float64(m*v0) / float64(m+M)
	h := vf * vf / (2.0 * g)
	ansStr := fmtRound2(h)
	q := fmt.Sprintf("In a ballistic pendulum, a projectile of mass $m = %d\\text{ kg}$ moving horizontally at $v_0 = %d\\text{ m/s}$ embeds into a suspended block of mass $M = %d\\text{ kg}$ initially at rest ($g = 10\\text{ m/s}^2$). Find the maximum vertical height $h$ in meters to which the combined block swings. Round to 2 decimal places.", m, v0, M)
	ex := fmt.Sprintf("Momentum conservation during impact gives $v_f = m v_0/(m + M) = %.4f\\text{ m/s}$. Energy conservation during the swing gives $h = v_f^2/(2g) = %s\\text{ m}$.", vf, ansStr)
	return mkProblem(cid, kp, "cons_inelast_ballistic", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v0": strconv.Itoa(v0), "M": strconv.Itoa(M), "g": "10"},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "+y upward from rest position",
			coordinates: "horizontal impact followed by pendulum arc", modelValidity: "brief isolated capture followed by frictionless swing",
			limitingCase: "M >> m drives v_f -> 0 and h -> 0",
		})
}

// 29. mech.cons.cm_frame_collisions (baseline floor = 55)
func consCMTransform(cid string, kp int) generator.Problem {
	// Transform particle 1 velocity into CM frame: v1' = m2*(v1 - v2)/(m1 + m2)
	m1 := rInt(2, 28)
	m2 := rInt(2, 28)
	v1 := rInt(-15, 35)
	v2 := rInt(-20, 30)
	if v1 == v2 {
		v1 += 5
	}
	v1p := float64(m2*(v1-v2)) / float64(m1+m2)
	ansStr := fmtRound2(v1p)
	q := fmt.Sprintf("Particle 1 ($m_1 = %d\\text{ kg}$, $v_1 = %d\\text{ m/s}$) and particle 2 ($m_2 = %d\\text{ kg}$, $v_2 = %d\\text{ m/s}$) move along the x-axis in the lab frame. Find the velocity $v_1'$ of particle 1 in the center-of-mass frame in m/s. Round to 2 decimal places.", m1, v1, m2, v2)
	ex := fmt.Sprintf("Center-of-mass velocity is $V_{\\text{cm}} = (m_1 v_1 + m_2 v_2)/(m_1 + m_2) = %.4f\\text{ m/s}$, so $v_1' = v_1 - V_{\\text{cm}} = m_2(v_1 - v_2)/(m_1 + m_2) = %s\\text{ m/s}$.", float64(m1*v1+m2*v2)/float64(m1+m2), ansStr)
	return mkProblem(cid, kp, "cons_cm_v1prime", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "v1": strconv.Itoa(v1), "m2": strconv.Itoa(m2), "v2": strconv.Itoa(v2)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x rightward",
			coordinates: "1D lab and center-of-mass frames", modelValidity: "Galilean inertial transformation (v << c)",
			limitingCase: "m2 >> m1 gives V_cm -> v2 and v1' -> v1 - v2",
		})
}

func consCMReflectScale(cid string, kp int) generator.Problem {
	// Final lab velocity via CM reflection & scaling: v1f = V_cm - e*(v1i - V_cm) = ((m1 - e*m2)*v1i + m2*(1+e)*v2i)/(m1+m2)
	m1 := rInt(2, 24)
	m2 := rInt(2, 24)
	v1i := rInt(4, 30)
	v2i := rInt(-18, v1i-3)
	ePct := rInt(20, 100)
	e := float64(ePct) / 100.0
	vcm := float64(m1*v1i+m2*v2i) / float64(m1+m2)
	v1f := vcm - e*(float64(v1i)-vcm)
	ansStr := fmtRound2(v1f)
	q := fmt.Sprintf("Two pucks ($m_1 = %d\\text{ kg}$ at $v_{1i} = %d\\text{ m/s}$ and $m_2 = %d\\text{ kg}$ at $v_{2i} = %d\\text{ m/s}$) collide in 1D with CM velocity scaling $v_{1f}' = -e v_{1i}'$ where $e = %.2f$. Transform back to the lab frame to find $v_{1f}$ in m/s. Round to 2 decimal places.", m1, v1i, m2, v2i, e)
	ex := fmt.Sprintf("Here $V_{\\text{cm}} = %.4f\\text{ m/s}$ and $v_{1i}' = v_{1i} - V_{\\text{cm}} = %.4f\\text{ m/s}$. Scaling gives $v_{1f}' = -%.2f v_{1i}'$ and $v_{1f} = V_{\\text{cm}} + v_{1f}' = %s\\text{ m/s}$.", vcm, float64(v1i)-vcm, e, ansStr)
	return mkProblem(cid, kp, "cons_cm_v1f_scale", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "v1i": strconv.Itoa(v1i), "m2": strconv.Itoa(m2), "v2i": strconv.Itoa(v2i), "e": fmt.Sprintf("%.2f", e)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x rightward",
			coordinates: "1D lab and CM frames", modelValidity: "isolated 1D collision, constant V_cm",
			limitingCase: "e = 1 gives elastic 2*V_cm - v1i; e = 0 gives V_cm",
		})
}

func consCMAvailableKE(cid string, kp int) generator.Problem {
	// Locked CM kinetic energy K_cm = 1/2 * (m1 + m2) * V_cm^2 (minimum final kinetic energy possible!)
	m1 := rInt(2, 22)
	m2 := rInt(2, 22)
	v1 := rInt(-15, 32)
	v2 := rInt(-15, 32)
	if m1*v1+m2*v2 == 0 {
		v1 += 5
	}
	pTot := float64(m1*v1 + m2*v2)
	kcm := 0.5 * pTot * pTot / float64(m1+m2)
	ansStr := fmtRound2(kcm)
	q := fmt.Sprintf("Two bodies of masses $m_1 = %d\\text{ kg}$ ($v_1 = %d\\text{ m/s}$) and $m_2 = %d\\text{ kg}$ ($v_2 = %d\\text{ m/s}$) collide in isolation along a line. Find the locked center-of-mass kinetic energy $K_{\\text{cm}}$ in joules that cannot be dissipated by internal collision forces. Round to 2 decimal places.", m1, v1, m2, v2)
	ex := fmt.Sprintf("Total momentum is $P = %d(%d) + %d(%d) = %d\\text{ kg}\\cdot\\text{m/s}$, so $K_{\\text{cm}} = P^2/(2(m_1 + m_2)) = %d^2/(2(%d)) = %s\\text{ J}$.", m1, v1, m2, v2, m1*v1+m2*v2, m1*v1+m2*v2, m1+m2, ansStr)
	return mkProblem(cid, kp, "cons_cm_kcm", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "v1": strconv.Itoa(v1), "m2": strconv.Itoa(m2), "v2": strconv.Itoa(v2)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "nonnegative translational kinetic energy",
			coordinates: "1D inertial lab frame", modelValidity: "isolated two-body collision, conserved P",
			limitingCase: "zero total momentum P = 0 gives K_cm = 0 (all energy available)",
		})
}

// 30. mech.cons.rocket_equation
func consRocketThrust(cid string, kp int) generator.Problem {
	// Vertical liftoff acceleration a0 = (u_ex * R / m0) - g
	m0 := rInt(200, 1800)
	uEx := rInt(15, 45) * 100 // 1500..4500 m/s
	minR := int(math.Ceil(float64(m0*10)/float64(uEx))) + 2
	R := rInt(minR, minR+25)
	g := 10.0
	a0 := float64(uEx*R)/float64(m0) - g
	ansStr := fmtRound2(a0)
	q := fmt.Sprintf("A launch vehicle of initial mass $m_0 = %d\\text{ kg}$ fires vertically from a pad ($g = 10\\text{ m/s}^2$) with exhaust speed $u_{\\text{ex}} = %d\\text{ m/s}$ and constant burn rate $R = %d\\text{ kg/s}$. Find its initial upward acceleration in $\\text{m/s}^2$. Round to 2 decimal places.", m0, uEx, R)
	ex := fmt.Sprintf("Thrust is $F_{\\text{thrust}} = u_{\\text{ex}} R = %d\\text{ N}$. Subtracting weight $m_0 g = %d\\text{ N}$ and dividing by $m_0$ gives $a_0 = %s\\text{ m/s}^2$.", uEx*R, m0*10, ansStr)
	return mkProblem(cid, kp, "cons_rocket_a0", q, ansStr, ex,
		map[string]string{"m0": strconv.Itoa(m0), "u_ex": strconv.Itoa(uEx), "R": strconv.Itoa(R), "g": "10"},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+y upward",
			coordinates: "1D vertical launch axis (y)", modelValidity: "u_ex*R > m0*g, uniform gravity, zero air drag",
			limitingCase: "u_ex*R = m0*g gives hover a0 = 0",
		})
}

func consRocketDeltaV(cid string, kp int) generator.Problem {
	// Tsiolkovsky delta-v = u_ex * ln(m0 / mf)
	uEx := rInt(12, 48) * 100
	mf := rInt(100, 600)
	m0 := rInt(mf+150, mf+2000)
	dv := float64(uEx) * math.Log(float64(m0)/float64(mf))
	ansStr := fmtRound2(dv)
	q := fmt.Sprintf("A deep-space spacecraft of initial wet mass $m_0 = %d\\text{ kg}$ burns propellant in gravity-free space at exhaust speed $u_{\\text{ex}} = %d\\text{ m/s}$ until its final dry mass is $m_f = %d\\text{ kg}$. Find its total speed gain $\\Delta v$ in m/s. Round to 2 decimal places.", m0, uEx, mf)
	ex := fmt.Sprintf("By the Tsiolkovsky rocket equation, $\\Delta v = u_{\\text{ex}}\\ln(m_0/m_f) = %d\\ln(%d/%d) = %s\\text{ m/s}$.", uEx, m0, mf, ansStr)
	return mkProblem(cid, kp, "cons_rocket_dv", q, ansStr, ex,
		map[string]string{"m0": strconv.Itoa(m0), "u_ex": strconv.Itoa(uEx), "mf": strconv.Itoa(mf)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "positive forward speed gain",
			coordinates: "1D inertial trajectory", modelValidity: "gravity-free vacuum, constant exhaust speed, u_ex << c",
			limitingCase: "m0 = mf gives Delta v = 0",
		})
}

func consRocketGravConveyor(cid string, kp int) generator.Problem {
	// Vertical burn with gravity loss: dv = u_ex*ln(m0/mf) - g*t_b where t_b = (m0 - mf)/R
	uEx := rInt(20, 45) * 100
	mf := rInt(150, 500)
	fuel := rInt(200, 1200)
	m0 := mf + fuel
	R := rInt(15, 60)
	g := 10.0
	tb := float64(fuel) / float64(R)
	dv := float64(uEx)*math.Log(float64(m0)/float64(mf)) - g*tb
	if dv < 50 {
		uEx += 2000
		dv = float64(uEx)*math.Log(float64(m0)/float64(mf)) - g*tb
	}
	ansStr := fmtRound2(dv)
	q := fmt.Sprintf("A sounding rocket of initial mass $m_0 = %d\\text{ kg}$ and dry mass $m_f = %d\\text{ kg}$ burns straight upward in uniform gravity $g = 10\\text{ m/s}^2$ (neglect drag) with exhaust speed $u_{\\text{ex}} = %d\\text{ m/s}$ and constant burn rate $R = %d\\text{ kg/s}$. Find its net upward speed gain $\\Delta v$ in m/s at burnout. Round to 2 decimal places.", m0, mf, uEx, R)
	ex := fmt.Sprintf("Burn duration is $t_b = (%d - %d)/%d = %.2f\\text{ s}$. Including gravity loss gives $\\Delta v = %d\\ln(%d/%d) - 10(%.2f) = %s\\text{ m/s}$.", m0, mf, R, tb, uEx, m0, mf, tb, ansStr)
	return mkProblem(cid, kp, "cons_rocket_grav_dv", q, ansStr, ex,
		map[string]string{"m0": strconv.Itoa(m0), "mf": strconv.Itoa(mf), "u_ex": strconv.Itoa(uEx), "R": strconv.Itoa(R), "g": "10"},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+y upward",
			coordinates: "1D vertical launch axis (y)", modelValidity: "uniform g, zero drag, continuous constant burn rate",
			limitingCase: "g -> 0 recovers free-space Tsiolkovsky Delta v",
		})
}
