package quality

import (
	"fmt"
	"math"
	"math/big"
	"strconv"
	"strings"
)

// ---------- LaTeX-lite normalisation for deterministic checks ----------

func latexToPlain(s string) string {
	s = strings.TrimSpace(s)
	s = strings.Trim(s, "$")
	// Convert simple \frac{A}{B} instances, including non-nested groups,
	// repeatedly so nested fractions bottom out.
	fracRE := reCompile(`\\frac\{([^{}]*)\}\{([^{}]*)\}`)
	for i := 0; i < 8; i++ {
		next := fracRE.ReplaceAllString(s, "(($1)/($2))")
		if next == s {
			break
		}
		s = next
	}
	sqrtRE := reCompile(`\\sqrt\{([^{}]*)\}`)
	s = sqrtRE.ReplaceAllString(s, `sqrt($1)`)
	s = strings.ReplaceAll(s, `\cdot`, "*")
	s = strings.ReplaceAll(s, `\times`, "*")
	s = strings.ReplaceAll(s, `\div`, "/")
	s = strings.ReplaceAll(s, `\left`, "")
	s = strings.ReplaceAll(s, `\right`, "")
	s = strings.ReplaceAll(s, `\,`, "")
	s = strings.ReplaceAll(s, `\!`, "")
	s = strings.ReplaceAll(s, `\;`, "")
	s = strings.ReplaceAll(s, `\ `, "")
	s = strings.ReplaceAll(s, "−", "-")
	s = strings.ReplaceAll(s, "×", "*")
	s = strings.ReplaceAll(s, "÷", "/")
	s = strings.ReplaceAll(s, "²", "^2")
	s = strings.ReplaceAll(s, "³", "^3")
	s = strings.ReplaceAll(s, "{", "(")
	s = strings.ReplaceAll(s, "}", ")")
	// A bare ^(2) was produced if the source used ^{2}; keep it parseable.
	return strings.TrimSpace(s)
}

// ---------- Arithmetic parser ----------

type arithParser struct {
	s   string
	pos int
}

func (p *arithParser) skip() {
	for p.pos < len(p.s) {
		c := p.s[p.pos]
		if c == ' ' || c == '\t' || c == '\n' || c == '\r' {
			p.pos++
			continue
		}
		break
	}
}

func (p *arithParser) peek() byte {
	p.skip()
	if p.pos >= len(p.s) {
		return 0
	}
	return p.s[p.pos]
}

func (p *arithParser) parseExpr() (float64, bool) {
	v, ok := p.parseTerm()
	if !ok {
		return 0, false
	}
	for {
		c := p.peek()
		if c != '+' && c != '-' {
			break
		}
		p.pos++
		r, ok := p.parseTerm()
		if !ok {
			return 0, false
		}
		if c == '+' {
			v += r
		} else {
			v -= r
		}
	}
	return v, true
}

func (p *arithParser) parseTerm() (float64, bool) {
	v, ok := p.parseUnary()
	if !ok {
		return 0, false
	}
	for {
		c := p.peek()
		if c == '*' || c == '/' {
			p.pos++
			r, ok := p.parseUnary()
			if !ok {
				return 0, false
			}
			if c == '*' {
				v *= r
			} else {
				if r == 0 {
					return 0, false
				}
				v /= r
			}
			continue
		}
		// Implicit multiplication: 6 sqrt(2), 2(3+4), 2pi.
		if c == '(' || c >= 'a' && c <= 'z' {
			r, ok := p.parseUnary()
			if !ok {
				return 0, false
			}
			v *= r
			continue
		}
		break
	}
	return v, true
}

func (p *arithParser) parseUnary() (float64, bool) {
	if p.peek() == '+' {
		p.pos++
		return p.parseUnary()
	}
	if p.peek() == '-' {
		p.pos++
		v, ok := p.parseUnary()
		return -v, ok
	}
	return p.parsePower()
}

func (p *arithParser) parsePower() (float64, bool) {
	base, ok := p.parsePrimary()
	if !ok {
		return 0, false
	}
	if p.peek() == '^' {
		p.pos++
		exp, ok := p.parseUnary()
		if !ok {
			return 0, false
		}
		// Guard against pathological exponents.
		if math.Abs(exp) > 64 {
			return 0, false
		}
		return math.Pow(base, exp), true
	}
	return base, true
}

