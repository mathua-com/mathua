package quality

import (
	"sort"
	"strings"
)

type DuplicateKind string

const (
	DuplicateExact DuplicateKind = "exact"
	DuplicateNear  DuplicateKind = "near"
)

type DuplicateGroup struct {
	Kind        DuplicateKind `json:"kind"`
	ConceptID   string        `json:"concept_id,omitempty"`
	Key         string        `json:"key"`
	QuestionIDs []string      `json:"question_ids"`
	Count       int           `json:"count"`
}

var (
	reWhitespace = reCompile(`\s+`)
	reStemNumber = reCompile(`\d+(?:\.\d+)?`)
)

func exactQuestionKey(q string) string {
	s := strings.ToLower(strings.TrimSpace(q))
	s = reWhitespace.ReplaceAllString(s, " ")
	return s
}

func nearQuestionKey(q string) string {
	s := exactQuestionKey(q)
	s = reStemNumber.ReplaceAllString(s, "#")
	s = strings.TrimSpace(s)
	return s
}

// DetectDuplicates finds exact repeated stems and near-duplicate template
// families. Near-duplicates are reported for review rather than automatically
// rejected: a parameterised template can be legitimate, while an exact repeat
// in one concept or a template repeated across concepts is actionable.
func DetectDuplicates(items []Item) []DuplicateGroup {
	exact := map[string][]string{}
	near := map[string][]string{}
	concept := map[string]string{}
	for _, it := range items {
		label := it.QuestionID
		if label == "" {
			label = it.ConceptID + ":" + exactQuestionKey(it.Question)
		}
		ek := it.ConceptID + "|" + exactQuestionKey(it.Question)
		exact[ek] = append(exact[ek], label)
		nk := it.ConceptID + "|" + nearQuestionKey(it.Question)
		near[nk] = append(near[nk], label)
		concept[ek] = it.ConceptID
		concept[nk] = it.ConceptID
	}
	var groups []DuplicateGroup
	seen := map[string]bool{}
	for k, ids := range exact {
		if len(ids) < 2 {
			continue
		}
		parts := strings.SplitN(k, "|", 2)
		groups = append(groups, DuplicateGroup{
			Kind: DuplicateExact, ConceptID: parts[0], Key: parts[1],
			QuestionIDs: append([]string(nil), ids...), Count: len(ids),
		})
		seen[k] = true
	}
	for k, ids := range near {
		if len(ids) < 2 || seen[k] {
			continue
		}
		parts := strings.SplitN(k, "|", 2)
		groups = append(groups, DuplicateGroup{
			Kind: DuplicateNear, ConceptID: parts[0], Key: parts[1],
			QuestionIDs: append([]string(nil), ids...), Count: len(ids),
		})
	}
	sort.Slice(groups, func(i, j int) bool {
		if groups[i].Kind != groups[j].Kind {
			return groups[i].Kind < groups[j].Kind
		}
		if groups[i].ConceptID != groups[j].ConceptID {
			return groups[i].ConceptID < groups[j].ConceptID
		}
		return groups[i].Key < groups[j].Key
	})
	return groups
}
