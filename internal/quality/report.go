package quality

import (
	"sort"
	"time"
)

type Totals struct {
	Inspected   int `json:"inspected"`
	Pass        int `json:"pass"`
	Warning     int `json:"warning"`
	Reject      int `json:"reject"`
	NeedsReview int `json:"needs_review"`
	Critical    int `json:"critical_failures"`
}

func (t *Totals) add(d Disposition, critical bool) {
	t.Inspected++
	switch d {
	case DispositionPass:
		t.Pass++
	case DispositionWarning:
		t.Warning++
	case DispositionReject:
		t.Reject++
	case DispositionNeedsReview:
		t.NeedsReview++
	}
	if critical {
		t.Critical++
	}
}

type ConceptSummary struct {
	ConceptID   string         `json:"concept_id"`
	Label       string         `json:"label,omitempty"`
	Domain      string         `json:"domain,omitempty"`
	Totals      Totals         `json:"totals"`
	Defects     map[string]int `json:"defects,omitempty"`
	HighRisk    bool           `json:"high_risk"`
	Examples    []string       `json:"examples,omitempty"`
	Corrections []string       `json:"suggested_corrections,omitempty"`
}

type DomainSummary struct {
	Totals  Totals         `json:"totals"`
	Defects map[string]int `json:"defects,omitempty"`
}

type QuarantineRecord struct {
	QuestionID          string      `json:"question_id,omitempty"`
	ConceptID           string      `json:"concept_id"`
	KPOrdinal           int         `json:"kp_ordinal,omitempty"`
	Source              string      `json:"source,omitempty"`
	Disposition         Disposition `json:"disposition"`
	OriginalQuestion    string      `json:"original_question"`
	OriginalAnswer      string      `json:"original_answer"`
	OriginalExplanation string      `json:"original_explanation,omitempty"`
	QualityExplanation  string      `json:"quality_explanation,omitempty"`
	Explanation         string      `json:"explanation"`
	DefectCodes         []string    `json:"defect_codes"`
	Findings            []Finding   `json:"findings"`
	SuggestedCorrection string      `json:"suggested_correction,omitempty"`
	ResolutionStatus    string      `json:"resolution_status"`
	HumanReviewRequired bool        `json:"human_review_required"`
}

type AuditReport struct {
	GeneratedAt        time.Time                 `json:"generated_at"`
	PolicyVersion      string                    `json:"policy_version"`
	Totals             Totals                    `json:"totals"`
	BySource           map[string]Totals         `json:"by_source"`
	DefectsByCategory  map[string]int            `json:"defects_by_category"`
	DefectsByCode      map[string]int            `json:"defects_by_code"`
	ByDomain           map[string]DomainSummary  `json:"by_domain"`
	ByConcept          map[string]ConceptSummary `json:"by_concept"`
	HighRiskConcepts   []string                  `json:"high_risk_concepts"`
	Duplicates         []DuplicateGroup          `json:"duplicates,omitempty"`
	NearDuplicates     []DuplicateGroup          `json:"near_duplicates,omitempty"`
	InvalidAnswerSpecs int                       `json:"invalid_answer_specs"`
	Quarantined        []QuarantineRecord        `json:"quarantined"`
	WarningRecords     []QuarantineRecord        `json:"warning_records,omitempty"`
	Cache              CacheStats                `json:"cache"`
	Notes              []string                  `json:"notes,omitempty"`
}

