package linalg

import (
	"regexp"
	"strconv"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/generator"
)

var (
	pmatrixRe  = regexp.MustCompile(`\\begin\{pmatrix\} (.*?) \\end\{pmatrix\}`)
	entryRe    = regexp.MustCompile(`[abc]_\{(\d)(\d)\}`)
	rowColRe   = regexp.MustCompile(`row (\d), column (\d)`)
	unknownXRe = regexp.MustCompile(`^x(?: ([+-]) (\d+))?$`)
)

// solveMatrixConcept derives the answer from the question text alone.
func solveMatrixConcept(t *testing.T, q string) int {
	t.Helper()
	body := pmatrixRe.FindStringSubmatch(q)
	if body == nil {
		t.Fatalf("no matrix in question: %q", q)
	}
	var cells [][]string
	for _, row := range strings.Split(body[1], ` \\ `) {
		cells = append(cells, strings.Split(row, " & "))
	}
	num := func(i, j int) int {
		v, err := strconv.Atoi(cells[i][j])
		if err != nil {
			t.Fatalf("entry (%d,%d) is not a number: %q", i+1, j+1, q)
		}
		return v
	}
	digit := func(s string) int { n, _ := strconv.Atoi(s); return n - 1 }

	if strings.Contains(q, "main diagonal") {
		sum := 0
		for i := range cells {
			sum += num(i, i)
		}
		return sum
	}
	if strings.Contains(q, "symmetric") || strings.Contains(q, "upper triangular") {
		for i := range cells {
			for j := range cells[i] {
				m := unknownXRe.FindStringSubmatch(cells[i][j])
				if m == nil {
					continue
				}
				k, _ := strconv.Atoi(m[2])
				if m[1] == "-" {
					k = -k
				}
				if strings.Contains(q, "symmetric") {
					return num(j, i) - k
				}
				if i <= j {
					t.Fatalf("unknown is not below the diagonal: %q", q)
				}
				return -k
			}
		}
		t.Fatalf("no unknown in question: %q", q)
	}
	positions := entryRe.FindAllStringSubmatch(q, -1)
	if positions == nil {
		positions = rowColRe.FindAllStringSubmatch(q, -1)
	}
	if positions == nil {
		t.Fatalf("no position in question: %q", q)
	}
	sum := 0
	for _, p := range positions {
		sum += num(digit(p[1]), digit(p[2]))
	}
	return sum
}

func TestMatrixConceptAnswerKey(t *testing.T) {
	g := &matrixConceptGen{}
	for _, d := range []float64{0, 0.34, 0.35, 0.69, 0.70, 1} {
		for kp := 0; kp <= 3; kp++ {
			for i := 0; i < 300; i++ {
				p := g.Generate(generator.GeneratorContext{Difficulty: d, KPOrdinal: kp})
				if kp != 0 && p.KPOrdinal != kp {
					t.Fatalf("asked for KP%d, got KP%d", kp, p.KPOrdinal)
				}
				if want := strconv.Itoa(solveMatrixConcept(t, p.Question)); p.Answer != want {
					t.Fatalf("answer %q, want %s: %q", p.Answer, want, p.Question)
				}
				if !strings.Contains(p.Explanation, p.Answer) {
					t.Fatalf("explanation omits answer %q: %q", p.Answer, p.Explanation)
				}
			}
		}
	}
}
