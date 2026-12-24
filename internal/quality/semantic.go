package quality

import (
	"fmt"
	"math"
	"regexp"
	"strconv"
	"strings"
	"sync"
)

var (
	rePlaceholder        = reCompile(`(?i)\b(TODO|TBD|FIXME|PLACEHOLDER)\b`)
	reAnswerAnnouncement = reCompile(`(?i)\b(?:the\s+)?answer\s*(?:is|equals|=|:)\s*([^\s,.;?]+)`)
	reWithEquals         = reCompile(`(?i)\bwith\s+[a-z]\s*=\s*[^?]*\bequals\s+[A-Za-z0-9.+-]+`)
	reHowMany            = reCompile(`(?i)how\s+many\s+([a-z][a-z-]*(?:\s+[a-z-]+){0,5})`)
	reCountAsk           = reCompile(`(?i)(?:how\s+many|what\s+is\s+the\s+number\s+of|what\s+is\s+the\s+count\s+of)\s+([a-z][a-z-]*(?:\s+[a-z-]+){0,5})`)
	reNumberNoun         = reCompile(`(?i)(?:^|[^a-z0-9])(\d+)\s+([a-z][a-z-]*(?:\s+[a-z-]+){0,4})`)
	reOnePer             = reCompile(`(?i)\b(?:one|a\s+single|each)\s+(?:[a-z-]+\s+){0,3}(?:per|for\s+each|for\s+every)\s+([a-z][a-z-]*(?:\s+[a-z-]+){0,3})`)
	reComputationalCue   = reCompile(`(?i)deriv|integrat|antideriv|simplif|evaluat|expand|factor|solve|limit|series|converg|probabilit|expected|variance|standard deviation|\bmean\b|combin|permut|subset|choose|ordering|function|relation|spanning|\btree\b|matrix|determin|inverse|rank|eigen|gcd|lcm|modulo|remainder|prime|angle|area|perimeter|volume|circumference|slope|distance|midpoint|symmetry|rotation|reflection|sum of|product of|difference|quotient|power|logarithm|\blog\b|\bln\b|\bsin\b|\bcos\b|\btan\b|equation|inequal|when|\bif\b|given|each|per\b|from|among|between|pair|ways|arrange|select|draw|roll|flip|sample|confidence|hypothes|estimate|conditional|independent|joint|covariance|correlation|distribution|density|mass|cdf|moment|generating|random variable|possible|terms? of|ratio|proportion|percent|scale|residue|graph|vertex|vertices|edge|edges|volume|derivative|quadratic|linear|polynomial|vector|basis|span|dot product|cross product|inner product|trace|symmetr|orthogonal|orthonormal|diagonal|triangle|circle|radius|diameter|hypotenuse|square root|root|fixed point|violation|resolvent|fix(?:es)?\b|acts?\s+on\b|still needed|remaining|remain|needed|raised|planar dual|\bdual\b|doubling`)
	reAskRemainder       = reCompile(`(?i)^\s*(?:(?:does|do|is|are|must|can|will)\s+)?(?:(?:it|they|the\s+[a-z][a-z -]*?)\s+)?(?:have|has|are\s+there|enter(?:\s+the\s+[a-z][a-z -]*)?|are\s+(?:placed|available|computed|counted|summed|compared|defined|permuted|possible|used|needed|discarded|thrown|observed)|were\s+(?:placed|thrown)|is\s+there)?\s*\??\s*$`)
	reHowManyQuestion    = reCompile(`(?i)\bhow\s+many\b`)
	reWhyOrNotApply      = reCompile(`(?i)does\s+.*(?:apply|hold)|applicable|why\s+not|not\s+apply|counterexample|fail`)
	reExplanationAnswer  = reCompile(`(?i)\b(?:the\s+)?(?:final\s+answer|answer|result)\s*(?:is|equals|=|:)\s*([^\s,.;?]+)`)
)

func finding(code DefectCode, cat Category, dim Dimension, sev Severity, msg, evidence, fix string) Finding {
	return Finding{
		Code: code, Category: cat, Dimension: dim, Severity: sev,
		Message: msg, Evidence: evidence, SuggestedCorrection: fix,
		RequiresHumanReview: sev == SeverityHigh && (code == DefectMissingInformation || code == DefectMultipleInterpretation),
	}
}

func singularWord(w string) string {
	w = strings.ToLower(strings.TrimSpace(w))
	if len(w) > 3 && strings.HasSuffix(w, "ies") {
		return strings.TrimSuffix(w, "ies") + "y"
	}
	if len(w) > 3 && strings.HasSuffix(w, "ses") {
		return strings.TrimSuffix(w, "es")
	}
	if len(w) > 2 && strings.HasSuffix(w, "s") && !strings.HasSuffix(w, "ss") {
		return strings.TrimSuffix(w, "s")
	}
	return w
}

func phraseTokens(s string) []string {
	fields := strings.FieldsFunc(strings.ToLower(s), func(r rune) bool {
		return !(r >= 'a' && r <= 'z') && r != '-'
	})
	out := make([]string, 0, len(fields))
	for _, f := range fields {
		out = append(out, singularWord(f))
	}
	return out
}

// phraseMatches reports whether two short noun phrases name the same quantity.
// It requires every token of the shorter phrase to occur in order at the start
// of the longer phrase; this avoids matching "degrees of freedom" with "free
// degrees of something" while allowing "observations" to match "observations
// enter the average".
func phraseMatches(a, b string) bool {
	at := phraseTokens(a)
	bt := phraseTokens(b)
	if len(at) == 0 || len(bt) == 0 {
		return false
	}
	if len(at) > len(bt) {
		at, bt = bt, at
	}
	for i := range at {
		if at[i] != bt[i] {
			return false
		}
	}
	return true
}

