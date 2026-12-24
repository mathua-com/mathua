package quality

import (
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"sort"
	"strings"
	"sync"
	"time"
)

type Options struct {
	Grade       GradeFunc
	SkipGrading bool
	Deep        DeepVerifier
}

// Evaluate runs the fast deterministic and semantic layers. Expensive formal
// verification is optional and records its result separately; it never
// certifies prose quality, pedagogy or unformalised semantics.
func Evaluate(item Item, opts Options) (res Result) {
	defer func() {
		if r := recover(); r != nil {
			res = Result{
				QuestionID: item.QuestionID, ConceptID: item.ConceptID, KPOrdinal: item.KPOrdinal,
				PolicyVersion: PolicyVersion, Dimensions: map[Dimension]DimensionResult{},
				Findings: []Finding{finding(DefectValidationError, CategoryMathCorrectness, DimMathematicalCorrectness,
					SeverityCritical, "the quality evaluator could not validate this item safely",
					fmt.Sprintf("panic: %v", r), "Inspect the malformed question, answer or explanation and repair the record.")},
				Disposition: DispositionReject, CriticalFailure: true, HumanReviewRequired: true,
				SuggestedCorrection: "Inspect the malformed question, answer or explanation and repair the record.",
				EvaluatedAt:         time.Now().UTC(),
			}
			for _, d := range AllDimensions {
				res.Dimensions[d] = DimensionResult{Score: 0, Status: "fail"}
			}
		}
	}()
	res = Result{
		QuestionID:    item.QuestionID,
		ConceptID:     item.ConceptID,
		KPOrdinal:     item.KPOrdinal,
		PolicyVersion: PolicyVersion,
		Dimensions:    map[Dimension]DimensionResult{},
		Findings:      []Finding{},
		EvaluatedAt:   time.Now().UTC(),
	}
	for _, d := range AllDimensions {
		res.Dimensions[d] = DimensionResult{Score: 1.0, Status: "pass"}
	}

	add := func(fs ...Finding) {
		for _, f := range fs {
			dup := false
			for _, old := range res.Findings {
				if old.Code == f.Code && old.Message == f.Message && old.Evidence == f.Evidence {
					dup = true
					break
				}
			}
			if !dup {
				res.Findings = append(res.Findings, f)
			}
		}
	}

	// Fast structural/semantic checks.
	add(detectCircularOrMissing(item)...)
	add(detectTautology(item)...)
	add(detectPremiseContradictions(item)...)
	add(detectExplanationMismatch(item)...)
	add(detectConceptMismatch(item)...)
	add(detectLanguage(item)...)

	// Deterministic mathematical verification.
	mathFindings := verifyItemMath(item)
	add(mathFindings...)
	mathVerified := len(mathFindings) > 0 || deterministicMathCheckAvailable(item)
	if mathVerified && len(mathFindings) == 0 {
		res.Dimensions[DimMathematicalCorrectness] = DimensionResult{Score: 1.0, Status: "pass",
			Explanation: "independent deterministic evaluation agrees with the answer key"}
	} else if !mathVerified {
		res.Dimensions[DimMathematicalCorrectness] = DimensionResult{Score: 0.8, Status: "partial",
			Explanation: "no closed-form independent check was available; logical checks and grader consistency applied"}
	}

	// Grading compatibility is a separate axis from mathematical correctness.
	gradingUnavailable := false
	if opts.SkipGrading {
		gradingUnavailable = true
		res.Dimensions[DimGradingCompatibility] = DimensionResult{Score: 0.7, Status: "unverified",
			Explanation: "grading compatibility check was skipped by configuration"}
	} else {
		if item.GradingType == "" {
			gradingUnavailable = true
			res.Dimensions[DimGradingCompatibility] = DimensionResult{Score: 0.7, Status: "unverified",
				Explanation: "no grading type metadata was supplied"}
		} else {
			gfs := checkGrading(item, opts.Grade)
			add(gfs...)
			if len(gfs) == 0 && gradingRuntimeUnavailable(item, opts.Grade) {
				gradingUnavailable = true
				res.Dimensions[DimGradingCompatibility] = DimensionResult{Score: 0.7, Status: "unverified",
					Explanation: "the symbolic grading runtime was unavailable"}
			}
		}
	}
	_ = gradingUnavailable

	// Optional formal verification of a proposition.
	if item.Formal != nil && opts.Deep != nil {
		dr := opts.Deep.Verify(*item.Formal)
		res.FormalVerification = &dr
		if dr.Status == DeepRejected {
			add(finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityHigh,
				"formal verification did not accept the stated proposition",
				fmt.Sprintf("%s:%s: %s", item.Formal.File, item.Formal.Declaration, dr.Message),
				"Review the formal statement and its relation to the prose question; a failed or unfinished formal check is not proof of falsehood."))
		}
	}

	// Apply findings to dimensions and compute the disposition. Critical
	// correctness failures always reject, independent of other scores.
	order := map[Severity]int{SeverityLow: 1, SeverityMedium: 2, SeverityHigh: 3, SeverityCritical: 4}
	reject := false
	needsReview := false
	humanReview := false
	for _, f := range res.Findings {
		if f.Severity == SeverityCritical {
			res.CriticalFailure = true
			reject = true
		}
		if f.RequiresHumanReview || f.Severity == SeverityHigh {
			needsReview = true
		}
		if f.RequiresHumanReview {
			humanReview = true
		}
		d := res.Dimensions[f.Dimension]
		target := 1.0
		status := "pass"
		switch f.Severity {
		case SeverityCritical:
			target, status = 0.0, "fail"
		case SeverityHigh:
			target, status = 0.25, "fail"
		case SeverityMedium:
			target, status = 0.6, "warning"
		case SeverityLow:
			target, status = 0.85, "warning"
		}
		if order[f.Severity] >= 3 || d.Score > target {
			if d.Score > target {
				d.Score = target
				d.Status = status
			}
		}
		if d.Explanation == "" {
			d.Explanation = f.Message
		} else if f.Severity == SeverityCritical || f.Severity == SeverityHigh {
			d.Explanation = f.Message
		}
		res.Dimensions[f.Dimension] = d
	}

	// Metadata-sensitive dimensions.
	if item.ConceptTitle == "" && item.ConceptDescription == "" {
		d := res.Dimensions[DimConceptAlignment]
		if d.Score > 0.75 {
			d.Score = 0.75
		}
		if d.Status == "pass" {
			d.Status = "partial"
			d.Explanation = "no concept title or knowledge-point description was supplied for alignment review"
		}
		res.Dimensions[DimConceptAlignment] = d
	}
	if item.KPOrdinal == 0 || item.KPOrdinal > 3 {
		d := res.Dimensions[DimDifficultyAppropriateness]
		if d.Score > 0.75 {
			d.Score = 0.75
		}
		if d.Status == "pass" {
			d.Status = "partial"
			d.Explanation = "no knowledge-point ordinal was supplied"
		}
		res.Dimensions[DimDifficultyAppropriateness] = d
	}
	// Yes/no items have a 50 percent guess floor; record low discrimination
	// without automatically rejecting a legitimate conceptual check.
	if a := strings.ToLower(strings.TrimSpace(item.Answer)); a == "yes" || a == "no" || a == "true" || a == "false" {
		d := res.Dimensions[DimDiagnosticDiscrimination]
		if d.Score > 0.55 {
			d.Score = 0.55
			if d.Status == "pass" {
				d.Status = "limited"
				d.Explanation = "binary answer has a 50 percent guess floor"
			}
		}
		res.Dimensions[DimDiagnosticDiscrimination] = d
	}

	if reject {
		res.Disposition = DispositionReject
	} else if needsReview {
		res.Disposition = DispositionNeedsReview
	} else if len(res.Findings) > 0 {
		res.Disposition = DispositionWarning
	} else {
		res.Disposition = DispositionPass
	}
	res.HumanReviewRequired = humanReview || res.Disposition == DispositionNeedsReview
	if res.CriticalFailure {
		res.HumanReviewRequired = true
	}

	// Human-readable summary and correction suggestion.
	if len(res.Findings) == 0 {
		res.Explanation = "no defects detected by the deterministic quality policy"
	} else {
		parts := make([]string, 0, len(res.Findings))
		for _, f := range res.Findings {
			parts = append(parts, fmt.Sprintf("[%s/%s] %s", f.Severity, f.Code, f.Message))
		}
		res.Explanation = strings.Join(parts, "; ")
		for _, f := range res.Findings {
			if f.SuggestedCorrection != "" {
				res.SuggestedCorrection = f.SuggestedCorrection
				break
			}
		}
	}
	// Stable order of findings: severity descending, then code.
	sort.SliceStable(res.Findings, func(i, j int) bool {
		si, sj := order[res.Findings[i].Severity], order[res.Findings[j].Severity]
		if si != sj {
			return si > sj
		}
		return res.Findings[i].Code < res.Findings[j].Code
	})
	return res
}

