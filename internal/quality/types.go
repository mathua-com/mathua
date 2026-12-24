// Package quality evaluates assessment questions independently of any single
// generator package. It returns per-dimension judgements and an explicit
// disposition instead of collapsing quality into one opaque number.
package quality

import "time"

// PolicyVersion identifies the detector and scoring policy. It participates in
// cache keys so a policy change never reuses an old verdict.
const PolicyVersion = "2026-12-24.1"

type Category string

const (
	CategoryLogicalSemantic      Category = "A_logical_semantic"
	CategoryMathCorrectness      Category = "B_math_correctness"
	CategoryAssessmentDesign     Category = "C_assessment_design"
	CategoryAnswerGrading        Category = "D_answer_grading"
	CategoryLanguagePresentation Category = "E_language_presentation"
)

type DefectCode string

const (
	DefectTautology              DefectCode = "tautology"
	DefectCircularDefinition     DefectCode = "circular_definition"
	DefectAnswerLeakage          DefectCode = "answer_leakage"
	DefectRepetition             DefectCode = "repetition"
	DefectMissingInformation     DefectCode = "missing_information"
	DefectMultipleInterpretation DefectCode = "multiple_interpretations"
	DefectContradictoryPremise   DefectCode = "contradictory_premise"
	DefectInvalidPremise         DefectCode = "invalid_premise"
	DefectAmbiguousWording       DefectCode = "ambiguous_wording"

	DefectWrongAnswer           DefectCode = "wrong_answer"
	DefectInvalidTheorem        DefectCode = "invalid_theorem_application"
	DefectMissingAssumption     DefectCode = "missing_assumption"
	DefectUnitDimensionMismatch DefectCode = "unit_dimension_mismatch"
	DefectBoundaryCondition     DefectCode = "boundary_condition"
	DefectExplanationMismatch   DefectCode = "explanation_mismatch"

	DefectConceptMismatch    DefectCode = "concept_mismatch"
	DefectTooTrivial         DefectCode = "too_trivial"
	DefectGuessable          DefectCode = "guessable"
	DefectRemedialDependency DefectCode = "untaught_dependency"
	DefectLowDiscrimination  DefectCode = "low_discrimination"

	DefectInvalidAnswerSpec    DefectCode = "invalid_answer_spec"
	DefectGradingMismatch      DefectCode = "grading_mismatch"
	DefectGradingRejectsOwnKey DefectCode = "grader_rejects_own_key"
	DefectGradingPermissive    DefectCode = "grader_too_permissive"
	DefectFormattingRejected   DefectCode = "equivalent_format_rejected"
	DefectPrecisionTolerance   DefectCode = "precision_tolerance"
	DefectProofInNumericField  DefectCode = "proof_in_numeric_field"

	DefectGrammar              DefectCode = "grammar_fragment"
	DefectBrokenLatex          DefectCode = "broken_latex"
	DefectAmbiguousReference   DefectCode = "ambiguous_reference"
	DefectMissingDiagram       DefectCode = "missing_diagram"
	DefectRenderedSymbol       DefectCode = "rendered_symbol"
	DefectUnclearInstructions  DefectCode = "unclear_instructions"
	DefectPedagogicallyUseless DefectCode = "pedagogically_useless"
	DefectValidationError      DefectCode = "validation_error"
)

type Severity string

const (
	SeverityCritical Severity = "critical"
	SeverityHigh     Severity = "high"
	SeverityMedium   Severity = "medium"
	SeverityLow      Severity = "low"
)

type Dimension string

const (
	DimMathematicalCorrectness   Dimension = "mathematical_correctness"
	DimLogicalConsistency        Dimension = "logical_consistency"
	DimSemanticClarity           Dimension = "semantic_clarity"
	DimAnswerValidity            Dimension = "answer_validity"
	DimConceptAlignment          Dimension = "concept_alignment"
	DimPedagogicalUsefulness     Dimension = "pedagogical_usefulness"
	DimDifficultyAppropriateness Dimension = "difficulty_appropriateness"
	DimDiagnosticDiscrimination  Dimension = "diagnostic_discrimination"
	DimAnswerLeakage             Dimension = "answer_leakage"
	DimGradingCompatibility      Dimension = "grading_compatibility"
)

