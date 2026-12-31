package functionalanalysis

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

	"github.com/chuma-beep/latexnorm"
	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/grader"
	"github.com/chuma-beep/mathua/internal/latex"
	"github.com/chuma-beep/mathua/internal/quality"
)

var faIDs = []string{
	"fa.topological_vs.locally_convex",
	"fa.topological_vs.seminorms",
	"fa.topological_vs.frechet",
	"fa.topological_vs.dual_pairs",
	"fa.topological_vs.weak_topology",
	"fa.topological_vs.weak_star_topology",
	"fa.topological_vs.alaoglu",
	"fa.topological_vs.krein_milman",
	"fa.topological_vs.extreme_points",
	"fa.topological_vs.reflexive",
	"fa.banach_algebras.banach_algebra",
	"fa.banach_algebras.units_group",
	"fa.banach_algebras.spectrum",
	"fa.banach_algebras.resolvent",
	"fa.banach_algebras.spectral_radius",
	"fa.banach_algebras.gelfand_transform",
	"fa.banach_algebras.characters",
	"fa.banach_algebras.functional_calculus",
	"fa.banach_algebras.cstar_algebra",
	"fa.banach_algebras.gelfand_naimark",
	"fa.compact_fredholm.compact_operators",
	"fa.compact_fredholm.finite_rank",
	"fa.compact_fredholm.riesz_schauder",
	"fa.compact_fredholm.essential_spectrum",
	"fa.compact_fredholm.fredholm_operators",
	"fa.compact_fredholm.fredholm_index",
	"fa.compact_fredholm.hilbert_schmidt",
	"fa.compact_fredholm.trace_class",
	"fa.compact_fredholm.schatten_classes",
	"fa.compact_fredholm.compact_svd",
	"fa.spectral_theory.adjoint_operator",
	"fa.spectral_theory.self_adjoint",
	"fa.spectral_theory.normal_operators",
	"fa.spectral_theory.unitary_operators",
	"fa.spectral_theory.symmetric_domain",
	"fa.spectral_theory.spectral_self_adjoint",
	"fa.spectral_theory.spectral_normal",
	"fa.spectral_theory.projection_valued",
	"fa.spectral_theory.unbounded_operators",
	"fa.spectral_theory.stone_theorem",
	"fa.distributions_sobolev.test_functions",
	"fa.distributions_sobolev.distributions",
	"fa.distributions_sobolev.distributional_derivative",
	"fa.distributions_sobolev.tempered_distributions",
	"fa.distributions_sobolev.fourier_tempered",
	"fa.distributions_sobolev.sobolev_spaces",
	"fa.distributions_sobolev.sobolev_embedding",
	"fa.distributions_sobolev.rellich_kondrachov",
	"fa.distributions_sobolev.lax_milgram",
	"fa.distributions_sobolev.semigroups_hille_yosida",
}

var metaKeys = map[string]bool{
	"concept": true, "kp": true, "kind": true, "answer": true,
	"unit": true, "dimension": true, "sign_convention": true,
	"coordinates": true, "model_validity": true, "limiting_case": true,
}

func refPow(base, exp int) int {
	out := 1
	for i := 0; i < exp; i++ {
		out *= base
	}
	return out
}

func refChoose(n, k int) int {
	if k < 0 || k > n {
		return 0
	}
	if k > n-k {
		k = n - k
	}
	out := 1
	for i := 0; i < k; i++ {
		out = out * (n - i) / (i + 1)
	}
	return out
}

func refAbs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

func refMax(a, b int) int {
	if a > b {
		return a
	}
	return b
}

func refMin(a, b int) int {
	if a < b {
		return a
	}
	return b
}

func refMaxAbs(vals ...int) int {
	out := 0
	for _, v := range vals {
		if refAbs(v) > out {
			out = refAbs(v)
		}
	}
	return out
}

func refRound2String(x float64) string {
	r := math.Round(x*100) / 100
	if math.Abs(r) < 0.005 {
		r = 0
	}
	return fmt.Sprintf("%.2f", r)
}

func refHyp(a, b int) int {
	return int(math.Round(math.Sqrt(float64(a*a + b*b))))
}