func (p *arithParser) parsePrimary() (float64, bool) {
	p.skip()
	if p.pos >= len(p.s) {
		return 0, false
	}
	c := p.s[p.pos]
	if c == '(' {
		p.pos++
		v, ok := p.parseExpr()
		if !ok {
			return 0, false
		}
		p.skip()
		if p.pos >= len(p.s) || p.s[p.pos] != ')' {
			return 0, false
		}
		p.pos++
		return v, true
	}
	if c >= '0' && c <= '9' || c == '.' {
		start := p.pos
		for p.pos < len(p.s) && (p.s[p.pos] >= '0' && p.s[p.pos] <= '9' || p.s[p.pos] == '.') {
			p.pos++
		}
		v, err := strconv.ParseFloat(p.s[start:p.pos], 64)
		if err != nil {
			return 0, false
		}
		return v, true
	}
	if c >= 'a' && c <= 'z' {
		start := p.pos
		for p.pos < len(p.s) && ((p.s[p.pos] >= 'a' && p.s[p.pos] <= 'z') || p.s[p.pos] == '_') {
			p.pos++
		}
		name := p.s[start:p.pos]
		if name == "pi" {
			return math.Pi, true
		}
		if p.peek() == '(' {
			p.pos++
			arg, ok := p.parseExpr()
			if !ok {
				return 0, false
			}
			p.skip()
			if p.pos >= len(p.s) || p.s[p.pos] != ')' {
				return 0, false
			}
			p.pos++
			switch name {
			case "sqrt":
				if arg < 0 {
					return 0, false
				}
				return math.Sqrt(arg), true
			case "abs":
				return math.Abs(arg), true
			default:
				return 0, false
			}
		}
		return 0, false
	}
	return 0, false
}

func evalArithmetic(s string) (float64, bool) {
	s = latexToPlain(s)
	// Reject anything that clearly contains an unprocessed command or relation.
	if strings.ContainsAny(s, "\\=<>") {
		return 0, false
	}
	s = strings.ReplaceAll(s, "?", "")
	p := &arithParser{s: s}
	v, ok := p.parseExpr()
	p.skip()
	if !ok || p.pos != len(p.s) || math.IsNaN(v) || math.IsInf(v, 0) {
		return 0, false
	}
	return v, true
}

// ---------- Polynomial parser (exact rational arithmetic) ----------

type Poly map[int]*big.Rat

func newPoly() Poly { return Poly{} }

func (p Poly) clone() Poly {
	out := newPoly()
	for k, v := range p {
		if v.Sign() != 0 {
			out[k] = new(big.Rat).Set(v)
		}
	}
	return out
}

func (p Poly) add(q Poly) Poly {
	out := p.clone()
	for k, v := range q {
		if out[k] == nil {
			out[k] = new(big.Rat)
		}
		out[k].Add(out[k], v)
		if out[k].Sign() == 0 {
			delete(out, k)
		}
	}
	return out
}

func (p Poly) scale(r *big.Rat) Poly {
	out := newPoly()
	for k, v := range p {
		nv := new(big.Rat).Mul(v, r)
		if nv.Sign() != 0 {
			out[k] = nv
		}
	}
	return out
}

func (p Poly) mul(q Poly) Poly {
	out := newPoly()
	for i, a := range p {
		for j, b := range q {
			k := i + j
			if out[k] == nil {
				out[k] = new(big.Rat)
			}
			out[k].Add(out[k], new(big.Rat).Mul(a, b))
		}
	}
	for k, v := range out {
		if v.Sign() == 0 {
			delete(out, k)
		}
	}
	return out
}

func (p Poly) equal(q Poly) bool {
	if len(p) != len(q) {
		return false
	}
	for k, v := range p {
		if q[k] == nil || v.Cmp(q[k]) != 0 {
			return false
		}
	}
	return true
}

func (p Poly) degree() int {
	max := -1
	for k, v := range p {
		if v.Sign() != 0 && k > max {
			max = k
		}
	}
	return max
}

func (p Poly) derivative() Poly {
	out := newPoly()
	for k, v := range p {
		if k > 0 {
			out[k-1] = new(big.Rat).Mul(v, big.NewRat(int64(k), 1))
		}
	}
	return out
}