func numericAnswer(answer string) (float64, bool) {
	s := strings.TrimSpace(answer)
	s = strings.TrimPrefix(s, "$")
	s = strings.TrimSuffix(s, "$")
	s = strings.TrimSuffix(s, ".")
	s = strings.ReplaceAll(s, ",", "")
	if s == "" {
		return 0, false
	}
	if strings.HasSuffix(s, "%") {
		s = strings.TrimSuffix(s, "%")
	}
	if n, err := strconv.ParseFloat(s, 64); err == nil && !math.IsNaN(n) && !math.IsInf(n, 0) {
		return n, true
	}
	// Rational like 3/4.
	if parts := strings.Split(s, "/"); len(parts) == 2 {
		a, e1 := strconv.ParseFloat(strings.TrimSpace(parts[0]), 64)
		b, e2 := strconv.ParseFloat(strings.TrimSpace(parts[1]), 64)
		if e1 == nil && e2 == nil && b != 0 {
			return a / b, true
		}
	}
	return 0, false
}

func standaloneNumberIn(question, answer string) bool {
	v, ok := numericAnswer(answer)
	if !ok {
		return false
	}
	re := reCompile(`(?i)(?:^|[^0-9.])` + regexp.QuoteMeta(strings.TrimSpace(strings.TrimSuffix(answer, ".0"))) + `(?:[^0-9.]|$)`)
	if re.MatchString(question) {
		return true
	}
	// Also compare numerically to numbers appearing in the stem so "4.0" and
	// "4" are the same value.
	numRE := reCompile(`\d+(?:\.\d+)?`)
	for _, tok := range numRE.FindAllString(question, -1) {
		n, err := strconv.ParseFloat(tok, 64)
		if err == nil && math.Abs(n-v) < 1e-12 {
			return true
		}
	}
	return false
}

func hasMultiNumberOperation(q string) bool {
	nums := reCompile(`\d+(?:\.\d+)?`).FindAllString(q, -1)
	if len(nums) < 2 {
		return false
	}
	return reCompile(`(?i)\b(?:both|together|simultaneously|altogether|sells?|sold|buys?|bought|left|remaining|remain|after|before|total|more|fewer|less|split|shared?|combined|each)\b`).MatchString(q)
}

func stripMathForProse(s string) string {
	s = reCompile(`\$\$[^$]*\$\$`).ReplaceAllString(s, " ")
	s = reCompile(`\$[^$]*\$`).ReplaceAllString(s, " ")
	s = reCompile(`(?s)\\\(.*?\\\)`).ReplaceAllString(s, " ")
	s = reCompile(`(?s)\\\[.*?\\\]`).ReplaceAllString(s, " ")
	return s
}