func factInt(t *testing.T, facts map[string]string, key string) int {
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

func factFloat(t *testing.T, facts map[string]string, key string) float64 {
	t.Helper()
	raw, ok := facts[key]
	if !ok {
		t.Fatalf("missing fact %q in %v", key, facts)
	}
	v, err := strconv.ParseFloat(raw, 64)
	if err != nil {
		t.Fatalf("bad float fact %s=%q: %v", key, raw, err)
	}
	return v
}

// recomputeIndependent recomputes every one of the 150 functional analysis
// families from Facts alone, without calling any generator helper.
func recomputeIndependent(t *testing.T, facts map[string]string) string {
	t.Helper()
	gi := func(k string) int { return factInt(t, facts, k) }
	_ = factFloat
	intAnswer := func(v int) string { return strconv.Itoa(v) }
	kind := facts["kind"]
	switch kind {
	// fa.topological_vs
	case "lc_box_gauge":
		return intAnswer(refMax(refAbs(gi("u")), refAbs(gi("v"))))
	case "lc_ellipse_gauge":
		return intAnswer(refHyp(gi("p"), gi("q")))
	case "lc_diamond_gauge":
		return intAnswer(refAbs(gi("u")) + refAbs(gi("v")))
	case "sem_linear_eval":
		return intAnswer(refAbs(gi("a")*gi("u") - gi("v")))
	case "sem_weighted_box_gauge":
		return intAnswer(refMax(refAbs(gi("u")), refAbs(gi("v"))))
	case "sem_weighted_l1_gauge":
		return intAnswer(gi("a")*refAbs(gi("u")) + gi("b")*refAbs(gi("v")))
	case "frechet_scaled_metric":
		return intAnswer(refPow(gi("r"), gi("n")) - 1)
	case "frechet_seminorm_p3":
		return intAnswer(refAbs(gi("a")) + refAbs(gi("b")) + refAbs(gi("c")))
	case "frechet_deriv_seminorm":
		d, k := gi("d"), gi("k")
		out := 1
		for i := 0; i < k; i++ {
			out *= d - i
		}
		return intAnswer(out)
	case "dual_pairing_value":
		return intAnswer(gi("a1")*gi("b1") + gi("a2")*gi("b2") + gi("a3")*gi("b3"))
	case "dual_polar_support":
		return intAnswer(gi("a")*refAbs(gi("u")) + gi("b")*refAbs(gi("v")))
	case "dual_holder_conjugate":
		p, m := gi("p"), gi("m")
		return refRound2String(float64(m*p) / float64(p-1))
	case "weak_coord_pairing":
		var v int
		switch gi("n") {
		case 1:
			v = gi("a")
		case 2:
			v = gi("b")
		case 3:
			v = gi("c")
		case 4:
			v = gi("d")
		}
		return intAnswer(refAbs(v))
	case "weak_family_seminorm":
		f1 := gi("a")*gi("u") + gi("b")*gi("v")
		f2 := gi("c")*gi("u") + gi("d")*gi("v")
		return intAnswer(refMax(refAbs(f1), refAbs(f2)))
	case "weak_finite_dim_ratio":
		return intAnswer(gi("n"))
	case "ws_eval":
		return intAnswer(gi("a")*gi("u") + gi("b")*gi("v"))
	case "ws_seminorm_max":
		v1 := gi("a")
		v2 := gi("a")*gi("c") + gi("b")
		return intAnswer(refMax(refAbs(v1), refAbs(v2)))
	case "ws_extreme_signs":
		return intAnswer(refPow(2, gi("n")))
	case "alaoglu_dual_bound":
		return intAnswer(gi("m") * gi("r"))
	case "alaoglu_extreme_signs":
		return intAnswer(refPow(2, gi("n")))
	case "alaoglu_support_ones":
		return intAnswer(gi("m") * gi("n") * gi("a"))
	case "km_l1_ball_extremes":
		return intAnswer(2 * gi("n"))
	case "km_simplex_extremes":
		return intAnswer(gi("n") + 1)
	case "km_segment_combination":
		n, k := gi("n"), gi("k")
		return intAnswer(k*gi("a") + (n-k)*gi("b"))
	case "ext_cube_edges":
		n := gi("n")
		return intAnswer(n * refPow(2, n-1))
	case "ext_cube_face_dim":
		return intAnswer(gi("n") - gi("k"))
	case "ext_product_vertices":
		return intAnswer(4 * gi("m"))
	case "refl_double_dual_dim":
		return intAnswer(gi("n"))
	case "refl_riesz_norm":
		return intAnswer(gi("s") * refHyp(gi("p"), gi("q")))
	case "refl_dual_l1_norm":
		return intAnswer(refMax(refAbs(gi("a")), refAbs(gi("b"))))

	// fa.banach_algebras
	case "ba_submultiplicative":
		return intAnswer(gi("a") * gi("b"))
	case "ba_inverse_bound":
		return intAnswer(gi("b") / (gi("b") - gi("a")))
	case "ba_upper_triangular_dim":
		return intAnswer(gi("k") * gi("n") * (gi("n") + 1) / 2)
	case "unit_neumann_bound":
		return intAnswer(gi("b") / (gi("b") - gi("a")))
	case "unit_triangular_inverse":
		return intAnswer(-gi("b") / (gi("a") * gi("d")))
	case "unit_group_dimension":
		return intAnswer(gi("k") * gi("n") * gi("n"))
	case "spec_sum_eigenvalues":
		return intAnswer(gi("a") + gi("b") + gi("c"))
	case "spec_mapping_square":
		a, b := gi("a"), gi("b")
		return intAnswer(refMax(a*a, b*b))
	case "spec_distinct_eigenvalues":
		seen := map[int]bool{}
		for _, k := range []string{"a", "b", "c"} {
			seen[gi(k)] = true
		}
		return intAnswer(len(seen))
	case "res_distance_spectrum":
		lam := gi("lam")
		d1 := refAbs(lam - gi("a"))
		d2 := refAbs(lam - gi("b"))
		return intAnswer(refMin(d1, d2))
	case "res_neumann_ratio":
		return intAnswer(gi("r") / (gi("m") - gi("r")))
	case "res_triangular_det":
		lam := gi("lam")
		return intAnswer((lam - gi("a")) * (lam - gi("b")))
	case "sr_matrix_power_radius":
		return intAnswer(refPow(gi("r"), gi("k")))
	case "sr_power_root":
		p, n := gi("p"), gi("n")
		return intAnswer(int(math.Round(math.Pow(float64(p), 1.0/float64(n)))))
	case "sr_offdiag_irrelevance":
		return intAnswer(refMax(refAbs(gi("a")), refAbs(gi("d"))))
	case "gt_char_eval":
		var v int
		switch gi("j") {
		case 1:
			v = gi("a")
		case 2:
			v = gi("b")
		case 3:
			v = gi("c")
		}
		return intAnswer(v)
	case "gt_norm_max":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))
	case "gt_radical_dim":
		return intAnswer(gi("n") - 1)
	case "char_count_points":
		return intAnswer(gi("n"))
	case "char_spectrum_gap":
		return intAnswer(refAbs(gi("a") - gi("b")))
	case "char_polynomial_relation":
		return intAnswer(gi("a")*gi("a") + gi("c"))
	case "fc_jordan_derivative":
		return intAnswer(gi("k") * refPow(gi("lam"), gi("k")-1))
	case "fc_trace_poly":
		return intAnswer(gi("a")*gi("a") + gi("b")*gi("b"))
	case "fc_resolvent_eval":
		return refRound2String(1.0 / float64(gi("d")))
	case "cstar_norm_square":
		return intAnswer(gi("r") * gi("r"))
	case "cstar_matrix_dim":
		return intAnswer(gi("n") * gi("n"))
	case "cstar_poly_sup_norm":
		a, b := gi("a"), gi("b")
		vertex := float64(a*a) / float64(4*b)
		endpoint := math.Abs(float64(a - b))
		return refRound2String(math.Max(vertex, endpoint))
	case "gn_norm_max_values":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))
	case "gn_maximal_ideal_codim":
		return intAnswer(gi("n") - 1)
	case "gn_commutative_dim_points":
		return intAnswer(gi("n"))

	// fa.compact_fredholm
	case "compact_diag_approx_error":
		return refRound2String(float64(gi("a")) / float64(gi("k")+1))
	case "compact_singular_value":
		n := gi("n")
		return refRound2String(float64(gi("a")) / float64(n*n))
	case "compact_eigenvalue_count":
		return intAnswer(gi("d") - 1)
	case "fr_product_rank_bound":
		return intAnswer(refMin(gi("r"), gi("s")))
	case "fr_sum_rank_bound":
		return intAnswer(refMin(gi("n"), gi("r")+gi("s")))
	case "fr_rank1_norm":
		return intAnswer(gi("s") * refHyp(gi("p"), gi("q")) * gi("t"))
	case "rs_spectrum_threshold_count":
		return intAnswer(int(math.Floor(math.Sqrt(float64(gi("a")*gi("d"))) + 1e-9)))
	case "rs_resolvent_gap_reciprocal":
		d := gi("d")
		return intAnswer(d * (d + 1))
	case "rs_multiplicity_sum":
		m := gi("a") * gi("d")
		return intAnswer(m * (m + 1) / 2)
	case "es_weyl_min_index":
		return intAnswer(gi("c") * gi("m"))
	case "es_shift_distance":
		return intAnswer(gi("k") - gi("r"))
	case "es_infinite_mult_count":
		return intAnswer(gi("a") * gi("d"))
	case "fo_shift_power_index":
		return intAnswer(-gi("k"))
	case "fo_direct_sum_index":
		return intAnswer(gi("b") - gi("a"))
	case "fo_product_index":
		return intAnswer(gi("a") + gi("b"))
	case "fi_kernel_cokernel":
		return intAnswer(gi("a") - gi("b"))
	case "fi_dims_rank":
		return intAnswer(gi("m") - gi("n"))
	case "fi_nullity_corank":
		return intAnswer(gi("a") - gi("c"))
	case "hs_diag_sq":
		return intAnswer(gi("a")*gi("a") + gi("b")*gi("b") + gi("c")*gi("c"))
	case "hs_ideal_bound":
		return intAnswer(gi("s") * gi("t"))
	case "hs_matrix_sq":
		return intAnswer(gi("a")*gi("a") + gi("b")*gi("b") + gi("c")*gi("c") + gi("d")*gi("d"))
	case "tc_diag_trace_sum":
		return intAnswer(gi("a") + gi("b") + gi("c"))
	case "tc_geometric_trace_norm":
		return intAnswer(gi("a") * gi("k") / (gi("k") - 1))
	case "tc_rank1_trace":
		return intAnswer(gi("a")*gi("c") + gi("b")*gi("d"))
	case "sc_op_norm_max":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))
	case "sc_hs_norm":
		return intAnswer(gi("s") * refHyp(gi("p"), gi("q")))
	case "sc_dual_exponent":
		p, m := gi("p"), gi("m")
		return refRound2String(float64(m*p) / float64(p-1))
	case "svd_max_singular":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))
	case "svd_rank_nonzero":
		out := 0
		for _, k := range []string{"a", "b", "c"} {
			if gi(k) != 0 {
				out++
			}
		}
		return intAnswer(out)
	case "svd_nuclear_sum":
		return intAnswer(refAbs(gi("a")) + refAbs(gi("b")) + refAbs(gi("c")))

	// fa.spectral_theory
	case "adj_inner_product_identity":
		ax1 := gi("a")*gi("u") + gi("b")*gi("v")
		ax2 := gi("c")*gi("u") + gi("d")*gi("v")
		return intAnswer(ax1*gi("r") + ax2*gi("s"))
	case "adj_kernel_dim":
		return intAnswer(gi("m") - gi("r"))
	case "adj_norm_square":
		return intAnswer(gi("r") * gi("r"))
	case "sa_trace_eigenvalues":
		return intAnswer(gi("a") + gi("d"))
	case "sa_quadratic_form":
		a, b, d, u, v := gi("a"), gi("b"), gi("d"), gi("u"), gi("v")
		return intAnswer(a*u*u + 2*b*u*v + d*v*v)
	case "sa_norm_max_abs":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))
	case "normal_norm_pythagorean":
		return intAnswer(gi("s") * refHyp(gi("p"), gi("q")))
	case "normal_power_norm":
		return intAnswer(gi("c") * refPow(gi("r"), gi("k")))
	case "normal_frobenius_sq":
		return intAnswer(2 * (gi("a")*gi("a") + gi("b")*gi("b")))
	case "uni_norm_preserve":
		return intAnswer(gi("s") * refHyp(gi("p"), gi("q")))
	case "uni_group_dim":
		return intAnswer(gi("k") * gi("n") * gi("n"))
	case "uni_moving_subspace_dim":
		return intAnswer(gi("n") - gi("m"))
	case "sd_boundary_term":
		return intAnswer(gi("a")*gi("b") - gi("c")*gi("d"))
	case "sd_domain_quotient_dim":
		return intAnswer(gi("m") + gi("n"))
	case "sd_extension_dim":
		p := gi("m") + gi("n")
		return intAnswer(p * p)
	case "ssa_poly_norm":
		a, b, c, d := gi("a"), gi("b"), gi("c"), gi("d")
		return intAnswer(refMax(refAbs(d*a*a+c), refAbs(d*b*b+c)))
	case "ssa_quadratic_form":
		return intAnswer(gi("a")*gi("u")*gi("u") + gi("b")*gi("v")*gi("v"))
	case "ssa_trace_square":
		return intAnswer(gi("a")*gi("a") + gi("b")*gi("b") + gi("c")*gi("c"))
	case "sn_spectral_norm_max":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))
	case "sn_poly_norm":
		a, b, c, d := gi("a"), gi("b"), gi("c"), gi("d")
		return intAnswer(refMax(refAbs(d*a*a+c), refAbs(d*b*b+c)))
	case "sn_frobenius_sum":
		return intAnswer(gi("a")*gi("a") + gi("b")*gi("b") + gi("c")*gi("c"))
	case "pvm_rank_union":
		return intAnswer(gi("a") + gi("b"))
	case "pvm_rank_complement":
		return intAnswer(gi("n") - gi("r"))
	case "pvm_rank_union_intersection":
		return intAnswer(gi("a") + gi("b") - gi("c"))
	case "uo_graph_norm":
		return intAnswer(gi("s") * refHyp(gi("p"), gi("q")))
	case "uo_mult_norm_product":
		return intAnswer(gi("a") * gi("b"))
	case "uo_deficiency_sum":
		return intAnswer(2 * gi("k") * gi("n"))
	case "stone_displacement_bound":
		return intAnswer(gi("t") * gi("g"))
	case "stone_generator_sum":
		return intAnswer(gi("lam") + gi("mu"))
	case "stone_generator_norm":
		return intAnswer(refMaxAbs(gi("a"), gi("b"), gi("c")))

	// fa.distributions_sobolev
	case "tf_support_length":
		return intAnswer(gi("b") - gi("a"))
	case "tf_mollifier_volume":
		a, b, e := gi("a"), gi("b"), gi("e")
		return intAnswer(4 * a * b * e * e)
	case "tf_mollifier_peak":
		return intAnswer(gi("peak") / refPow(gi("e"), gi("n")))
	case "dist_linear_combination_eval":
		return intAnswer(gi("a")*gi("c") + gi("b")*(1+gi("c")))
	case "dist_multiindex_order":
		return intAnswer(gi("k1") + gi("k2"))
	case "dist_delta_prime_eval":
		return intAnswer(-gi("b"))
	case "dd_step_eval":
		a, b, c := gi("a"), gi("b"), gi("c")
		return intAnswer(a*a + b*a + c)
	case "dd_abs_second":
		return intAnswer(2 * gi("c"))
	case "dd_product_delta":
		return intAnswer(-gi("a") * gi("b"))
	case "td_scaling_degree":
		return intAnswer(gi("n") + gi("k"))
	case "td_delta_deriv_eval":
		switch gi("k") {
		case 1:
			return intAnswer(-gi("c"))
		case 2:
			return intAnswer(2 * gi("b"))
		case 3:
			return intAnswer(-6 * gi("a"))
		}
	case "td_sum_order":
		return intAnswer(refMax(gi("a"), gi("b")))
	case "ft_delta_deriv_magnitude":
		return intAnswer(gi("c") * refPow(gi("a"), gi("k")))
	case "ft_delta_convolution":
		return intAnswer(gi("a") + gi("b"))
	case "ft_x_delta_second":
		return intAnswer(2 * gi("a") * gi("c"))
	case "sob_h1_sq_scaled":
		a, b := gi("a"), gi("b")
		return intAnswer(4*a*a + 3*a*b + 3*b*b)
	case "sob_abs_weak_deriv_integral":
		c, a := gi("c"), gi("a")
		return intAnswer(c * a * a)
	case "sob_multiindex_count":
		n, k := gi("n"), gi("k")
		return intAnswer(refChoose(n+k, k))
	case "se_lebesgue_exponent":
		n, k, p := gi("n"), gi("k"), gi("p")
		return refRound2String(float64(n*p) / float64(n-k*p))
	case "se_holder_exponent":
		n, p := gi("n"), gi("p")
		return refRound2String(1.0 - float64(n)/float64(p))
	case "se_critical_p":
		return intAnswer(gi("n") / gi("k"))
	case "rk_max_integer_q":
		n, p := gi("n"), gi("p")
		return intAnswer(int(math.Ceil(float64(n*p)/float64(n-p))) - 1)
	case "rk_admissible_count":
		n, p := gi("n"), gi("p")
		upper := int(math.Ceil(float64(n*p)/float64(n-p))) - 1
		return intAnswer(refMin(gi("qMax"), upper))
	case "rk_critical_exponent":
		n, p := gi("n"), gi("p")
		return refRound2String(float64(n*p) / float64(n-p))
	case "lm_stability_bound":
		return intAnswer(gi("a") * gi("d"))
	case "lm_energy_identity":
		b, c := gi("b"), gi("c")
		return refRound2String(float64(b*b) / float64(c))
	case "lm_diag_solution":
		return intAnswer(gi("r")/gi("a") + gi("s")/gi("d"))
	case "hy_resolvent_bound":
		return refRound2String(float64(gi("m")) / float64(gi("d")))
	case "hy_growth_bound":
		return intAnswer(refMax(gi("a"), gi("b")))
	case "hy_decay_rate":
		return intAnswer(refMin(gi("a"), gi("b")))
	}
	t.Fatalf("unknown functional analysis kind %q", kind)
	return ""
}

