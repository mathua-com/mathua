// Package externalnotes renders portable Markdown notes and deterministic
// archives for external note tools. It owns no connections, storage or HTTP
// behavior, so both exports and imports can share the same format rules.
package externalnotes

import (
	"archive/zip"
	"bytes"
	"errors"
	"fmt"
	"path"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode"
)

const (
	ExportVersion = 1

	KindStudyReport = "study_report"
	KindCourse      = "course"
	KindConcept     = "concept"
	KindVault       = "vault"
)

var (
	ErrInvalidNote = errors.New("external note is invalid")
	ErrInvalidPath = errors.New("external note path is invalid")
	ErrInvalidZip  = errors.New("external note archive is invalid")
)

// Note is one Markdown file with the stable identity Mathua gives it.
type Note struct {
	Path       string
	ResourceID string
	Kind       string
	Title      string
	Tags       []string
	UpdatedAt  time.Time
	Body       string
}

// ResourceKey returns the stable key stored in frontmatter and mappings.
func ResourceKey(kind, id string) string {
	kind = strings.TrimSpace(kind)
	id = strings.TrimSpace(id)
	if id == "" {
		return kind
	}
	if kind == "" {
		return id
	}
	return kind + ":" + id
}

// FileSegment turns a stable identifier into one safe, portable path segment.
func FileSegment(value string) string {
	value = strings.ToLower(strings.TrimSpace(value))
	var out strings.Builder
	lastDash := false
	for _, r := range value {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9', r == '.', r == '_':
			out.WriteRune(r)
			lastDash = false
		case unicode.IsSpace(r), r == '-', r == '/', r == '\\', r == ':':
			if !lastDash && out.Len() > 0 {
				out.WriteByte('-')
				lastDash = true
			}
		}
	}
	segment := strings.Trim(out.String(), "-.")
	if segment == "" {
		return "note"
	}
	if len(segment) > 80 {
		segment = strings.TrimRight(segment[:80], "-.")
	}
	if segment == "" {
		return "note"
	}
	return segment
}

// LinkTarget returns the target text for an Obsidian wiki link.
func LinkTarget(notePath string) string {
	cleaned := path.Clean(strings.ReplaceAll(notePath, "\\", "/"))
	cleaned = strings.TrimPrefix(cleaned, "/")
	return strings.TrimSuffix(cleaned, ".md")
}

// Wikilink renders an internal link, with an optional escaped alias.
func Wikilink(notePath, label string) string {
	target := LinkTarget(notePath)
	label = strings.TrimSpace(strings.NewReplacer("\r", " ", "\n", " ", "|", "\\|", "]", "\\]").Replace(label))
	if label == "" || label == target {
		return "[[" + target + "]]"
	}
	return "[[" + target + "|" + label + "]]"
}

// RenderNote renders one note with generated, deterministic frontmatter.
func RenderNote(note Note) ([]byte, error) {
	if strings.TrimSpace(note.Kind) == "" || strings.TrimSpace(note.ResourceID) == "" {
		return nil, fmt.Errorf("%w: kind and resource id are required", ErrInvalidNote)
	}
	title := singleLine(note.Title)
	if title == "" {
		title = strings.TrimSpace(note.ResourceID)
	}
	tags := sortedUnique(note.Tags)
	updated := note.UpdatedAt
	if updated.IsZero() {
		updated = time.Unix(0, 0).UTC()
	}
	var b strings.Builder
	b.WriteString("---\n")
	b.WriteString("mathua_id: " + quoteScalar(ResourceKey(note.Kind, note.ResourceID)) + "\n")
	b.WriteString("mathua_kind: " + quoteScalar(note.Kind) + "\n")
	b.WriteString("mathua_export_version: " + strconv.Itoa(ExportVersion) + "\n")
	b.WriteString("title: " + quoteScalar(title) + "\n")
	b.WriteString("tags: [")
	for i, tag := range tags {
		if i > 0 {
			b.WriteString(", ")
		}
		b.WriteString(quoteScalar(tag))
	}
	b.WriteString("]\n")
	b.WriteString("updated_at: " + quoteScalar(updated.UTC().Format(time.RFC3339)) + "\n")
	b.WriteString("---\n\n")
	b.WriteString(strings.TrimRight(note.Body, "\r\n"))
	b.WriteString("\n")
	return []byte(b.String()), nil
}

// RenderLogseqNote renders one Logseq page with page properties instead of
// YAML frontmatter.
func RenderLogseqNote(note Note) ([]byte, error) {
	if strings.TrimSpace(note.Kind) == "" || strings.TrimSpace(note.ResourceID) == "" {
		return nil, fmt.Errorf("%w: kind and resource id are required", ErrInvalidNote)
	}
	title := singleLine(note.Title)
	if title == "" {
		title = strings.TrimSpace(note.ResourceID)
	}
	tags := sortedUnique(note.Tags)
	updated := note.UpdatedAt
	if updated.IsZero() {
		updated = time.Unix(0, 0).UTC()
	}
	var b strings.Builder
	b.WriteString("mathua-id:: " + singleLine(ResourceKey(note.Kind, note.ResourceID)) + "\n")
	b.WriteString("mathua-kind:: " + singleLine(note.Kind) + "\n")
	b.WriteString("mathua-export-version:: " + strconv.Itoa(ExportVersion) + "\n")
	b.WriteString("mathua-title:: " + title + "\n")
	if len(tags) > 0 {
		b.WriteString("tags:: " + strings.Join(tags, ", ") + "\n")
	}
	b.WriteString("mathua-updated-at:: " + updated.UTC().Format(time.RFC3339) + "\n\n")
	b.WriteString(strings.TrimRight(note.Body, "\r\n"))
	b.WriteString("\n")
	return []byte(b.String()), nil
}

