package server

import (
	"encoding/json"
	"fmt"
	"net/url"
	"path"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/exports"
	"github.com/chuma-beep/mathua/internal/externalnotes"
)

const (
	mathuaLearnURL      = "https://mathua.com/learn"
	studyReportNotePath = "Progress/Study-report.md"
	vaultManifestPath   = "mathua-vault.json"
	logseqConfigPath    = "logseq/config.edn"
	logseqConfigContent = "{:preferred-format \"Markdown\"\n :file/name-format :triple-lowbar}\n"
)

type obsidianVaultManifest struct {
	ExportVersion int                     `json:"export_version"`
	GeneratedAt   string                  `json:"generated_at"`
	Resources     []obsidianVaultResource `json:"resources"`
}

type obsidianVaultResource struct {
	Path     string `json:"path"`
	MathuaID string `json:"mathua_id"`
	Kind     string `json:"kind"`
}

type vaultProfile string

const (
	vaultProfileObsidian vaultProfile = "obsidian"
	vaultProfileMarkdown vaultProfile = "markdown"
	vaultProfileLogseq   vaultProfile = "logseq"
)

// buildObsidianVault renders a deterministic, learner-scoped Obsidian vault.
func buildObsidianVault(report *exports.StudyReport, courses []engine.CourseStatus, concepts map[string]engine.ConceptInfo) ([]byte, error) {
	return buildVault(report, courses, concepts, vaultProfileObsidian)
}

// buildMarkdownVault renders the same snapshot with relative Markdown links for
// any plain Markdown editor or folder.
func buildMarkdownVault(report *exports.StudyReport, courses []engine.CourseStatus, concepts map[string]engine.ConceptInfo) ([]byte, error) {
	return buildVault(report, courses, concepts, vaultProfileMarkdown)
}

// buildLogseqVault renders the snapshot as a Logseq file graph with page
// properties and a graph config.
func buildLogseqVault(report *exports.StudyReport, courses []engine.CourseStatus, concepts map[string]engine.ConceptInfo) ([]byte, error) {
	return buildVault(report, courses, concepts, vaultProfileLogseq)
}

// buildVault only uses aggregate progress and static concept metadata. Attempt
// answers, expected answers, lesson bodies, private history and credentials
// never enter it.
func buildVault(report *exports.StudyReport, courses []engine.CourseStatus, concepts map[string]engine.ConceptInfo, profile vaultProfile) ([]byte, error) {
	if report == nil {
		return nil, fmt.Errorf("%s vault: report is required", profile)
	}
	generated := report.GeneratedAt.UTC()
	readmePath := vaultReadmePath(profile)
	reportPath := vaultStudyReportPath(profile)
	notes := make([]externalnotes.Note, 0, 2+len(courses)+len(report.Progress))
	resources := make([]obsidianVaultResource, 0, 2+len(courses)+len(report.Progress))

	addNote := func(note externalnotes.Note) {
		notes = append(notes, note)
		resources = append(resources, obsidianVaultResource{
			Path:     note.Path,
			MathuaID: externalnotes.ResourceKey(note.Kind, note.ResourceID),
			Kind:     note.Kind,
		})
	}

	courseNotes := make([]externalnotes.Note, 0, len(courses))
	for _, course := range courses {
		if course.Course == nil {
			continue
		}
		note := buildObsidianCourseNote(course, generated, profile)
		courseNotes = append(courseNotes, note)
		addNote(note)
	}
	sort.Slice(courseNotes, func(i, j int) bool { return courseNotes[i].Path < courseNotes[j].Path })

	for _, progress := range report.Progress {
		note := buildObsidianConceptNote(progress, concepts, generated, profile)
		addNote(note)
	}

	studyReport := buildObsidianStudyReportNote(report, generated, reportPath)
	addNote(studyReport)

	addNote(buildObsidianReadmeNote(generated, readmePath, reportPath, courseNotes, profile))

	sort.Slice(resources, func(i, j int) bool { return resources[i].Path < resources[j].Path })
	manifest := obsidianVaultManifest{
		ExportVersion: externalnotes.ExportVersion,
		GeneratedAt:   generated.Format(time.RFC3339),
		Resources:     resources,
	}
	manifestData, err := json.MarshalIndent(manifest, "", "  ")
	if err != nil {
		return nil, err
	}
	manifestData = append(manifestData, '\n')

	extraFiles := map[string][]byte{vaultManifestPath: manifestData}
	renderZip := externalnotes.BuildZip
	if profile == vaultProfileLogseq {
		extraFiles[logseqConfigPath] = []byte(logseqConfigContent)
		renderZip = externalnotes.BuildLogseqZip
	}
	data, err := renderZip(notes, extraFiles)
	if err != nil {
		return nil, fmt.Errorf("%s vault: %w", profile, err)
	}
	return data, nil
}

