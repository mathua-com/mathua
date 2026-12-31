package classicalmechanics

import (
	"fmt"
	"math"
	"math/big"
	"strconv"

	"github.com/chuma-beep/mathua/internal/generator"
)

// 11. mech.newt.first_law
func newtFirstForceFree(cid string, kp int) generator.Problem {
	// Force-free drift in inertial frame: x(t) = x0 + vx*t (with given y0, vy for 2D distance from origin or x-coord)
	x0 := rInt(-25, 25)
	vx := rNonZero(-18, 22)
	t := rInt(3, 25)
	xf := x0 + vx*t
	q := fmt.Sprintf("A space probe experiences zero net external force in an inertial frame. At $t = 0$ it is at $x_0 = %d\\text{ m}$ moving at constant velocity $v_x = %d\\text{ m/s}$. What is its position $x$ in meters at $t = %d\\text{ s}$? (enter a number)", x0, vx, t)
	ex := fmt.Sprintf("By Newton's first law, zero net force maintains constant velocity, so $x(%d) = %d + (%d)(%d) = %d\\text{ m}$.", t, x0, vx, t, xf)
	return mkProblem(cid, kp, "newt_first_drift", q, strconv.Itoa(xf), ex,
		map[string]string{"x0": strconv.Itoa(x0), "vx": strconv.Itoa(vx), "t": strconv.Itoa(t)},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "+x rightward",
			coordinates: "1D inertial Cartesian (x)", modelValidity: "inertial reference frame, zero net external force",
			limitingCase: "vx = 0 keeps the probe at rest at x0 forever",
		})
}

func newtFirstEquilibrant(cid string, kp int) generator.Problem {
	// Equilibrant force magnitude balancing two 2D forces F1=(fx1, fy1), F2=(fx2, fy2)
	fx1 := rInt(-25, 25)
	fy1 := rInt(-25, 25)
	fx2 := rInt(-25, 25)
	fy2 := rInt(-25, 25)
	if fx1+fx2 == 0 && fy1+fy2 == 0 {
		fx2 += 5
	}
	exF := -(fx1 + fx2)
	eyF := -(fy1 + fy2)
	mag := math.Hypot(float64(exF), float64(eyF))
	ansStr := fmtRound2(mag)
	q := fmt.Sprintf("Two horizontal forces $\\mathbf{F}_1 = (%d, %d)\\text{ N}$ and $\\mathbf{F}_2 = (%d, %d)\\text{ N}$ act on a puck moving at constant velocity across frictionless ice. Find the magnitude in newtons of the third balancing force $\\mathbf{F}_3$ required for translational equilibrium. Round to 2 decimal places.", fx1, fy1, fx2, fy2)
	ex := fmt.Sprintf("Equilibrium requires $\\mathbf{F}_3 = -(\\mathbf{F}_1 + \\mathbf{F}_2) = (%d, %d)\\text{ N}$, whose magnitude is $\\sqrt{(%d)^2 + (%d)^2} = %s\\text{ N}$.", exF, eyF, exF, eyF, ansStr)
	return mkProblem(cid, kp, "newt_first_equilibrant", q, ansStr, ex,
		map[string]string{"fx1": strconv.Itoa(fx1), "fy1": strconv.Itoa(fy1), "fx2": strconv.Itoa(fx2), "fy2": strconv.Itoa(fy2)},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "+x east, +y north",
			coordinates: "2D inertial Cartesian (x, y)", modelValidity: "inertial frame, translational equilibrium sum F = 0",
			limitingCase: "F1 = -F2 gives F3 = 0",
		})
}

func newtFirstSteadyCruise(cid string, kp int) generator.Problem {
	// Drone cruising at constant velocity against weight m*g and horizontal drag Fd -> thrust magnitude sqrt(Fd^2 + (m*g)^2)
	m := rInt(2, 30)
	fd := rInt(5, 85)
	v := rInt(4, 28) // cruising speed (does not alter equilibrium force!)
	g := 10
	w := m * g
	mag := math.Hypot(float64(fd), float64(w))
	ansStr := fmtRound2(mag)
	q := fmt.Sprintf("A cargo drone of mass $m = %d\\text{ kg}$ cruises horizontally at steady speed $v = %d\\text{ m/s}$ ($g = 10\\text{ m/s}^2$) against a horizontal air drag of $F_d = %d\\text{ N}$. Find the magnitude of the total rotor thrust in newtons. Round to 2 decimal places.", m, v, fd)
	ex := fmt.Sprintf("At constant velocity, net force is zero, so $T_x = %d\\text{ N}$ and $T_y = mg = %d\\text{ N}$. Thrust magnitude is $\\sqrt{%d^2 + %d^2} = %s\\text{ N}$.", fd, w, fd, w, ansStr)
	return mkProblem(cid, kp, "newt_first_cruise", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v": strconv.Itoa(v), "fd": strconv.Itoa(fd), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "+x forward, +y upward",
			coordinates: "2D inertial Cartesian (x, y)", modelValidity: "constant velocity in inertial frame, uniform g",
			limitingCase: "Fd -> 0 leaves purely vertical hover thrust T = mg",
		})
}

// 12. mech.newt.second_law (baseline floor = 59 -> huge support!)
func newtSecondVectorAcc(cid string, kp int) generator.Problem {
	// 2D acceleration magnitude from two forces F1=(fx1,fy1) and F2=(fx2,fy2) on mass m
	m := rInt(2, 25)
	fx1 := rInt(-30, 40)
	fy1 := rInt(-30, 40)
	fx2 := rInt(-30, 40)
	fy2 := rInt(-30, 40)
	if fx1+fx2 == 0 && fy1+fy2 == 0 {
		fx1 += 6
	}
	fx := float64(fx1 + fx2)
	fy := float64(fy1 + fy2)
	acc := math.Hypot(fx, fy) / float64(m)
	ansStr := fmtRound2(acc)
	q := fmt.Sprintf("Two horizontal forces $\\mathbf{F}_1 = (%d, %d)\\text{ N}$ and $\\mathbf{F}_2 = (%d, %d)\\text{ N}$ act on a block of mass $m = %d\\text{ kg}$ on a frictionless plane. Find the magnitude of its acceleration in $\\text{m/s}^2$. Round to 2 decimal places.", fx1, fy1, fx2, fy2, m)
	ex := fmt.Sprintf("Net force is $\\mathbf{F}_{\\text{net}} = (%d, %d)\\text{ N}$ with magnitude $\\sqrt{(%d)^2 + (%d)^2}$. Dividing by $m = %d\\text{ kg}$ gives $a = %s\\text{ m/s}^2$.", fx1+fx2, fy1+fy2, fx1+fx2, fy1+fy2, m, ansStr)
	return mkProblem(cid, kp, "newt_second_vec_acc", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "fx1": strconv.Itoa(fx1), "fy1": strconv.Itoa(fy1), "fx2": strconv.Itoa(fx2), "fy2": strconv.Itoa(fy2)},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "nonnegative acceleration magnitude",
			coordinates: "2D inertial Cartesian (x, y)", modelValidity: "constant mass, inertial frame, v << c",
			limitingCase: "F1 + F2 = 0 gives a = 0",
		})
}