func detectTautology(item Item) []Finding {
	q, a, ex := strings.TrimSpace(item.Question), strings.TrimSpace(item.Answer), strings.TrimSpace(item.Explanation)
	var out []Finding
	qLower := strings.ToLower(q)

	// 1. Direct restatement: a number and its noun are given in the premise,
	// then the same noun is asked for directly.
	if ask := reCountAsk.FindStringSubmatch(q); len(ask) > 1 {
		askPhrase := ask[1]
		// Cut the captured phrase at the first verb or trailing question mark
		// so "degrees of freedom does it have" becomes "degrees of freedom".
		cut := reCompile(`(?i)\s+(?:does|do|is|are|must|can|will|have|has|enter|enters|keep|keeps|appear|appears|summarised|summarized|occur|occurs|should)\b`).Split(askPhrase, 2)[0]
		cut = strings.TrimSpace(strings.Trim(cut, "?.! "))
		for _, m := range reNumberNoun.FindAllStringSubmatch(q, -1) {
			if len(m) < 3 {
				continue
			}
			n, err := strconv.ParseFloat(m[1], 64)
			if err != nil {
				continue
			}
			av, ok := numericAnswer(a)
			if !ok || math.Abs(n-av) > 1e-12 {
				continue
			}
			premisePhrase := strings.TrimSpace(m[2])
			// Trim the premise noun phrase at punctuation or a verb.
			premisePhrase = reCompile(`(?i)\b(?:are|is|were|was|does|do|have|has|enter|enters|keep|keeps|must|can|will|should)\b`).Split(premisePhrase, 2)[0]
			premisePhrase = strings.TrimSpace(strings.Trim(premisePhrase, "?.!,;: "))
			if !phraseMatches(premisePhrase, cut) && !relationAliasMatches(premisePhrase, cut) {
				continue
			}
			// Check the wording after the matched noun is a simple direct ask,
			// not a further restriction such as "are in a spanning tree".
			fullAsk := reHowMany.FindStringSubmatch(q)
			remainder := ""
			if len(fullAsk) > 1 && phraseMatches(premisePhrase, fullAsk[1]) {
				remainder = strings.TrimSpace(strings.TrimPrefix(strings.ToLower(fullAsk[1]), strings.ToLower(cut)))
			}
			// "vertices does its planar dual have" or "dollars are still
			// needed" asks about a different quantity than the noun in the
			// premise even when the numbers happen to coincide.
			if len(fullAsk) > 1 && reCompile(`(?i)\b(?:its|their|still|needed|remaining|left)\b`).MatchString(fullAsk[1]) {
				continue
			}
			if reCompile(`(?i)\bboth\b|\btogether\b|\bcombined\b|\bidentity\b[^.]*\bfix|\bfixes?\b|\bacts?\s+on\b|\bslice\s+category\b|\bfills?\b|\bdrain|\bpipes?\b|\btank\b`).MatchString(q) {
				continue
			}
			if hasMultiNumberOperation(q) {
				continue
			}
			// A rate or work problem can reuse the same noun and number
			// legitimately: "5 machines ... in 5 minutes; how many minutes do 7
			// machines need?" is asking about 7 machines, not restating 5.
			if reCompile(`(?i)how\s+many\s+[a-z -]+\s+(?:do|does|will|would|can|must|should)\s+[^?]*\d`).MatchString(q) {
				continue
			}
			if !phraseMatches(premisePhrase, cut) && !relationAliasMatches(premisePhrase, cut) {
				continue
			}
			_ = remainder
			if relationAliasMatches(premisePhrase, cut) || reAskRemainder.MatchString(" "+remainder+" ") || remainder == "" || reAskRemainder.MatchString(remainder) {
				out = append(out, finding(DefectTautology, CategoryLogicalSemantic, DimLogicalConsistency, SeverityCritical,
					"the stem states the quantity and then asks for the same quantity",
					fmt.Sprintf("premise gives %s %s; question asks %s; answer is %s", m[1], premisePhrase, cut, a),
					"Ask for a derived quantity that requires applying the concept, or remove the answer-disclosing premise."))
				return out
			}
		}
	}

	// 2. "One per X" explanations are a deterministic disclosure signal when
	// the stem gives the count of X and the answer is that same count.
	if m := reOnePer.FindStringSubmatch(ex); len(m) > 1 {
		if av, ok := numericAnswer(a); ok {
			noun := singularWord(strings.Fields(m[1])[0])
			for _, nm := range reNumberNoun.FindAllStringSubmatch(q, -1) {
				if len(nm) < 3 {
					continue
				}
				n, err := strconv.ParseFloat(nm[1], 64)
				if err != nil || math.Abs(n-av) > 1e-12 {
					continue
				}
				premiseNoun := strings.ToLower(strings.Fields(nm[2])[0])
				if singularWord(premiseNoun) == noun || strings.HasPrefix(noun, singularWord(premiseNoun)) || strings.HasPrefix(singularWord(premiseNoun), noun) {
					out = append(out, finding(DefectTautology, CategoryLogicalSemantic, DimLogicalConsistency, SeverityCritical,
						"explanation says one item per premise item, so the question merely restates the given count",
						fmt.Sprintf("stem gives %s %s; explanation %q; answer %s", nm[1], nm[2], ex, a),
						"Replace the counting-by-definition item with a computation that uses the distribution or structure."))
					return out
				}
			}
		}
	}

	// 3. Answer announced explicitly in the stem.
	if m := reAnswerAnnouncement.FindStringSubmatch(q); len(m) > 1 {
		if normalizeAnswerToken(m[1]) == normalizeAnswerToken(a) {
			out = append(out, finding(DefectAnswerLeakage, CategoryLogicalSemantic, DimAnswerLeakage, SeverityCritical,
				"the question text announces the answer", m[0], "Remove the announced answer from the stem."))
		}
	}
	if reWithEquals.MatchString(q) {
		out = append(out, finding(DefectAnswerLeakage, CategoryLogicalSemantic, DimAnswerLeakage, SeverityCritical,
			"the stem defines a symbol and then asks for its value", q, "Rewrite the stem to ask for a derived value."))
	}

	// 4. A numeric answer echoed in the stem by a pure how-many lookup where
	// the answer number directly modifies the same noun the question asks for.
	// A number merely appearing elsewhere (a group order, an index, a known
	// parameter) is not leakage: the answer may legitimately coincidentally
	// equal another number in a correct question.
	if reHowManyQuestion.MatchString(q) && !reComputationalCue.MatchString(q) && !hasMultiNumberOperation(q) {
		if av, ok := numericAnswer(a); ok && av == math.Trunc(av) && !strings.Contains(qLower, "probability") {
			if ask := reCountAsk.FindStringSubmatch(q); len(ask) > 1 {
				askPhrase := reCompile(`(?i)\s+(?:does|do|is|are|must|can|will|have|has|enter|enters|keep|keeps|appear|appears|summarised|summarized|occur|occurs|should)\b`).Split(ask[1], 2)[0]
				for _, m := range reNumberNoun.FindAllStringSubmatch(q, -1) {
					if len(m) < 3 {
						continue
					}
					n, err := strconv.ParseFloat(m[1], 64)
					if err != nil || math.Abs(n-av) > 1e-12 {
						continue
					}
					premisePhrase := reCompile(`(?i)\b(?:are|is|were|was|does|do|have|has|enter|enters|keep|keeps|must|can|will|should)\b`).Split(m[2], 2)[0]
					if phraseMatches(strings.TrimSpace(premisePhrase), strings.TrimSpace(askPhrase)) {
						out = append(out, finding(DefectTautology, CategoryLogicalSemantic, DimAnswerLeakage, SeverityCritical,
							"the answer is a number already given in the stem and the question asks directly for that same quantity",
							fmt.Sprintf("question %q already states %s %s and asks for %s", q, m[1], strings.TrimSpace(premisePhrase), strings.TrimSpace(askPhrase)),
							"Replace with a question whose answer must be computed from the given parameters."))
						return out
					}
				}
			}
		}
	}

	return out
}

func normalizeAnswerToken(s string) string {
	s = strings.TrimSpace(strings.ToLower(s))
	s = strings.Trim(s, "$.,;:?")
	s = strings.TrimSuffix(s, ".0")
	return s
}