func deterministicMathCheckAvailable(item Item) bool {
	if extractExpressionCandidate(item.Question) != "" {
		if _, ok := evalArithmetic(extractExpressionCandidate(item.Question)); ok {
			return true
		}
	}
	q := strings.ToLower(item.Question)
	if strings.Contains(q, "derivative") || strings.Contains(q, "d/dx") ||
		(strings.Contains(q, "integral") && strings.Contains(q, "x")) ||
		(strings.Contains(q, "solve") && strings.Contains(q, "x")) {
		return true
	}
	if item.Facts != nil {
		if _, ok := item.Facts["answer"]; ok {
			return true
		}
	}
	return false
}

func gradingRuntimeUnavailable(item Item, grade GradeFunc) bool {
	if item.GradingType == "" {
		return false
	}
	if grade == nil {
		// The router reports Unavailable when SymPy is absent; test with the
		// key itself.
		r := graderResult(item, nil)
		return r.Unavailable
	}
	// A supplied custom grader is assumed available; its own result was
	// already checked in checkGrading.
	return false
}

// CacheStats exposes cache effectiveness for admin and audit reports.
type CacheStats struct {
	Hits   int `json:"hits"`
	Misses int `json:"misses"`
	Size   int `json:"size"`
}

// Evaluator caches verdicts by content and policy version. The deterministic
// layer is cheap, but the same audit and admin views request the same verdicts
// repeatedly and cached semantic/deep results must never be recomputed with a
// different policy version silently.
type Evaluator struct {
	mu    sync.Mutex
	cache map[string]Result
	hits  int
	miss  int
	opts  Options
}