func (p Poly) integral() Poly {
	out := newPoly()
	for k, v := range p {
		out[k+1] = new(big.Rat).Quo(v, big.NewRat(int64(k+1), 1))
	}
	return out
}

type polyParser struct {
	s   string
	pos int
}

func (p *polyParser) skip() {
	for p.pos < len(p.s) && (p.s[p.pos] == ' ' || p.s[p.pos] == '\t') {
		p.pos++
	}
}

func (p *polyParser) peek() byte {
	p.skip()
	if p.pos >= len(p.s) {
		return 0
	}
	return p.s[p.pos]
}

func ratFromDecimal(s string) (*big.Rat, bool) {
	s = strings.TrimSpace(s)
	if s == "" {
		return nil, false
	}
	if strings.Contains(s, ".") {
		if _, ok := new(big.Rat).SetString(s); !ok {
			return nil, false
		}
		r, ok := new(big.Rat).SetString(s)
		return r, ok
	}
	n, err := strconv.ParseInt(s, 10, 64)
	if err != nil {
		return nil, false
	}
	return big.NewRat(n, 1), true
}

func (p *polyParser) parseExpr() (Poly, bool) {
	v, ok := p.parseTerm()
	if !ok {
		return nil, false
	}
	for {
		c := p.peek()
		if c != '+' && c != '-' {
			break
		}
		p.pos++
		r, ok := p.parseTerm()
		if !ok {
			return nil, false
		}
		if c == '+' {
			v = v.add(r)
		} else {
			v = v.add(r.scale(big.NewRat(-1, 1)))
		}
	}
	return v, true
}

func (p *polyParser) parseTerm() (Poly, bool) {
	v, ok := p.parseUnary()
	if !ok {
		return nil, false
	}
	for {
		c := p.peek()
		if c == '*' || c == '/' {
			p.pos++
			r, ok := p.parseUnary()
			if !ok {
				return nil, false
			}
			if c == '*' {
				v = v.mul(r)
			} else {
				if r.degree() != 0 {
					return nil, false
				}
				den := r[0]
				if den == nil || den.Sign() == 0 {
					return nil, false
				}
				inv := new(big.Rat).Inv(den)
				v = v.scale(inv)
			}
			continue
		}
		// Implicit multiplication: 2x, x(x+1), 2(x+1).
		if c == '(' || c == 'x' {
			r, ok := p.parseUnary()
			if !ok {
				return nil, false
			}
			v = v.mul(r)
			continue
		}
		break
	}
	return v, true
}

func (p *polyParser) parseUnary() (Poly, bool) {
	c := p.peek()
	if c == '+' {
		p.pos++
		return p.parseUnary()
	}
	if c == '-' {
		p.pos++
		v, ok := p.parseUnary()
		if !ok {
			return nil, false
		}
		return v.scale(big.NewRat(-1, 1)), true
	}
	return p.parsePower()
}

func (p *polyParser) parsePower() (Poly, bool) {
	base, ok := p.parsePrimary()
	if !ok {
		return nil, false
	}
	if p.peek() == '^' {
		p.pos++
		p.skip()
		if p.peek() == '(' {
			p.pos++
			p.skip()
		}
		start := p.pos
		for p.pos < len(p.s) && p.s[p.pos] >= '0' && p.s[p.pos] <= '9' {
			p.pos++
		}
		if start == p.pos {
			return nil, false
		}
		e, err := strconv.Atoi(p.s[start:p.pos])
		if err != nil || e < 0 || e > 30 {
			return nil, false
		}
		p.skip()
		if p.peek() == ')' {
			p.pos++
		}
		out := Poly{0: big.NewRat(1, 1)}
		for i := 0; i < e; i++ {
			out = out.mul(base)
		}
		return out, true
	}
	return base, true
}

