package classicalmechanics

import (
	"encoding/json"
	"fmt"
	"math"
	"math/rand"
	"os"
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/grader"
	"github.com/chuma-beep/mathua/internal/latex"
	"github.com/chuma-beep/mathua/internal/quality"
)

var waveIDs = []string{
	"mech.kin.position_velocity",
	"mech.kin.acceleration_1d",
	"mech.kin.projectile_motion",
	"mech.kin.circular_motion",
	"mech.kin.polar_velocity",
	"mech.kin.polar_acceleration",
	"mech.kin.relative_velocity",
	"mech.kin.intrinsic_coords",
	"mech.kin.dimensional_analysis",
	"mech.kin.kinematic_constraints",
	"mech.newt.first_law",
	"mech.newt.second_law",
	"mech.newt.third_law",
	"mech.newt.free_body",
	"mech.newt.static_kinetic_friction",
	"mech.newt.fluid_drag",
	"mech.newt.constrained_pulleys",
	"mech.newt.center_of_mass",
	"mech.newt.particle_systems",
	"mech.newt.equilibrium_statics",
	"mech.cons.work_energy",
	"mech.cons.power_efficiency",
	"mech.cons.conservative_forces",
	"mech.cons.energy_conservation",
	"mech.cons.stability_equilibria",
	"mech.cons.linear_momentum",
	"mech.cons.elastic_collisions",
	"mech.cons.inelastic_collisions",
	"mech.cons.cm_frame_collisions",
	"mech.cons.rocket_equation",
	"mech.rot.torque_angmom",
	"mech.rot.moment_of_inertia",
	"mech.rot.rolling_motion",
	"mech.rot.inertia_tensor",
	"mech.rot.euler_equations",
	"mech.rot.noninertial_frames",
	"mech.rot.coriolis_effects",
	"mech.rot.newton_gravitation",
	"mech.rot.central_force",
	"mech.rot.kepler_orbits",
	"mech.osc.simple_harmonic",
	"mech.osc.damped_oscillator",
	"mech.osc.driven_resonance",
	"mech.osc.coupled_normal_modes",
	"mech.osc.generalized_coords",
	"mech.osc.lagrangian_mechanics",
	"mech.osc.symmetries_cyclic",
	"mech.osc.hamiltonian_phase_space",
	"mech.osc.lorentz_kinematics",
	"mech.osc.four_momentum",
}