// Summarize builds an aggregate report while keeping the per-dimension results
// and findings for every quarantined item. It never grounds the disposition in
// an average score.
func Summarize(items []Item, results []Result, dups []DuplicateGroup, cache CacheStats) AuditReport {
	rep := AuditReport{
		GeneratedAt:       time.Now().UTC(),
		PolicyVersion:     PolicyVersion,
		BySource:          map[string]Totals{},
		DefectsByCategory: map[string]int{},
		DefectsByCode:     map[string]int{},
		ByDomain:          map[string]DomainSummary{},
		ByConcept:         map[string]ConceptSummary{},
		Cache:             cache,
	}
	for i, r := range results {
		item := items[i]
		src := item.Source
		if src == "" {
			src = "unknown"
		}
		st := rep.BySource[src]
		st.add(r.Disposition, r.CriticalFailure)
		rep.BySource[src] = st
		rep.Totals.add(r.Disposition, r.CriticalFailure)

		cs := rep.ByConcept[item.ConceptID]
		cs.ConceptID = item.ConceptID
		if item.ConceptTitle != "" {
			cs.Label = item.ConceptTitle
		}
		if item.Domain != "" {
			cs.Domain = item.Domain
		}
		cs.Totals.add(r.Disposition, r.CriticalFailure)
		if r.Quarantined() {
			cs.HighRisk = true
		}
		if cs.Defects == nil {
			cs.Defects = map[string]int{}
		}
		ds := rep.ByDomain[item.Domain]
		if ds.Defects == nil {
			ds.Defects = map[string]int{}
		}
		for _, f := range r.Findings {
			rep.DefectsByCategory[string(f.Category)]++
			rep.DefectsByCode[string(f.Code)]++
			cs.Defects[string(f.Code)]++
			ds.Defects[string(f.Code)]++
			if f.Code == DefectInvalidAnswerSpec || f.Code == DefectGradingRejectsOwnKey {
				rep.InvalidAnswerSpecs++
			}
		}
		ds.Totals.add(r.Disposition, r.CriticalFailure)
		rep.ByDomain[item.Domain] = ds
		if len(cs.Examples) < 3 && r.Quarantined() {
			cs.Examples = append(cs.Examples, item.Question+" -> "+item.Answer)
		}
		if len(cs.Corrections) < 3 && r.SuggestedCorrection != "" && r.Quarantined() {
			cs.Corrections = append(cs.Corrections, r.SuggestedCorrection)
		}
		rep.ByConcept[item.ConceptID] = cs
		if len(r.Findings) > 0 {
			codes := make([]string, 0, len(r.Findings))
			seen := map[string]bool{}
			for _, f := range r.Findings {
				if !seen[string(f.Code)] {
					seen[string(f.Code)] = true
					codes = append(codes, string(f.Code))
				}
			}
			rec := QuarantineRecord{
				QuestionID: item.QuestionID, ConceptID: item.ConceptID, KPOrdinal: item.KPOrdinal,
				Source: src, Disposition: r.Disposition, OriginalQuestion: item.Question,
				OriginalAnswer: item.Answer, OriginalExplanation: item.Explanation,
				QualityExplanation: r.Explanation, Explanation: item.Explanation, DefectCodes: codes,
				Findings: r.Findings, SuggestedCorrection: r.SuggestedCorrection,
				HumanReviewRequired: r.HumanReviewRequired,
			}
			if r.Quarantined() {
				rec.ResolutionStatus = "quarantined_pending_review"
				if r.Disposition == DispositionReject && len(r.Findings) > 0 && !r.HumanReviewRequired {
					rec.ResolutionStatus = "rejected_auto_correction_required"
				}
				rep.Quarantined = append(rep.Quarantined, rec)
			} else {
				rec.ResolutionStatus = "warning_logged"
				rep.WarningRecords = append(rep.WarningRecords, rec)
			}
		}
	}
	for _, g := range dups {
		if g.Kind == DuplicateExact {
			rep.Duplicates = append(rep.Duplicates, g)
		} else {
			rep.NearDuplicates = append(rep.NearDuplicates, g)
		}
	}
	for id, cs := range rep.ByConcept {
		if cs.HighRisk {
			rep.HighRiskConcepts = append(rep.HighRiskConcepts, id)
		}
		rep.ByConcept[id] = cs
	}
	sort.Strings(rep.HighRiskConcepts)
	return rep
}