func newtSecondTimeVarying(cid string, kp int) generator.Problem {
	// Sled starts with v0 under F(t) = c*t + f0 -> find velocity v(t) = v0 + (c*t^2/2 + f0*t)/m
	m := rInt(2, 20)
	v0 := rInt(0, 25)
	c := rInt(1, 24)
	f0 := rInt(1, 35)
	t := rInt(2, 16)
	v := float64(v0) + (0.5*float64(c*t*t)+float64(f0*t))/float64(m)
	ansStr := fmtRound2(v)
	q := fmt.Sprintf("A sled of mass $m = %d\\text{ kg}$ moves on a frictionless track with initial velocity $v_0 = %d\\text{ m/s}$ at $t = 0$. A horizontal force $F_x(t) = %d t + %d$ (in newtons, $t$ in seconds) pushes it forward. Find its velocity $v_x$ in m/s at $t = %d\\text{ s}$. Round to 2 decimal places.", m, v0, c, f0, t)
	ex := fmt.Sprintf("Integrating $a_x(t) = F_x(t)/m$ from 0 to %d gives $\\Delta v = (\\frac{1}{2}(%d)(%d)^2 + %d(%d))/%d$, so $v_x(%d) = %s\\text{ m/s}$.", t, c, t, f0, t, m, t, ansStr)
	return mkProblem(cid, kp, "newt_second_time_v", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "v0": strconv.Itoa(v0), "c": strconv.Itoa(c), "f0": strconv.Itoa(f0), "t": strconv.Itoa(t)},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+x forward",
			coordinates: "1D inertial Cartesian (x)", modelValidity: "constant mass, time-dependent force, v << c",
			limitingCase: "c = 0 recovers constant-acceleration v0 + (f0/m)*t",
		})
}

func newtSecondElevator(cid string, kp int) generator.Problem {
	// Apparent weight N = m*(g + ay) with g = 10, m in [20..120], ay in [-8..12] excluding 0
	m := rInt(20, 120)
	ay := rNonZero(-8, 12)
	g := 10
	N := m * (g + ay)
	q := fmt.Sprintf("A passenger of mass $m = %d\\text{ kg}$ stands on a scale inside an elevator accelerating vertically at $a_y = %d\\text{ m/s}^2$ (positive upward, $g = 10\\text{ m/s}^2$). What normal force in newtons does the scale read? (enter a number)", m, ay)
	ex := fmt.Sprintf("Applying $N - mg = m a_y$ gives $N = m(g + a_y) = %d(10 + (%d)) = %d\\text{ N}$.", m, ay, N)
	return mkProblem(cid, kp, "newt_second_elevator", q, strconv.Itoa(N), ex,
		map[string]string{"m": strconv.Itoa(m), "ay": strconv.Itoa(ay), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "+y upward",
			coordinates: "1D vertical inertial axis (y)", modelValidity: "ay > -g so passenger remains in contact with scale",
			limitingCase: "ay = -g (free fall) gives N = 0; ay = 0 gives N = mg",
		})
}

// 13. mech.newt.third_law
func newtThirdCoupledBlocks(cid string, kp int) generator.Problem {
	// Three blocks m1, m2, m3 pushed on frictionless floor by force F on m1 -> contact force between m2 and m3 is m3*F/(m1+m2+m3)
	m1 := rInt(2, 16)
	m2 := rInt(2, 16)
	m3 := rInt(2, 18)
	M := m1 + m2 + m3
	a := rInt(2, 15)
	F := M * a
	f23 := m3 * a
	q := fmt.Sprintf("Three blocks of masses $m_1 = %d\\text{ kg}$, $m_2 = %d\\text{ kg}$ and $m_3 = %d\\text{ kg}$ sit in contact in a row on a frictionless horizontal floor. A horizontal push $F = %d\\text{ N}$ is applied to the left face of $m_1$. What is the magnitude of the contact force in newtons exerted by $m_3$ back on $m_2$? (enter a number)", m1, m2, m3, F)
	ex := fmt.Sprintf("The shared acceleration is $a = F/(m_1 + m_2 + m_3) = %d/%d = %d\\text{ m/s}^2$. Block 3 requires forward contact force $F_{23} = m_3 a = %d(%d) = %d\\text{ N}$, and by Newton's third law $m_3$ pushes back on $m_2$ with %d N.", F, M, a, m3, a, f23, f23)
	return mkProblem(cid, kp, "newt_third_contact", q, strconv.Itoa(f23), ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "m3": strconv.Itoa(m3), "F": strconv.Itoa(F)},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "magnitude of mutual action-reaction force",
			coordinates: "1D horizontal Cartesian (x)", modelValidity: "rigid blocks in contact, zero floor friction",
			limitingCase: "m3 -> 0 gives F23 -> 0",
		})
}

func newtThirdRecoilAcc(cid string, kp int) generator.Problem {
	// Two isolated bodies m1 and m2 push off each other; m1 accelerates at a1 -> |a2| = m1*a1/m2
	m1 := rInt(3, 40)
	m2 := rInt(3, 40)
	if m1 == m2 {
		m2 += 3
	}
	a1 := rInt(2, 24)
	a2 := float64(m1*a1) / float64(m2)
	ansStr := fmtRound2(a2)
	q := fmt.Sprintf("In deep space, an astronaut of mass $m_1 = %d\\text{ kg}$ pushes off a satellite of mass $m_2 = %d\\text{ kg}$ and accelerates away at $a_1 = %d\\text{ m/s}^2$. Find the magnitude of the satellite's recoil acceleration $a_2$ in $\\text{m/s}^2$. Round to 2 decimal places.", m1, m2, a1)
	ex := fmt.Sprintf("By Newton's third law both bodies experience equal force magnitude $F = m_1 a_1 = %d\\text{ N}$, so $a_2 = F/m_2 = %d/%d = %s\\text{ m/s}^2$.", m1*a1, m1*a1, m2, ansStr)
	return mkProblem(cid, kp, "newt_third_recoil", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "a1": strconv.Itoa(a1)},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "magnitude opposite to astronaut acceleration",
			coordinates: "1D inertial separation axis", modelValidity: "isolated two-body mutual contact interaction",
			limitingCase: "m2 >> m1 gives a2 -> 0",
		})
}