func detectCircularOrMissing(item Item) []Finding {
	var out []Finding
	q, a := strings.ToLower(item.Question), strings.ToLower(strings.TrimSpace(item.Answer))
	if a == "" || a == "?" || rePlaceholder.MatchString(a) {
		out = append(out, finding(DefectInvalidAnswerSpec, CategoryAnswerGrading, DimAnswerValidity, SeverityCritical,
			"the answer specification is empty or a placeholder", item.Answer, "Provide a complete, gradable answer key."))
	}
	if rePlaceholder.MatchString(item.Question) || rePlaceholder.MatchString(item.Explanation) {
		out = append(out, finding(DefectInvalidAnswerSpec, CategoryLanguagePresentation, DimSemanticClarity, SeverityHigh,
			"the item contains a placeholder or non-finite token", item.Question, "Replace the placeholder with authored mathematics."))
	}
	if (strings.Contains(q, " is defined as ") || strings.Contains(q, " by definition") || strings.HasPrefix(q, "define ") && strings.Contains(q, a)) && len(a) > 2 &&
		reCompile(`[a-z]`).MatchString(a) {
		if strings.Contains(q, a) {
			out = append(out, finding(DefectCircularDefinition, CategoryLogicalSemantic, DimLogicalConsistency, SeverityCritical,
				"the definition and the requested answer are circular", item.Question, "Define the object independently of the quantity being asked for."))
		}
	}
	if strings.HasPrefix(strings.TrimSpace(strings.ToLower(item.Question)), "what is the definition of") {
		// A definition answer that merely repeats the term being defined has
		// no independent content and is circular.
		subject := strings.TrimSpace(strings.TrimSuffix(strings.ToLower(item.Question), "?"))
		subject = strings.TrimPrefix(subject, "what is the definition of")
		subject = strings.TrimSpace(subject)
		normA := strings.TrimSpace(strings.Trim(a, ".!?"))
		stripArticle := func(x string) string {
			x = strings.TrimPrefix(x, "a ")
			x = strings.TrimPrefix(x, "an ")
			x = strings.TrimPrefix(x, "the ")
			return strings.TrimSpace(x)
		}
		normA = stripArticle(normA)
		subject = stripArticle(subject)
		if subject != "" && (normA == subject || strings.HasPrefix(normA, subject+" is "+subject)) {
			out = append(out, finding(DefectCircularDefinition, CategoryLogicalSemantic, DimLogicalConsistency, SeverityCritical,
				"the answer repeats the term being defined", item.Question+" -> "+item.Answer,
				"State the defining property independently of the term."))
		}
	}
	// Missing information: a bare "what is x" with no equation, data or
	// relation. This is deliberately narrow to avoid flagging short conceptual
	// recall items.
	bare := reCompile(`(?i)^\s*(?:what\s+is|find|compute)\s+(?:the\s+value\s+of\s+)?[a-z]\s*\??\s*$`).MatchString(item.Question)
	if bare && !strings.ContainsAny(item.Question, "=0123456789") {
		out = append(out, finding(DefectMissingInformation, CategoryLogicalSemantic, DimSemanticClarity, SeverityHigh,
			"the question asks for a variable value without providing data or an equation", item.Question,
			"Add the given relation or parameters, or rewrite as a conceptual question."))
	}
	return out
}

var reQuadraticEq = reCompile(`(?i)(?:^|[^a-z0-9])(?:-?\d*\s*x\s*\^?\s*2\s*(?:[+-]\s*\d*\s*x)?\s*(?:[+-]\s*\d+)?)\s*=\s*0`)
var reRealRoots = reCompile(`(?i)(real\s+roots?|roots?\s+.*\breal\b|solve\s+.*\bfor\s+real\b)`)
var reRootsPresumed = reCompile(`(?i)\b(?:find|determine|compute|the|what\s+are)\s+(?:the\s+)?real\s+roots?\b|\breal\s+roots?\s+of\b`)

func parseQuadraticCoeffs(s string) (a, b, c float64, ok bool) {
	// Compact coefficients from a substring already matching the general form.
	compact := strings.ToLower(strings.ReplaceAll(s, " ", ""))
	compact = strings.TrimSuffix(compact, "?")
	if i := strings.Index(compact, "="); i >= 0 {
		compact = compact[:i]
	}
	// Split into signed terms without splitting within exponents.
	re := reCompile(`[+-]?[^+-]+`)
	parts := re.FindAllString(compact, -1)
	if len(parts) == 0 {
		return 0, 0, 0, false
	}
	a, b, c = 0, 0, 0
	hasX2, hasX := false, false
	for _, p := range parts {
		p = strings.TrimSpace(p)
		if p == "" {
			continue
		}
		sign := 1.0
		if strings.HasPrefix(p, "-") {
			sign = -1
			p = p[1:]
		} else if strings.HasPrefix(p, "+") {
			p = p[1:]
		}
		switch {
		case strings.Contains(p, "x^2") || strings.Contains(p, "x2"):
			coef := strings.TrimSuffix(strings.TrimSuffix(p, "x^2"), "x2")
			coef = strings.TrimSuffix(coef, "*")
			if coef == "" {
				coef = "1"
			}
			v, err := strconv.ParseFloat(coef, 64)
			if err != nil {
				return 0, 0, 0, false
			}
			a += sign * v
			hasX2 = true
		case strings.Contains(p, "x"):
			coef := strings.TrimSuffix(p, "x")
			coef = strings.TrimSuffix(coef, "*")
			if coef == "" {
				coef = "1"
			}
			v, err := strconv.ParseFloat(coef, 64)
			if err != nil {
				return 0, 0, 0, false
			}
			b += sign * v
			hasX = true
		default:
			v, err := strconv.ParseFloat(p, 64)
			if err != nil {
				return 0, 0, 0, false
			}
			c += sign * v
		}
	}
	if !hasX2 {
		return 0, 0, 0, false
	}
	_ = hasX
	return a, b, c, true
}

