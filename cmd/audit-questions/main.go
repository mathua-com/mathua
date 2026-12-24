// Command audit-questions inspects every question source the platform knows
// about and writes a structured quality report. It is deterministic, local and
// free of external AI dependencies.
package main

import (
	"database/sql"
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sort"
	"strings"

	_ "github.com/mattn/go-sqlite3"

	"github.com/chuma-beep/mathua/internal/concepts"
	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/generator/all"
	"github.com/chuma-beep/mathua/internal/grader"
	"github.com/chuma-beep/mathua/internal/latex"
	"github.com/chuma-beep/mathua/internal/quality"
	"github.com/chuma-beep/mathua/internal/reasoning"
)

func main() {
	conceptsDir := flag.String("concepts", "data/concepts", "concept metadata directory")
	sample := flag.Int("sample", 1, "generated draws per knowledge point")
	outPath := flag.String("out", "reports/question-audit.json", "output JSON report")
	dbPath := flag.String("db", "mathua.db", "SQLite database with curated/imported questions (optional)")
	noGrading := flag.Bool("no-grading", false, "skip deterministic grading compatibility probes")
	includeReasoning := flag.Bool("include-reasoning", true, "include Reasoning Lab exercises")
	filter := flag.String("concept", "", "comma-separated concept IDs to inspect only")
	flag.Parse()

	dag, err := concepts.LoadDir(*conceptsDir)
	if err != nil {
		log.Fatalf("load concepts: %v", err)
	}
	filterSet := map[string]bool{}
	for _, id := range strings.Split(*filter, ",") {
		if id = strings.TrimSpace(id); id != "" {
			filterSet[id] = true
		}
	}
	reg := generator.NewRegistry()
	all.Register(reg)

	ev := quality.NewEvaluator(quality.Options{SkipGrading: *noGrading})
	var items []quality.Item
	var results []quality.Result
	seenIDs := map[string]bool{}

	evalOne := func(item quality.Item) {
		if item.QuestionID != "" {
			if seenIDs[item.QuestionID] {
				return
			}
			seenIDs[item.QuestionID] = true
		}
		opts := quality.Options{SkipGrading: *noGrading}
		if g, err := reg.Get(item.ConceptID); err == nil {
			if gg, ok := g.(generator.GradedGenerator); ok {
				opts.Grade = gradeAdapter(gg)
			}
		}
		ev.WithOptions(opts)
		r := ev.Evaluate(item)
		items = append(items, item)
		results = append(results, r)
	}

	for _, cid := range reg.Concepts() {
		if len(filterSet) > 0 && !filterSet[cid] {
			continue
		}
		c := dag.Concept(cid)
		gen, _ := reg.Get(cid)
		kpCount := 3
		if c != nil && len(c.KnowledgePoints) > kpCount {
			kpCount = len(c.KnowledgePoints)
		}
		for kp := 1; kp <= kpCount; kp++ {
			for draw := 0; draw < *sample; draw++ {
				p := gen.Generate(generator.GeneratorContext{Difficulty: 0.5, KPOrdinal: kp})
				// Mirror registry normalisation without running the quality gate.
				p.Question = latex.Canonicalize(p.Question, latex.Generators)
				gt := p.GradingType
				if gt == "" && c != nil {
					gt = c.GradingType
				}
				item := quality.Item{
					QuestionID:  fmt.Sprintf("%s:kp%d:%d", cid, kp, draw),
					ConceptID:   cid,
					KPLabel:     kpLabel(c, kp),
					KPOrdinal:   kp,
					Question:    p.Question,
					Answer:      p.Answer,
					Explanation: p.Explanation,
					GradingType: gt,
					Source:      "generator",
					Facts:       p.Facts,
				}
				if c != nil {
					item.ConceptTitle = c.Label
					item.Domain = c.Domain
				}
				evalOne(item)
			}
		}
	}

	if *dbPath != "" {
		if _, err := os.Stat(*dbPath); err == nil {
			itemsDB, resultsDB := auditCurated(*dbPath, dag, ev, *noGrading, filterSet)
			items = append(items, itemsDB...)
			results = append(results, resultsDB...)
		}
	}

	if *includeReasoning {
		itemsR, resultsR := auditReasoning(dag, ev, *noGrading, filterSet)
		items = append(items, itemsR...)
		results = append(results, resultsR...)
	}

	dups := quality.DetectDuplicates(items)
	report := quality.Summarize(items, results, dups, ev.Stats())
	report.Notes = append(report.Notes,
		fmt.Sprintf("Generated draws: %d per knowledge point across %d registered concepts.", *sample, len(reg.Concepts())),
		"Deterministic checks cover formal arithmetic, polynomial calculus, premises, semantic tautology, leakage, concept alignment, language, grading compatibility and duplicates. Human semantic review is still required for free-text/proof claims not formalised.")
	if *noGrading {
		report.Notes = append(report.Notes, "Grading compatibility probes were skipped in this run.")
	}
	if len(filterSet) > 0 {
		report.Notes = append(report.Notes, "Concept filter was applied; counts are for the filtered subset.")
	}

	if err := os.MkdirAll(filepath.Dir(*outPath), 0o755); err != nil {
		log.Fatalf("mkdir report: %v", err)
	}
	data, err := json.MarshalIndent(report, "", "  ")
	if err != nil {
		log.Fatalf("marshal report: %v", err)
	}
	if err := os.WriteFile(*outPath, data, 0o644); err != nil {
		log.Fatalf("write report: %v", err)
	}
	fmt.Printf("inspected=%d pass=%d warning=%d reject=%d needs_review=%d critical=%d\n",
		report.Totals.Inspected, report.Totals.Pass, report.Totals.Warning, report.Totals.Reject, report.Totals.NeedsReview, report.Totals.Critical)
	fmt.Printf("duplicates=%d near_duplicates=%d high_risk_concepts=%d report=%s\n",
		len(report.Duplicates), len(report.NearDuplicates), len(report.HighRiskConcepts), *outPath)
	for _, c := range report.DefectsByCategory {
		_ = c
	}
	keys := make([]string, 0, len(report.DefectsByCode))
	for k := range report.DefectsByCode {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	for _, k := range keys {
		fmt.Printf("  %-38s %d\n", k, report.DefectsByCode[k])
	}
}

func kpLabel(c *concepts.Concept, kp int) string {
	if c == nil {
		return ""
	}
	if k := c.KnowledgePointByOrdinal(kp); k != nil {
		return k.Title
	}
	return ""
}

func gradeAdapter(gg generator.GradedGenerator) quality.GradeFunc {
	return func(gradingType, expected, userAnswer string) grader.Result {
		return gg.Grade(expected, userAnswer)
	}
}

func auditCurated(dbPath string, dag *concepts.DAG, ev *quality.Evaluator, skipGrading bool, filter map[string]bool) ([]quality.Item, []quality.Result) {
	ev.WithOptions(quality.Options{SkipGrading: skipGrading})
	db, err := sql.Open("sqlite3", dbPath)
	if err != nil {
		return nil, nil
	}
	defer db.Close()
	rows, err := db.Query(`SELECT id, concept_id, question, answer, explanation, source, difficulty FROM questions`)
	if err != nil {
		return nil, nil
	}
	defer rows.Close()
	var items []quality.Item
	var results []quality.Result
	for rows.Next() {
		var id, cid, q, a, e, src string
		var diff float64
		if err := rows.Scan(&id, &cid, &q, &a, &e, &src, &diff); err != nil {
			continue
		}
		if len(filter) > 0 && !filter[cid] {
			continue
		}
		c := dag.Concept(cid)
		item := quality.Item{QuestionID: fmt.Sprintf("db:%s", id), ConceptID: cid, Question: q, Answer: a, Explanation: e, Source: nonEmpty(src, "curated"), GradingType: ""}
		if c != nil {
			item.ConceptTitle = c.Label
			item.Domain = c.Domain
			item.GradingType = c.GradingType
		}
		items = append(items, item)
		results = append(results, ev.Evaluate(item))
	}
	return items, results
}

func auditReasoning(dag *concepts.DAG, ev *quality.Evaluator, skipGrading bool, filter map[string]bool) ([]quality.Item, []quality.Result) {
	ev.WithOptions(quality.Options{SkipGrading: skipGrading})
	all, err := reasoning.Catalogue()
	if err != nil {
		log.Fatalf("reasoning catalogue: %v", err)
	}
	var items []quality.Item
	var results []quality.Result
	for _, x := range all {
		if len(filter) > 0 && !filter[x.ConceptID] {
			continue
		}
		answer := ""
		switch x.Kind {
		case reasoning.KindCounterexample:
			for _, o := range x.Options {
				if o.ID == x.CounterexampleAnswer {
					answer = o.Text
				}
			}
		case reasoning.KindAssumption:
			ids := make([]string, 0, len(x.AssumptionRoles))
			for id := range x.AssumptionRoles {
				ids = append(ids, id)
			}
			sort.Strings(ids)
			parts := make([]string, 0, len(ids))
			for _, id := range ids {
				parts = append(parts, id+":"+string(x.AssumptionRoles[id]))
			}
			answer = strings.Join(parts, ", ")
		case reasoning.KindProofOrder:
			parts := make([]string, 0, len(x.Steps))
			for _, s := range x.Steps {
				parts = append(parts, s.ID)
			}
			answer = strings.Join(parts, ",")
		case reasoning.KindFormalProof:
			if x.Formal != nil {
				answer = x.Formal.GoalType
			}
		}
		c := dag.Concept(x.ConceptID)
		item := quality.Item{
			QuestionID: "reasoning:" + x.ID, ConceptID: x.ConceptID, ConceptTitle: x.ConceptLabel,
			Domain: x.Domain, KPOrdinal: x.KPOrdinal, KPLabel: x.KPLabel,
			Question: x.Prompt, Answer: answer, Explanation: x.Explanation,
			GradingType: "exact", Source: "reasoning_lab",
		}
		if item.ConceptTitle == "" && c != nil {
			item.ConceptTitle = c.Label
		}
		items = append(items, item)
		results = append(results, ev.Evaluate(item))
	}
	return items, results
}

func nonEmpty(s, fallback string) string {
	if strings.TrimSpace(s) == "" {
		return fallback
	}
	return s
}