func newtThirdStackedNormal(cid string, kp int) generator.Problem {
	// Two stacked crates mTop on mBot in an upward-accelerating lift at a_y -> force bottom crate exerts on floor = (mTop+mBot)*(g+ay)
	mTop := rInt(3, 35)
	mBot := rInt(4, 45)
	ay := rInt(1, 10)
	g := 10
	ans := (mTop + mBot) * (g + ay)
	q := fmt.Sprintf("A crate of mass $m_1 = %d\\text{ kg}$ sits atop a lower crate of mass $m_2 = %d\\text{ kg}$ on the floor of a hoist accelerating upward at $a_y = %d\\text{ m/s}^2$ ($g = 10\\text{ m/s}^2$). What downward normal force in newtons does the lower crate exert on the hoist floor? (enter a number)", mTop, mBot, ay)
	ex := fmt.Sprintf("The hoist floor pushes upward on the two-crate stack with $N = (m_1 + m_2)(g + a_y) = (%d + %d)(10 + %d) = %d\\text{ N}$. By Newton's third law, the lower crate pushes downward on the floor with %d N.", mTop, mBot, ay, ans, ans)
	return mkProblem(cid, kp, "newt_third_stacked", q, strconv.Itoa(ans), ex,
		map[string]string{"m1": strconv.Itoa(mTop), "m2": strconv.Itoa(mBot), "ay": strconv.Itoa(ay), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "magnitude of downward normal force on floor",
			coordinates: "1D vertical inertial axis (y)", modelValidity: "rigid stacked crates, uniform gravity",
			limitingCase: "ay = 0 recovers static total weight (m1 + m2)*g",
		})
}

// 14. mech.newt.free_body (baseline floor = 57 -> high variety!)
func newtFBDIncline(cid string, kp int) generator.Problem {
	// Block of mass m on frictionless ramp of angle deg (15..70) pulled up ramp by tension T -> a_up = (T - m*g*sin(deg))/m
	m := rInt(2, 30)
	deg := rInt(15, 70)
	T := rInt(20, 350)
	g := 10.0
	rad := float64(deg) * math.Pi / 180.0
	aUp := (float64(T) - float64(m)*g*math.Sin(rad)) / float64(m)
	ansStr := fmtRound2(aUp)
	q := fmt.Sprintf("A crate of mass $m = %d\\text{ kg}$ rests on a frictionless ramp inclined at $\\theta = %d^\\circ$ above horizontal ($g = 10\\text{ m/s}^2$). A winch pulls straight up the ramp with tension $T = %d\\text{ N}$. Find the crate's acceleration up the ramp in $\\text{m/s}^2$ (negative if accelerating down-ramp). Round to 2 decimal places.", m, deg, T)
	ex := fmt.Sprintf("Resolving weight parallel to the ramp gives $W_\\parallel = mg\\sin(%d^\\circ)$. Thus $a = (%d - %d(10)\\sin(%d^\\circ))/%d = %s\\text{ m/s}^2$.", deg, T, m, deg, m, ansStr)
	return mkProblem(cid, kp, "newt_fbd_incline", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "deg": strconv.Itoa(deg), "T": strconv.Itoa(T), "g": "10"},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+x up the ramp",
			coordinates: "rotated ramp axes (parallel, perpendicular)", modelValidity: "frictionless rigid incline, uniform gravity",
			limitingCase: "T = 0 gives a = -g*sin(theta); theta -> 0 gives a = T/m",
		})
}

func newtFBDAngledPull(cid string, kp int) generator.Problem {
	// Normal force N = m*g - F*sin(phi) on horizontal floor (ensure no lift-off: F*sin(phi) < m*g)
	m := rInt(8, 45)
	deg := rInt(15, 70)
	g := 10.0
	maxF := int(float64(m)*g*0.85) - 2
	if maxF < 15 {
		maxF = 15
	}
	F := rInt(10, maxF)
	rad := float64(deg) * math.Pi / 180.0
	N := float64(m)*g - float64(F)*math.Sin(rad)
	ansStr := fmtRound2(N)
	q := fmt.Sprintf("A sled of mass $m = %d\\text{ kg}$ slides along a level floor ($g = 10\\text{ m/s}^2$) while pulled by a rope with tension $F = %d\\text{ N}$ angled at $\\phi = %d^\\circ$ above the horizontal. Find the normal force $N$ in newtons exerted by the floor. Round to 2 decimal places.", m, F, deg)
	ex := fmt.Sprintf("Vertical equilibrium gives $N + F\\sin\\phi = mg$, so $N = %d(10) - %d\\sin(%d^\\circ) = %s\\text{ N}$.", m, F, deg, ansStr)
	return mkProblem(cid, kp, "newt_fbd_angled_n", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "F": strconv.Itoa(F), "deg": strconv.Itoa(deg), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "+y vertically upward",
			coordinates: "2D Cartesian (x horizontal, y vertical)", modelValidity: "F sin(phi) <= mg so sled stays in floor contact",
			limitingCase: "phi = 0 recovers N = mg",
		})
}

func newtFBDTwoCable(cid string, kp int) generator.Problem {
	// Symmetric V-cables each at angle deg above horizontal supporting mass m -> T = m*g / (2*sin(deg))
	m := rInt(4, 80)
	deg := rInt(15, 78)
	g := 10.0
	rad := float64(deg) * math.Pi / 180.0
	T := float64(m) * g / (2.0 * math.Sin(rad))
	ansStr := fmtRound2(T)
	q := fmt.Sprintf("A traffic signal of mass $m = %d\\text{ kg}$ hangs at rest from two symmetric cables each inclined at $\\theta = %d^\\circ$ above the horizontal ($g = 10\\text{ m/s}^2$). Find the tension $T$ in each cable in newtons. Round to 2 decimal places.", m, deg)
	ex := fmt.Sprintf("By symmetry both cables carry equal tension $T$, and vertical balance $2 T\\sin(%d^\\circ) = mg$ gives $T = %d/(2\\sin(%d^\\circ)) = %s\\text{ N}$.", deg, m*10, deg, ansStr)
	return mkProblem(cid, kp, "newt_fbd_two_cable", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "deg": strconv.Itoa(deg), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "positive cable tension magnitude",
			coordinates: "2D Cartesian (x horizontal, y vertical)", modelValidity: "static equilibrium, massless cables, 0 < theta <= 90 deg",
			limitingCase: "theta = 90 deg gives T = mg/2; theta -> 0 causes T -> infinity",
		})
}