func detectPremiseContradictions(item Item) []Finding {
	var out []Finding
	q, a, ex := item.Question, strings.ToLower(item.Answer), strings.ToLower(item.Explanation)
	combined := strings.ToLower(q + " " + item.Answer + " " + item.Explanation)

	// Quadratic with negative discriminant claimed to have real roots, or
	// asking for roots while the answer denies their existence in a way that
	// is not a valid "no real roots" response.
	if reQuadraticEq.MatchString(q) {
		// Extract first quadratic-looking expression.
		exprRE := reCompile(`(?i)-?\d*\s*x\s*\^?\s*2\s*(?:[+-]\s*\d*\s*x)?\s*(?:[+-]\s*\d+)?`)
		expr := exprRE.FindString(q)
		if expr != "" {
			if qa, qb, qc, ok := parseQuadraticCoeffs(expr + "=0"); ok {
				disc := qb*qb - 4*qa*qc
				if disc < -1e-12 && (reRealRoots.MatchString(q) || strings.Contains(strings.ToLower(q), "real root")) {
					denies := strings.Contains(a, "no real") || strings.Contains(a, "none") || strings.TrimSpace(a) == "0" ||
						strings.Contains(a, "does not have") || strings.Contains(a, "no solution") || strings.Contains(a, "empty")
					asksCount := reCompile(`(?i)how\s+many\s+real\s+roots|does\s+.*have\s+(?:any\s+)?real\s+roots`).MatchString(q)
					presumes := reRootsPresumed.MatchString(q) && !asksCount && !reCompile(`(?i)\b(?:no\s+real\s+roots?|does\s+not\s+have\s+real\s+roots?)\b`).MatchString(q)
					if !denies && (presumes || strings.Contains(combined, "x =")) {
						out = append(out, finding(DefectInvalidPremise, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
							"the stem asks for real roots of a quadratic whose discriminant is negative",
							fmt.Sprintf("%s has discriminant %.4g", expr, disc),
							"Ask for complex roots, ask how many real roots exist (answer 0) or rewrite the equation so real roots exist."))
					} else if denies && !asksCount && !reCompile(`(?i)\b(?:no\s+real\s+roots?|does\s+not\s+have\s+real\s+roots?)\b`).MatchString(q) && presumes {
						out = append(out, finding(DefectInvalidPremise, CategoryLogicalSemantic, DimLogicalConsistency, SeverityHigh,
							"the question presumes real roots exist while the answer says none exist",
							fmt.Sprintf("%s has negative discriminant %.4g", expr, disc),
							"Ask how many real roots exist, or ask for the complex roots explicitly."))
					}
				}
			}
		}
	}

	// Explicit contradictory real-number premises.
	if reCompile(`(?i)\bx\s+is\s+(?:a\s+)?real\b`).MatchString(q) &&
		reCompile(`(?i)x\s*\^?\s*2\s*=\s*-|x\s*\^?\s*2\s*\+\s*\d+\s*=\s*0`).MatchString(q) &&
		!strings.Contains(a, "no real") && !strings.Contains(a, "none") {
		out = append(out, finding(DefectContradictoryPremise, CategoryLogicalSemantic, DimLogicalConsistency, SeverityCritical,
			"a real x is required to satisfy an equation with no real solution", q,
			"Remove the real restriction, ask for no solution, or change the equation."))
	}

	// Probability outside [0,1] or invalid count premises.
	if m := reCompile(`(?i)\bprobability\s*(?:=|is|of)\s*(-?\d+(?:\.\d+)?)`).FindStringSubmatch(q); len(m) > 1 {
		if v, err := strconv.ParseFloat(m[1], 64); err == nil && (v < 0 || v > 1) {
			out = append(out, finding(DefectInvalidPremise, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"a probability premise is outside the interval [0,1]", m[0],
				"Use a probability in [0,1] or ask for the probability instead of stating one."))
		}
	}
	if reCompile(`(?i)\b(?:negative\s+(?:length|area|probability|variance|radius|side)|zero\s+denominator|divide\s+by\s+zero)\b`).MatchString(q) &&
		!reCompile(`(?i)undefined|why|explain|valid|invalid|error`).MatchString(q) {
		out = append(out, finding(DefectInvalidPremise, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityHigh,
			"the premise contains an impossible or undefined mathematical quantity", q,
			"Remove the impossible premise or ask explicitly about why the expression is undefined."))
	}

	// Invalid theorem applications with an explicit contradictory hypothesis.
	// Statement banks ask the learner to judge claims rather than applying a
	// theorem to an object, so hypotheses quoted inside options must not be
	// treated as the item's own premise.
	statementBank := reCompile(`(?i)how\s+many\s+of\s+these\s+statements|\n\s*\(a\)`).MatchString(q)
	if !statementBank {
		invalidTheorem := []struct {
			re   *regexp.Regexp
			code DefectCode
			msg  string
		}{
			{reCompile(`(?i)non[- ]right\s+triangle.*pythagorean|pythagorean.*non[- ]right`), DefectInvalidTheorem, "the Pythagorean theorem requires a right triangle"},
			{reCompile(`(?i)discontinuous[^.]{0,60}(?:satisfies|apply)\s+(?:the\s+)?mean\s+value\s+theorem|mean\s+value\s+theorem[^.]{0,60}discontinuous[^.]{0,20}function`), DefectInvalidTheorem, "the mean value theorem requires continuity"},
			{reCompile(`(?i)(?:not\s+differentiable|nondifferentiable)[^.]{0,60}(?:satisfies|apply)\s+(?:the\s+)?(?:mean\s+value|rolle)|(?:mean\s+value|rolle)[^.]{0,60}(?:not\s+differentiable|nondifferentiable)[^.]{0,20}function`), DefectInvalidTheorem, "the mean value theorem and Rolle's theorem require differentiability"},
			{reCompile(`(?i)discontinuous[^.]{0,60}(?:satisfies|apply)\s+(?:the\s+)?intermediate\s+value`), DefectInvalidTheorem, "the intermediate value theorem requires continuity"},
			{reCompile(`(?i)\bprobability\b[^.]{0,30}(?:=|is|of)\s*1\.\d*[1-9]\d*|\bprobability\b[^.]{0,30}(?:>|greater\s+than|exceeds?)\s*1\b`), DefectInvalidPremise, "a probability cannot exceed one"},
			{reCompile(`(?i)square\s+root\s+of\s+a\s+negative`), DefectInvalidPremise, "a real square root of a negative number does not exist"},
		}
		for _, it := range invalidTheorem {
			if it.re.MatchString(q) && !reWhyOrNotApply.MatchString(q) {
				out = append(out, finding(it.code, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
					it.msg, q, "State the theorem hypotheses or ask whether the theorem applies."))
			}
		}
	}

	// Exponential/surd false contradiction: sqrt(x^2) = -... as a real value.
	if reCompile(`(?i)sqrt\s*\(\s*x\s*\^?\s*2\s*\)\s*=\s*-`).MatchString(q) {
		out = append(out, finding(DefectInvalidPremise, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
			"the principal square root is non-negative, so it cannot equal a negative value", q,
			"Ask for the sign or domain restriction, or rewrite as an absolute value equation."))
	}

	// Fermat's little theorem applied modulo a composite. If the stem asks
	// whether it applies, that is a legitimate hypothesis-testing item.
	if reCompile(`(?i)fermat'?s\s+little\s+theorem`).MatchString(q) && !reWhyOrNotApply.MatchString(q) {
		if m := reCompile(`(?i)\bmod(?:ulo)?\s*(\d+)`).FindStringSubmatch(q); len(m) > 1 {
			if n, err := strconv.Atoi(m[1]); err == nil && n > 1 && !isPrime(n) {
				out = append(out, finding(DefectInvalidTheorem, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
					fmt.Sprintf("Fermat's little theorem requires a prime modulus, but the stem uses %d", n), q,
					"Use a prime modulus or make the item explicitly test whether the theorem applies."))
			}
		}
	}

	// Unit/dimension contradiction for areas and volumes.
	if m := reCompile(`(?i)\barea\b[^.?]*(?:=|is)\s*\d+(?:\.\d+)?\s*(?:m|cm|mm|km|ft|feet|inch|inches|meters?|centimeters?)(?:$|[^A-Za-z0-9²³^])`).FindString(q); m != "" {
		out = append(out, finding(DefectUnitDimensionMismatch, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
			"an area is stated with a linear unit", m,
			"Use square units such as m^2 or ask for a length."))
	}

	// Ambiguous square-root convention: "square root of 16" is sometimes
	// intended as both roots. Ask for principal square root or list both.
	qLower := strings.ToLower(q)
	if reCompile(`(?i)^\s*(?:what\s+is|find|compute|evaluate|simplify)?\s*(?:the\s+)?(?:square\s+root\s+of\s+\d+|sqrt\s*\(?\s*\d+\s*\)?)\s*\??\s*$`).MatchString(qLower) &&
		!reCompile(`(?i)principal|positive|negative|both|real\s+square\s+root`).MatchString(qLower) {
		if av, ok := numericAnswer(item.Answer); ok && av >= 0 {
			if !strings.Contains(item.Answer, "±") && !strings.Contains(item.Answer, "+-") {
				out = append(out, finding(DefectAmbiguousWording, CategoryLogicalSemantic, DimSemanticClarity, SeverityMedium,
					"square root may mean the principal root or both roots unless the convention is stated",
					fmt.Sprintf("question %q answer %s", item.Question, item.Answer),
					"Say 'principal square root' for the non-negative root, or ask for both square roots and accept +-."))
			}
		}
	}
	if reCompile(`(?i)\bsolve\s+x\s*\^?\s*2\s*=\s*(\d+)`).MatchString(qLower) &&
		!strings.Contains(item.Answer, "±") && !strings.Contains(item.Answer, "+-") && !strings.Contains(qLower, "positive") &&
		!strings.Contains(qLower, "non-negative") && !strings.Contains(qLower, "principal") {
		// Only flag when the question asks for x itself rather than a count.
		if !reCompile(`(?i)how\s+many|number\s+of`).MatchString(qLower) {
			out = append(out, finding(DefectMultipleInterpretation, CategoryLogicalSemantic, DimSemanticClarity, SeverityMedium,
				"the equation has two real solutions but the prompt does not restrict x or request both",
				fmt.Sprintf("question %q answer %s", item.Question, item.Answer),
				"State a restriction (for example x > 0) or expect both solutions."))
		}
	}
	_ = ex
	return out
}