func buildObsidianReadmeNote(updated time.Time, readmePath, studyReportPath string, courseNotes []externalnotes.Note, profile vaultProfile) externalnotes.Note {
	var body strings.Builder
	body.WriteString("# Mathua study vault\n\n")
	body.WriteString("This vault is a snapshot exported from Mathua. Editing these notes does not change your mastery, reviews, courses or plans in Mathua.\n\n")
	body.WriteString("## Start here\n\n")
	fmt.Fprintf(&body, "- %s\n", vaultLink(profile, readmePath, studyReportPath, "Study report"))
	body.WriteString("\n## Courses\n\n")
	if len(courseNotes) == 0 {
		body.WriteString("No courses are available in this export.\n")
	}
	for _, course := range courseNotes {
		fmt.Fprintf(&body, "- %s\n", vaultLink(profile, readmePath, course.Path, course.Title))
	}
	body.WriteString("\nThe next-review dates in concept notes are informational. Mathua's FSRS scheduler remains the source of truth and this vault is not a review queue.\n\n")
	fmt.Fprintf(&body, "[Open Mathua](%s)\n", mathuaLearnURL)
	return externalnotes.Note{
		Path:       readmePath,
		ResourceID: "readme",
		Kind:       externalnotes.KindVault,
		Title:      "Mathua study vault",
		Tags:       []string{"mathua"},
		UpdatedAt:  updated,
		Body:       body.String(),
	}
}

func buildObsidianStudyReportNote(report *exports.StudyReport, generated time.Time, notePath string) externalnotes.Note {
	var body strings.Builder
	body.WriteString("# Study report\n\n")
	fmt.Fprintf(&body, "Generated %s.\n\n", generated.Format(time.RFC3339))
	body.WriteString("## Learner\n\n")
	if report.Learner.Name != "" {
		fmt.Fprintf(&body, "- Name: %s\n", report.Learner.Name)
	}
	if report.Learner.Username != "" {
		fmt.Fprintf(&body, "- Username: %s\n", report.Learner.Username)
	}
	fmt.Fprintf(&body, "- Total XP: %d\n", report.Learner.XPTotal)
	fmt.Fprintf(&body, "- Daily XP goal: %d\n", report.Learner.DailyXPGoal)
	if report.Learner.DiagnosticDone {
		body.WriteString("- Diagnostic: completed\n")
	} else {
		body.WriteString("- Diagnostic: not completed\n")
	}
	body.WriteString("\n## Courses\n\n")
	if len(report.Courses) == 0 {
		body.WriteString("No courses are available in this export.\n")
	} else {
		body.WriteString("| Course | Status | Mastered | Total | Progress | Days remaining |\n")
		body.WriteString("| --- | --- | --- | --- | --- | --- |\n")
		courses := append([]exports.TranscriptRow(nil), report.Courses...)
		sort.Slice(courses, func(i, j int) bool { return courses[i].Course < courses[j].Course })
		for _, course := range courses {
			fmt.Fprintf(&body, "| %s | %s | %d | %d | %.1f%% | %d |\n",
				course.Course, displayStatus(course.Status), course.Mastered, course.Total, course.Pct, course.DaysRemaining)
		}
	}
	body.WriteString("\n## Mastery summary\n\n")
	fmt.Fprintf(&body, "- Concepts with progress: %d\n", len(report.Progress))
	fmt.Fprintf(&body, "- Mastered concepts: %d\n", report.MasteredCount)
	body.WriteString("\nThis snapshot contains aggregate progress only. Individual answer attempts, expected answers and lesson text are not included.\n")
	return externalnotes.Note{
		Path:       notePath,
		ResourceID: "latest",
		Kind:       externalnotes.KindStudyReport,
		Title:      "Study report",
		Tags:       []string{"progress", "study-report"},
		UpdatedAt:  generated,
		Body:       body.String(),
	}
}

