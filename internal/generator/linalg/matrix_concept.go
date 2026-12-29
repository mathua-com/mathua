package linalg

import (
	"fmt"
	"math/rand"
	"strconv"
	"strings"

	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/mathutil"
)

type matrixConceptGen struct{}

// Generate follows the three knowledge points of the lesson: dimensions and
// indexing, column vectors and the zero matrix, and square matrices with their
// special types. Every answer is a single integer.
func (g *matrixConceptGen) Generate(ctx generator.GeneratorContext) generator.Problem {
	tier := mathutil.DifficultyTier(ctx.Difficulty)
	switch o := linalgBridgeOrdinal(ctx); o {
	case 1:
		return matrixIndexProblem(o, tier)
	case 2:
		return matrixZeroProblem(o, tier)
	default:
		return matrixSpecialProblem(o, tier)
	}
}

// distinctMatrix draws pairwise different entries, so reading the wrong
// position (a swapped row and column, say) always gives a wrong answer.
// Entries are positive at the first tier and signed afterwards.
func distinctMatrix(rows, cols, tier int) [][]int {
	lo, hi := 1, 20
	if tier > 0 {
		hi = 10 + 10*tier
		lo = -hi
	}
	perm := rand.Perm(hi - lo + 1)
	m := make([][]int, rows)
	for i := range m {
		m[i] = make([]int, cols)
		for j := range m[i] {
			m[i][j] = lo + perm[i*cols+j]
		}
	}
	return m
}

func latexMatrix(cells [][]string) string {
	rows := make([]string, len(cells))
	for i, row := range cells {
		rows[i] = strings.Join(row, " & ")
	}
	return `\begin{pmatrix} ` + strings.Join(rows, ` \\ `) + ` \end{pmatrix}`
}

func matrixCells(m [][]int) [][]string {
	cells := make([][]string, len(m))
	for i, row := range m {
		cells[i] = make([]string, len(row))
		for j, v := range row {
			cells[i][j] = strconv.Itoa(v)
		}
	}
	return cells
}

// addend writes a number as the right-hand term of a sum.
func addend(n int) string {
	if n < 0 {
		return fmt.Sprintf("(%d)", n)
	}
	return strconv.Itoa(n)
}

// twoPositions returns two different zero-based positions in a rows by cols
// matrix.
func twoPositions(rows, cols int) (r, c, s, t int) {
	p := rand.Perm(rows * cols)
	return p[0] / cols, p[0] % cols, p[1] / cols, p[1] % cols
}

// matrixIndexProblem asks for one entry of an m by n matrix, and for the sum of
// two entries at the top tier.
func matrixIndexProblem(o, tier int) generator.Problem {
	rows, cols := smallInt(2, 3+tier/2), smallInt(2, 3+tier/2)
	m := distinctMatrix(rows, cols, tier)
	r, c, s, t := twoPositions(rows, cols)
	head := fmt.Sprintf(`Let \(A = %s\).`, latexMatrix(matrixCells(m)))
	if tier < 2 {
		return linalgBridgeProblem(o,
			fmt.Sprintf(`%s What is the entry \(a_{%d%d}\)?`, head, r+1, c+1),
			strconv.Itoa(m[r][c]),
			fmt.Sprintf(`\(A\) is a \(%d \times %d\) matrix. In \(a_{%d%d}\) the first index is the row and the second is the column, so row %d, column %d gives \(%d\).`,
				rows, cols, r+1, c+1, r+1, c+1, m[r][c]),
			nil)
	}
	sum := m[r][c] + m[s][t]
	return linalgBridgeProblem(o,
		fmt.Sprintf(`%s Compute \(a_{%d%d} + a_{%d%d}\).`, head, r+1, c+1, s+1, t+1),
		strconv.Itoa(sum),
		fmt.Sprintf(`The first index is the row and the second is the column. So \(a_{%d%d} = %d\) and \(a_{%d%d} = %d\), and \(%d + %s = %d\).`,
			r+1, c+1, m[r][c], s+1, t+1, m[s][t], m[r][c], addend(m[s][t]), sum),
		nil)
}