func TestFuncAnalysisAnswersRecomputeFromFacts(t *testing.T) {
	t.Setenv("GODEBUG", "randseednop=0")
	rand.Seed(20261229)
	reg := generator.NewRegistry()
	Register(reg)
	seenKinds := map[string]bool{}

	for _, id := range faIDs {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 30; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d: %v", id, kp, err)
				}
				if p.KPOrdinal != kp {
					t.Fatalf("%s reported kp%d for kp%d", id, p.KPOrdinal, kp)
				}
				if strings.TrimSpace(p.Question) == "" || strings.TrimSpace(p.Answer) == "" || strings.TrimSpace(p.Explanation) == "" {
					t.Fatalf("%s kp%d: empty question, answer or explanation", id, kp)
				}
				if p.Facts["concept"] != id {
					t.Fatalf("%s kp%d: Facts[concept]=%q", id, kp, p.Facts["concept"])
				}
				if p.Facts["kp"] != strconv.Itoa(kp) {
					t.Fatalf("%s kp%d: Facts[kp]=%q", id, kp, p.Facts["kp"])
				}
				if p.Facts["answer"] != p.Answer {
					t.Fatalf("%s kp%d: Facts[answer]=%q != Answer=%q", id, kp, p.Facts["answer"], p.Answer)
				}
				seenKinds[p.Facts["kind"]] = true

				want := recomputeIndependent(t, p.Facts)
				if p.Answer != want {
					t.Fatalf("%s kp%d (%s): answer %q != recomputed %q (facts=%v, q=%q)", id, kp, p.Facts["kind"], p.Answer, want, p.Facts, p.Question)
				}

				for k, v := range p.Facts {
					if metaKeys[k] {
						continue
					}
					if !strings.Contains(p.Question, v) {
						t.Fatalf("%s kp%d (%s): input fact %s=%q not found in question %q", id, kp, p.Facts["kind"], k, v, p.Question)
					}
				}
			}
		}
	}
	if len(seenKinds) != 150 {
		t.Fatalf("expected 150 distinct functional-analysis generator kinds, got %d", len(seenKinds))
	}
}