func isPrime(n int) bool {
	if n < 2 {
		return false
	}
	for d := 2; d*d <= n; d++ {
		if n%d == 0 {
			return false
		}
	}
	return true
}

// detectConceptMismatch rejects clear cases where the generated question asks
// about a different topic than the concept claims to assess.
func detectConceptMismatch(item Item) []Finding {
	concept := strings.ToLower(item.ConceptID + " " + item.ConceptTitle)
	q := strings.ToLower(item.Question)
	if concept == " " || strings.TrimSpace(q) == "" {
		return nil
	}
	groups := []struct {
		keywords []string
		expected []string
	}{
		{[]string{"rank"}, []string{"rank", "matrix", "matrices", "row", "column", "basis", "span", "pivot", "nullity", "determinant"}},
		{[]string{"determinant"}, []string{"determinant", "matrix", "matrices", "det(", "area", "linear"}},
		{[]string{"eigen"}, []string{"eigen", "matrix", "matrices", "characteristic", "vector", "diagonal"}},
		{[]string{"wishart"}, []string{"wishart", "degrees of freedom", "matrix", "scale", "covariance"}},
		{[]string{"derivative"}, []string{"derivative", "differentiate", "d/dx", "slope", "rate", "tangent", "instantaneous"}},
		{[]string{"integral", "antiderivative"}, []string{"integral", "integrate", "antiderivative", "area under"}},
	}
	simpleArithmetic := reCompile(`(?i)^\s*(?:what\s+is|compute|calculate|evaluate)\s+\d+\s*[+\-*/x×÷]\s*\d+\s*\??\s*$`).MatchString(item.Question)
	for _, g := range groups {
		hasConcept := false
		for _, k := range g.keywords {
			if strings.Contains(concept, k) {
				hasConcept = true
				break
			}
		}
		if !hasConcept {
			continue
		}
		hasExpected := false
		for _, k := range g.expected {
			if strings.Contains(q, k) {
				hasExpected = true
				break
			}
		}
		if !hasExpected {
			if simpleArithmetic {
				return []Finding{finding(DefectConceptMismatch, CategoryAssessmentDesign, DimConceptAlignment, SeverityCritical,
					"the question is elementary arithmetic but the concept assesses "+item.ConceptID,
					fmt.Sprintf("concept=%s question=%q", item.ConceptID, item.Question),
					"Regenerate the item from the concept's actual knowledge points.")}
			}
			// Explicit title provided and no keyword from either title or id
			// appears in the question: flag only when the question is another
			// clearly unrelated simple task.
			if item.ConceptTitle != "" && simpleArithmetic {
				return []Finding{finding(DefectConceptMismatch, CategoryAssessmentDesign, DimConceptAlignment, SeverityCritical,
					"the question does not assess the stated concept", item.Question,
					"Map the question to the concept it actually tests or replace it.")}
			}
		}
	}
	return nil
}

func normalizeSpace(s string) string {
	return strings.Join(strings.Fields(strings.ToLower(s)), " ")
}