// 15. mech.newt.static_kinetic_friction (baseline floor = 57)
func newtFricStaticThresh(cid string, kp int) generator.Problem {
	// Block of mass m on level floor with mu_s (0.20..0.75) and applied horizontal force F -> actual static friction if F <= mu_s*mg, OR ask max force to start motion on ramp!
	// Better: ask minimum horizontal force F_min = mu_s*m*g / (cos(phi) + mu_s*sin(phi)) OR maximum static friction on incline with angle deg!
	// Let's do: block on incline at angle deg (10..55), mass m (3..40), mu_s (0.20..0.85) -> maximum static friction f_s,max = mu_s * m * g * cos(deg) (huge variety!)
	m := rInt(3, 40)
	deg := rInt(10, 55)
	musInt := rInt(20, 85)
	mus := float64(musInt) / 100.0
	g := 10.0
	rad := float64(deg) * math.Pi / 180.0
	fsMax := mus * float64(m) * g * math.Cos(rad)
	ansStr := fmtRound2(fsMax)
	q := fmt.Sprintf("A wooden crate of mass $m = %d\\text{ kg}$ sits on a rough ramp tilted at $\\theta = %d^\\circ$ above horizontal with static friction coefficient $\\mu_s = %.2f$ ($g = 10\\text{ m/s}^2$). Find the maximum static friction force $f_{s,\\max}$ in newtons that the ramp can exert. Round to 2 decimal places.", m, deg, mus)
	ex := fmt.Sprintf("The normal force is $N = mg\\cos(%d^\\circ)$, so $f_{s,\\max} = \\mu_s N = %.2f(%d)(10)\\cos(%d^\\circ) = %s\\text{ N}$.", deg, mus, m, deg, ansStr)
	return mkProblem(cid, kp, "newt_fric_static_max", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "deg": strconv.Itoa(deg), "mu_s": fmt.Sprintf("%.2f", mus), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "magnitude along ramp surface",
			coordinates: "rotated ramp axes (parallel, perpendicular)", modelValidity: "Coulomb dry static friction model, uniform gravity",
			limitingCase: "theta = 0 recovers f_{s,max} = mu_s*m*g; theta -> 90 deg gives 0",
		})
}

func newtFricKineticSlide(cid string, kp int) generator.Problem {
	// Sliding down rough incline: a = g*(sin(deg) - mu_k*cos(deg)) ensuring sin(deg) > mu_k*cos(deg)
	deg := rInt(25, 65)
	rad := float64(deg) * math.Pi / 180.0
	maxMuk := int(math.Floor(math.Tan(rad)*100)) - 8
	if maxMuk > 65 {
		maxMuk = 65
	}
	if maxMuk < 12 {
		maxMuk = 12
	}
	mukInt := rInt(10, maxMuk)
	muk := float64(mukInt) / 100.0
	m := rInt(2, 35) // stated in prompt; cancels out of a!
	g := 10.0
	acc := g * (math.Sin(rad) - muk*math.Cos(rad))
	ansStr := fmtRound2(acc)
	q := fmt.Sprintf("A block of mass $m = %d\\text{ kg}$ slides downward along a rough ramp inclined at $\\theta = %d^\\circ$ with kinetic friction coefficient $\\mu_k = %.2f$ ($g = 10\\text{ m/s}^2$). Find its downward acceleration along the ramp in $\\text{m/s}^2$. Round to 2 decimal places.", m, deg, muk)
	ex := fmt.Sprintf("Along the ramp, $ma = mg\\sin\\theta - \\mu_k mg\\cos\\theta$, so mass cancels and $a = 10(\\sin(%d^\\circ) - %.2f\\cos(%d^\\circ)) = %s\\text{ m/s}^2$.", deg, muk, deg, ansStr)
	return mkProblem(cid, kp, "newt_fric_incline_a", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "deg": strconv.Itoa(deg), "mu_k": fmt.Sprintf("%.2f", muk), "g": "10"},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+x down the ramp",
			coordinates: "rotated ramp axes (parallel, perpendicular)", modelValidity: "kinetic sliding (tan theta > mu_k), dry Coulomb friction",
			limitingCase: "mu_k = 0 recovers frictionless a = g*sin(theta)",
		})
}

func newtFricBrakingStack(cid string, kp int) generator.Problem {
	// Stopping distance d = v0^2 / (2 * mu_k * g) on level road
	v0 := rInt(8, 42)
	mukInt := rInt(15, 85)
	muk := float64(mukInt) / 100.0
	g := 10.0
	d := float64(v0*v0) / (2.0 * muk * g)
	ansStr := fmtRound2(d)
	q := fmt.Sprintf("A vehicle traveling at $v_0 = %d\\text{ m/s}$ on a level asphalt road locks its wheels and skids to a stop with kinetic friction coefficient $\\mu_k = %.2f$ ($g = 10\\text{ m/s}^2$). Find the stopping distance in meters. Round to 2 decimal places.", v0, muk)
	ex := fmt.Sprintf("Kinetic friction causes deceleration $a = -\\mu_k g = -%.2f\\text{ m/s}^2$. From $0 = v_0^2 + 2 a d$, $d = %d^2 / (2(%.2f)(10)) = %s\\text{ m}$.", muk*g, v0, muk, ansStr)
	return mkProblem(cid, kp, "newt_fric_brake_d", q, ansStr, ex,
		map[string]string{"v0": strconv.Itoa(v0), "mu_k": fmt.Sprintf("%.2f", muk), "g": "10"},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "positive stopping distance",
			coordinates: "1D horizontal road (x)", modelValidity: "constant dry kinetic friction, flat road, zero air drag",
			limitingCase: "v0 = 0 gives d = 0; doubling v0 quadruples d",
		})
}

// 16. mech.newt.fluid_drag (baseline floor = 55)
func newtDragLinear(cid string, kp int) generator.Problem {
	// Linear drag vertical velocity v(t) = (m*g/b)*(1 - exp(-b*t/m))
	m := rInt(2, 24)
	b := rInt(1, 18)
	t := rInt(1, 12)
	g := 10.0
	vt := float64(m) * g / float64(b)
	v := vt * (1.0 - math.Exp(-float64(b*t)/float64(m)))
	ansStr := fmtRound2(v)
	q := fmt.Sprintf("A sphere of mass $m = %d\\text{ kg}$ is released from rest in a viscous fluid ($g = 10\\text{ m/s}^2$) with linear drag $F_d = b v$ where $b = %d\\text{ kg/s}$. Find its downward speed in m/s at $t = %d\\text{ s}$. Round to 2 decimal places.", m, b, t)
	ex := fmt.Sprintf("Terminal speed is $v_t = mg/b = %.4f\\text{ m/s}$ and relaxation time is $\\tau = m/b = %.4f\\text{ s}$. Thus $v(%d) = v_t(1 - e^{-%d/\\tau}) = %s\\text{ m/s}$.", vt, float64(m)/float64(b), t, t, ansStr)
	return mkProblem(cid, kp, "newt_drag_linear_v", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "b": strconv.Itoa(b), "t": strconv.Itoa(t), "g": "10"},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+y downward",
			coordinates: "1D vertical axis (y)", modelValidity: "low-Reynolds-number linear Stokes drag, uniform fluid",
			limitingCase: "t -> infinity approaches v_t = mg/b; t << tau gives v approx g*t",
		})
}

