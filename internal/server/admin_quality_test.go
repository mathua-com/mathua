package server

import (
	"testing"

	"github.com/chuma-beep/mathua/internal/quality"
	"github.com/chuma-beep/mathua/internal/storage"
)

func TestReportQualityPayloadExposesAuditFields(t *testing.T) {
	s := &Server{}
	report := &storage.QuestionReport{
		ID:          7,
		ConceptID:   "prob.mv.wishart",
		Question:    "A Wishart matrix has 57 degrees of freedom. How many degrees of freedom does it have?",
		Expected:    "57",
		GradingType: "numeric",
		AnswerGiven: "57",
		Reason:      "ambiguous",
		Status:      "open",
		Source:      "generator",
		Explanation: "The degrees of freedom is 57.",
	}
	res := s.evaluateReportQuality(quality.NewEvaluator(quality.Options{}), report)
	if res.Disposition != quality.DispositionReject {
		t.Fatalf("expected reported tautology to reject, got %s", res.Disposition)
	}
	payload := reportQualityPayload(report, res)
	for _, key := range []string{
		"defect_categories", "defect_codes", "original_question", "expected_answer",
		"actual_learner_answer", "concept_id", "validation_findings",
		"dimension_scores", "recommended_correction", "resolution_status",
	} {
		if _, ok := payload[key]; !ok {
			t.Errorf("quality payload missing %q", key)
		}
	}
	if payload["original_question"] != report.Question || payload["expected_answer"] != report.Expected || payload["actual_learner_answer"] != report.AnswerGiven {
		t.Fatalf("quality payload did not preserve report fields: %#v", payload)
	}
}
