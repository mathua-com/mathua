package quality

import (
	"fmt"
	"math"
	"strconv"
	"strings"

	"github.com/chuma-beep/mathua/internal/grader"
	"github.com/chuma-beep/mathua/internal/proof"
)

// GradeFunc lets a caller supply a custom grader, for example a
// generator.GradedGenerator's own Grade method, without importing the
// generator package here.
type GradeFunc func(gradingType, expected, userAnswer string) grader.Result

func checkGrading(item Item, grade GradeFunc) []Finding {
	if strings.TrimSpace(item.Answer) == "" {
		return nil // already reported as invalid answer specification
	}
	gt := item.GradingType
	if gt == "" {
		return nil
	}
	if gt == string(grader.GradingNumeric) && looksLikeProofPayload(item.Answer) {
		return []Finding{finding(DefectProofInNumericField, CategoryAnswerGrading, DimGradingCompatibility, SeverityCritical,
			"a proof envelope is being graded by a numeric field", "answer looks like a structured proof payload",
			"Set the grading type to proof or route the item through the proof grader.")}
	}
	if gt == string(grader.GradingProof) {
		env, err := proof.ParseEnvelope([]byte(item.Answer))
		if err != nil || proof.ValidateEnvelope(env) != nil {
			return []Finding{finding(DefectInvalidAnswerSpec, CategoryAnswerGrading, DimAnswerValidity, SeverityCritical,
				"the proof answer key is not a valid proof envelope", item.Answer,
				"Emit a valid proof envelope with a public item and matching private key.")}
		}
		return nil
	}
	if strings.Contains(item.Answer, "/0") || strings.Contains(item.Answer, "\\frac{") && strings.Contains(item.Answer, "}{0}") {
		return []Finding{finding(DefectInvalidAnswerSpec, CategoryAnswerGrading, DimAnswerValidity, SeverityCritical,
			"the answer key contains division by zero", item.Answer,
			"Replace the key with a defined value or make the question ask why it is undefined.")}
	}
	if grade == nil {
		grade = func(gradingType, expected, userAnswer string) grader.Result {
			router := grader.NewRouter()
			return router.Grade(grader.GradingType(gradingType), expected, userAnswer)
		}
	}
	var out []Finding
	own := grade(gt, item.Answer, item.Answer)
	if own.Unavailable {
		// Missing optional symbolic runtime is infrastructure state, not a
		// defect in the question. The dimension records that it was not
		// verified rather than pretending it passed.
		return nil
	}
	if !own.Correct {
		out = append(out, finding(DefectGradingRejectsOwnKey, CategoryAnswerGrading, DimGradingCompatibility, SeverityCritical,
			"the grader rejects the item's own answer key",
			fmt.Sprintf("grading_type=%s key=%q feedback=%q", gt, item.Answer, own.Feedback),
			"Align the answer key with the grader or fix the grading type."))
		return out
	}
	// Empty submission must never be accepted.
	empty := grade(gt, item.Answer, "")
	if !empty.Unavailable && empty.Correct {
		out = append(out, finding(DefectGradingPermissive, CategoryAnswerGrading, DimGradingCompatibility, SeverityCritical,
			"the grader accepts an empty answer as correct",
			fmt.Sprintf("grading_type=%s key=%q", gt, item.Answer),
			"Reject empty input before comparing."))
	}
	// A clearly unrelated wrong response must not be accepted.
	wrong := clearlyWrongAnswer(item.Answer, gt)
	if wrong != "" {
		res := grade(gt, item.Answer, wrong)
		if !res.Unavailable && res.Correct {
			out = append(out, finding(DefectGradingPermissive, CategoryAnswerGrading, DimGradingCompatibility, SeverityCritical,
				"the grader accepts a clearly wrong answer as equivalent to the key",
				fmt.Sprintf("grading_type=%s key=%q wrong=%q", gt, item.Answer, wrong),
				"Restrict equivalence to mathematically equivalent forms."))
		}
	}
	// Whitespace around a numeric key should not reject a learner.
	if gt == string(grader.GradingNumeric) {
		padded := "  " + item.Answer + "  "
		res := grade(gt, item.Answer, padded)
		if !res.Unavailable && !res.Correct {
			out = append(out, finding(DefectFormattingRejected, CategoryAnswerGrading, DimGradingCompatibility, SeverityMedium,
				"the numeric grader rejects surrounding whitespace", fmt.Sprintf("key=%q", item.Answer),
				"Trim whitespace before numeric parsing."))
		}
		if av, ok := numericAnswer(item.Answer); ok {
			// Accept decimal and fraction equivalents when the key is a simple
			// fraction, and accept an exact integer written as a decimal.
			if strings.Contains(item.Answer, "/") {
				dec := strconv.FormatFloat(av, 'f', 10, 64)
				dec = strings.TrimRight(strings.TrimRight(dec, "0"), ".")
				if dec != "" {
					r := grade(gt, item.Answer, dec)
					if !r.Unavailable && !r.Correct {
						out = append(out, finding(DefectFormattingRejected, CategoryAnswerGrading, DimGradingCompatibility, SeverityMedium,
							"the grader rejects an equivalent decimal for a fractional key",
							fmt.Sprintf("key=%q decimal=%q", item.Answer, dec),
							"Accept equivalent decimal and fraction forms within tolerance."))
					}
				}
			}
			if math.Trunc(av) == av && reCompile(`^-?\d+$`).MatchString(strings.TrimSpace(item.Answer)) {
				dec := strconv.FormatFloat(av, 'f', 1, 64)
				r := grade(gt, item.Answer, dec)
				if !r.Unavailable && !r.Correct {
					out = append(out, finding(DefectFormattingRejected, CategoryAnswerGrading, DimGradingCompatibility, SeverityMedium,
						"the grader rejects an integer key written with a trailing zero",
						fmt.Sprintf("key=%q test=%q", item.Answer, dec),
						"Compare numerically rather than as strings."))
				}
			}
		}
	}
	// Precision/tolerance sanity: for a non-integer numeric key, a nearby
	// value rounded to the key's displayed precision must be accepted, while
	// a value far outside a sensible tolerance must be rejected.
	if gt == string(grader.GradingNumeric) {
		if av, ok := numericAnswer(item.Answer); ok && !strings.Contains(item.Answer, "/") && strings.Contains(item.Answer, ".") &&
			reCompile(`(?i)\b(?:round|rounded|estimate|approximate|nearest|decimal places?|significant figures?)\b`).MatchString(item.Question) {
			trim := strings.TrimSpace(item.Answer)
			decimals := len(trim) - strings.Index(trim, ".") - 1
			unit := math.Pow10(-decimals)
			near := strconv.FormatFloat(av+0.25*unit, 'f', decimals+1, 64)
			r := grade(gt, item.Answer, near)
			if !r.Unavailable && !r.Correct {
				out = append(out, finding(DefectPrecisionTolerance, CategoryAnswerGrading, DimGradingCompatibility, SeverityMedium,
					"the numeric tolerance rejects a value within the displayed precision",
					fmt.Sprintf("key=%q near=%q", item.Answer, near),
					"Use a tolerance tied to the key's last displayed decimal place."))
			}
			far := strconv.FormatFloat(av+10, 'f', decimals, 64)
			rf := grade(gt, item.Answer, far)
			if !rf.Unavailable && rf.Correct {
				out = append(out, finding(DefectGradingPermissive, CategoryAnswerGrading, DimGradingCompatibility, SeverityCritical,
					"the numeric grader accepts a value far outside tolerance",
					fmt.Sprintf("key=%q far=%q", item.Answer, far),
					"Tighten tolerance relative to the key's precision."))
			}
		}
	}
	return out
}