func (p *polyParser) parsePrimary() (Poly, bool) {
	p.skip()
	c := p.peek()
	if c == '(' {
		p.pos++
		v, ok := p.parseExpr()
		if !ok {
			return nil, false
		}
		p.skip()
		if p.peek() != ')' {
			return nil, false
		}
		p.pos++
		return v, true
	}
	if c == 'x' || c == 'X' {
		p.pos++
		return Poly{1: big.NewRat(1, 1)}, true
	}
	if c >= '0' && c <= '9' || c == '.' {
		start := p.pos
		for p.pos < len(p.s) && (p.s[p.pos] >= '0' && p.s[p.pos] <= '9' || p.s[p.pos] == '.') {
			p.pos++
		}
		r, ok := ratFromDecimal(p.s[start:p.pos])
		if !ok {
			return nil, false
		}
		return Poly{0: r}, true
	}
	return nil, false
}

func parsePoly(s string) (Poly, bool) {
	s = latexToPlain(s)
	s = strings.TrimSpace(strings.TrimRight(s, ".? "))
	s = strings.TrimSuffix(s, "+C")
	s = strings.TrimSuffix(s, "+ C")
	s = strings.TrimSuffix(s, "+c")
	// Strip \frac produced as ((a)/(b)) already handled by latexToPlain;
	// leading/trailing parentheses are handled by the parser.
	if s == "" {
		return nil, false
	}
	// Reject expressions with other identifiers like sqrt/sin.
	withoutX := reCompile(`(?i)^[0-9x+\-*/().\s^]+$`).MatchString(s)
	if !withoutX {
		return nil, false
	}
	p := &polyParser{s: s}
	v, ok := p.parseExpr()
	p.skip()
	if !ok || p.pos != len(p.s) {
		return nil, false
	}
	return v, true
}

// EquivalentExpressions reports exact equivalence for univariate polynomials
// and numeric expressions. It is deterministic and does not call an LLM.
func EquivalentExpressions(a, b string) bool {
	pa, oka := parsePoly(a)
	pb, okb := parsePoly(b)
	if oka && okb {
		return pa.equal(pb)
	}
	va, oka := evalArithmetic(a)
	vb, okb := evalArithmetic(b)
	if oka && okb {
		return nearlyEqual(va, vb, 1e-9)
	}
	return false
}

func nearlyEqual(a, b, tol float64) bool {
	diff := math.Abs(a - b)
	scale := math.Max(1, math.Max(math.Abs(a), math.Abs(b)))
	return diff <= tol*scale
}

func answerNumericTolerance(answer string, expected float64) bool {
	tol := 1e-7
	trim := strings.TrimSpace(strings.TrimSuffix(answer, "."))
	if i := strings.Index(trim, "."); i >= 0 && !strings.Contains(trim, "/") {
		decimals := len(trim) - i - 1
		tol = math.Max(tol, 0.5*math.Pow10(-decimals))
	}
	return nearlyEqual(expected, mustNumeric(trim), tol)
}

func mustNumeric(s string) float64 {
	v, ok := numericAnswer(s)
	if !ok {
		return 0
	}
	return v
}

func extractExpressionCandidate(question string) string {
	q := strings.TrimSpace(question)
	lower := strings.ToLower(q)
	// Estimation and rounding items have a deliberate approximate answer, not
	// the exact value of the written expression. Multi-choice and how-many
	// questions evaluate a property or count, not the arithmetic expression
	// that happens to appear in the stem.
	if strings.Contains(lower, "estimate") || strings.Contains(lower, "rounding") || strings.Contains(lower, "nearest ten") ||
		strings.Contains(lower, "nearest hundred") || strings.Contains(lower, "how many") || strings.Contains(lower, "indeterminate form") ||
		strings.Contains(lower, "numerator") || strings.Contains(lower, "denominator") {
		return ""
	}
	// Strip a following multiple-choice block before looking for the ask.
	stem := q
	if i := strings.Index(stem, "\n\n"); i >= 0 {
		stem = strings.TrimSpace(stem[:i])
	}
	re := reCompile(`(?i)(?:what\s+is|compute|calculate|evaluate|simplify)\s*:?\s*(.+?)\s*[?.!]?\s*$`)
	m := re.FindStringSubmatch(stem)
	if len(m) < 2 {
		return ""
	}
	cand := strings.TrimSpace(strings.TrimRight(m[1], "?.! "))
	// Drop framing words left after the verb.
	cand = reCompile(`(?i)^(?:the\s+)?(?:value\s+of|exact\s+value\s+of)\s+`).ReplaceAllString(cand, "")
	cand = strings.TrimSpace(cand)
	// Do not attempt questions with words outside an arithmetic expression.
	if _, ok := evalArithmetic(cand); ok {
		return cand
	}
	return ""
}