func testFactF(t *testing.T, facts map[string]string, key string) float64 {
	t.Helper()
	raw, ok := facts[key]
	if !ok {
		t.Fatalf("missing fact %q in %v", key, facts)
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil {
		t.Fatalf("bad numeric fact %s=%q: %v", key, raw, err)
	}
	return v
}

func testFactI(t *testing.T, facts map[string]string, key string) int {
	t.Helper()
	raw, ok := facts[key]
	if !ok {
		t.Fatalf("missing fact %q in %v", key, facts)
	}
	v, err := strconv.Atoi(raw)
	if err != nil {
		t.Fatalf("bad int fact %s=%q: %v", key, raw, err)
	}
	return v
}

func refRound2(v float64) string {
	r := math.Round(v*100) / 100
	if math.Abs(r) < 1e-12 {
		r = 0
	}
	return fmt.Sprintf("%.2f", r)
}

func refClean(v float64) string {
	if math.Abs(v) < 1e-12 {
		return "0"
	}
	if math.Abs(v-math.Round(v)) < 1e-9 {
		return strconv.FormatInt(int64(math.Round(v)), 10)
	}
	s := strconv.FormatFloat(v, 'f', 4, 64)
	s = strings.TrimRight(s, "0")
	s = strings.TrimRight(s, ".")
	if s == "-0" {
		return "0"
	}
	return s
}

func degToRad(d float64) float64 {
	return d * math.Pi / 180.0
}

// independentRecompute independently computes the expected answer string from Facts
// without calling any generator formula helpers.
func independentRecompute(t *testing.T, facts map[string]string) string {
	t.Helper()
	f := func(k string) float64 { return testFactF(t, facts, k) }
	i := func(k string) int { return testFactI(t, facts, k) }

	switch facts["kind"] {
	// 1. mech.kin.position_velocity
	case "kin_pos_disp":
		a, b, c, t1, t2 := i("a"), i("b"), i("c"), i("t1"), i("t2")
		return strconv.Itoa((a*t2*t2 + b*t2 + c) - (a*t1*t1 + b*t1 + c))
	case "kin_pos_inst_vel":
		a, b, c, tm := i("a"), i("b"), i("c"), i("t")
		return strconv.Itoa(3*a*tm*tm + 2*b*tm + c)
	case "kin_pos_int_vel":
		x0, c2, c1, c0, tm := f("x0"), f("c2"), f("c1"), f("c0"), f("t")
		return refClean(x0 + (c2/3.0)*tm*tm*tm + (c1/2.0)*tm*tm + c0*tm)

	// 2. mech.kin.acceleration_1d
	case "kin_acc_inst":
		return strconv.Itoa(6*i("a")*i("t") + 2*i("b"))
	case "kin_acc_const_disp":
		return refClean(f("v0")*f("t") + 0.5*f("a")*f("t")*f("t"))
	case "kin_acc_timeless":
		return refClean((f("v")*f("v") - f("v0")*f("v0")) / (2.0 * f("a")))

	// 3. mech.kin.projectile_motion
	case "kin_proj_height_t":
		return refClean(f("y0") + f("v0y")*f("t") - 0.5*f("g")*f("t")*f("t"))
	case "kin_proj_range":
		return refClean(2.0 * f("v0x") * f("v0y") / f("g"))
	case "kin_proj_traj_y":
		tm := f("x") / f("v0x")
		return refClean(f("v0y")*tm - 0.5*f("g")*tm*tm)

	// 4. mech.kin.circular_motion
	case "kin_circ_angle":
		return refClean(f("omega0")*f("t") + 0.5*f("alpha")*f("t")*f("t"))
	case "kin_circ_ac_omega":
		return strconv.Itoa(i("omega") * i("omega") * i("R"))
	case "kin_circ_ac_v":
		return refClean(f("v") * f("v") / f("R"))
	case "kin_circ_total_a":
		R, w, al := f("R"), f("omega"), f("alpha")
		return refRound2(math.Hypot(R*al, R*w*w))

	// 5. mech.kin.polar_velocity
	case "kin_pol_vtheta":
		r := i("r0") + i("vr")*i("t")
		w := i("w0") + i("al")*i("t")
		return strconv.Itoa(r * w)
	case "kin_pol_speed":
		r, rdot, w, zdot := f("r"), f("rdot"), f("w"), f("zdot")
		return refRound2(math.Sqrt(rdot*rdot + (r*w)*(r*w) + zdot*zdot))
	case "kin_pol_vx":
		rad := degToRad(f("deg"))
		return refRound2(f("rdot")*math.Cos(rad) - f("r")*f("w")*math.Sin(rad))

	// 6. mech.kin.polar_acceleration
	case "kin_pol_ar":
		return strconv.Itoa(i("rddot") - i("r")*i("w")*i("w"))
	case "kin_pol_atheta":
		return strconv.Itoa(i("r")*i("alpha") + 2*i("rdot")*i("w"))
	case "kin_pol_amag":
		ar := f("rddot") - f("r")*f("w")*f("w")
		at := f("r")*f("al") + 2*f("rdot")*f("w")
		az := f("zddot")
		return refRound2(math.Sqrt(ar*ar + at*at + az*az))

	// 7. mech.kin.relative_velocity
	case "kin_rel_galilean_x":
		return strconv.Itoa(i("x0") + (i("v")-i("V"))*i("t"))
	case "kin_rel_river":
		return refRound2(f("W") / math.Sqrt(f("vb")*f("vb")-f("u")*f("u")))
	case "kin_rel_acc":
		return strconv.Itoa(i("a") - i("A"))

	// 8. mech.kin.intrinsic_coords
	case "kin_intr_at":
		vx, vy, ax, ay := f("vx"), f("vy"), f("ax"), f("ay")
		return refRound2((ax*vx + ay*vy) / math.Hypot(vx, vy))
	case "kin_intr_rho":
		vx, vy, ax, ay := f("vx"), f("vy"), f("ax"), f("ay")
		v2 := vx*vx + vy*vy
		return refRound2(math.Pow(v2, 1.5) / math.Abs(vx*ay-vy*ax))
	case "kin_intr_hill_an":
		return refRound2(2.0 * f("c") * f("v") * f("v"))

	// 9. mech.kin.dimensional_analysis
	case "kin_dim_exp_q":
		p := -i("dim_t") / 2
		return strconv.Itoa(i("dim_l") - p)
	case "kin_dim_drag_scale":
		return strconv.Itoa(i("f1") * i("s_rho") * i("s_a") * i("s_v") * i("s_v"))
	case "kin_dim_reynolds":
		return refClean(f("rho") * f("v") * f("L") / f("eta"))

	// 10. mech.kin.kinematic_constraints
	case "kin_const_dof":
		return strconv.Itoa(i("d")*i("N") - i("m"))
	case "kin_const_pulley_acc":
		return strconv.Itoa(-(i("c1")*i("a1") + i("c2")*i("a2")) / i("c3"))
	case "kin_const_ladder_vy":
		return refRound2(-f("x") * f("vx") / f("y"))

	// 11. mech.newt.first_law
	case "newt_first_drift":
		return strconv.Itoa(i("x0") + i("vx")*i("t"))
	case "newt_first_equilibrant":
		return refRound2(math.Hypot(-(f("fx1") + f("fx2")), -(f("fy1") + f("fy2"))))
	case "newt_first_cruise":
		return refRound2(math.Hypot(f("fd"), f("m")*f("g")))

	// 12. mech.newt.second_law
	case "newt_second_vec_acc":
		return refRound2(math.Hypot(f("fx1")+f("fx2"), f("fy1")+f("fy2")) / f("m"))
	case "newt_second_time_v":
		return refRound2(f("v0") + (0.5*f("c")*f("t")*f("t")+f("f0")*f("t"))/f("m"))
	case "newt_second_elevator":
		return strconv.Itoa(i("m") * (i("g") + i("ay")))

	// 13. mech.newt.third_law
	case "newt_third_contact":
		return refClean(f("m3") * f("F") / (f("m1") + f("m2") + f("m3")))
	case "newt_third_recoil":
		return refRound2(f("m1") * f("a1") / f("m2"))
	case "newt_third_stacked":
		return strconv.Itoa((i("m1") + i("m2")) * (i("g") + i("ay")))

	// 14. mech.newt.free_body
	case "newt_fbd_incline":
		return refRound2((f("T") - f("m")*f("g")*math.Sin(degToRad(f("deg")))) / f("m"))
	case "newt_fbd_angled_n":
		return refRound2(f("m")*f("g") - f("F")*math.Sin(degToRad(f("deg"))))
	case "newt_fbd_two_cable":
		return refRound2(f("m") * f("g") / (2.0 * math.Sin(degToRad(f("deg")))))

	// 15. mech.newt.static_kinetic_friction
	case "newt_fric_static_max":
		return refRound2(f("mu_s") * f("m") * f("g") * math.Cos(degToRad(f("deg"))))
	case "newt_fric_incline_a":
		rad := degToRad(f("deg"))
		return refRound2(f("g") * (math.Sin(rad) - f("mu_k")*math.Cos(rad)))
	case "newt_fric_brake_d":
		return refRound2(f("v0") * f("v0") / (2.0 * f("mu_k") * f("g")))

	// 16. mech.newt.fluid_drag
	case "newt_drag_linear_v":
		m, b, tm, g := f("m"), f("b"), f("t"), f("g")
		return refRound2((m * g / b) * (1.0 - math.Exp(-b*tm/m)))
	case "newt_drag_quad_vt":
		return refRound2(math.Sqrt(f("m") * f("g") / f("c")))
	case "newt_drag_inst_a":
		// Compute net force in hundredths before dividing by mass.
		m, v := i("m"), i("v")
		force := 100*i("g")*m - int(math.Round(100*f("c")))*v*v
		return fmt.Sprintf("%.2f", math.Round(float64(force)/float64(m))/100)

	// 17. mech.newt.constrained_pulleys
	case "newt_atwood_tension":
		return refRound2(2.0 * f("m1") * f("m2") * f("g") / (f("m1") + f("m2")))
	case "newt_atwood_modified":
		return refRound2((f("m2") - f("mu_k")*f("m1")) * f("g") / (f("m1") + f("m2")))
	case "newt_atwood_movable":
		return refRound2((f("m2") - 2.0*f("m1")) * f("g") / (f("m2") + 4.0*f("m1")))

	// 18. mech.newt.center_of_mass
	case "newt_cm_discrete":
		return refRound2((f("m1")*f("x1") + f("m2")*f("x2") + f("m3")*f("x3")) / (f("m1") + f("m2") + f("m3")))
	case "newt_cm_rod":
		L, a, b := f("L"), f("a"), f("b")
		return refRound2((0.5*a*L*L + (b/3.0)*L*L*L) / (a*L + 0.5*b*L*L))
	case "newt_cm_boat_shift":
		return refRound2(f("m1") * f("d") / (f("m1") + f("m2")))

	// 19. mech.newt.particle_systems
	case "newt_sys_acm":
		return refRound2((f("f1") + f("f2")) / (f("m1") + f("m2")))
	case "newt_sys_fragment":
		return refRound2(((f("m1")+f("m2"))*f("R") - f("m1")*f("x1")) / f("m2"))
	case "newt_sys_krel":
		mu := f("m1") * f("m2") / (f("m1") + f("m2"))
		dv := f("v1") - f("v2")
		return refRound2(0.5 * mu * dv * dv)

	// 20. mech.newt.equilibrium_statics
	case "newt_stat_beam_nb":
		return refRound2((0.5*f("mb")*f("L") + f("ml")*f("d")) * f("g") / f("L"))
	case "newt_stat_overhang":
		return refRound2(f("mb") * (f("s") - 0.5*f("L")) / (f("L") - f("s")))
	case "newt_stat_ladder":
		return refRound2(0.5 * f("m") * f("g") / math.Tan(degToRad(f("deg"))))

	// 21. mech.cons.work_energy
	case "cons_work_const":
		return refRound2(f("F") * f("d") * math.Cos(degToRad(f("deg"))))
	case "cons_work_spring":
		return refClean(-0.5 * f("k") * (f("x2")*f("x2") - f("x1")*f("x1")))
	case "cons_work_speed":
		return refRound2(math.Sqrt(f("v1")*f("v1") + 2.0*(f("F")-f("fk"))*f("d")/f("m")))

	// 22. mech.cons.power_efficiency
	case "cons_power_avg":
		return refRound2(0.5 * f("m") * (f("v2")*f("v2") - f("v1")*f("v1")) / f("dt"))
	case "cons_power_climb":
		return refRound2((f("m")*f("g")*math.Sin(degToRad(f("deg"))) + f("fd")) * f("v"))
	case "cons_power_eff":
		return refRound2(f("m") * f("g") * f("v") / f("eta"))

	// 23. mech.cons.conservative_forces
	case "cons_force_work_u":
		a, b, c := i("a"), i("b"), i("c")
		x1, y1, x2, y2 := i("x1"), i("y1"), i("x2"), i("y2")
		return strconv.Itoa((a*x1*x1 + b*x1*y1 + c*y1*y1) - (a*x2*x2 + b*x2*y2 + c*y2*y2))
	case "cons_force_total_u":
		return refClean(f("m")*f("g")*f("y") + 0.5*f("k")*f("x")*f("x"))
	case "cons_force_grad":
		a, b, c, x0 := i("a"), i("b"), i("c"), i("x0")
		return strconv.Itoa(-(3*a*x0*x0 + 2*b*x0 + c))

	// 24. mech.cons.energy_conservation
	case "cons_energy_spring_max":
		E := 0.5*f("m")*f("v1")*f("v1") + f("m")*f("g")*f("h")
		return refRound2(math.Sqrt(2.0 * E / f("k")))
	case "cons_energy_speed_u":
		u := f("a")*f("x")*f("x") + f("b")*f("x")
		return refRound2(math.Sqrt(2.0 * (f("E") - u) / f("m")))
	case "cons_energy_rough_d":
		return refRound2((f("v1")*f("v1")/(2.0*f("g")) + f("h")) / f("mu_k"))

	// 25. mech.cons.stability_equilibria
	case "cons_stab_barrier":
		r := math.Sqrt(f("c") / (3.0 * f("a")))
		return refClean(4.0 * f("a") * r * r * r)
	case "cons_stab_keff":
		return refRound2(2.0 * math.Sqrt(3.0*f("a")*f("b")))
	case "cons_stab_omega":
		return refRound2(math.Sqrt(4.0 * f("b") / f("m")))

	// 26. mech.cons.linear_momentum
	case "cons_mom_avg_force":
		return refRound2(f("m") * (f("v2") - f("v1")) / f("dt"))
	case "cons_mom_recoil":
		return refRound2(((f("m1")+f("m2"))*f("v0") - f("m1")*f("v1")) / f("m2"))
	case "cons_mom_tri_pulse":
		return refRound2(f("v0") + 0.5*f("f_max")*f("T")/f("m"))

	// 27. mech.cons.elastic_collisions
	case "cons_elast_v2f":
		return refRound2((2.0*f("m1")*f("v1i") + (f("m2")-f("m1"))*f("v2i")) / (f("m1") + f("m2")))
	case "cons_elast_v1f_rest":
		return refRound2((f("m1") - f("m2")) * f("v1i") / (f("m1") + f("m2")))
	case "cons_elast_2d_equal":
		return refRound2(math.Sqrt(f("v1i")*f("v1i") - f("v1f")*f("v1f")))

	// 28. mech.cons.inelastic_collisions
	case "cons_inelast_loss":
		// Subtract the final kinetic energy p²/(2M) from the initial energy.
		m1, m2, u, v := i("m1"), i("m2"), i("v1i"), i("v2i")
		mass, momentum := m1+m2, m1*u+m2*v
		num := (m1*u*u+m2*v*v)*mass - momentum*momentum
		hundredths := (100*num + mass) / (2 * mass)
		return fmt.Sprintf("%d.%02d", hundredths/100, hundredths%100)
	case "cons_inelast_rest_v2f":
		m1, m2, v1i, v2i, e := f("m1"), f("m2"), f("v1i"), f("v2i"), f("e")
		return refRound2((m1*(1.0+e)*v1i + (m2-e*m1)*v2i) / (m1 + m2))
	case "cons_inelast_ballistic":
		vf := f("m") * f("v0") / (f("m") + f("M"))
		return refRound2(vf * vf / (2.0 * f("g")))

	// 29. mech.cons.cm_frame_collisions
	case "cons_cm_v1prime":
		return refRound2(f("m2") * (f("v1") - f("v2")) / (f("m1") + f("m2")))
	case "cons_cm_v1f_scale":
		vcm := (f("m1")*f("v1i") + f("m2")*f("v2i")) / (f("m1") + f("m2"))
		return refRound2(vcm - f("e")*(f("v1i")-vcm))
	case "cons_cm_kcm":
		p := f("m1")*f("v1") + f("m2")*f("v2")
		return refRound2(0.5 * p * p / (f("m1") + f("m2")))

	// 30. mech.cons.rocket_equation
	case "cons_rocket_a0":
		return refRound2(f("u_ex")*f("R")/f("m0") - f("g"))
	case "cons_rocket_dv":
		return refRound2(f("u_ex") * math.Log(f("m0")/f("mf")))
	case "cons_rocket_grav_dv":
		tb := (f("m0") - f("mf")) / f("R")
		return refRound2(f("u_ex")*math.Log(f("m0")/f("mf")) - f("g")*tb)

	// 31. mech.rot.torque_angmom
	case "rot_torque_z":
		return strconv.Itoa(i("x")*i("fy") - i("y")*i("fx"))
	case "rot_angmom_z":
		return strconv.Itoa(i("m") * (i("x")*i("vy") - i("y")*i("vx")))
	case "rot_angmom_pull":
		return refRound2(f("v1") * f("r1") / f("r2"))

	// 32. mech.rot.moment_of_inertia
	case "rot_inertia_discrete":
		return strconv.Itoa(i("m1")*i("r1")*i("r1") + i("m2")*i("r2")*i("r2") + i("m3")*i("r3")*i("r3"))
	case "rot_inertia_steiner":
		return refRound2(0.5*f("M")*f("R")*f("R") + f("M")*f("d")*f("d"))
	case "rot_inertia_perp":
		return refRound2(f("M") * (f("a")*f("a") + f("b")*f("b")) / 12.0)

	// 33. mech.rot.rolling_motion
	case "rot_roll_flywheel":
		return refRound2(f("m") * f("g") / (f("m") + 0.5*f("M")))
	case "rot_roll_speed":
		beta := f("b_num") / f("b_den")
		return refRound2(math.Sqrt(2.0 * f("g") * f("h") / (1.0 + beta)))
	case "rot_roll_friction":
		beta := f("b_num") / f("b_den")
		return refRound2((beta / (1.0 + beta)) * f("M") * f("g") * math.Sin(degToRad(f("deg"))))

	// 34. mech.rot.inertia_tensor
	case "rot_tensor_ixy":
		return strconv.Itoa(-(i("m1")*i("x1")*i("y1") + i("m2")*i("x2")*i("y2")))
	case "rot_tensor_eigmax":
		ixx, iyy, ixy := f("ixx"), f("iyy"), f("ixy")
		return refRound2(0.5 * ((ixx + iyy) + math.Sqrt((ixx-iyy)*(ixx-iyy)+4.0*ixy*ixy)))
	case "rot_tensor_ke":
		return refRound2(0.5 * (f("I1")*f("w1")*f("w1") + f("I2")*f("w2")*f("w2") + f("I3")*f("w3")*f("w3")))

	// 35. mech.rot.euler_equations
	case "rot_euler_precess":
		return refRound2(((f("I3") - f("I1")) / f("I1")) * f("w3"))
	case "rot_euler_w1dot":
		return refRound2(((f("I2") - f("I3")) / f("I1")) * f("w2") * f("w3"))
	case "rot_euler_tau2":
		return strconv.Itoa((i("I1") - i("I3")) * i("w3") * i("w1"))

	// 36. mech.rot.noninertial_frames
	case "rot_noninert_bucket":
		return refRound2(f("Omega") * f("Omega") * f("R") * f("R") / (2.0 * f("g")))
	case "rot_noninert_coriolis":
		return strconv.Itoa(-2 * i("m") * i("Omega") * i("vx"))
	case "rot_noninert_hoop":
		return refRound2(f("R") - f("g")/(f("Omega")*f("Omega")))

	// 37. mech.rot.coriolis_effects
	case "rot_cor_horiz":
		return refRound2(f("Omega") * f("v0") * f("t") * f("t") * math.Sin(degToRad(f("deg"))))
	case "rot_cor_drop_east":
		return refRound2((1.0 / 3.0) * f("Omega") * f("g") * f("t") * f("t") * f("t") * math.Cos(degToRad(f("deg"))))
	case "rot_cor_foucault":
		return refRound2((360.0 / f("t_sid")) * f("t") * math.Sin(degToRad(f("deg"))))

	// 38. mech.rot.newton_gravitation
	case "rot_grav_alt":
		r := f("R") + f("h")
		return refRound2(f("g0") * (f("R") / r) * (f("R") / r))
	case "rot_grav_inside":
		return refRound2(f("g0") * (f("R") - f("d")) / f("R"))
	case "rot_grav_vesc":
		return refRound2(math.Sqrt(2.0 * f("g0") * f("R_km") * 1000.0))

	// 39. mech.rot.central_force
	case "rot_cent_mu":
		return refRound2(f("m1") * f("m2") / (f("m1") + f("m2")))
	case "rot_cent_ueff":
		return refRound2(-f("k")/f("r") + f("L")*f("L")/(2.0*f("mu")*f("r")*f("r")))
	case "rot_cent_epicyclic":
		return refRound2(f("w_theta") * math.Sqrt(f("n")+3.0))

	// 40. mech.rot.kepler_orbits
	case "rot_kep_third":
		return refRound2(f("t1") * math.Pow(f("a2")/f("a1"), 1.5))
	case "rot_kep_visviva":
		return refRound2(math.Sqrt(f("mu_km") * (2.0/f("r_km") - 1.0/f("a_km"))))
	case "rot_kep_apsides":
		return refRound2(f("vp") * f("rp") / f("ra"))

	// 41. mech.osc.simple_harmonic
	case "osc_shm_amp":
		return refRound2(math.Sqrt(f("x0")*f("x0") + f("m")*f("v0")*f("v0")/f("k")))
	case "osc_shm_speed_x":
		return refRound2(math.Sqrt((f("k") / f("m")) * (f("A")*f("A") - f("x")*f("x"))))
	case "osc_shm_phys_pend":
		return refRound2(math.Sqrt(f("m") * f("g") * f("d") / f("I")))

	// 42. mech.osc.damped_oscillator
	case "osc_damp_bc":
		return refRound2(2.0 * math.Sqrt(f("k")*f("m")))
	case "osc_damp_wd":
		gam := f("b") / (2.0 * f("m"))
		return refRound2(math.Sqrt(f("k")/f("m") - gam*gam))
	case "osc_damp_q":
		return refRound2(math.Sqrt(f("k")*f("m")) / f("b"))

	// 43. mech.osc.driven_resonance
	case "osc_driv_amp":
		w := f("w")
		return refRound2(f("F0") / math.Hypot(f("k")-f("m")*w*w, f("b")*w))
	case "osc_driv_wres":
		gam := f("b") / (2.0 * f("m"))
		return refRound2(math.Sqrt(f("k")/f("m") - 2.0*gam*gam))
	case "osc_driv_pmax":
		return refRound2(f("F0") * f("F0") / (2.0 * f("b")))

	// 44. mech.osc.coupled_normal_modes
	case "osc_coup_w2":
		return refRound2(math.Sqrt((f("k") + 2.0*f("kc")) / f("m")))
	case "osc_coup_beat_t":
		w1 := math.Sqrt(f("k") / f("m"))
		w2 := math.Sqrt((f("k") + 2.0*f("kc")) / f("m"))
		return refRound2(math.Pi / (w2 - w1))
	case "osc_coup_diatomic":
		return refRound2(math.Sqrt(f("k") * (1.0/f("m1") + 1.0/f("m2"))))

	// 45. mech.osc.generalized_coords
	case "osc_gen_cart_ke":
		M, m, L, xd, td := f("M"), f("m"), f("L"), f("xdot"), f("tdot")
		return refRound2(0.5*(M+m)*xd*xd + m*L*xd*td*math.Cos(degToRad(f("deg"))) + 0.5*m*L*L*td*td)
	case "osc_gen_qtheta":
		rad := degToRad(f("deg"))
		return refRound2(f("r") * (-f("fx")*math.Sin(rad) + f("fy")*math.Cos(rad)))
	case "osc_gen_vwork":
		return refRound2(f("m1") * math.Sin(degToRad(f("deg1"))) / math.Sin(degToRad(f("deg2"))))

	// 46. mech.osc.lagrangian_mechanics
	case "osc_lag_eval":
		return refRound2(0.5*f("m")*(f("rdot")*f("rdot")+f("r")*f("r")*f("w")*f("w")) - 0.5*f("k")*f("r")*f("r"))
	case "osc_lag_rddot":
		return refRound2(f("r") * (f("w")*f("w") - f("k")/f("m")))
	case "osc_lag_wedge":
		rad := degToRad(f("deg"))
		s, c := math.Sin(rad), math.Cos(rad)
		return refRound2((f("m") * f("g") * s * c) / (f("M") + f("m")*s*s))

	// 47. mech.osc.symmetries_cyclic
	case "osc_sym_cyclic_w":
		return refRound2(f("w1") * (f("r1") / f("r2")) * (f("r1") / f("r2")))
	case "osc_sym_jacobi":
		return refRound2(f("Omega") * math.Sqrt(f("r2")*f("r2")-f("r1")*f("r1")))
	case "osc_sym_noether":
		return refRound2(f("phi0") + (f("alpha")/(f("R")*f("R")))*(f("z0")-f("z1")))

	// 48. mech.osc.hamiltonian_phase_space
	case "osc_ham_eval":
		m, r, pr, pt, k := f("m"), f("r"), f("pr"), f("pt"), f("k")
		return refRound2(pr*pr/(2.0*m) + pt*pt/(2.0*m*r*r) + 0.5*k*r*r)
	case "osc_ham_area":
		w := math.Sqrt(f("k") / f("m"))
		return refRound2(2.0 * math.Pi * f("E") / w)
	case "osc_ham_poisson":
		return strconv.Itoa(4*i("a")*i("c")*i("q")*i("p") - i("b")*i("d"))

	// 49. mech.osc.lorentz_kinematics
	case "osc_lor_dilation":
		gam := 1.0 / math.Sqrt(1.0-f("beta")*f("beta"))
		return refRound2(gam * f("tau"))
	case "osc_lor_boost_x":
		gam := 1.0 / math.Sqrt(1.0-f("beta")*f("beta"))
		return refRound2(gam * (f("x") - f("beta")*f("ct")))
	case "osc_lor_veladd":
		return refRound2((f("up") + f("v")) / (1.0 + f("up")*f("v")))

	// 50. mech.osc.four_momentum
	case "osc_four_ke":
		gam := 1.0 / math.Sqrt(1.0-f("beta")*f("beta"))
		return refRound2((gam - 1.0) * f("e0"))
	case "osc_four_invmass":
		eTot := f("e1") + f("e2")
		pTot := f("p1") + f("p2")
		return refRound2(math.Sqrt(eTot*eTot - pTot*pTot))
	case "osc_four_decay":
		M, m1, m2 := f("M"), f("m1"), f("m2")
		return refRound2((M*M + m1*m1 - m2*m2) / (2.0 * M))
	}

	t.Fatalf("unknown kind %q in independentRecompute", facts["kind"])
	return ""
}

var metaKeys = map[string]bool{
	"concept":         true,
	"kp":              true,
	"kind":            true,
	"answer":          true,
	"unit":            true,
	"dimension":       true,
	"sign_convention": true,
	"coordinates":     true,
	"model_validity":  true,
	"limiting_case":   true,
}

func TestDragAccelerationRounding(t *testing.T) {
	for rep := 0; rep < 100; rep++ {
		for _, tc := range []struct {
			m, ci, v int
			want     string
		}{{4, 18, 17, "-3.01"}, {4, 2, 3, "9.96"}, {20, 1, 3, "10.00"}} {
			p := dragAccelerationProblem("mech.newt.fluid_drag", 3, tc.m, tc.ci, tc.v)
			gotRef := independentRecompute(t, p.Facts)
			if p.Answer != tc.want || gotRef != tc.want {
				t.Fatalf("rep %d: answer %s, reference %s, want %s", rep, p.Answer, gotRef, tc.want)
			}
		}
	}
}

func TestStickingLossRoundsHalfCentUp(t *testing.T) {
	// 51 * 23² / 40 = 674.475 J exactly.
	for rep := 0; rep < 100; rep++ {
		p := stickingLossProblem("mech.cons.inelastic_collisions", 1, 17, 3, 17, -6)
		gotRef := independentRecompute(t, p.Facts)
		if p.Answer != "674.48" || gotRef != "674.48" || !strings.Contains(p.Explanation, "674.48") {
			t.Fatalf("rep %d: expected 674.48 J, got answer %s, reference %s and explanation %s", rep, p.Answer, gotRef, p.Explanation)
		}
	}
}

func TestWaveAnswersRecomputeFromFacts(t *testing.T) {
	reg := generator.NewRegistry()
	Register(reg)
	seenKinds := map[string]bool{}

	for _, id := range waveIDs {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 30; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d draw%d: %v", id, kp, draw, err)
				}
				if p.KPOrdinal != kp {
					t.Fatalf("%s reported kp%d for kp%d", id, p.KPOrdinal, kp)
				}
				if strings.TrimSpace(p.Question) == "" || strings.TrimSpace(p.Answer) == "" || strings.TrimSpace(p.Explanation) == "" {
					t.Fatalf("%s kp%d: empty question, answer or explanation", id, kp)
				}
				if p.Facts["answer"] != p.Answer {
					t.Fatalf("%s kp%d: Facts[answer]=%q != p.Answer=%q", id, kp, p.Facts["answer"], p.Answer)
				}
				if p.Facts["concept"] != id || p.Facts["kp"] != strconv.Itoa(kp) {
					t.Fatalf("%s kp%d: bad concept/kp metadata: %v", id, kp, p.Facts)
				}
				seenKinds[p.Facts["kind"]] = true

				want := independentRecompute(t, p.Facts)
				if p.Answer != want {
					t.Fatalf("%s kp%d (%s): answer %q != recomputed %q (facts %v, q=%q)", id, kp, p.Facts["kind"], p.Answer, want, p.Facts, p.Question)
				}

				// Verify every numeric input fact appears in the question text.
				for k, v := range p.Facts {
					if metaKeys[k] {
						continue
					}
					if !strings.Contains(p.Question, v) {
						t.Fatalf("%s kp%d (%s): numeric input %s=%q missing from question %q", id, kp, p.Facts["kind"], k, v, p.Question)
					}
				}
			}
		}
	}
	if len(seenKinds) < 150 {
		t.Fatalf("expected at least 150 distinct physics kinds, got %d", len(seenKinds))
	}
	t.Logf("verified %d distinct physics kinds across %d concepts x 3 KPs x 30 draws", len(seenKinds), len(waveIDs))
}