// AllDimensions is the fixed, ordered list of independent quality dimensions.
var AllDimensions = []Dimension{
	DimMathematicalCorrectness,
	DimLogicalConsistency,
	DimSemanticClarity,
	DimAnswerValidity,
	DimConceptAlignment,
	DimPedagogicalUsefulness,
	DimDifficultyAppropriateness,
	DimDiagnosticDiscrimination,
	DimAnswerLeakage,
	DimGradingCompatibility,
}

type DimensionResult struct {
	Score       float64 `json:"score"`
	Status      string  `json:"status"`
	Explanation string  `json:"explanation,omitempty"`
}

type Disposition string

const (
	DispositionPass        Disposition = "pass"
	DispositionWarning     Disposition = "warning"
	DispositionReject      Disposition = "reject"
	DispositionNeedsReview Disposition = "needs_review"
)

type Finding struct {
	Code                DefectCode `json:"code"`
	Category            Category   `json:"category"`
	Dimension           Dimension  `json:"dimension"`
	Severity            Severity   `json:"severity"`
	Message             string     `json:"message"`
	Evidence            string     `json:"evidence,omitempty"`
	SuggestedCorrection string     `json:"suggested_correction,omitempty"`
	RequiresHumanReview bool       `json:"requires_human_review"`
}

type FormalClaim struct {
	System      string `json:"system"`
	File        string `json:"file"`
	Declaration string `json:"declaration"`
	Statement   string `json:"statement"`
}

type DeepStatus string

const (
	DeepNotRun      DeepStatus = "not_run"
	DeepProved      DeepStatus = "proved"
	DeepRejected    DeepStatus = "rejected"
	DeepUnavailable DeepStatus = "unavailable"
)

type DeepResult struct {
	Status  DeepStatus `json:"status"`
	Message string     `json:"message,omitempty"`
}

// DeepVerifier checks only a formalisable proposition. It must never be used
// as evidence about prose clarity, pedagogy or semantic intent.
type DeepVerifier interface {
	Verify(claim FormalClaim) DeepResult
}

type Item struct {
	QuestionID         string            `json:"question_id,omitempty"`
	ConceptID          string            `json:"concept_id"`
	ConceptTitle       string            `json:"concept_title,omitempty"`
	ConceptDescription string            `json:"concept_description,omitempty"`
	Domain             string            `json:"domain,omitempty"`
	KPOrdinal          int               `json:"kp_ordinal,omitempty"`
	KPLabel            string            `json:"kp_label,omitempty"`
	Question           string            `json:"question"`
	Answer             string            `json:"answer"`
	Explanation        string            `json:"explanation,omitempty"`
	GradingType        string            `json:"grading_type,omitempty"`
	Source             string            `json:"source,omitempty"`
	Facts              map[string]string `json:"facts,omitempty"`
	Formal             *FormalClaim      `json:"formal,omitempty"`
	Version            int               `json:"version,omitempty"`
}

type Result struct {
	QuestionID          string                        `json:"question_id,omitempty"`
	ConceptID           string                        `json:"concept_id"`
	KPOrdinal           int                           `json:"kp_ordinal,omitempty"`
	PolicyVersion       string                        `json:"policy_version"`
	Disposition         Disposition                   `json:"disposition"`
	CriticalFailure     bool                          `json:"critical_failure"`
	Dimensions          map[Dimension]DimensionResult `json:"dimensions"`
	Findings            []Finding                     `json:"findings"`
	Explanation         string                        `json:"explanation"`
	SuggestedCorrection string                        `json:"suggested_correction,omitempty"`
	HumanReviewRequired bool                          `json:"human_review_required"`
	FormalVerification  *DeepResult                   `json:"formal_verification,omitempty"`
	Cached              bool                          `json:"cached,omitempty"`
	EvaluatedAt         time.Time                     `json:"evaluated_at"`
}

// ActiveAssessmentAllowed reports whether an item may be served to a learner.
// Warnings are non-blocking only when they have a clear correction and no
// critical correctness or answer-integrity failure. NeedsReview is quarantined.
func (r Result) ActiveAssessmentAllowed() bool {
	return r.Disposition == DispositionPass || r.Disposition == DispositionWarning
}

func (r Result) Quarantined() bool {
	return r.Disposition == DispositionReject || r.Disposition == DispositionNeedsReview
}
