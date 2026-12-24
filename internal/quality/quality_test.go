package quality

import (
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/grader"
)

func baseItem() Item {
	return Item{
		QuestionID: "test:1", ConceptID: "prob.mv.wishart", ConceptTitle: "The Wishart distribution",
		Domain: "probability_theory", KPOrdinal: 1, GradingType: "numeric", Source: "unit_test",
	}
}

func hasCode(r Result, code DefectCode) bool {
	for _, f := range r.Findings {
		if f.Code == code {
			return true
		}
	}
	return false
}

func TestWishartTautologyRejected(t *testing.T) {
	it := baseItem()
	it.Question = "A Wishart matrix has 57 degrees of freedom. How many degrees of freedom does it have?"
	it.Answer = "57"
	it.Explanation = "The number of degrees of freedom is 57."
	r := Evaluate(it, Options{SkipGrading: true})
	if r.Disposition != DispositionReject || !r.CriticalFailure {
		t.Fatalf("expected reject, got %s (%s)", r.Disposition, r.Explanation)
	}
	if !hasCode(r, DefectTautology) {
		t.Fatalf("expected tautology finding, got %+v", r.Findings)
	}
	if r.Dimensions[DimLogicalConsistency].Score != 0 {
		t.Fatalf("critical dimension must be zero, got %v", r.Dimensions[DimLogicalConsistency])
	}
}

func TestWishartVariationsRejected(t *testing.T) {
	cases := []struct {
		q, a, ex string
	}{
		{"A Dirichlet distribution has 8 categories. How many concentration parameters does it have?", "8", "There is one concentration parameter per category."},
		{"A random vector lies in 6 dimensions. How many coordinates does it have?", "6", "Each dimension contributes one coordinate."},
		{"For a Wishart matrix in 4 dimensions, how many rows does it have?", "4", "A 4 by 4 matrix has four rows."},
	}
	for _, c := range cases {
		it := baseItem()
		it.Question, it.Answer, it.Explanation = c.q, c.a, c.ex
		r := Evaluate(it, Options{SkipGrading: true})
		if r.Disposition != DispositionReject || !hasCode(r, DefectTautology) {
			t.Errorf("expected tautology reject for %q, got %s findings=%+v", c.q, r.Disposition, r.Findings)
		}
	}
}

func TestRepairedWishartAndLegitimateCoincidentalNumbersPass(t *testing.T) {
	it := baseItem()
	it.Question = "For a Wishart matrix in 4 dimensions with 7 degrees of freedom and an identity scale matrix, what is the trace of its expected value?"
	it.Answer = "28"
	it.Explanation = "With an identity scale matrix, E[W] = 7 I, so its trace is 4 times 7 = 28."
	r := Evaluate(it, Options{})
	if r.Disposition != DispositionPass {
		t.Fatalf("repaired Wishart should pass, got %s findings=%+v", r.Disposition, r.Findings)
	}

	extra := []struct{ q, a, ex string }{
		{"A rectangle has width 3 and length 4. What is its area?", "12", "Area is width times length: 3 times 4 = 12."},
		{"A group has order 6. How many elements does a subgroup of order 3 have?", "3", "A subgroup of order 3 has three elements."},
		{"If 5 machines make 5 widgets in 5 minutes, how many minutes do 7 machines need to make 7 widgets?", "5", "Each machine makes one widget per five minutes."},
	}
	for _, c := range extra {
		it := baseItem()
		it.ConceptID, it.ConceptTitle = "misc.valid", "Valid reasoning"
		it.Question, it.Answer, it.Explanation = c.q, c.a, c.ex
		r := Evaluate(it, Options{})
		if r.Disposition == DispositionReject || r.Disposition == DispositionNeedsReview {
			t.Errorf("legitimate item rejected: %q -> %s findings=%+v", c.q, r.Disposition, r.Findings)
		}
	}
}