func TestPhysicsInvariants(t *testing.T) {
	reg := generator.NewRegistry()
	Register(reg)
	router := grader.NewRouter()

	requiredMeta := []string{"unit", "dimension", "sign_convention", "coordinates", "model_validity", "limiting_case"}
	positiveKeys := []string{"m", "m1", "m2", "m3", "M", "m0", "mf", "mb", "ml", "mu", "R", "R_km", "L", "r", "r1", "r2", "r0", "rp", "ra", "a1", "a2", "a_km", "r_km", "dt", "T", "t_sid", "tau", "k", "kc", "b", "c", "eta", "g", "g0", "u_ex"}

	for _, id := range waveIDs {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 15; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d: %v", id, kp, err)
				}
				for _, mk := range requiredMeta {
					if strings.TrimSpace(p.Facts[mk]) == "" {
						t.Fatalf("%s kp%d: missing physics metadata %q", id, kp, mk)
					}
				}
				ansVal, err := strconv.ParseFloat(p.Answer, 64)
				if err != nil || math.IsNaN(ansVal) || math.IsInf(ansVal, 0) {
					t.Fatalf("%s kp%d: non-finite or unparseable answer %q", id, kp, p.Answer)
				}
				// Positive physical quantities check
				for _, pk := range positiveKeys {
					if raw, ok := p.Facts[pk]; ok {
						// Skip polynomial coefficient "c" in kinematics/conservative_forces where c can be negative
						if pk == "c" && (strings.HasPrefix(id, "mech.kin.") || strings.HasPrefix(id, "mech.cons.") || id == "mech.osc.hamiltonian_phase_space") {
							continue
						}
						if pk == "b" && (strings.HasPrefix(id, "mech.kin.") || strings.HasPrefix(id, "mech.cons.") || id == "mech.osc.hamiltonian_phase_space") {
							continue
						}
						if pk == "k" && strings.HasPrefix(id, "mech.kin.") {
							continue
						}
						if pk == "m" && id == "mech.kin.kinematic_constraints" {
							continue
						}
						val, err := strconv.ParseFloat(raw, 64)
						if err != nil || val <= 0 {
							t.Fatalf("%s kp%d (%s): expected positive %s, got %q", id, kp, p.Facts["kind"], pk, raw)
						}
					}
				}
				// Relativistic speed bounds: v < c
				for _, rk := range []string{"beta", "up"} {
					if raw, ok := p.Facts[rk]; ok {
						val, err := strconv.ParseFloat(raw, 64)
						if err != nil || val <= 0 || val >= 1.0 {
							t.Fatalf("%s kp%d: relativistic speed %s=%q violates 0 < beta < 1", id, kp, rk, raw)
						}
					}
				}
				if p.Facts["kind"] == "osc_lor_veladd" && (ansVal <= 0 || ansVal >= 1.0) {
					t.Fatalf("%s kp%d: relativistic sum u/c = %v violates 0 < u/c < 1", id, kp, ansVal)
				}
				if p.Facts["kind"] == "cons_rocket_dv" || p.Facts["kind"] == "cons_rocket_grav_dv" {
					if testFactF(t, p.Facts, "m0") <= testFactF(t, p.Facts, "mf") {
						t.Fatalf("%s kp%d: rocket m0 <= mf", id, kp)
					}
				}
				if raw, ok := p.Facts["e"]; ok {
					eVal, _ := strconv.ParseFloat(raw, 64)
					if eVal < 0 || eVal > 1 {
						t.Fatalf("%s kp%d: restitution e=%v outside [0, 1]", id, kp, eVal)
					}
				}
				if raw, ok := p.Facts["eta"]; ok && id == "mech.cons.power_efficiency" {
					etaVal, _ := strconv.ParseFloat(raw, 64)
					if etaVal <= 0 || etaVal > 1 {
						t.Fatalf("%s kp%d: efficiency eta=%v outside (0, 1]", id, kp, etaVal)
					}
				}

				// Grader compatibility: accepts self, rejects clearly wrong answer.
				selfRes := router.Grade(grader.GradingNumeric, p.Answer, p.Answer)
				if !selfRes.Correct {
					t.Fatalf("%s kp%d: numeric grader rejected own answer %q (%s)", id, kp, p.Answer, selfRes.Feedback)
				}
				wrong := fmt.Sprintf("%.2f", ansVal+13.75)
				wrongRes := router.Grade(grader.GradingNumeric, p.Answer, wrong)
				if wrongRes.Correct {
					t.Fatalf("%s kp%d: numeric grader accepted wrong answer %q for key %q", id, kp, wrong, p.Answer)
				}
			}
		}
	}
}