func TestFunctionalAnalysisInvariants(t *testing.T) {
	t.Setenv("GODEBUG", "randseednop=0")
	rand.Seed(20261230)
	reg := generator.NewRegistry()
	Register(reg)
	router := grader.NewRouter()

	requiredMeta := []string{"unit", "dimension", "sign_convention", "coordinates", "model_validity", "limiting_case"}

	for _, id := range faIDs {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 20; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d: %v", id, kp, err)
				}
				for _, mk := range requiredMeta {
					if strings.TrimSpace(p.Facts[mk]) == "" {
						t.Fatalf("%s kp%d: missing metadata %q", id, kp, mk)
					}
				}
				ansVal, err := strconv.ParseFloat(p.Answer, 64)
				if err != nil || math.IsNaN(ansVal) || math.IsInf(ansVal, 0) {
					t.Fatalf("%s kp%d (%s): non-finite or non-numeric answer %q", id, kp, p.Facts["kind"], p.Answer)
				}
				own := router.Grade(grader.GradingNumeric, p.Answer, p.Answer)
				if !own.Correct {
					t.Fatalf("%s kp%d: numeric grader rejected own answer %q: %s", id, kp, p.Answer, own.Feedback)
				}
				if empty := router.Grade(grader.GradingNumeric, p.Answer, ""); empty.Correct {
					t.Fatalf("%s kp%d: numeric grader accepted empty answer", id, kp)
				}
				wrong := fmt.Sprintf("%.2f", ansVal+13.75)
				if wr := router.Grade(grader.GradingNumeric, p.Answer, wrong); wr.Correct {
					t.Fatalf("%s kp%d: numeric grader accepted wrong %q for %q", id, kp, wrong, p.Answer)
				}
				if strings.Contains(p.Answer, ".") {
					near := fmt.Sprintf("%.3f", ansVal+0.002)
					if nr := router.Grade(grader.GradingNumeric, p.Answer, near); !nr.Correct {
						t.Fatalf("%s kp%d: numeric grader rejected near %q for %q", id, kp, near, p.Answer)
					}
				}

				gi := func(k string) int { return factInt(t, p.Facts, k) }
				switch p.Facts["kind"] {
				case "lc_ellipse_gauge":
					p0, q0 := gi("p"), gi("q")
					if p0*p0+q0*q0 == 0 || int(math.Round(math.Sqrt(float64(p0*p0+q0*q0))))*int(math.Round(math.Sqrt(float64(p0*p0+q0*q0)))) != p0*p0+q0*q0 {
						t.Fatalf("%s: ellipse legs %d,%d do not form an integer Pythagorean pair", id, p0, q0)
					}
				case "dual_holder_conjugate", "sc_dual_exponent":
					if gi("p") < 2 || gi("m") < 1 {
						t.Fatalf("%s: p=%d or multiplier=%d out of domain", id, gi("p"), gi("m"))
					}
				case "frechet_scaled_metric":
					if gi("r") < 2 || gi("n") < 2 {
						t.Fatalf("%s: geometric metric needs r>=2 and n>=2", id)
					}
				case "ba_inverse_bound", "unit_neumann_bound":
					if gi("a") >= gi("b") || gi("a") <= 0 {
						t.Fatalf("%s: Neumann series needs 0<a<b, got a=%d b=%d", id, gi("a"), gi("b"))
					}
				case "res_neumann_ratio":
					if gi("r") >= gi("m") || gi("r") <= 0 {
						t.Fatalf("%s: resolvent bound needs 0<r<M", id)
					}
				case "unit_triangular_inverse":
					if gi("a") == 0 || gi("d") == 0 || gi("b") != gi("a")*gi("d")*(gi("b")/(gi("a")*gi("d"))) {
						t.Fatalf("%s: triangular inverse facts invalid", id)
					}
				case "spec_distinct_eigenvalues":
					if ansVal < 1 || ansVal > 3 {
						t.Fatalf("%s: distinct eigenvalue count %v outside [1,3]", id, ansVal)
					}
				case "res_distance_spectrum":
					if gi("a") == gi("b") && gi("lam") != gi("a") && ansVal != float64(refAbs(gi("lam")-gi("a"))) {
						t.Fatalf("%s: distance inconsistent", id)
					}
				case "fc_jordan_derivative":
					if gi("k") < 2 || gi("k") > 5 {
						t.Fatalf("%s: Jordan derivative needs k in [2,5]", id)
					}
				case "cstar_poly_sup_norm":
					if gi("a") <= 0 || gi("b") <= 0 || gi("a") >= 2*gi("b") {
						t.Fatalf("%s: polynomial maximum needs 0<a<2b, got a=%d b=%d", id, gi("a"), gi("b"))
					}
				case "compact_diag_approx_error", "compact_singular_value", "es_shift_distance", "rs_spectrum_threshold_count", "fr_rank1_norm", "fr_sum_rank_bound":
					if ansVal < 0 {
						t.Fatalf("%s: %s produced negative answer %v", id, p.Facts["kind"], ansVal)
					}
				case "rs_multiplicity_sum":
					m := gi("a") * gi("d")
					if ansVal != float64(m*(m+1)/2) {
						t.Fatalf("%s: multiplicity sum inconsistent", id)
					}
				case "svd_rank_nonzero":
					if ansVal < 0 || ansVal > 3 {
						t.Fatalf("%s: rank count %v outside [0,3]", id, ansVal)
					}
				case "pvm_rank_union_intersection":
					if gi("a")+gi("b")-gi("c") > gi("n") {
						t.Fatalf("%s: projection rank exceeds ambient dimension", id)
					}
				case "sd_extension_dim":
					if gi("m") < 1 || gi("n") < 1 {
						t.Fatalf("%s: deficiency indices must be positive", id)
					}
				case "uo_deficiency_sum":
					if gi("k") < 1 || gi("n") < 1 {
						t.Fatalf("%s: direct sum deficiency requires positive k,n", id)
					}
				case "tf_support_length":
					if gi("b") <= gi("a") {
						t.Fatalf("%s: support interval needs b>a", id)
					}
				case "td_delta_deriv_eval":
					if gi("k") < 1 || gi("k") > 3 {
						t.Fatalf("%s: derivative order k=%d outside [1,3]", id, gi("k"))
					}
				case "se_lebesgue_exponent":
					if gi("n") <= gi("k")*gi("p") {
						t.Fatalf("%s: Sobolev conjugate needs n>k*p", id)
					}
				case "se_holder_exponent":
					if gi("p") <= gi("n") {
						t.Fatalf("%s: Holder exponent needs p>n", id)
					}
				case "se_critical_p":
					if gi("n")%gi("k") != 0 || gi("n")/gi("k") < 2 {
						t.Fatalf("%s: critical exponent needs k dividing n", id)
					}
				case "rk_max_integer_q", "rk_admissible_count", "rk_critical_exponent":
					if gi("p") >= gi("n") || gi("p") < 1 {
						t.Fatalf("%s: Rellich-Kondrachov needs 1<=p<n", id)
					}
				case "lm_diag_solution":
					if gi("r")%gi("a") != 0 || gi("s")%gi("d") != 0 {
						t.Fatalf("%s: diagonal solution components must be integral", id)
					}
				case "hy_decay_rate":
					if gi("a") < 1 || gi("b") < 1 {
						t.Fatalf("%s: decay rate requires positive a and b", id)
					}
				case "hy_growth_bound":
					if ansVal != float64(refMax(gi("a"), gi("b"))) {
						t.Fatalf("%s: growth bound must be max(a,b)", id)
					}
				case "hy_resolvent_bound":
					if gi("m") < 1 || gi("d") < 1 {
						t.Fatalf("%s: resolvent bound requires positive M and d", id)
					}
				}
			}
		}
	}
}

