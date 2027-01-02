package server

import (
	"html"
	"sort"
	"strings"

	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/exports"
	"github.com/chuma-beep/mathua/internal/externalnotes"
)

// buildAnkiExport renders a static Anki text import from aggregate progress and
// static concept metadata. It excludes lesson prose, expected answers, raw
// attempts, private history and review scheduling.
func buildAnkiExport(report *exports.StudyReport, concepts map[string]engine.ConceptInfo) []byte {
	if report == nil {
		return nil
	}
	progress := append([]exports.ProgressRow(nil), report.Progress...)
	sort.Slice(progress, func(i, j int) bool { return progress[i].ConceptID < progress[j].ConceptID })
	rows := make([]exports.AnkiRow, 0, len(progress))
	for _, row := range progress {
		info, ok := concepts[row.ConceptID]
		title := row.ConceptID
		domain := "other"
		subdomain := ""
		if ok {
			if info.Label != "" {
				title = info.Label
			}
			if info.Domain != "" {
				domain = info.Domain
			}
			subdomain = info.Subdomain
		}
		var back strings.Builder
		back.WriteString("Mathua ID: ")
		back.WriteString(html.EscapeString(row.ConceptID))
		back.WriteString("<br>Domain: ")
		back.WriteString(html.EscapeString(domain))
		if subdomain != "" {
			back.WriteString(" / ")
			back.WriteString(html.EscapeString(subdomain))
		}
		back.WriteString("<br>Mastery state: ")
		back.WriteString(html.EscapeString(displayStatus(row.Status)))
		tagDomain := strings.ReplaceAll(externalnotes.FileSegment(domain), ".", "-")
		rows = append(rows, exports.AnkiRow{
			Front: html.EscapeString(title),
			Back:  back.String(),
			Tags:  "mathua concept " + tagDomain,
		})
	}
	return exports.RenderAnkiTSV(rows)
}