func checkArithmeticAnswer(item Item) []Finding {
	cand := extractExpressionCandidate(item.Question)
	if cand == "" {
		return nil
	}
	computed, ok := evalArithmetic(cand)
	if !ok {
		return nil
	}
	av, ok := numericAnswer(item.Answer)
	if !ok {
		// Symbolic keys such as 4 sqrt(3) for sqrt(48) are valid if they
		// evaluate to the same value. If the key cannot be evaluated
		// arithmetically, leave it to the polynomial/grader layer.
		if val, evalOK := evalArithmetic(item.Answer); evalOK {
			if nearlyEqual(val, computed, 1e-9) {
				return nil
			}
			return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"the answer key does not match an independent evaluation of the expression in the question",
				fmt.Sprintf("%s = %.12g, but key %q evaluates to %.12g", cand, computed, item.Answer, val),
				"Correct the answer key to the independent value or an equivalent exact form.")}
		}
		return nil
	}
	if !answerNumericTolerance(item.Answer, computed) {
		return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
			"the answer key does not match an independent evaluation of the expression in the question",
			fmt.Sprintf("%s = %.12g, but key is %.12g", cand, computed, av),
			fmt.Sprintf("Set the answer key to the independent value %.12g, or correct the expression in the stem.", computed))}
	}
	return nil
}

func checkDerivativeIntegralAnswer(item Item) []Finding {
	q := strings.TrimSpace(item.Question)
	qPlain := latexToPlain(q)
	type task struct {
		integrand string
		kind      string
	}
	var t *task
	if m := reCompile(`(?i)\bd\s*/\s*dx\s*(?:of\s+)?(.+?)\s*[?.]?$`).FindStringSubmatch(q); len(m) > 1 {
		t = &task{strings.TrimSpace(m[1]), "derivative"}
	} else if m := reCompile(`(?i)(?:find\s+(?:the\s+)?)?derivative\s+(?:of\s+)?(.+?)(?:\s+with\s+respect\s+to\s+x)?\s*[?.]?$`).FindStringSubmatch(q); len(m) > 1 {
		inner := strings.TrimSpace(m[1])
		if _, ok := parsePoly(inner); ok {
			t = &task{inner, "derivative"}
		}
	} else if m := reCompile(`(?i)(?:find\s+(?:the\s+)?)?(?:indefinite\s+)?integral\s+of\s+(.+?)(?:\s+dx|\s+d\s*x)?\s*[?.]?$`).FindStringSubmatch(q); len(m) > 1 {
		inner := strings.TrimSpace(m[1])
		inner = strings.TrimSuffix(inner, "dx")
		inner = strings.TrimSpace(inner)
		if _, ok := parsePoly(inner); ok {
			t = &task{inner, "integral"}
		}
	} else if m := reCompile(`(?i)(?:find\s+(?:the\s+)?)?integrate\s+(.+?)(?:\s+dx)?\s*[?.]?$`).FindStringSubmatch(q); len(m) > 1 {
		inner := strings.TrimSpace(strings.TrimSuffix(strings.TrimSpace(m[1]), "dx"))
		if _, ok := parsePoly(inner); ok {
			t = &task{inner, "integral"}
		}
	}
	if t == nil {
		return nil
	}
	// Avoid exponential/log/trig questions that merely start like a polynomial.
	integrand, ok := parsePoly(t.integrand)
	if !ok {
		return nil
	}
	answerPlain := strings.TrimSpace(item.Answer)
	if t.kind == "derivative" {
		ans, ok := parsePoly(answerPlain)
		if !ok {
			// A non-polynomial answer for a polynomial derivative is a wrong key.
			if reCompile(`(?i)^[0-9x+\-*/().\s^]+$`).MatchString(latexToPlain(answerPlain)) {
				return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
					"the derivative answer cannot be equivalent to the derivative of the given polynomial",
					fmt.Sprintf("integrand=%q key=%q", t.integrand, item.Answer),
					"Provide the polynomial derivative of the integrand.")}
			}
			return nil
		}
		want := integrand.derivative()
		if !ans.equal(want) {
			return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"the answer key is not the derivative of the given polynomial",
				fmt.Sprintf("integrand=%q derivativeKey=%q", t.integrand, item.Answer),
				"Recompute the derivative and update the key.")}
		}
		return nil
	}
	ans, ok := parsePoly(answerPlain)
	if !ok {
		return nil
	}
	if !ans.derivative().equal(integrand) {
		return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
			"differentiating the answer key does not recover the integrand",
			fmt.Sprintf("integrand=%q antiderivativeKey=%q", t.integrand, item.Answer),
			"Recompute the antiderivative and accept equivalent forms and the constant of integration.")}
	}
	_ = qPlain
	return nil
}

