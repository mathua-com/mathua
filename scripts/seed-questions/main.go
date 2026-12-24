package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"os"
	"path/filepath"

	"github.com/chuma-beep/mathua/internal/concepts"
	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/generator/abstract"
	"github.com/chuma-beep/mathua/internal/generator/algebra"
	"github.com/chuma-beep/mathua/internal/generator/arithmetic"
	"github.com/chuma-beep/mathua/internal/generator/calculus"
	"github.com/chuma-beep/mathua/internal/generator/complex"
	"github.com/chuma-beep/mathua/internal/generator/discrete"
	"github.com/chuma-beep/mathua/internal/generator/fractions"
	"github.com/chuma-beep/mathua/internal/generator/geometry"
	"github.com/chuma-beep/mathua/internal/generator/linalg"
	"github.com/chuma-beep/mathua/internal/generator/machinelearning"
	"github.com/chuma-beep/mathua/internal/generator/numtheory"
	"github.com/chuma-beep/mathua/internal/generator/odes"
	"github.com/chuma-beep/mathua/internal/generator/prealgebra"
	"github.com/chuma-beep/mathua/internal/generator/statistics"
	"github.com/chuma-beep/mathua/internal/generator/topology"
	"github.com/chuma-beep/mathua/internal/generator/trigonometry"
	"github.com/chuma-beep/mathua/internal/quality"
	"github.com/chuma-beep/mathua/internal/storage"
)

type externalQ struct {
	ConceptID   string  `json:"concept_id"`
	Question    string  `json:"question"`
	Answer      string  `json:"answer"`
	Explanation string  `json:"explanation"`
	Source      string  `json:"source"`
	Difficulty  float64 `json:"difficulty"`
}

func main() {
	dbPath := flag.String("db", "mathua.db", "path to SQLite database")
	count := flag.Int("n", 8, "questions per concept")
	importJSON := flag.String("import", "", "import questions from JSON file instead of generating")
	conceptsDir := flag.String("concepts", "data/concepts", "path to concepts directory")
	flag.Parse()

	repo, err := storage.NewSQLiteStore(*dbPath)
	if err != nil {
		log.Fatalf("open db: %v", err)
	}
	defer repo.Close()

	dag, err := concepts.LoadDir(*conceptsDir)
	if err != nil {
		log.Fatalf("load concepts: %v", err)
	}

	if *importJSON != "" {
		data, err := os.ReadFile(*importJSON)
		if err != nil {
			log.Fatalf("read json: %v", err)
		}
		var external []externalQ
		if err := json.Unmarshal(data, &external); err != nil {
			log.Fatalf("parse json: %v", err)
		}
		qe := quality.NewEvaluator(quality.Options{})
		questions := make([]storage.Question, 0, len(external))
		rejected := 0
		for i, eq := range external {
			c := dag.Concept(eq.ConceptID)
			item := quality.Item{
				QuestionID:  fmt.Sprintf("import:%d", i),
				ConceptID:   eq.ConceptID,
				Question:    eq.Question,
				Answer:      eq.Answer,
				Explanation: eq.Explanation,
				Source:      eq.Source,
				Version:     1,
			}
			if c != nil {
				item.ConceptTitle = c.Label
				item.Domain = c.Domain
				item.GradingType = c.GradingType
			}
			if item.Source == "" {
				item.Source = "imported"
			}
			res := qe.EvaluateWithOptions(item, quality.Options{SkipGrading: c == nil || c.GradingType == ""})
			if !res.ActiveAssessmentAllowed() {
				rejected++
				log.Printf("REJECT import[%d] concept=%s disposition=%s findings=%d: %s",
					i, eq.ConceptID, res.Disposition, len(res.Findings), eq.Question)
				continue
			}
			questions = append(questions, storage.Question{
				ConceptID:   eq.ConceptID,
				Question:    eq.Question,
				Answer:      eq.Answer,
				Explanation: eq.Explanation,
				Source:      item.Source,
				Difficulty:  eq.Difficulty,
			})
		}
		if err := repo.ImportQuestions(questions); err != nil {
			log.Fatalf("import: %v", err)
		}
		fmt.Printf("imported %d questions from %s (%d quarantined)\n", len(questions), *importJSON, rejected)
		if rejected > 0 {
			os.Exit(2)
		}
		return
	}

	reg := generator.NewRegistry()
	arithmetic.Register(reg)
	fractions.Register(reg)
	geometry.Register(reg)
	prealgebra.Register(reg)
	algebra.Register(reg)
	trigonometry.Register(reg)
	statistics.Register(reg)
	numtheory.Register(reg)
	complex.Register(reg)
	linalg.Register(reg)
	machinelearning.Register(reg)
	discrete.Register(reg)
	calculus.Register(reg)
	odes.Register(reg)
	abstract.Register(reg)
	topology.Register(reg)

	fmt.Printf("loaded %d concepts, %d generators\n", dag.Count(), reg.Count())

	var seeded int
	for _, c := range dag.Order() {
		if !reg.Has(c.ID) {
			continue
		}
		existing, err := repo.GetQuestionCount(c.ID)
		if err != nil {
			log.Printf("check count for %s: %v", c.ID, err)
			continue
		}
		if existing >= *count {
			continue
		}
		needed := *count - existing
		problems, err := reg.BatchGenerate(c.ID, needed, 0.5)
		if err != nil {
			log.Printf("generate for %s: %v", c.ID, err)
			continue
		}
		questions := make([]storage.Question, len(problems))
		for i, p := range problems {
			questions[i] = storage.Question{
				ConceptID:   c.ID,
				Question:    p.Question,
				Answer:      p.Answer,
				Explanation: p.Explanation,
				Source:      "generator",
				Difficulty:  0.5,
			}
		}
		if err := repo.ImportQuestions(questions); err != nil {
			log.Printf("import for %s: %v", c.ID, err)
			continue
		}
		seeded += len(questions)
		fmt.Printf("  seeded %d questions for %s (%s)\n", len(questions), c.ID, c.Label)
	}

	fmt.Printf("\ndone! seeded %d total questions\n", seeded)
}

func init() {
	// Change working directory to project root (two levels up from script)
	// This expects the script to be run from the project root via `go run scripts/seed-questions/main.go`
	dir, err := os.Getwd()
	if err != nil {
		return
	}
	if filepath.Base(dir) == "seed-questions" {
		os.Chdir(filepath.Dir(filepath.Dir(dir)))
	}
}