func TestQualityGateAndVarietyFloors(t *testing.T) {
	t.Setenv("GODEBUG", "randseednop=0")
	rand.Seed(20261231)
	reg := generator.NewRegistry()
	Register(reg)
	router := grader.NewRouter()
	eval := quality.NewEvaluator(quality.Options{
		Grade: func(gt, expected, user string) grader.Result {
			return router.Grade(grader.GradingType(gt), expected, user)
		},
	})

	labels := map[string]string{}
	for _, c := range faConcepts {
		labels[c.id] = c.label
	}

	// 1. Quality gate: zero rejects, zero warnings across all 50 x 3 KPs (5 draws each).
	for _, id := range faIDs {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 5; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d quality-gated generation failed: %v", id, kp, err)
				}
				res := eval.Evaluate(quality.Item{
					QuestionID:   fmt.Sprintf("%s:kp%d:%d", id, kp, draw),
					ConceptID:    id,
					ConceptTitle: labels[id],
					Domain:       "functional_analysis",
					KPOrdinal:    kp,
					Question:     p.Question,
					Answer:       p.Answer,
					Explanation:  p.Explanation,
					GradingType:  "numeric",
					Source:       "generator",
					Facts:        p.Facts,
				})
				if res.Disposition != quality.DispositionPass || len(res.Findings) > 0 {
					t.Fatalf("%s kp%d quality disposition=%s findings=%v q=%q a=%q ex=%q", id, kp, res.Disposition, res.Findings, p.Question, p.Answer, p.Explanation)
				}
			}
		}
	}

	// 2. Seeded ordinal distinctness and at least 5 distinct stems in 12 draws per KP.
	for i, id := range faIDs {
		var qKP [3]string
		for kp := 1; kp <= 3; kp++ {
			rand.Seed(int64(9000 + i))
			p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
			if err != nil {
				t.Fatalf("%s kp%d seeded: %v", id, kp, err)
			}
			qKP[kp-1] = p.Question
		}
		if qKP[0] == qKP[1] || qKP[1] == qKP[2] || qKP[0] == qKP[2] {
			t.Fatalf("%s: KP ordinals collided under same seed: %q | %q | %q", id, qKP[0], qKP[1], qKP[2])
		}
		for kp := 1; kp <= 3; kp++ {
			seen := map[string]bool{}
			for draw := 0; draw < 12; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d: %v", id, kp, err)
				}
				seen[p.Question] = true
			}
			if len(seen) < 5 {
				t.Fatalf("%s kp%d: only %d distinct stems in 12 draws (want >= 5)", id, kp, len(seen))
			}
		}
	}

	// 3. Variety floors from ../all/variety_baseline.json across 5 runs of 60 draws.
	raw, err := os.ReadFile("../all/variety_baseline.json")
	if err != nil {
		t.Fatalf("read variety baseline: %v", err)
	}
	baseline := map[string]int{}
	if err := json.Unmarshal(raw, &baseline); err != nil {
		t.Fatalf("parse variety baseline: %v", err)
	}
	reg.SetQualityGate(false)
	for _, id := range faIDs {
		floor, ok := baseline[id]
		if !ok {
			t.Fatalf("%s missing from variety_baseline.json", id)
		}
		minSeen := 61
		for run := 0; run < 5; run++ {
			seen := map[string]bool{}
			for draw := 0; draw < 60; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.2 + 0.8*rand.Float64()})
				if err != nil {
					t.Fatalf("%s run %d draw %d: %v", id, run, draw, err)
				}
				seen[p.Question] = true
			}
			if len(seen) < minSeen {
				minSeen = len(seen)
			}
		}
		if minSeen < floor {
			t.Errorf("%s: min distinct stems across 5x60 draws = %d below baseline floor %d", id, minSeen, floor)
		}
	}
}