func checkLinearEquationAnswer(item Item) []Finding {
	q := strings.TrimSpace(item.Question)
	m := reCompile(`(?i)\bsolve\s+(?:for\s+x\s*:\s*)?(.+?=\s*.+?)(?:\s+for\s+x)?\s*[?.]?$`).FindStringSubmatch(q)
	if len(m) < 2 {
		return nil
	}
	eq := m[1]
	terms := strings.Split(eq, "=")
	if len(terms) != 2 {
		return nil
	}
	lhs, ok1 := parsePoly(terms[0])
	rhs, ok2 := parsePoly(terms[1])
	if !ok1 || !ok2 {
		return nil
	}
	poly := lhs.add(rhs.scale(big.NewRat(-1, 1)))
	if poly.degree() != 1 {
		return nil
	}
	a := poly[1]
	b := poly[0]
	if b == nil {
		b = big.NewRat(0, 1)
	}
	root := new(big.Rat).Quo(new(big.Rat).Neg(b), a)
	rf, _ := root.Float64()
	// Only compare a single numeric answer; tuples of roots are checked by
	// the quadratic routine or the symbolic grader.
	if _, ok := numericAnswer(item.Answer); ok {
		if !answerNumericTolerance(item.Answer, rf) {
			return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"the solution key does not satisfy the linear equation in the stem",
				fmt.Sprintf("equation %q has solution %s, key is %q", eq, root.RatString(), item.Answer),
				fmt.Sprintf("Set the key to %s.", root.FloatString(6)))}
		}
	}
	return nil
}

func checkQuadraticRootsAnswer(item Item) []Finding {
	q := strings.TrimSpace(item.Question)
	if !reCompile(`(?i)\bsolve\b`).MatchString(q) || !reCompile(`(?i)x\s*\^?\s*2`).MatchString(q) {
		return nil
	}
	seed := findEquation(q)
	if seed == "" {
		return nil
	}
	terms := strings.Split(seed, "=")
	if len(terms) != 2 {
		return nil
	}
	lhs, ok1 := parsePoly(terms[0])
	rhs, ok2 := parsePoly(terms[1])
	if !ok1 || !ok2 {
		return nil
	}
	poly := lhs.add(rhs.scale(big.NewRat(-1, 1)))
	if poly.degree() != 2 {
		return nil
	}
	a, b, c := poly[2], poly[1], poly[0]
	if b == nil {
		b = big.NewRat(0, 1)
	}
	if c == nil {
		c = big.NewRat(0, 1)
	}
	disc := new(big.Rat).Sub(new(big.Rat).Mul(b, b), new(big.Rat).Mul(big.NewRat(4, 1), new(big.Rat).Mul(a, c)))
	answer := strings.TrimSpace(item.Answer)
	// Only validate numeric/tuple roots, not complex forms or "no real roots".
	if disc.Sign() < 0 {
		return nil
	}
	nums := findNumbers(answer)
	if len(nums) != 2 && len(nums) != 1 {
		return nil
	}
	// If the prompt expects one positive root, one answer is fine; otherwise
	// two distinct roots require both values.
	sqrtDisc := new(big.Rat).Set(disc)
	if sqrtDisc.Sign() > 0 && len(nums) == 1 && !reCompile(`(?i)positive|negative|non-negative|principal|greater|less`).MatchString(q) {
		// Could still be a double root (disc=0) or the answer used a formula
		// string. Flag missing second root only for clean numeric answers.
		f1 := new(big.Rat).Quo(new(big.Rat).Add(new(big.Rat).Neg(b), sqrtRatApprox(disc)), new(big.Rat).Mul(big.NewRat(2, 1), a))
		f2 := new(big.Rat).Quo(new(big.Rat).Sub(new(big.Rat).Neg(b), sqrtRatApprox(disc)), new(big.Rat).Mul(big.NewRat(2, 1), a))
		r1, _ := f1.Float64()
		r2, _ := f2.Float64()
		if math.Abs(r1-r2) > 1e-9 {
			if !(nearlyEqual(nums[0], r1, 1e-6) || nearlyEqual(nums[0], r2, 1e-6)) {
				return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
					"the numeric answer is not a root of the quadratic equation",
					fmt.Sprintf("equation %q roots are %.6g and %.6g, key is %q", seed, r1, r2, answer),
					"Provide both roots and verify them by substitution.")}
			}
			return []Finding{finding(DefectMissingInformation, CategoryLogicalSemantic, DimSemanticClarity, SeverityMedium,
				"the quadratic has two roots but the key lists only one without a stated restriction",
				fmt.Sprintf("equation %q roots are %.6g and %.6g, key is %q", seed, r1, r2, answer),
				"State which root is required or list both.")}
		}
	}
	// Check every numeric root exactly using rational arithmetic where
	// possible. Complex keys are skipped.
	for _, n := range nums {
		if !polyRootApprox(a, b, c, n) {
			return []Finding{finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"a numeric answer does not satisfy the quadratic equation",
				fmt.Sprintf("equation %q key=%q (substituting %.6g gives a non-zero residual)", seed, answer, n),
				"Provide roots that satisfy the equation or use the exact symbolic form.")}
		}
	}
	return nil
}