func buildObsidianCourseNote(course engine.CourseStatus, generated time.Time, profile vaultProfile) externalnotes.Note {
	name := course.Name
	if name == "" {
		name = course.ID
	}
	notePath := vaultCoursePath(profile, course.ID)
	var body strings.Builder
	fmt.Fprintf(&body, "# %s\n\n", name)
	if course.Description != "" {
		fmt.Fprintf(&body, "%s\n\n", strings.TrimSpace(course.Description))
	}
	status := "not_started"
	total, mastered, daysRemaining := 0, 0, 0
	var pct float64
	if course.Progress != nil {
		total = course.Progress.Total
		mastered = course.Progress.Mastered
		pct = course.Progress.Pct
		daysRemaining = course.Progress.DaysRemaining
		switch {
		case total > 0 && mastered == total:
			status = "complete"
		case mastered > 0:
			status = "in_progress"
		}
	}
	fmt.Fprintf(&body, "- Mathua course ID: `%s`\n", course.ID)
	fmt.Fprintf(&body, "- Status: %s\n", displayStatus(status))
	fmt.Fprintf(&body, "- Mastered: %d of %d concepts\n", mastered, total)
	fmt.Fprintf(&body, "- Progress: %.1f%%\n", pct)
	fmt.Fprintf(&body, "- Estimated days remaining: %d\n\n", daysRemaining)
	fmt.Fprintf(&body, "%s\n\n", vaultLink(profile, notePath, vaultStudyReportPath(profile), "Study report"))
	fmt.Fprintf(&body, "[Open Mathua](%s)\n", mathuaLearnURL)
	return externalnotes.Note{
		Path:       notePath,
		ResourceID: course.ID,
		Kind:       externalnotes.KindCourse,
		Title:      name,
		Tags:       []string{"course"},
		UpdatedAt:  generated,
		Body:       body.String(),
	}
}

func buildObsidianConceptNote(progress exports.ProgressRow, concepts map[string]engine.ConceptInfo, generated time.Time, profile vaultProfile) externalnotes.Note {
	info, ok := concepts[progress.ConceptID]
	title := progress.ConceptID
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
	var body strings.Builder
	fmt.Fprintf(&body, "# %s\n\n", title)
	fmt.Fprintf(&body, "- Mathua ID: `%s`\n", progress.ConceptID)
	if subdomain != "" {
		fmt.Fprintf(&body, "- Domain: %s / %s\n", domain, subdomain)
	} else {
		fmt.Fprintf(&body, "- Domain: %s\n", domain)
	}
	fmt.Fprintf(&body, "- Mastery state: %s\n", displayStatus(progress.Status))
	fmt.Fprintf(&body, "- Attempts: %d\n", progress.Attempts)
	if progress.NextReviewDue != nil {
		fmt.Fprintf(&body, "- Next review (informational): %s\n", progress.NextReviewDue.UTC().Format("2006-01-02"))
	}
	if progress.MasteredAt != nil {
		fmt.Fprintf(&body, "- Mastered on: %s\n", progress.MasteredAt.UTC().Format("2006-01-02"))
	}
	fmt.Fprintf(&body, "\n[Open in Mathua](%s?concept=%s)\n", mathuaLearnURL, url.QueryEscape(progress.ConceptID))
	return externalnotes.Note{
		Path:       vaultConceptPath(profile, domain, progress.ConceptID),
		ResourceID: progress.ConceptID,
		Kind:       externalnotes.KindConcept,
		Title:      title,
		Tags:       []string{"concept", externalnotes.FileSegment(domain)},
		UpdatedAt:  generated,
		Body:       body.String(),
	}
}