func TestSemanticDefectCategories(t *testing.T) {
	cases := []struct {
		name     string
		q, a, ex string
		code     DefectCode
		want     Disposition
	}{
		{"answer leaked in prose", "The answer is 42. What is 6 times 7?", "42", "Multiply: 6 times 7 = 42.", DefectAnswerLeakage, DispositionReject},
		{"answer leaked symbolically", "What is 3 + 4 with y = 2 and the result equals 7?", "7", "3 + 4 = 7.", DefectAnswerLeakage, DispositionReject},
		{"circular definition", "What is the definition of a group?", "a group", "A group is a group.", DefectCircularDefinition, DispositionReject},
		{"missing information", "What is x?", "7", "x is 7.", DefectMissingInformation, DispositionNeedsReview},
		{"real roots of x^2+1=0", "Find the real roots of x^2 + 1 = 0.", "1, -1", "Factoring gives the roots.", DefectInvalidPremise, DispositionReject},
		{"contradictory real premise", "x is a real number and x^2 = -9. What is x?", "3i", "x = 3i.", DefectContradictoryPremise, DispositionReject},
		{"invalid theorem hypothesis", "A discontinuous function satisfies the mean value theorem on [0,1]. What is the guaranteed point?", "1/2", "Apply MVT.", DefectInvalidTheorem, DispositionReject},
		{"unit mismatch", "The area of a square is 9 m. What is its side length?", "3", "Side is 3.", DefectUnitDimensionMismatch, DispositionReject},
		{"ambiguous square root", "What is the square root of 16?", "4", "16 = 4 squared.", DefectAmbiguousWording, DispositionWarning},
		{"concept mismatch", "What is 2 + 2?", "4", "2 + 2 = 4.", DefectConceptMismatch, DispositionReject},
		{"broken latex", "Evaluate $\\frac{1}{2", "1/2", "\\frac{1}{2}.", DefectBrokenLatex, DispositionNeedsReview},
		{"missing explanation", "A rectangle has width 3 and length 4. What is its area?", "12", "", DefectPedagogicallyUseless, DispositionWarning},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			it := baseItem()
			it.Question, it.Answer, it.Explanation = c.q, c.a, c.ex
			r := Evaluate(it, Options{SkipGrading: true})
			if r.Disposition != c.want {
				t.Errorf("got %s want %s findings=%+v", r.Disposition, c.want, r.Findings)
			}
			if !hasCode(r, c.code) {
				t.Errorf("expected code %s, got %+v", c.code, r.Findings)
			}
		})
	}
}

func TestDeterministicMathVerification(t *testing.T) {
	wrong := baseItem()
	wrong.Question = "What is $2+2$?"
	wrong.Answer = "5"
	wrong.Explanation = "2 + 2 = 5."
	r := Evaluate(wrong, Options{SkipGrading: true})
	if r.Disposition != DispositionReject || !hasCode(r, DefectWrongAnswer) {
		t.Fatalf("wrong arithmetic key not caught: %s %+v", r.Disposition, r.Findings)
	}
	if r.Dimensions[DimMathematicalCorrectness].Score != 0 {
		t.Fatalf("math correctness dimension must fail hard")
	}

	deriv := baseItem()
	deriv.Question = "What is the derivative of $x^3$?"
	deriv.Answer = "3x^2"
	deriv.Explanation = "By the power rule the derivative is 3x^2."
	if r := Evaluate(deriv, Options{SkipGrading: true}); r.Disposition == DispositionReject {
		t.Fatalf("correct derivative rejected: %+v", r.Findings)
	}
	badDeriv := deriv
	badDeriv.Answer = "2x^3"
	if r := Evaluate(badDeriv, Options{SkipGrading: true}); r.Disposition != DispositionReject || !hasCode(r, DefectWrongAnswer) {
		t.Fatalf("wrong derivative key not caught: %s %+v", r.Disposition, r.Findings)
	}

	integral := baseItem()
	integral.Question = "What is the indefinite integral of $x^2$?"
	integral.Answer = "x^3/3 + C"
	integral.Explanation = "The antiderivative is x^3/3 + C."
	if r := Evaluate(integral, Options{SkipGrading: true}); r.Disposition == DispositionReject {
		t.Fatalf("correct integral rejected: %+v", r.Findings)
	}

	if !EquivalentExpressions("2*(x+1)", "2x+2") || !EquivalentExpressions("x^2-1", "(x-1)(x+1)") {
		t.Fatal("exact polynomial equivalence failed")
	}
	if EquivalentExpressions("x^2+1", "x^2-1") {
		t.Fatal("different polynomials reported equivalent")
	}
}