func newtDragQuadratic(cid string, kp int) generator.Problem {
	// Quadratic drag terminal speed v_t = sqrt(m*g/c)
	m := rInt(2, 95)
	ci := rInt(2, 65) // c = ci * 0.01 in [0.02..0.65] kg/m
	cVal := float64(ci) / 100.0
	g := 10.0
	vt := math.Sqrt(float64(m) * g / cVal)
	ansStr := fmtRound2(vt)
	q := fmt.Sprintf("A weather instrument of mass $m = %d\\text{ kg}$ falls through air ($g = 10\\text{ m/s}^2$) under quadratic drag $F_d = c v^2$ with $c = %.2f\\text{ kg/m}$. Find its terminal speed $v_t$ in m/s. Round to 2 decimal places.", m, cVal)
	ex := fmt.Sprintf("At terminal speed, $c v_t^2 = mg$, so $v_t = \\sqrt{(%d)(10)/%.2f} = %s\\text{ m/s}$.", m, cVal, ansStr)
	return mkProblem(cid, kp, "newt_drag_quad_vt", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "c": fmt.Sprintf("%.2f", cVal), "g": "10"},
		physicsMeta{
			unit: "m/s", dimension: "L*T^-1", signConvention: "+y downward",
			coordinates: "1D vertical axis (y)", modelValidity: "high-Reynolds-number quadratic drag, uniform air density",
			limitingCase: "c -> 0 gives v_t -> infinity (vacuum free fall)",
		})
}

func newtDragInstantAcc(cid string, kp int) generator.Problem {
	// Instantaneous downward acceleration under quadratic drag: a = g - (c/m)*v^2
	m := rInt(4, 35)
	ci := rInt(1, 20)
	return dragAccelerationProblem(cid, kp, m, ci, rInt(3, 25))
}

func dragAccelerationProblem(cid string, kp, m, ci, v int) generator.Problem {
	cVal := float64(ci) / 100.0
	// ci is the printed drag coefficient in hundredths. Round only the net acceleration.
	ansStr := big.NewRat(int64(1000*m-ci*v*v), int64(100*m)).FloatString(2)
	q := fmt.Sprintf("A falling payload of mass $m = %d\\text{ kg}$ experiences quadratic air drag $F_d = c v^2$ with $c = %.2f\\text{ kg/m}$ ($g = 10\\text{ m/s}^2$). At the instant its downward speed is $v = %d\\text{ m/s}$, find its downward acceleration $a_y$ in $\\text{m/s}^2$. Round to 2 decimal places.", m, cVal, v)
	ex := fmt.Sprintf("By Newton's second law, $a_y = g - (c/m)v^2 = 10 - (%.2f/%d)(%d)^2 = %s\\text{ m/s}^2$.", cVal, m, v, ansStr)
	return mkProblem(cid, kp, "newt_drag_inst_a", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "c": fmt.Sprintf("%.2f", cVal), "v": strconv.Itoa(v), "g": "10"},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+y downward",
			coordinates: "1D vertical axis (y)", modelValidity: "downward motion under quadratic drag, uniform g",
			limitingCase: "v = 0 gives a_y = g; v = v_t gives a_y = 0",
		})
}

// 17. mech.newt.constrained_pulleys (baseline floor = 56)
func newtAtwoodStandard(cid string, kp int) generator.Problem {
	// Ideal Atwood tension T = 2*m1*m2*g / (m1 + m2)
	m1 := rInt(2, 35)
	m2 := rInt(2, 40)
	if m1 == m2 {
		m2 += 3
	}
	g := 10.0
	T := 2.0 * float64(m1*m2) * g / float64(m1+m2)
	ansStr := fmtRound2(T)
	q := fmt.Sprintf("An ideal Atwood machine suspends masses $m_1 = %d\\text{ kg}$ and $m_2 = %d\\text{ kg}$ over a massless frictionless pulley ($g = 10\\text{ m/s}^2$). Find the uniform tension $T$ in the cord in newtons. Round to 2 decimal places.", m1, m2)
	ex := fmt.Sprintf("Solving $T - m_1 g = m_1 a$ and $m_2 g - T = m_2 a$ gives $T = 2 m_1 m_2 g / (m_1 + m_2) = 2(%d)(%d)(10)/(%d + %d) = %s\\text{ N}$.", m1, m2, m1, m2, ansStr)
	return mkProblem(cid, kp, "newt_atwood_tension", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "positive cord tension",
			coordinates: "1D vertical coupled coordinates (y1, y2)", modelValidity: "massless inextensible rope, massless frictionless pulley",
			limitingCase: "m1 = m2 recovers static T = m1*g",
		})
}

func newtAtwoodModified(cid string, kp int) generator.Problem {
	// Half-Atwood on rough horizontal table: m1 on table with mu_k, m2 hanging -> a = (m2 - mu_k*m1)*g / (m1 + m2)
	m1 := rInt(3, 30)
	mukInt := rInt(10, 45)
	muk := float64(mukInt) / 100.0
	minM2 := int(math.Ceil(muk*float64(m1))) + 2
	m2 := rInt(minM2, minM2+30)
	g := 10.0
	acc := (float64(m2) - muk*float64(m1)) * g / float64(m1+m2)
	ansStr := fmtRound2(acc)
	q := fmt.Sprintf("A block of mass $m_1 = %d\\text{ kg}$ slides on a rough horizontal table ($\\mu_k = %.2f$) and is tied by an ideal cord over a frictionless corner pulley to a hanging block of mass $m_2 = %d\\text{ kg}$ ($g = 10\\text{ m/s}^2$). Find the acceleration magnitude of the blocks in $\\text{m/s}^2$. Round to 2 decimal places.", m1, muk, m2)
	ex := fmt.Sprintf("Combining $T - \\mu_k m_1 g = m_1 a$ and $m_2 g - T = m_2 a$ gives $a = (m_2 - \\mu_k m_1)g/(m_1 + m_2) = (%d - %.2f(%d))(10)/(%d + %d) = %s\\text{ m/s}^2$.", m2, muk, m1, m1, m2, ansStr)
	return mkProblem(cid, kp, "newt_atwood_modified", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "mu_k": fmt.Sprintf("%.2f", muk), "m2": strconv.Itoa(m2), "g": "10"},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+a for m2 descending and m1 sliding toward pulley",
			coordinates: "1D coupled table-and-drop coordinates", modelValidity: "m2 > mu_s*m1 (sliding), massless pulley and cord",
			limitingCase: "mu_k = 0 gives a = m2*g/(m1 + m2)",
		})
}