func NewEvaluator(opts Options) *Evaluator {
	return &Evaluator{cache: map[string]Result{}, opts: opts}
}

func (e *Evaluator) WithOptions(opts Options) {
	e.mu.Lock()
	e.opts = opts
	e.mu.Unlock()
}

func cacheKey(item Item) string {
	cp := item
	// Facts map order is not stable in JSON, so encode through a canonical
	// wrapper after setting the policy version.
	b, _ := json.Marshal(struct {
		V    string `json:"v"`
		Item Item   `json:"item"`
	}{PolicyVersion, cp})
	sum := sha256.Sum256(b)
	return hex.EncodeToString(sum[:])
}

func (e *Evaluator) Evaluate(item Item) Result {
	return e.EvaluateWithOptions(item, e.opts)
}

// EvaluateWithOptions evaluates with an explicit option set and caches under a
// key that distinguishes grading and deep-verification availability.
func (e *Evaluator) EvaluateWithOptions(item Item, opts Options) Result {
	key := cacheKey(item) + fmt.Sprintf("|s=%t|g=%t|d=%t", opts.SkipGrading, opts.Grade != nil, opts.Deep != nil)
	e.mu.Lock()
	if res, ok := e.cache[key]; ok {
		e.hits++
		e.mu.Unlock()
		res.Cached = true
		return res
	}
	e.miss++
	e.mu.Unlock()

	res := Evaluate(item, opts)
	e.mu.Lock()
	e.cache[key] = res
	e.mu.Unlock()
	return res
}

func (e *Evaluator) Stats() CacheStats {
	e.mu.Lock()
	defer e.mu.Unlock()
	return CacheStats{Hits: e.hits, Misses: e.miss, Size: len(e.cache)}
}

func (e *Evaluator) Clear() {
	e.mu.Lock()
	e.cache = map[string]Result{}
	e.hits, e.miss = 0, 0
	e.mu.Unlock()
}