func TestGradingCompatibility(t *testing.T) {
	// Numeric router accepts equivalent forms and rejects wrong values.
	okItem := baseItem()
	okItem.Question = "What is one half of 1?"
	okItem.Answer = "1/2"
	okItem.Explanation = "One half is 1/2."
	if r := Evaluate(okItem, Options{}); r.Disposition == DispositionReject {
		t.Fatalf("healthy numeric grading rejected: %+v", r.Findings)
	}

	permissive := func(gt, expected, user string) grader.Result { return grader.Result{Correct: true, Score: 1} }
	r := Evaluate(okItem, Options{Grade: permissive})
	if r.Disposition != DispositionReject || !hasCode(r, DefectGradingPermissive) {
		t.Fatalf("permissive grader not caught: %s %+v", r.Disposition, r.Findings)
	}

	rejectsDecimal := func(gt, expected, user string) grader.Result {
		return grader.Result{Correct: strings.TrimSpace(user) == expected, Score: 1}
	}
	r = Evaluate(okItem, Options{Grade: rejectsDecimal})
	if !hasCode(r, DefectFormattingRejected) {
		t.Fatalf("equivalent decimal rejection not caught: %+v", r.Findings)
	}

	proof := baseItem()
	proof.GradingType = "numeric"
	proof.Question = "Prove that the sum of two even integers is even."
	proof.Answer = `{"version":1,"steps":["let a=2m","b=2n","sum=2(m+n)"]}`
	proof.Explanation = "Proof."
	r = Evaluate(proof, Options{SkipGrading: false})
	if r.Disposition != DispositionReject || !hasCode(r, DefectProofInNumericField) {
		t.Fatalf("proof in numeric field not caught: %s %+v", r.Disposition, r.Findings)
	}
}

func TestDuplicatesAndReport(t *testing.T) {
	items := []Item{
		{QuestionID: "1", ConceptID: "c", Question: "What is 1 + 1?", Answer: "2", Explanation: "2.", KPOrdinal: 1, GradingType: "numeric"},
		{QuestionID: "2", ConceptID: "c", Question: "What is 1 + 1?", Answer: "2", Explanation: "2.", KPOrdinal: 1, GradingType: "numeric"},
		{QuestionID: "3", ConceptID: "c", Question: "What is 2 + 3?", Answer: "5", Explanation: "5.", KPOrdinal: 1, GradingType: "numeric"},
		{QuestionID: "4", ConceptID: "c", Question: "What is 7 + 9?", Answer: "16", Explanation: "16.", KPOrdinal: 1, GradingType: "numeric"},
	}
	dups := DetectDuplicates(items)
	if len(dups) == 0 {
		t.Fatal("expected duplicate groups")
	}
	ev := NewEvaluator(Options{SkipGrading: true})
	results := make([]Result, len(items))
	for i, it := range items {
		results[i] = ev.Evaluate(it)
		_ = ev.Evaluate(it) // exercise cache hit
	}
	rep := Summarize(items, results, dups, ev.Stats())
	if rep.Totals.Inspected != 4 || rep.Cache.Hits < 4 {
		t.Fatalf("unexpected totals/cache: %+v %+v", rep.Totals, rep.Cache)
	}
	if len(rep.Duplicates) == 0 {
		t.Fatal("exact duplicate group missing from report")
	}
}