func newtAtwoodMovable(cid string, kp int) generator.Problem {
	// Movable pulley hoist: rope anchored to ceiling, under movable pulley holding m2 (depth y2), over fixed pulley to m1 (depth y1).
	// Constraint y1 + 2*y2 = L -> a1 = -2*a2 (take a2 downward, a1 upward = 2*a2).
	// Eqs: m2*g - 2*T = m2*a2, T - m1*g = m1*(2*a2) -> T = m1*g + 2*m1*a2 -> m2*g - 2*m1*g = (m2 + 4*m1)*a2 -> a2 = (m2 - 2*m1)*g / (m2 + 4*m1).
	m1 := rInt(2, 25)
	m2 := rInt(2, 60)
	if m2 == 2*m1 {
		m2 += 3
	}
	g := 10.0
	a2 := float64(m2-2*m1) * g / float64(m2+4*m1)
	ansStr := fmtRound2(a2)
	q := fmt.Sprintf("In an ideal movable-pulley rig, mass $m_2 = %d\\text{ kg}$ hangs from a massless movable pulley supported by two vertical rope strands ($2T$ upward), while the single free end runs over a fixed ceiling pulley to mass $m_1 = %d\\text{ kg}$ ($g = 10\\text{ m/s}^2$). Find the downward acceleration $a_2$ of $m_2$ in $\\text{m/s}^2$ (negative if upward). Round to 2 decimal places.", m2, m1)
	ex := fmt.Sprintf("The 2:1 rope constraint gives $a_{1,\\text{up}} = 2 a_2$. Eliminating $T$ between $m_2 g - 2T = m_2 a_2$ and $T - m_1 g = 2 m_1 a_2$ yields $a_2 = (m_2 - 2 m_1)g/(m_2 + 4 m_1) = (%d - %d)(10)/(%d + %d) = %s\\text{ m/s}^2$.", m2, 2*m1, m2, 4*m1, ansStr)
	return mkProblem(cid, kp, "newt_atwood_movable", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "g": "10"},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+a2 downward for m2",
			coordinates: "1D coupled vertical depths with y1 + 2*y2 = const", modelValidity: "massless frictionless pulleys, taut inextensible cord",
			limitingCase: "m2 = 2*m1 gives equilibrium a2 = 0",
		})
}

// 18. mech.newt.center_of_mass (baseline floor = 54)
func newtCMDiscrete(cid string, kp int) generator.Problem {
	// 3 point masses on x-axis: X_cm = (m1*x1 + m2*x2 + m3*x3) / (m1 + m2 + m3)
	m1 := rInt(1, 15)
	m2 := rInt(1, 15)
	m3 := rInt(1, 15)
	x1 := rInt(-12, 12)
	x2 := rInt(-12, 15)
	x3 := rInt(-10, 18)
	xcm := float64(m1*x1+m2*x2+m3*x3) / float64(m1+m2+m3)
	ansStr := fmtRound2(xcm)
	q := fmt.Sprintf("Three particles lie along the x-axis: $m_1 = %d\\text{ kg}$ at $x_1 = %d\\text{ m}$, $m_2 = %d\\text{ kg}$ at $x_2 = %d\\text{ m}$ and $m_3 = %d\\text{ kg}$ at $x_3 = %d\\text{ m}$. Find the center-of-mass coordinate $X_{\\text{cm}}$ in meters. Round to 2 decimal places.", m1, x1, m2, x2, m3, x3)
	ex := fmt.Sprintf("Total mass is $M = %d\\text{ kg}$ and mass moment is $\\sum m_i x_i = %d\\text{ kg}\\cdot\\text{m}$, giving $X_{\\text{cm}} = %d/%d = %s\\text{ m}$.", m1+m2+m3, m1*x1+m2*x2+m3*x3, m1*x1+m2*x2+m3*x3, m1+m2+m3, ansStr)
	return mkProblem(cid, kp, "newt_cm_discrete", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "x1": strconv.Itoa(x1), "m2": strconv.Itoa(m2), "x2": strconv.Itoa(x2), "m3": strconv.Itoa(m3), "x3": strconv.Itoa(x3)},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "+x rightward",
			coordinates: "1D Cartesian (x)", modelValidity: "discrete point masses with positive mass",
			limitingCase: "equal positions x1 = x2 = x3 = x0 recovers X_cm = x0",
		})
}

func newtCMRodCutout(cid string, kp int) generator.Problem {
	// Nonuniform rod on [0, L] with linear density lambda(x) = a + b*x -> X_cm = (a*L^2/2 + b*L^3/3)/(a*L + b*L^2/2) = L*(3a + 2bL)/(6a + 3bL)
	L := rInt(2, 18)
	a := rInt(1, 15)
	b := rInt(1, 15)
	num := float64(a*L*L)/2.0 + float64(b*L*L*L)/3.0
	den := float64(a*L) + float64(b*L*L)/2.0
	xcm := num / den
	ansStr := fmtRound2(xcm)
	q := fmt.Sprintf("A thin rod lies along $0 \\le x \\le %d\\text{ m}$ with linear mass density $\\lambda(x) = %d + %d x$ (in kg/m). Find its center-of-mass position $X_{\\text{cm}}$ in meters. Round to 2 decimal places.", L, a, b)
	ex := fmt.Sprintf("Integrate $M = \\int_0^{%d}(%d + %d x)\\,dx = %.2f\\text{ kg}$ and $\\int_0^{%d} x(%d + %d x)\\,dx = %.2f\\text{ kg}\\cdot\\text{m}$. Dividing gives $X_{\\text{cm}} = %s\\text{ m}$.", L, a, b, den, L, a, b, num, ansStr)
	return mkProblem(cid, kp, "newt_cm_rod", q, ansStr, ex,
		map[string]string{"L": strconv.Itoa(L), "a": strconv.Itoa(a), "b": strconv.Itoa(b)},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "+x from left end of rod",
			coordinates: "1D rod coordinate x in [0, L]", modelValidity: "continuous 1D mass distribution, lambda(x) > 0",
			limitingCase: "b = 0 gives uniform rod X_cm = L/2; a = 0 gives X_cm = 2L/3",
		})
}