func TestQualityGateAndVarietyFloors(t *testing.T) {
	t.Setenv("GODEBUG", "randseednop=0")
	reg := generator.NewRegistry()
	Register(reg)

	router := grader.NewRouter()
	eval := quality.NewEvaluator(quality.Options{
		Grade: func(gradingType, expected, userAnswer string) grader.Result {
			return router.Grade(grader.GradingType(gradingType), expected, userAnswer)
		},
	})

	overescapedRe := regexp.MustCompile(`\\\$[0-9][0-9.,]*\\\$`)
	oxfordRe := regexp.MustCompile(`,[ \t]+(?:and|or)[ \t]+`)
	doubleBSRe := regexp.MustCompile(`\\\\[A-Za-z]{2,}`)

	// 1. Quality gate (zero rejects, zero warnings) + LaTeX & prose hygiene
	for _, c := range domainConcepts {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 6; draw++ {
				p, err := reg.GenerateContext(c.id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d: generate error: %v", c.id, kp, err)
				}
				item := quality.Item{
					QuestionID:   fmt.Sprintf("%s:kp%d:%d", c.id, kp, draw),
					ConceptID:    c.id,
					ConceptTitle: c.label,
					KPOrdinal:    kp,
					Question:     p.Question,
					Answer:       p.Answer,
					Explanation:  p.Explanation,
					GradingType:  string(grader.GradingNumeric),
					Source:       "generator",
					Facts:        p.Facts,
				}
				res := eval.Evaluate(item)
				if res.Disposition != quality.DispositionPass {
					t.Fatalf("%s kp%d (%s): quality disposition=%s explanation=%s (q=%q, a=%q, ex=%q)",
						c.id, kp, p.Facts["kind"], res.Disposition, res.Explanation, p.Question, p.Answer, p.Explanation)
				}
				for _, field := range []string{p.Question, p.Explanation} {
					canon := latex.Canonicalize(field, latex.Generators)
					if hit := overescapedRe.FindString(canon); hit != "" {
						t.Fatalf("%s kp%d: overescaped number %q in %q", c.id, kp, hit, canon)
					}
					if doubleBSRe.MatchString(field) {
						t.Fatalf("%s kp%d: doubled backslash in %q", c.id, kp, field)
					}
					if loc := oxfordRe.FindStringIndex(field); loc != nil && strings.Contains(field[:loc[0]], ",") {
						t.Fatalf("%s kp%d: Oxford comma in %q", c.id, kp, field)
					}
				}
			}
		}
	}

	// 2. Seeded ordinal distinctness (KP1 != KP2 != KP3) and >= 5 distinct in 12 draws per KP
	for _, id := range waveIDs {
		var seeded [3]string
		for kp := 1; kp <= 3; kp++ {
			p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, Seed: 4242, KPOrdinal: kp})
			if err != nil {
				t.Fatalf("%s kp%d seeded: %v", id, kp, err)
			}
			seeded[kp-1] = p.Question

			seen := map[string]bool{}
			probs, err := reg.BatchGenerateContext(id, 12, generator.GeneratorContext{Difficulty: 0.5, Seed: int64(5000 + kp), KPOrdinal: kp})
			if err != nil {
				t.Fatalf("%s kp%d batch: %v", id, kp, err)
			}
			for _, pr := range probs {
				seen[pr.Question] = true
			}
			if len(seen) < 5 {
				t.Fatalf("%s kp%d: only %d distinct questions in 12 draws (want >= 5)", id, kp, len(seen))
			}
		}
		if seeded[0] == seeded[1] || seeded[1] == seeded[2] || seeded[0] == seeded[2] {
			t.Fatalf("%s: seeded KP questions collided: %q | %q | %q", id, seeded[0], seeded[1], seeded[2])
		}
	}

	// 3. Variety floors from ../all/variety_baseline.json across 5 runs of 60 draws (min >= floor)
	raw, err := os.ReadFile("../all/variety_baseline.json")
	if err != nil {
		t.Fatalf("read variety_baseline.json: %v", err)
	}
	baseline := map[string]int{}
	if err := json.Unmarshal(raw, &baseline); err != nil {
		t.Fatalf("parse variety_baseline.json: %v", err)
	}
	for _, id := range waveIDs {
		floor, ok := baseline[id]
		if !ok {
			t.Fatalf("%s missing from variety_baseline.json", id)
		}
		minDistinct := 61
		for run := 0; run < 5; run++ {
			seen := map[string]bool{}
			for draw := 0; draw < 60; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.2 + 0.8*rand.Float64()})
				if err != nil {
					t.Fatalf("%s variety draw: %v", id, err)
				}
				seen[p.Question] = true
			}
			if len(seen) < minDistinct {
				minDistinct = len(seen)
			}
		}
		if minDistinct < floor {
			t.Errorf("%s: min distinct across 5x60 draws = %d < baseline floor %d", id, minDistinct, floor)
		}
	}
}