func vaultReadmePath(profile vaultProfile) string {
	if profile == vaultProfileLogseq {
		return logseqPagePath("Mathua")
	}
	return "README.md"
}

func vaultStudyReportPath(profile vaultProfile) string {
	if profile == vaultProfileLogseq {
		return logseqPagePath("Mathua/Study report")
	}
	return studyReportNotePath
}

func vaultCoursePath(profile vaultProfile, courseID string) string {
	if profile == vaultProfileLogseq {
		return logseqPagePath("Mathua/Courses/" + externalnotes.FileSegment(courseID))
	}
	return fmt.Sprintf("Courses/%s.md", externalnotes.FileSegment(courseID))
}

func vaultConceptPath(profile vaultProfile, domain, conceptID string) string {
	if profile == vaultProfileLogseq {
		return logseqPagePath("Mathua/Concepts/" + externalnotes.FileSegment(conceptID))
	}
	return fmt.Sprintf("Concepts/%s/%s.md", externalnotes.FileSegment(domain), externalnotes.FileSegment(conceptID))
}

func logseqPagePath(page string) string {
	title := strings.ReplaceAll(page, "/", "___")
	var b strings.Builder
	for _, r := range title {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9', r == ' ', r == '_', r == '-':
			b.WriteRune(r)
		default:
			for _, value := range []byte(string(r)) {
				fmt.Fprintf(&b, "%%%02X", value)
			}
		}
	}
	return "pages/" + strings.TrimRight(b.String(), " ") + ".md"
}

func logseqPageFromPath(notePath string) string {
	base := strings.TrimSuffix(strings.TrimPrefix(notePath, "pages/"), ".md")
	base = strings.ReplaceAll(base, "___", "/")
	if decoded, err := url.PathUnescape(base); err == nil {
		return decoded
	}
	return base
}

func vaultLink(profile vaultProfile, fromPath, toPath, label string) string {
	switch profile {
	case vaultProfileMarkdown:
		relative := relativeVaultPath(path.Dir(fromPath), toPath)
		escaped := strings.NewReplacer("[", "\\[", "]", "\\]").Replace(label)
		return "[" + escaped + "](" + relative + ")"
	case vaultProfileLogseq:
		target := logseqPageFromPath(toPath)
		cleanLabel := strings.Join(strings.Fields(strings.NewReplacer("]", "\\]", "\r", " ", "\n", " ").Replace(label)), " ")
		if cleanLabel == "" || cleanLabel == target {
			return "[[" + target + "]]"
		}
		return "[" + cleanLabel + "]([[" + target + "]])"
	default:
		return externalnotes.Wikilink(toPath, label)
	}
}

func relativeVaultPath(baseDir, target string) string {
	base := path.Clean(baseDir)
	target = path.Clean(target)
	if base == "." {
		return target
	}
	baseParts := strings.Split(base, "/")
	targetParts := strings.Split(target, "/")
	common := 0
	for common < len(baseParts) && common < len(targetParts) && baseParts[common] == targetParts[common] {
		common++
	}
	parts := make([]string, 0, len(baseParts)-common+len(targetParts)-common)
	for i := common; i < len(baseParts); i++ {
		parts = append(parts, "..")
	}
	parts = append(parts, targetParts[common:]...)
	if len(parts) == 0 {
		return "."
	}
	return strings.Join(parts, "/")
}

func displayStatus(status string) string {
	status = strings.TrimSpace(strings.ToLower(status))
	if status == "" {
		return "unknown"
	}
	return strings.ReplaceAll(status, "_", " ")
}