func newtCMVelocityShift(cid string, kp int) generator.Problem {
	// Person of mass m1 walks distance d relative to a frictionless boat of mass m2 -> boat recoils by d_boat = m1*d / (m1 + m2)
	m1 := rInt(40, 110)
	m2 := rInt(60, 260)
	d := rInt(2, 14)
	recoil := float64(m1*d) / float64(m1+m2)
	ansStr := fmtRound2(recoil)
	q := fmt.Sprintf("A rower of mass $m_1 = %d\\text{ kg}$ stands at the stern of a stationary boat of mass $m_2 = %d\\text{ kg}$ on frictionless still water, then walks $d = %d\\text{ m}$ forward along the deck toward the bow. By how many meters does the boat shift backward relative to the water? Round to 2 decimal places.", m1, m2, d)
	ex := fmt.Sprintf("With zero external horizontal force, the system center of mass stays fixed: $m_1(d - s) - m_2 s = 0 \\implies s = m_1 d/(m_1 + m_2) = (%d)(%d)/(%d + %d) = %s\\text{ m}$.", m1, d, m1, m2, ansStr)
	return mkProblem(cid, kp, "newt_cm_boat_shift", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "d": strconv.Itoa(d)},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "positive backward shift magnitude",
			coordinates: "1D horizontal water frame (x)", modelValidity: "zero horizontal water drag, initially at rest",
			limitingCase: "m2 >> m1 gives s -> 0",
		})
}

// 19. mech.newt.particle_systems
func newtSysCMAccel(cid string, kp int) generator.Problem {
	// Two particles m1, m2 connected by an internal spring (spring force F_int given as distractor/physics test!) with external forces F1, F2 -> A_cm = (F1 + F2)/(m1 + m2)
	m1 := rInt(2, 22)
	m2 := rInt(2, 22)
	f1 := rInt(-25, 45)
	f2 := rInt(-25, 45)
	if f1+f2 == 0 {
		f1 += 7
	}
	fInt := rInt(5, 40) // internal spring tension cancels!
	acm := float64(f1+f2) / float64(m1+m2)
	ansStr := fmtRound2(acm)
	q := fmt.Sprintf("Two carts of masses $m_1 = %d\\text{ kg}$ and $m_2 = %d\\text{ kg}$ are joined by a stretched internal spring exerting $%d\\text{ N}$ on each cart. External horizontal forces $F_{1x} = %d\\text{ N}$ and $F_{2x} = %d\\text{ N}$ act on the two carts respectively. Find the center-of-mass acceleration $A_{\\text{cm},x}$ in $\\text{m/s}^2$. Round to 2 decimal places.", m1, m2, fInt, f1, f2)
	ex := fmt.Sprintf("Internal spring forces cancel in pairs by Newton's third law, leaving $A_{\\text{cm},x} = (F_{1x} + F_{2x})/(m_1 + m_2) = (%d + (%d))/(%d + %d) = %s\\text{ m/s}^2$.", f1, f2, m1, m2, ansStr)
	return mkProblem(cid, kp, "newt_sys_acm", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "f_int": strconv.Itoa(fInt), "f1": strconv.Itoa(f1), "f2": strconv.Itoa(f2)},
		physicsMeta{
			unit: "m/s^2", dimension: "L*T^-2", signConvention: "+x rightward",
			coordinates: "1D inertial Cartesian (x)", modelValidity: "Newton's third law for internal forces, constant masses",
			limitingCase: "F1 + F2 = 0 gives A_cm = 0 regardless of internal spring force",
		})
}