// graderResult probes the configured grader with the key itself. It is used
// only to distinguish a missing optional runtime from a real defect.
func graderResult(item Item, grade GradeFunc) grader.Result {
	if item.GradingType == "" {
		return grader.Result{Unavailable: true}
	}
	if grade == nil {
		router := grader.NewRouter()
		return router.Grade(grader.GradingType(item.GradingType), item.Answer, item.Answer)
	}
	return grade(item.GradingType, item.Answer, item.Answer)
}

func looksLikeProofPayload(answer string) bool {
	a := strings.TrimSpace(answer)
	if strings.HasPrefix(a, "{") && (strings.Contains(a, `"steps"`) || strings.Contains(a, `"required_steps"`) || strings.Contains(a, `"version"`) || strings.Contains(a, "assumption")) {
		return true
	}
	return strings.Contains(a, "Proof") && strings.Contains(a, "\n")
}

func clearlyWrongAnswer(answer, gt string) string {
	a := strings.TrimSpace(strings.ToLower(answer))
	switch a {
	case "yes":
		return "no"
	case "no":
		return "yes"
	case "true":
		return "false"
	case "false":
		return "true"
	}
	if gt == string(grader.GradingNumeric) {
		if v, ok := numericAnswer(answer); ok {
			w := v + 7.25
			return strconv.FormatFloat(w, 'f', -1, 64)
		}
	}
	if gt == string(grader.GradingOrdering) || gt == string(grader.GradingTuple) || gt == string(grader.GradingComparison) {
		if gt == string(grader.GradingComparison) {
			if a == ">" {
				return "<"
			}
			return ">"
		}
		return "999999, 888888"
	}
	return "completely_wrong_unrelated_response_zzz"
}