func TestLatexAndProseHygiene(t *testing.T) {
	t.Setenv("GODEBUG", "randseednop=0")
	rand.Seed(20270101)
	reg := generator.NewRegistry()
	Register(reg)

	overescaped := regexp.MustCompile(`\\\$[0-9][0-9.,]*\\\$`)
	proseBraced := regexp.MustCompile(`[\^_]\{`)
	proseScript := regexp.MustCompile(`[A-Za-z0-9)\]]\^[0-9A-Za-z(+\-]|\b[A-Za-z]{1,3}_[0-9A-Za-z]`)
	proseCmd := regexp.MustCompile(`\\[A-Za-z]+`)
	proseEmph := regexp.MustCompile(`\S\*\S(?:[^\n]|\n[^\n])*\S\*\S`)
	escapedPair := regexp.MustCompile(`\\\$([^$\n]*?)\\\$`)
	priceShaped := regexp.MustCompile(`^[0-9]`)
	numTimesV := regexp.MustCompile(`^[0-9]+ [A-Za-z]{1,2}$`)
	doubleBS := regexp.MustCompile(`\\\\[A-Za-z]{2,}`)
	oxfordRE := regexp.MustCompile(`,[ \t]+(?:and|or)[ \t]+`)
	emojiRE := regexp.MustCompile("[\U0001F000-\U0001FAFF\u2300-\u23FF\u2600-\u26FF\u2700-\u27BF\u2B00-\u2BFF\uFE0F]")

	for _, id := range faIDs {
		for kp := 1; kp <= 3; kp++ {
			for draw := 0; draw < 10; draw++ {
				p, err := reg.GenerateContext(id, generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				if err != nil {
					t.Fatalf("%s kp%d: %v", id, kp, err)
				}
				for _, pair := range []struct{ name, text string }{{"Question", p.Question}, {"Explanation", p.Explanation}} {
					if doubleBS.MatchString(pair.text) {
						t.Fatalf("%s kp%d %s: doubled backslash in %q", id, kp, pair.name, pair.text)
					}
					if emojiRE.MatchString(pair.text) {
						t.Fatalf("%s kp%d %s: emoji found in %q", id, kp, pair.name, pair.text)
					}
					for _, line := range strings.Split(pair.text, "\n") {
						if loc := oxfordRE.FindStringIndex(line); loc != nil && strings.Contains(line[:loc[0]], ",") {
							t.Fatalf("%s kp%d %s: Oxford comma candidate in %q", id, kp, pair.name, line)
						}
					}
					canon := latex.Canonicalize(pair.text, latex.Generators)
					if hit := overescaped.FindString(canon); hit != "" {
						t.Fatalf("%s kp%d %s: overescaped number %q in %q", id, kp, pair.name, hit, canon)
					}
					for _, m := range escapedPair.FindAllStringSubmatch(canon, -1) {
						if !priceShaped.MatchString(m[1]) || numTimesV.MatchString(m[1]) {
							t.Fatalf("%s kp%d %s: bad escaped math span %q in %q", id, kp, pair.name, m[0], canon)
						}
					}
					for _, r := range latexnorm.Scan(canon) {
						if r.Kind != latexnorm.Prose {
							continue
						}
						shapes := []*regexp.Regexp{proseBraced, proseCmd, proseEmph}
						if pair.name == "Question" {
							shapes = append(shapes, proseScript)
						}
						for _, re := range shapes {
							if hit := re.FindString(r.Content); hit != "" {
								t.Fatalf("%s kp%d %s: raw prose LaTeX %q in %q", id, kp, pair.name, hit, r.Content)
							}
						}
					}
				}
			}
		}
	}
}