func newtSysFragmentLand(cid string, kp int) generator.Problem {
	// Shell breaks at apex into m1 (lands at x1) and m2 (lands at x2) given intact CM range R: x2 = ((m1+m2)*R - m1*x1)/m2
	m1 := rInt(2, 16)
	m2 := rInt(2, 16)
	R := rInt(60, 260)
	x1 := rInt(15, R-10)
	x2 := float64((m1+m2)*R-m1*x1) / float64(m2)
	ansStr := fmtRound2(x2)
	q := fmt.Sprintf("A test shell flying over level ground would land intact at horizontal range $R = %d\\text{ m}$. At its apex, an internal charge splits it horizontally into two pieces of masses $m_1 = %d\\text{ kg}$ and $m_2 = %d\\text{ kg}$ (neglect air drag). If $m_1$ lands at $x_1 = %d\\text{ m}$, at what horizontal coordinate $x_2$ in meters does $m_2$ land? Round to 2 decimal places.", R, m1, m2, x1)
	ex := fmt.Sprintf("Gravity is the sole external force and both pieces share the same fall time, so $m_1 x_1 + m_2 x_2 = (m_1 + m_2)R$. Solving gives $x_2 = ((%d + %d)(%d) - %d(%d))/%d = %s\\text{ m}$.", m1, m2, R, m1, x1, m2, ansStr)
	return mkProblem(cid, kp, "newt_sys_fragment", q, ansStr, ex,
		map[string]string{"R": strconv.Itoa(R), "m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "x1": strconv.Itoa(x1)},
		physicsMeta{
			unit: "m", dimension: "L", signConvention: "+x downrange from launch point",
			coordinates: "2D projectile plane (x, y)", modelValidity: "horizontal breakup at apex (equal fall times), zero drag",
			limitingCase: "x1 = R forces x2 = R",
		})
}

func newtSysKoenigKE(cid string, kp int) generator.Problem {
	// Relative kinetic energy K_rel = 1/2 * (m1*m2/(m1+m2)) * (v1 - v2)^2
	m1 := rInt(2, 20)
	m2 := rInt(2, 20)
	v1 := rInt(-15, 25)
	v2 := rInt(-15, 25)
	if v1 == v2 {
		v1 += 6
	}
	mu := float64(m1*m2) / float64(m1+m2)
	vrel := float64(v1 - v2)
	krel := 0.5 * mu * vrel * vrel
	ansStr := fmtRound2(krel)
	q := fmt.Sprintf("Two gliders of masses $m_1 = %d\\text{ kg}$ and $m_2 = %d\\text{ kg}$ move along a straight air track with velocities $v_1 = %d\\text{ m/s}$ and $v_2 = %d\\text{ m/s}$. Find the internal relative kinetic energy $K_{\\text{rel}}$ (measured in the center-of-mass frame) in joules. Round to 2 decimal places.", m1, m2, v1, v2)
	ex := fmt.Sprintf("By Koenig's theorem, $K_{\\text{rel}} = \\frac{1}{2}\\mu(v_1 - v_2)^2$ where $\\mu = m_1 m_2/(m_1 + m_2) = %.4f\\text{ kg}$. Thus $K_{\\text{rel}} = \\frac{1}{2}(%.4f)(%d - (%d))^2 = %s\\text{ J}$.", mu, mu, v1, v2, ansStr)
	return mkProblem(cid, kp, "newt_sys_krel", q, ansStr, ex,
		map[string]string{"m1": strconv.Itoa(m1), "m2": strconv.Itoa(m2), "v1": strconv.Itoa(v1), "v2": strconv.Itoa(v2)},
		physicsMeta{
			unit: "J", dimension: "M*L^2*T^-2", signConvention: "nonnegative kinetic energy",
			coordinates: "1D inertial lab and CM frames", modelValidity: "two-body Newtonian system, v << c",
			limitingCase: "v1 = v2 gives K_rel = 0 (rigid co-moving pair)",
		})
}

// 20. mech.newt.equilibrium_statics
func newtStatBeamSupport(cid string, kp int) generator.Problem {
	// Uniform beam of length L, mass mb supported at x=0 (A) and x=L (B) with load mh at x=d -> N_B = (mb*L/2 + mh*d)*g / L
	L := rInt(4, 16)
	mb := rInt(10, 60)
	mh := rInt(15, 90)
	d := rInt(1, L-1)
	g := 10.0
	nb := (float64(mb)*float64(L)/2.0 + float64(mh*d)) * g / float64(L)
	ansStr := fmtRound2(nb)
	q := fmt.Sprintf("A uniform horizontal beam of length $L = %d\\text{ m}$ and mass $m_b = %d\\text{ kg}$ rests on supports A at $x = 0$ and B at $x = %d\\text{ m}$. A load of mass $m_L = %d\\text{ kg}$ sits at $x = %d\\text{ m}$ ($g = 10\\text{ m/s}^2$). Find the upward normal force $N_B$ at support B in newtons. Round to 2 decimal places.", L, mb, L, mh, d)
	ex := fmt.Sprintf("Taking torques about support A ($x = 0$): $N_B(%d) = m_b g(%d/2) + m_L g(%d)$, giving $N_B = %s\\text{ N}$.", L, L, d, ansStr)
	return mkProblem(cid, kp, "newt_stat_beam_nb", q, ansStr, ex,
		map[string]string{"L": strconv.Itoa(L), "mb": strconv.Itoa(mb), "ml": strconv.Itoa(mh), "d": strconv.Itoa(d), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "+y upward, counterclockwise torque positive",
			coordinates: "1D beam span x in [0, L]", modelValidity: "rigid uniform beam in static equilibrium",
			limitingCase: "d = L/2 gives symmetric N_B = (mb + mL)*g/2",
		})
}

func newtStatOverhangTip(cid string, kp int) generator.Problem {
	// Uniform plank of length L, mass mb sits on two supports at x=0 and x=s (with L/2 < s < L); max overhang mass mMax at x=L before tipping about x=s:
	// Torque about s: mb*g*(s - L/2) = mMax*g*(L - s) => mMax = mb*(s - L/2)/(L - s)
	halfL := rInt(3, 12)
	L := 2 * halfL
	s := rInt(halfL+1, L-1)
	mb := rInt(12, 80)
	mMax := float64(mb*(s-halfL)) / float64(L-s)
	ansStr := fmtRound2(mMax)
	q := fmt.Sprintf("A uniform plank of length $L = %d\\text{ m}$ and mass $m_b = %d\\text{ kg}$ rests on a rear support at $x = 0$ and a front fulcrum at $x = %d\\text{ m}$, overhanging to $x = %d\\text{ m}$. What maximum mass $m_{\\max}$ in kilograms can be placed at the overhanging tip $x = %d\\text{ m}$ before the plank lifts off the rear support? Round to 2 decimal places.", L, mb, s, L, L)
	ex := fmt.Sprintf("At the tipping threshold $N_0 = 0$. Balancing torques about the fulcrum $x = %d\\text{ m}$ gives $m_b(%d - %d) = m_{\\max}(%d - %d)$, so $m_{\\max} = %s\\text{ kg}$.", s, s, halfL, L, s, ansStr)
	return mkProblem(cid, kp, "newt_stat_overhang", q, ansStr, ex,
		map[string]string{"L": strconv.Itoa(L), "mb": strconv.Itoa(mb), "s": strconv.Itoa(s)},
		physicsMeta{
			unit: "kg", dimension: "M", signConvention: "clockwise tipping torque balanced by beam weight",
			coordinates: "1D plank span x in [0, L]", modelValidity: "rigid uniform plank, tipping onset N_0 = 0",
			limitingCase: "s -> L/2 gives m_max -> 0; s -> L gives m_max -> infinity",
		})
}

func newtStatLadderFriction(cid string, kp int) generator.Problem {
	// Uniform ladder of mass m leaning at angle deg against frictionless wall on rough floor -> wall normal = floor friction = (1/2)*m*g*cot(deg)
	m := rInt(8, 65)
	deg := rInt(30, 75)
	g := 10.0
	rad := float64(deg) * math.Pi / 180.0
	fs := 0.5 * float64(m) * g / math.Tan(rad)
	ansStr := fmtRound2(fs)
	q := fmt.Sprintf("A uniform ladder of mass $m = %d\\text{ kg}$ leans at $\\theta = %d^\\circ$ above a rough horizontal floor against a frictionless vertical wall ($g = 10\\text{ m/s}^2$). Find the horizontal static friction force $f_s$ in newtons exerted by the floor to hold the ladder in static equilibrium. Round to 2 decimal places.", m, deg)
	ex := fmt.Sprintf("Torque balance about the ladder base gives $N_w L\\sin\\theta = mg(L/2)\\cos\\theta$, and horizontal force balance gives $f_s = N_w = \\frac{1}{2} mg\\cot(%d^\\circ) = %s\\text{ N}$.", deg, ansStr)
	return mkProblem(cid, kp, "newt_stat_ladder", q, ansStr, ex,
		map[string]string{"m": strconv.Itoa(m), "deg": strconv.Itoa(deg), "g": "10"},
		physicsMeta{
			unit: "N", dimension: "M*L*T^-2", signConvention: "horizontal force toward wall",
			coordinates: "2D vertical wall-floor plane (x, y)", modelValidity: "uniform rigid ladder, frictionless wall, static equilibrium",
			limitingCase: "theta -> 90 deg gives f_s -> 0",
		})
}