func detectExplanationMismatch(item Item) []Finding {
	var out []Finding
	ex := strings.TrimSpace(item.Explanation)
	if ex == "" {
		out = append(out, finding(DefectPedagogicallyUseless, CategoryAssessmentDesign, DimPedagogicalUsefulness, SeverityMedium,
			"the item has no explanation", item.Question, "Add a worked explanation that justifies the answer."))
		return out
	}
	if m := reExplanationAnswer.FindStringSubmatch(ex); len(m) > 1 {
		stated := strings.TrimSpace(m[1])
		// "the answer is not X" is a contrast sentence, not a final-answer claim.
		if strings.HasPrefix(strings.ToLower(m[0]), "answer is not") || strings.EqualFold(stated, "not") {
			return out
		}
		// Strip LaTeX delimiters and punctuation that the token regex leaves on
		// the front of a rendered expression.
		cleanStated := strings.Trim(stated, "$`.,;:?)")
		cleanStated = strings.TrimPrefix(cleanStated, `\(`)
		cleanStated = strings.TrimPrefix(cleanStated, `\[`)
		key := strings.TrimSpace(item.Answer)
		// Structured, multi-part and long keys (proof orders, option-role maps)
		// are not scalar final answers; narration in the explanation may mention
		// an intermediate result such as 29 without contradicting the key.
		if strings.ContainsAny(key, ",") || len(key) > 60 || len(cleanStated) <= 1 ||
			reCompile(`(?i)^(?:a|an|the|given|already|unchanged|continuous|zero|nonzero|fraction|positive|negative)$`).MatchString(cleanStated) {
			return out
		}
		if _, isNum := numericAnswer(key); !isNum && (strings.ContainsAny(key, " ()[]\\") || len(strings.Fields(key)) > 2) {
			return out
		}
		if EquivalentExpressions(cleanStated, key) {
			return out
		}
		if cleanStated == "" || normalizeAnswerToken(cleanStated) == normalizeAnswerToken(key) {
			return out
		}
		// A truncated prefix of the key is not a contradictory declaration;
		// compare whole expressions when LaTeX or spaces break tokens.
		if strings.HasPrefix(normalizeSpace(key), normalizeSpace(cleanStated)) || strings.HasPrefix(normalizeSpace(cleanStated), normalizeSpace(key)) {
			return out
		}
		if strings.Contains(normalizeSpace(ex), normalizeSpace(key)) && !strings.Contains(strings.ToLower(ex), "answer is not") {
			return out
		}
		// Only claim a contradiction when the explanation states a concrete
		// numeric value clearly different from the key. Prose such as "the
		// answer is in lowest terms" or "the answer is smaller" is not a
		// numeric answer declaration.
		if _, statedNum := numericAnswer(cleanStated); statedNum {
			out = append(out, finding(DefectExplanationMismatch, CategoryMathCorrectness, DimMathematicalCorrectness, SeverityCritical,
				"the explanation states a final answer that differs from the answer key",
				fmt.Sprintf("explanation says %q, key is %q", m[0], item.Answer),
				"Correct the answer key or the explanation so both assert the same value."))
		}
	}
	if strings.Contains(strings.ToLower(item.Question), "answer") && strings.Contains(strings.ToLower(ex), "answer is") {
		// Explicit explanation-time answer announcements are not leakage; the
		// explanation is shown after submission.
	}
	return out
}

// countUnescapedDollars counts inline-math dollar delimiters. Prices without
// a paired mathematical expression are filtered only when the raw count is odd,
// which keeps "$1331 = 11^3$" math while not flagging three prices in prose.
func countUnescapedDollars(s string) int {
	var positions []int
	for i := 0; i < len(s); i++ {
		if s[i] == '$' && (i == 0 || s[i-1] != '\\') {
			positions = append(positions, i)
		}
	}
	if len(positions)%2 == 0 {
		return len(positions)
	}
	isPrice := func(i int) bool {
		j := i + 1
		if j >= len(s) || s[j] < '0' || s[j] > '9' {
			return false
		}
		decimals := 0
		for j < len(s) {
			c := s[j]
			if c >= '0' && c <= '9' {
				j++
				continue
			}
			if c == ',' {
				j++
				continue
			}
			if c == '.' && j+1 < len(s) && s[j+1] >= '0' && s[j+1] <= '9' {
				j++
				for j < len(s) && s[j] >= '0' && s[j] <= '9' {
					decimals++
					j++
				}
				break
			}
			break
		}
		if j >= len(s) || decimals == 2 {
			return j < len(s) || decimals == 2
		}
		if (s[j] >= 'a' && s[j] <= 'z') || (s[j] >= 'A' && s[j] <= 'Z') || s[j] == '$' || s[j] == '\\' || s[j] == '^' || s[j] == '_' || s[j] == '(' || s[j] == '{' {
			return false
		}
		k := j
		for k < len(s) && (s[k] == ' ' || s[k] == '\t') {
			k++
		}
		if k >= len(s) {
			return true
		}
		switch s[k] {
		case '.', ',', ';', ':', '!', '?', ')', ']':
			return true
		}
		if s[k] >= 'a' && s[k] <= 'z' || s[k] >= 'A' && s[k] <= 'Z' {
			// A prose word after whitespace is currency; a single-letter
			// variable or LaTeX command is mathematics.
			w := k
			for w < len(s) && ((s[w] >= 'a' && s[w] <= 'z') || (s[w] >= 'A' && s[w] <= 'Z')) {
				w++
			}
			return w-k >= 2
		}
		return false
	}
	remaining := 0
	for _, i := range positions {
		if !isPrice(i) {
			remaining++
		}
	}
	if remaining%2 == 1 && len(positions)%2 == 1 {
		// Preserve oddness if filtering did not explain the imbalance.
		return remaining
	}
	return remaining
}

func countLatexDelims(s, name string) int {
	re := reCompile(`\\` + name + `(?:[^A-Za-z]|$)`)
	return len(re.FindAllStringIndex(s, -1))
}