// BuildZip creates a deterministic archive containing the notes with YAML
// frontmatter and extra files.
func BuildZip(notes []Note, extraFiles map[string][]byte) ([]byte, error) {
	return buildZip(notes, extraFiles, RenderNote)
}

// BuildLogseqZip creates a deterministic archive containing Logseq pages.
func BuildLogseqZip(notes []Note, extraFiles map[string][]byte) ([]byte, error) {
	return buildZip(notes, extraFiles, RenderLogseqNote)
}

func buildZip(notes []Note, extraFiles map[string][]byte, render func(Note) ([]byte, error)) ([]byte, error) {
	files := make(map[string][]byte, len(notes)+len(extraFiles))
	for _, note := range notes {
		notePath, err := cleanNotePath(note.Path)
		if err != nil {
			return nil, err
		}
		rendered, err := render(note)
		if err != nil {
			return nil, err
		}
		if _, exists := files[notePath]; exists {
			return nil, fmt.Errorf("%w: duplicate path %q", ErrInvalidPath, notePath)
		}
		files[notePath] = rendered
	}
	for name, content := range extraFiles {
		clean, err := cleanNotePath(name)
		if err != nil {
			return nil, err
		}
		if _, exists := files[clean]; exists {
			return nil, fmt.Errorf("%w: duplicate path %q", ErrInvalidPath, clean)
		}
		files[clean] = append([]byte(nil), content...)
	}
	paths := make([]string, 0, len(files))
	for name := range files {
		paths = append(paths, name)
	}
	sort.Strings(paths)

	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	for _, name := range paths {
		header := &zip.FileHeader{Name: name, Method: zip.Deflate}
		header.Modified = time.Date(1980, 1, 1, 0, 0, 0, 0, time.UTC)
		w, err := zw.CreateHeader(header)
		if err != nil {
			return nil, fmt.Errorf("%w: %v", ErrInvalidZip, err)
		}
		if _, err := w.Write(files[name]); err != nil {
			return nil, fmt.Errorf("%w: %v", ErrInvalidZip, err)
		}
	}
	if err := zw.Close(); err != nil {
		return nil, fmt.Errorf("%w: %v", ErrInvalidZip, err)
	}
	return buf.Bytes(), nil
}

// ParseFrontmatter reads the simple generated frontmatter. It returns the
// fields and the remaining Markdown body.
func ParseFrontmatter(data []byte) (map[string]string, string, error) {
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
	if !strings.HasPrefix(text, "---\n") {
		return map[string]string{}, text, nil
	}
	rest := strings.TrimPrefix(text, "---\n")
	end := strings.Index(rest, "\n---\n")
	if end < 0 {
		return nil, "", fmt.Errorf("%w: unterminated frontmatter", ErrInvalidNote)
	}
	header := rest[:end]
	body := rest[end+len("\n---\n"):]
	fields := make(map[string]string)
	for _, line := range strings.Split(header, "\n") {
		if strings.TrimSpace(line) == "" {
			continue
		}
		key, raw, ok := strings.Cut(line, ":")
		if !ok {
			return nil, "", fmt.Errorf("%w: invalid frontmatter line", ErrInvalidNote)
		}
		key = strings.TrimSpace(key)
		if key == "" {
			return nil, "", fmt.Errorf("%w: empty frontmatter key", ErrInvalidNote)
		}
		value, err := parseScalar(strings.TrimSpace(raw))
		if err != nil {
			return nil, "", fmt.Errorf("%w: %v", ErrInvalidNote, err)
		}
		fields[key] = value
	}
	return fields, body, nil
}

func cleanNotePath(name string) (string, error) {
	name = strings.TrimSpace(strings.ReplaceAll(name, "\\", "/"))
	if name == "" || strings.HasPrefix(name, "/") || strings.ContainsRune(name, 0) {
		return "", fmt.Errorf("%w: %q", ErrInvalidPath, name)
	}
	clean := path.Clean(name)
	if clean == "." || clean == ".." || strings.HasPrefix(clean, "../") || clean != name {
		return "", fmt.Errorf("%w: %q", ErrInvalidPath, name)
	}
	return clean, nil
}

func quoteScalar(value string) string {
	return "'" + strings.ReplaceAll(singleLine(value), "'", "''") + "'"
}

func parseScalar(raw string) (string, error) {
	if len(raw) >= 2 && raw[0] == '\'' && raw[len(raw)-1] == '\'' {
		return strings.ReplaceAll(raw[1:len(raw)-1], "''", "'"), nil
	}
	if strings.HasPrefix(raw, "\"") {
		value, err := strconv.Unquote(raw)
		if err != nil {
			return "", err
		}
		return value, nil
	}
	return raw, nil
}

func singleLine(value string) string {
	value = strings.NewReplacer("\r", " ", "\n", " ").Replace(value)
	return strings.Join(strings.Fields(value), " ")
}

func sortedUnique(values []string) []string {
	seen := make(map[string]bool, len(values))
	out := make([]string, 0, len(values))
	for _, value := range values {
		value = singleLine(value)
		if value == "" || seen[value] {
			continue
		}
		seen[value] = true
		out = append(out, value)
	}
	sort.Strings(out)
	return out
}