// matrixZeroProblem covers column vectors and adding the zero matrix.
func matrixZeroProblem(o, tier int) generator.Problem {
	if tier == 0 {
		rows := smallInt(3, 4)
		m := distinctMatrix(rows, 1, tier)
		r := rand.Intn(rows)
		return linalgBridgeProblem(o,
			fmt.Sprintf(`Let \(B = %s\) be a column vector, viewed as a matrix. What is the entry \(b_{%d1}\)?`, latexMatrix(matrixCells(m)), r+1),
			strconv.Itoa(m[r][0]),
			fmt.Sprintf(`\(B\) is a \(%d \times 1\) matrix, so \(b_{%d1}\) is the number in row %d of its only column: \(%d\).`, rows, r+1, r+1, m[r][0]),
			nil)
	}
	rows, cols := smallInt(2, 3), smallInt(2, 4)
	m := distinctMatrix(rows, cols, tier)
	r, c, s, t := twoPositions(rows, cols)
	head := fmt.Sprintf(`Let \(A = %s\) and let \(O\) be the \(%d \times %d\) zero matrix.`, latexMatrix(matrixCells(m)), rows, cols)
	why := fmt.Sprintf(`\(A\) and \(O\) are both \(%d \times %d\), so they can be added entry by entry, and adding zero changes nothing: \(A + O = A\).`, rows, cols)
	if tier == 1 {
		return linalgBridgeProblem(o,
			fmt.Sprintf(`%s What is the entry in row %d, column %d of \(A + O\)?`, head, r+1, c+1),
			strconv.Itoa(m[r][c]),
			fmt.Sprintf(`%s The entry in row %d, column %d is \(%d + 0 = %d\).`, why, r+1, c+1, m[r][c], m[r][c]),
			nil)
	}
	sum := m[r][c] + m[s][t]
	return linalgBridgeProblem(o,
		fmt.Sprintf(`%s If \(C = A + O\), compute \(c_{%d%d} + c_{%d%d}\).`, head, r+1, c+1, s+1, t+1),
		strconv.Itoa(sum),
		fmt.Sprintf(`%s So \(c_{%d%d} = %d\) and \(c_{%d%d} = %d\), and \(%d + %s = %d\).`,
			why, r+1, c+1, m[r][c], s+1, t+1, m[s][t], m[r][c], addend(m[s][t]), sum),
		nil)
}

// matrixSpecialProblem covers the main diagonal, symmetry and triangular form.
// The first tier adds the main diagonal, the second completes a symmetric
// matrix, and the third solves a linear condition for symmetry or triangularity.
func matrixSpecialProblem(o, tier int) generator.Problem {
	n := smallInt(2+tier/2, 3+tier/2)
	m := distinctMatrix(n, n, tier)

	if tier == 0 {
		sum := 0
		terms := make([]string, n)
		for i := range terms {
			sum += m[i][i]
			terms[i] = addend(m[i][i])
		}
		return linalgBridgeProblem(o,
			fmt.Sprintf(`What is the sum of the main diagonal entries of the square matrix \(%s\)?`, latexMatrix(matrixCells(m))),
			strconv.Itoa(sum),
			fmt.Sprintf(`The main diagonal holds the entries whose row and column numbers are equal: \(%s = %d\).`, strings.Join(terms, " + "), sum),
			nil)
	}

	// (r, c) is a position above the main diagonal.
	r := rand.Intn(n - 1)
	c := r + 1 + rand.Intn(n-1-r)

	// The third tier hides the unknown inside x + k, with k never zero.
	k := 0
	unknown := "x"
	if tier == 2 {
		k = signed(smallInt(1, 9))
		if k > 0 {
			unknown = fmt.Sprintf("x + %d", k)
		} else {
			unknown = fmt.Sprintf("x - %d", -k)
		}
	}

	if tier == 2 && rand.Intn(2) == 0 {
		for i := 1; i < n; i++ {
			for j := 0; j < i; j++ {
				m[i][j] = 0
			}
		}
		cells := matrixCells(m)
		cells[c][r] = unknown
		return linalgBridgeProblem(o,
			fmt.Sprintf(`For which value of \(x\) is \(%s\) upper triangular?`, latexMatrix(cells)),
			strconv.Itoa(-k),
			fmt.Sprintf(`An upper triangular matrix has only zeros below the main diagonal. The entry in row %d, column %d is below it, so \(%s = 0\), which gives \(x = %d\).`,
				c+1, r+1, unknown, -k),
			nil)
	}

	for i := 0; i < n; i++ {
		for j := 0; j < i; j++ {
			m[i][j] = m[j][i]
		}
	}
	cells := matrixCells(m)
	// Hide either side of the diagonal.
	if rand.Intn(2) == 0 {
		r, c = c, r
	}
	cells[r][c] = unknown
	answer := m[c][r] - k
	solve := fmt.Sprintf(`\(x = %d\)`, answer)
	if k != 0 {
		solve = fmt.Sprintf(`\(%s = %d\), which gives \(x = %d\)`, unknown, m[c][r], answer)
	}
	return linalgBridgeProblem(o,
		fmt.Sprintf(`For which value of \(x\) is \(%s\) symmetric?`, latexMatrix(cells)),
		strconv.Itoa(answer),
		fmt.Sprintf(`A symmetric matrix has \(a_{ij} = a_{ji}\). The entry in row %d, column %d must equal the entry in row %d, column %d, so %s.`,
			r+1, c+1, c+1, r+1, solve),
		nil)
}