func detectLanguage(item Item) []Finding {
	var out []Finding
	q, ex := item.Question, item.Explanation
	texts := []struct{ field, text string }{{"question", q}, {"explanation", ex}}
	for _, t := range texts {
		if strings.Contains(t.text, "\ufffd") {
			out = append(out, finding(DefectRenderedSymbol, CategoryLanguagePresentation, DimSemanticClarity, SeverityHigh,
				"the "+t.field+" contains a Unicode replacement character", t.text,
				"Restore the intended symbol or LaTeX command."))
		}
		if reCompile(`\\\\[A-Za-z]{2,}`).MatchString(t.text) {
			out = append(out, finding(DefectBrokenLatex, CategoryLanguagePresentation, DimSemanticClarity, SeverityHigh,
				"the "+t.field+" contains a doubled LaTeX command", t.text,
				"Escape control sequences once in the source string."))
		}
		dollars := countUnescapedDollars(t.text)
		if dollars%2 == 1 {
			out = append(out, finding(DefectBrokenLatex, CategoryLanguagePresentation, DimSemanticClarity, SeverityHigh,
				"the "+t.field+" has an unmatched dollar delimiter", t.text,
				"Close the inline math delimiter."))
		}
		if countLatexDelims(t.text, `left`) != countLatexDelims(t.text, `right`) {
			out = append(out, finding(DefectBrokenLatex, CategoryLanguagePresentation, DimSemanticClarity, SeverityHigh,
				"the "+t.field+" has unmatched \\left or \\right", t.text,
				"Balance the LaTeX delimiters."))
		}
		if reCompile(`\b(the the|a a|of of|to to|is is|and and)\b`).MatchString(strings.ToLower(stripMathForProse(t.text))) {
			out = append(out, finding(DefectGrammar, CategoryLanguagePresentation, DimSemanticClarity, SeverityMedium,
				"the "+t.field+" repeats a word", t.text,
				"Remove the duplicated word."))
		}
		if strings.Contains(t.text, "&amp;") || strings.Contains(t.text, "&lt;") || strings.Contains(t.text, "&gt;") {
			out = append(out, finding(DefectRenderedSymbol, CategoryLanguagePresentation, DimSemanticClarity, SeverityMedium,
				"the "+t.field+" contains unrendered HTML entities", t.text,
				"Decode the entity before serving."))
		}
	}
	trimQ := strings.TrimSpace(q)
	// For multiple-choice or statement-bank items the sentence ending is on the
	// first paragraph, not on the final option line.
	stemQ := trimQ
	if i := strings.Index(stemQ, "\n\n"); i >= 0 {
		stemQ = strings.TrimSpace(stemQ[:i])
	}
	imperative := reCompile(`(?i)^(?:solve|find|simplify|compute|evaluate|calculate|add|subtract|multiply|divide|determine|enter|order|choose|select|convert|write|express|factor|expand|round|estimate|graph|classify|compare|list|use)\b`).MatchString(stemQ)
	if stemQ != "" && !imperative && !reCompile(`\([a-d]\)`).MatchString(stemQ) && !strings.Contains(stemQ, ":") && !strings.ContainsAny(stemQ[len(stemQ)-1:], "?.!:)]}") && !strings.HasSuffix(stemQ, "$") && !reCompile(`\d$`).MatchString(stemQ) {
		out = append(out, finding(DefectGrammar, CategoryLanguagePresentation, DimSemanticClarity, SeverityLow,
			"the question does not end with sentence punctuation", stemQ,
			"Complete the question sentence."))
	}
	if reCompile(`(?i)\b(?:as\s+shown|in\s+the\s+(?:figure|diagram|graph)\s+above|see\s+the\s+figure)\b`).MatchString(q) && !strings.Contains(q, "![") && !strings.Contains(q, "\\includegraphics") {
		out = append(out, finding(DefectMissingDiagram, CategoryLanguagePresentation, DimSemanticClarity, SeverityHigh,
			"the question refers to a figure or diagram that is not present", q,
			"Include the diagram or replace the reference with explicit data."))
	}
	if reCompile(`(?i)\b(?:this|that|it|they)\b`).MatchString(q) && len(strings.Fields(q)) <= 4 && strings.Contains(q, "?") {
		out = append(out, finding(DefectAmbiguousReference, CategoryLanguagePresentation, DimSemanticClarity, SeverityMedium,
			"the question uses a pronoun without an antecedent", q,
			"Name the object explicitly."))
	}
	return out
}

// NumericValue reports whether answer parses as a numeric scalar. It is
// exported for callers that infer an answer format without duplicating the
// fraction and decimal rules.
func NumericValue(answer string) (float64, bool) { return numericAnswer(answer) }

// relationAliasMatches handles tightly specified derived counts that are
// definitional restatements of a parameter already in the stem, such as a
// square d-dimensional Wishart matrix having d rows or a vector in d
// dimensions having d coordinates. It is intentionally narrow.
func relationAliasMatches(premise, ask string) bool {
	p := strings.TrimSpace(strings.ToLower(premise))
	a := strings.TrimSpace(strings.ToLower(ask))
	pairs := [][2]string{
		{"dimension", "coordinate"}, {"dimensions", "coordinate"}, {"dimensions", "coordinates"},
		{"dimension", "row"}, {"dimensions", "rows"}, {"dimension", "component"}, {"dimensions", "components"},
		{"category", "concentration parameter"}, {"categories", "concentration parameters"},
		{"category", "component"}, {"categories", "components"},
		{"variable", "coordinate"}, {"variables", "coordinates"},
		{"row", "entry"}, {"rows", "entries"}, {"column", "entry"}, {"columns", "entries"},
	}
	for _, pair := range pairs {
		if strings.HasPrefix(p, pair[0]) && strings.HasPrefix(a, pair[1]) {
			return true
		}
	}
	return false
}

var compiledRegexCache sync.Map

// reCompile returns a cached compiled expression. Detectors are called on
// every generated draw, so compiling patterns inside the check functions was
// an avoidable per-question allocation and, on large sweeps, the dominant
// cost of the quality gate.
func reCompile(expr string) *regexp.Regexp {
	if v, ok := compiledRegexCache.Load(expr); ok {
		return v.(*regexp.Regexp)
	}
	re := regexp.MustCompile(expr)
	compiledRegexCache.Store(expr, re)
	return re
}