func sqrtRatApprox(r *big.Rat) *big.Rat {
	v, _ := r.Float64()
	if v < 0 {
		v = 0
	}
	out := new(big.Rat).SetFloat64(math.Sqrt(v))
	if out == nil {
		return big.NewRat(0, 1)
	}
	return out
}

func polyRootApprox(a, b, c *big.Rat, x float64) bool {
	af, _ := a.Float64()
	bf, _ := b.Float64()
	cf, _ := c.Float64()
	v := af*x*x + bf*x + cf
	return math.Abs(v) <= 1e-6*math.Max(1, math.Abs(af*x*x)+math.Abs(bf*x)+math.Abs(cf))
}

func findEquation(q string) string {
	// Trim framing words and trailing question mark.
	s := strings.TrimSpace(q)
	s = reCompile(`(?i)^.*?\bsolve\s+(?:for\s+x\s*:\s*)?`).ReplaceAllString(s, "")
	s = reCompile(`(?i)\s+for\s+x\s*\??\s*$`).ReplaceAllString(s, "")
	s = strings.TrimSpace(strings.Trim(s, "?. "))
	// Keep through the first equation; strip following prose.
	if i := strings.Index(s, "?"); i >= 0 {
		s = s[:i]
	}
	return strings.TrimSpace(s)
}

func findNumbers(s string) []float64 {
	// Exclude exponents in ^2 and denominators? Roots are simple decimals or
	// integers here; signed numbers included.
	re := reCompile(`-?\d+(?:\.\d+)?`)
	var out []float64
	for _, tok := range re.FindAllString(s, -1) {
		v, err := strconv.ParseFloat(tok, 64)
		if err == nil {
			out = append(out, v)
		}
	}
	return out
}

// verifyItemMath runs the deterministic checks appropriate to the item.
func verifyItemMath(item Item) []Finding {
	var out []Finding
	if item.Facts != nil {
		if factAnswer, ok := item.Facts["answer"]; ok && strings.TrimSpace(factAnswer) != strings.TrimSpace(item.Answer) {
			out = append(out, finding(DefectWrongAnswer, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"the generator fact for answer disagrees with the answer key",
				fmt.Sprintf("facts[answer]=%q key=%q", factAnswer, item.Answer),
				"Derive both from the same computed value."))
		}
	}
	out = append(out, checkArithmeticAnswer(item)...)
	out = append(out, checkDerivativeIntegralAnswer(item)...)
	out = append(out, checkLinearEquationAnswer(item)...)
	out = append(out, checkQuadraticRootsAnswer(item)...)
	return out
}