func TestCriticalMathOverridesOtherDimensions(t *testing.T) {
	it := baseItem()
	it.Question = "What is $2+2$?"
	it.Answer = "5"
	it.Explanation = "The answer is 5."
	r := Evaluate(it, Options{SkipGrading: true})
	if r.Dimensions[DimSemanticClarity].Score == 0 && r.Dimensions[DimMathematicalCorrectness].Score == 1 {
		t.Fatal("math failure must not be masked by clarity")
	}
	if r.Dimensions[DimMathematicalCorrectness].Score != 0 || !r.CriticalFailure || r.Disposition != DispositionReject {
		t.Fatalf("critical math failure must force reject: %+v", r)
	}
}

func TestProofEnvelopeSkipsSelfSubmissionAndRejectsMalformed(t *testing.T) {
	key := "{\"v\":1}" // structurally invalid envelope
	bad := baseItem()
	bad.GradingType = "proof"
	bad.Answer = key
	res := Evaluate(bad, Options{})
	if res.Disposition != DispositionReject {
		t.Fatalf("malformed proof envelope must reject: %+v", res)
	}
	found := false
	for _, f := range res.Findings {
		if f.Code == DefectInvalidAnswerSpec {
			found = true
		}
	}
	if !found {
		t.Fatalf("expected invalid_answer_spec, got %+v", res.Findings)
	}
}

func TestWordProblemsAndLatexDoNotTriggerFalseTautologyOrGrammar(t *testing.T) {
	pipe := baseItem()
	pipe.Question = "A pipe fills a tank in 3 hours and a drain empties it in 6 hours. With both open, how many hours does the tank take to fill? (enter a number)"
	pipe.Answer = "6"
	pipe.Explanation = "The net rate is 1/3 - 1/6 = 1/6 of the tank per hour."
	if r := Evaluate(pipe, Options{SkipGrading: true}); r.Disposition == DispositionReject {
		t.Fatalf("legitimate work problem rejected: %+v", r)
	}
	bakery := baseItem()
	bakery.Question = "A bakery has 3 trays with 11 muffins each. It sells 22 muffins. How many muffins are left?"
	bakery.Answer = "11"
	bakery.Explanation = "There are 3 times 11 = 33 muffins, and 33 - 22 = 11 remain."
	if r := Evaluate(bakery, Options{SkipGrading: true}); r.Disposition == DispositionReject {
		t.Fatalf("legitimate multi-step word problem rejected: %+v", r)
	}
	latex := baseItem()
	latex.Question = "An elliptical vector is $X=\\mu+A Z$. What is the variance of each coordinate?"
	latex.Answer = "49"
	latex.Explanation = "For \\(X=\\mu+A Z\\), \\(\\operatorname{Cov}(X)=\\frac1k A A^T\\). Each diagonal entry is \\(a^2/k\\)."
	if r := Evaluate(latex, Options{SkipGrading: true}); r.Disposition != DispositionPass {
		t.Fatalf("LaTeX A A^T should not look like a repeated English word: %+v", r)
	}
	coincidental := []Item{
		{Question: "A fundraiser has a goal of 900 dollars and has raised 450 dollars. How many dollars are still needed? (enter a number)", Answer: "450", Explanation: "900 - 450 = 450."},
		{Question: "A connected planar graph has 5 vertices and 8 edges. How many vertices does its planar dual have? (enter a number)", Answer: "5", Explanation: "F = E - V + 2 = 8 - 5 + 2 = 5."},
		{Question: "A quantity starts at 2 and doubles every 9 years. How many years pass during 2 doublings? (enter a number)", Answer: "18", Explanation: "2 doublings take 2 times 9 = 18 years."},
	}
	for _, item := range coincidental {
		if fs := detectTautology(item); len(fs) != 0 {
			t.Fatalf("coincidental number falsely called tautology: %q -> %+v", item.Question, fs)
		}
	}
}
