// Package playbooks imports read-only Agent-Skills-format learning playbooks.
//
// A playbook is untrusted reference text, never executable code and never a
// system policy. Import strips activation flags such as always-on, rejects
// executable/archive hazards and records provenance beside the stored text.
package playbooks

import (
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"path"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/chuma-beep/mathua/internal/safearchive"
)

const (
	MaxArchiveBytes      = 2 << 20
	MaxFiles             = 64
	MaxFileBytes         = 512 << 10
	MaxTotalBytes        = 2 << 20
	MaxInstructionsBytes = 200 << 10
	MaxFrontmatterBytes  = 8 << 10
	MaxReferences        = 32
	MaxCompressionRatio  = 100
	MaxNameLength        = 80
	MaxDescriptionLength = 500
	MaxSlugLength        = 64
	MaxIdempotencyLength = 128
)

var (
	ErrInvalidArchive     = errors.New("playbook archive is invalid")
	ErrArchiveBomb        = errors.New("playbook archive expands too much")
	ErrTooLarge           = errors.New("playbook is too large")
	ErrUnsupportedEntry   = errors.New("playbook archive contains an unsupported entry")
	ErrSymlink            = errors.New("playbook archive contains a symlink")
	ErrMissingSkill       = errors.New("playbook archive has no SKILL.md")
	ErrInvalidFrontmatter = errors.New("playbook frontmatter is invalid")
	ErrNotFound           = errors.New("playbook not found")
	ErrConflict           = errors.New("playbook conflict")
)

// File is one reference text stored beside the playbook instructions.
type File struct {
	Path    string `json:"path"`
	Content string `json:"content"`
}

// Provenance records what the import accepted and what it stripped.
type Provenance struct {
	SourceFilename      string    `json:"source_filename"`
	Checksum            string    `json:"checksum"`
	ArchiveBytes        int       `json:"archive_bytes"`
	EntryCount          int       `json:"entry_count"`
	Files               []string  `json:"files"`
	References          []string  `json:"references"`
	StrippedFlags       []string  `json:"stripped_flags,omitempty"`
	StrippedExecutables []string  `json:"stripped_executables,omitempty"`
	IgnoredFrontmatter  []string  `json:"ignored_frontmatter,omitempty"`
	ImportedAt          time.Time `json:"imported_at"`
}

// Playbook is the persisted read-only skill text.
type Playbook struct {
	ID              string
	StudentID       string
	WorkspaceID     string
	Slug            string
	Name            string
	Description     string
	Version         string
	License         string
	Owner           string
	Category        string
	Instructions    string
	ReferencesJSON  string
	FrontmatterJSON string
	SourceFilename  string
	Checksum        string
	IdempotencyKey  string
	ProvenanceJSON  string
	CreatedAt       time.Time
	UpdatedAt       time.Time
}

// Parsed is the validated result of Import.
type Parsed struct {
	Slug            string
	Name            string
	Description     string
	Version         string
	License         string
	Owner           string
	Category        string
	Instructions    string
	References      []File
	FrontmatterJSON string
	Checksum        string
	Provenance      Provenance
}

// ParseSkillMD parses a SKILL.md document without touchings disk.
func ParseSkillMD(data []byte) (Parsed, error) {
	if len(data) == 0 {
		return Parsed{}, fmt.Errorf("%w: SKILL.md is empty", ErrInvalidFrontmatter)
	}
	if !utf8.Valid(data) {
		return Parsed{}, fmt.Errorf("%w: SKILL.md must be UTF-8 text", ErrInvalidFrontmatter)
	}
	if len(data) > MaxFileBytes {
		return Parsed{}, fmt.Errorf("%w: SKILL.md exceeds %d bytes", ErrTooLarge, MaxFileBytes)
	}
	if bytes.IndexByte(data, 0) >= 0 {
		return Parsed{}, fmt.Errorf("%w: NUL byte", ErrInvalidFrontmatter)
	}
	text := strings.ReplaceAll(string(data), "\r\n", "\n")
	text = strings.ReplaceAll(text, "\r", "\n")
	if !strings.HasPrefix(text, "---\n") {
		return Parsed{}, fmt.Errorf("%w: missing frontmatter", ErrInvalidFrontmatter)
	}
	rest := text[len("---\n"):]
	end := -1
	for _, marker := range []string{"\n---\n", "\n---"} {
		if i := strings.Index(rest, marker); i >= 0 && (end < 0 || i < end) {
			end = i
		}
	}
	if end < 0 {
		return Parsed{}, fmt.Errorf("%w: unterminated frontmatter", ErrInvalidFrontmatter)
	}
	rawFront := rest[:end]
	body := rest[end:]
	if strings.HasPrefix(body, "\n---\n") {
		body = body[len("\n---\n"):]
	} else if strings.HasPrefix(body, "\n---") {
		body = body[len("\n---"):]
	}
	if len(rawFront) > MaxFrontmatterBytes {
		return Parsed{}, fmt.Errorf("%w: frontmatter exceeds %d bytes", ErrInvalidFrontmatter, MaxFrontmatterBytes)
	}
	body = strings.TrimSpace(body)
	if body == "" {
		return Parsed{}, fmt.Errorf("%w: instructions are empty", ErrInvalidFrontmatter)
	}
	if len(body) > MaxInstructionsBytes {
		return Parsed{}, fmt.Errorf("%w: instructions exceed %d bytes", ErrTooLarge, MaxInstructionsBytes)
	}
	fields, stripped, ignored, err := parseFrontmatter(rawFront)
	if err != nil {
		return Parsed{}, err
	}
	p := Parsed{Instructions: body}
	p.Name = strings.TrimSpace(fields["name"])
	p.Description = strings.TrimSpace(fields["description"])
	p.Version = strings.TrimSpace(fields["version"])
	p.License = strings.TrimSpace(fields["license"])
	p.Owner = strings.TrimSpace(fields["owner"])
	p.Category = strings.TrimSpace(fields["category"])
	if p.Name == "" {
		return Parsed{}, fmt.Errorf("%w: name is required", ErrInvalidFrontmatter)
	}
	if len(p.Name) > MaxNameLength {
		return Parsed{}, fmt.Errorf("%w: name is too long", ErrInvalidFrontmatter)
	}
	if p.Description == "" {
		return Parsed{}, fmt.Errorf("%w: description is required", ErrInvalidFrontmatter)
	}
	if len(p.Description) > MaxDescriptionLength {
		return Parsed{}, fmt.Errorf("%w: description is too long", ErrInvalidFrontmatter)
	}
	if p.Version == "" {
		p.Version = "1.0.0"
	}
	if strings.TrimSpace(fields["slug"]) != "" {
		slug := strings.ToLower(strings.TrimSpace(fields["slug"]))
		if !validSlug(slug) {
			return Parsed{}, fmt.Errorf("%w: slug is invalid", ErrInvalidFrontmatter)
		}
		p.Slug = slug
	} else {
		p.Slug = Slugify(p.Name)
	}
	if p.Slug == "" {
		return Parsed{}, fmt.Errorf("%w: slug is invalid", ErrInvalidFrontmatter)
	}
	normalized := map[string]any{
		"name":        p.Name,
		"description": p.Description,
		"version":     p.Version,
		"slug":        p.Slug,
	}
	if p.License != "" {
		normalized["license"] = p.License
	}
	if p.Owner != "" {
		normalized["owner"] = p.Owner
	}
	if p.Category != "" {
		normalized["category"] = p.Category
	}
	fmJSON, err := json.Marshal(normalized)
	if err != nil {
		return Parsed{}, err
	}
	p.FrontmatterJSON = string(fmJSON)
	p.Provenance.StrippedFlags = stripped
	p.Provenance.IgnoredFrontmatter = ignored
	return p, nil
}

func parseFrontmatter(raw string) (map[string]string, []string, []string, error) {
	fields := make(map[string]string)
	var stripped []string
	var ignored []string
	lines := strings.Split(raw, "\n")
	for i := 0; i < len(lines); i++ {
		line := lines[i]
		if strings.TrimSpace(line) == "" || strings.HasPrefix(strings.TrimSpace(line), "#") {
			continue
		}
		if strings.HasPrefix(line, " ") || strings.HasPrefix(line, "\t") {
			return nil, nil, nil, fmt.Errorf("%w: unexpected indentation", ErrInvalidFrontmatter)
		}
		idx := strings.Index(line, ":")
		if idx <= 0 {
			return nil, nil, nil, fmt.Errorf("%w: expected key: value", ErrInvalidFrontmatter)
		}
		key := strings.ToLower(strings.TrimSpace(line[:idx]))
		if !validKey(key) {
			return nil, nil, nil, fmt.Errorf("%w: invalid key", ErrInvalidFrontmatter)
		}
		if _, exists := fields[key]; exists {
			return nil, nil, nil, fmt.Errorf("%w: duplicate key %q", ErrInvalidFrontmatter, key)
		}
		value := strings.TrimSpace(line[idx+1:])
		if value == "|" || value == "|-" || value == ">" || value == ">-" {
			folded := strings.HasPrefix(value, ">")
			var block []string
			baseIndent := -1
			for i+1 < len(lines) {
				next := lines[i+1]
				if strings.TrimSpace(next) == "" {
					block = append(block, "")
					i++
					continue
				}
				indent := len(next) - len(strings.TrimLeft(next, " \t"))
				if indent == 0 {
					break
				}
				if baseIndent < 0 {
					baseIndent = indent
				}
				if indent < baseIndent {
					break
				}
				block = append(block, next[baseIndent:])
				i++
			}
			for len(block) > 0 && block[len(block)-1] == "" {
				block = block[:len(block)-1]
			}
			if folded {
				value = strings.Join(block, " ")
			} else {
				value = strings.Join(block, "\n")
			}
			value = strings.TrimSpace(value)
		} else if strings.HasPrefix(value, "\"") || strings.HasPrefix(value, "'") {
			unquoted, err := unquoteYAML(value)
			if err != nil {
				return nil, nil, nil, err
			}
			value = unquoted
		}
		if !utf8.ValidString(value) || strings.ContainsRune(value, 0) {
			return nil, nil, nil, fmt.Errorf("%w: value must be UTF-8 text without NUL", ErrInvalidFrontmatter)
		}
		if isAlwaysOn(key, value) {
			stripped = append(stripped, key+"="+value)
			continue
		}
		switch key {
		case "name", "description", "version", "license", "owner", "category", "slug":
			fields[key] = value
		default:
			ignored = append(ignored, key)
		}
	}
	return fields, stripped, ignored, nil
}

func unquoteYAML(value string) (string, error) {
	if strings.HasPrefix(value, "\"") {
		if !strings.HasSuffix(value, "\"") || len(value) == 1 {
			return "", fmt.Errorf("%w: unterminated quote", ErrInvalidFrontmatter)
		}
		decoded, err := strconv.Unquote(value)
		if err != nil || !utf8.ValidString(decoded) || strings.ContainsRune(decoded, 0) {
			return "", fmt.Errorf("%w: invalid quoted value", ErrInvalidFrontmatter)
		}
		return decoded, nil
	}
	if !strings.HasSuffix(value, "'") || len(value) == 1 {
		return "", fmt.Errorf("%w: unterminated quote", ErrInvalidFrontmatter)
	}
	inner := value[1 : len(value)-1]
	decoded := strings.ReplaceAll(inner, "''", "'")
	if !utf8.ValidString(decoded) || strings.ContainsRune(decoded, 0) {
		return "", fmt.Errorf("%w: invalid quoted value", ErrInvalidFrontmatter)
	}
	return decoded, nil
}

func isAlwaysOn(key, value string) bool {
	switch key {
	case "always-on", "always_on", "always", "auto-activate", "auto_activate":
		return true
	case "activation":
		v := strings.ToLower(strings.TrimSpace(value))
		return v == "always" || v == "auto" || v == "automatic"
	}
	return false
}

func validKey(key string) bool {
	if key == "" || len(key) > 64 {
		return false
	}
	for _, r := range key {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') || r == '_' || r == '-' {
			continue
		}
		return false
	}
	return true
}

func validSlug(slug string) bool {
	if slug == "" || len(slug) > MaxSlugLength {
		return false
	}
	for i, r := range slug {
		if r >= 'a' && r <= 'z' || r >= '0' && r <= '9' {
			continue
		}
		if r == '-' && i > 0 && i < len(slug)-1 {
			continue
		}
		return false
	}
	return true
}

// Slugify turns a display name into a bounded lowercase slug.
func Slugify(name string) string {
	var b strings.Builder
	lastDash := false
	for _, r := range strings.ToLower(strings.TrimSpace(name)) {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') {
			b.WriteRune(r)
			lastDash = false
			continue
		}
		if !lastDash && b.Len() > 0 {
			b.WriteByte('-')
			lastDash = true
		}
	}
	slug := strings.Trim(b.String(), "-")
	if len(slug) > MaxSlugLength {
		slug = strings.Trim(slug[:MaxSlugLength], "-")
	}
	return slug
}

// NewID returns a random playbook identifier.
func NewID() (string, error) {
	var b [16]byte
	if _, err := rand.Read(b[:]); err != nil {
		return "", err
	}
	return "pbk_" + hex.EncodeToString(b[:]), nil
}

// Checksum returns the SHA-256 hex digest of the original uploaded bytes.
func Checksum(data []byte) string {
	sum := sha256.Sum256(data)
	return hex.EncodeToString(sum[:])
}

// Import validates a raw SKILL.md or a bounded markdown zip archive.
func Import(filename string, data []byte, now time.Time) (Parsed, error) {
	if len(data) == 0 {
		return Parsed{}, fmt.Errorf("%w: empty upload", ErrInvalidArchive)
	}
	if len(data) > MaxArchiveBytes {
		return Parsed{}, fmt.Errorf("%w: upload exceeds %d bytes", ErrTooLarge, MaxArchiveBytes)
	}
	source := path.Base(strings.ReplaceAll(strings.TrimSpace(filename), "\\", "/"))
	if source == "." || source == "/" || source == "" {
		return Parsed{}, fmt.Errorf("%w: filename is required", ErrInvalidArchive)
	}
	checksum := Checksum(data)
	lower := strings.ToLower(source)
	now = now.UTC()
	if lower == "skill.md" || strings.HasSuffix(lower, ".md") || strings.HasSuffix(lower, ".markdown") || strings.HasSuffix(lower, ".txt") {
		parsed, err := ParseSkillMD(data)
		if err != nil {
			return Parsed{}, err
		}
		parsed.Checksum = checksum
		parsed.References = []File{}
		parsed.Provenance = Provenance{
			SourceFilename:      source,
			Checksum:            checksum,
			ArchiveBytes:        len(data),
			EntryCount:          1,
			Files:               []string{"SKILL.md"},
			References:          []string{},
			StrippedFlags:       parsed.Provenance.StrippedFlags,
			IgnoredFrontmatter:  parsed.Provenance.IgnoredFrontmatter,
			StrippedExecutables: []string{},
			ImportedAt:          now,
		}
		return parsed, nil
	}
	if strings.HasSuffix(lower, ".zip") {
		return importZip(source, data, checksum, now)
	}
	return Parsed{}, fmt.Errorf("%w: upload a SKILL.md, Markdown file or zip archive", ErrUnsupportedEntry)
}

func importZip(source string, data []byte, checksum string, now time.Time) (Parsed, error) {
	zipArchive, err := safearchive.ReadZip(data, safearchive.Options{
		MaxEntries:          MaxFiles,
		MaxFileBytes:        MaxFileBytes,
		MaxTotalBytes:       MaxTotalBytes,
		MaxCompressionRatio: MaxCompressionRatio,
		AllowedExtensions:   []string{".md", ".markdown", ".txt"},
	})
	if err != nil {
		return Parsed{}, mapPlaybookArchiveError(err)
	}
	files := zipArchive.Files
	entryCount := zipArchive.EntryCount
	strippedExec := zipArchive.StrippedExecutables

	var skillPath string
	for p := range files {
		if strings.EqualFold(path.Base(p), "SKILL.md") {
			if skillPath != "" {
				return Parsed{}, fmt.Errorf("%w: multiple SKILL.md files", ErrInvalidArchive)
			}
			skillPath = p
		}
	}
	if skillPath == "" {
		return Parsed{}, ErrMissingSkill
	}
	root := path.Dir(skillPath)
	if root == "." {
		root = ""
	} else {
		root += "/"
	}
	skillData := files[skillPath]
	delete(files, skillPath)
	if len(files) > MaxReferences {
		return Parsed{}, fmt.Errorf("%w: more than %d reference files", ErrInvalidArchive, MaxReferences)
	}
	parsed, err := ParseSkillMD(skillData)
	if err != nil {
		return Parsed{}, err
	}
	parsed.Checksum = checksum
	refs := make([]File, 0, len(files))
	paths := make([]string, 0, len(files)+1)
	paths = append(paths, skillPath)
	refPaths := make([]string, 0, len(files))
	for p, content := range files {
		if root != "" && !strings.HasPrefix(p, root) {
			return Parsed{}, fmt.Errorf("%w: entry outside the skill folder", ErrInvalidArchive)
		}
		rel := strings.TrimPrefix(p, root)
		if rel == "" || strings.Contains(rel, "..") {
			return Parsed{}, fmt.Errorf("%w: unsafe reference path", ErrInvalidArchive)
		}
		refs = append(refs, File{Path: rel, Content: string(content)})
		refPaths = append(refPaths, rel)
		paths = append(paths, root+rel)
	}
	// Keep references deterministic by path for stable JSON and tests.
	for i := 0; i < len(refs); i++ {
		for j := i + 1; j < len(refs); j++ {
			if refs[j].Path < refs[i].Path {
				refs[i], refs[j] = refs[j], refs[i]
			}
		}
	}
	for i := 0; i < len(refPaths); i++ {
		for j := i + 1; j < len(refPaths); j++ {
			if refPaths[j] < refPaths[i] {
				refPaths[i], refPaths[j] = refPaths[j], refPaths[i]
			}
		}
	}
	parsed.References = refs
	parsed.Provenance = Provenance{
		SourceFilename:      source,
		Checksum:            checksum,
		ArchiveBytes:        len(data),
		EntryCount:          entryCount,
		Files:               paths,
		References:          refPaths,
		StrippedFlags:       parsed.Provenance.StrippedFlags,
		IgnoredFrontmatter:  parsed.Provenance.IgnoredFrontmatter,
		StrippedExecutables: strippedExec,
		ImportedAt:          now,
	}
	sortStrings(parsed.Provenance.Files)
	sortStrings(parsed.Provenance.References)
	sortStrings(parsed.Provenance.StrippedExecutables)
	return parsed, nil
}

func mapPlaybookArchiveError(err error) error {
	switch {
	case errors.Is(err, safearchive.ErrSymlink):
		return fmt.Errorf("%w: %w", ErrSymlink, err)
	case errors.Is(err, safearchive.ErrArchiveBomb):
		return fmt.Errorf("%w: %w", ErrArchiveBomb, err)
	case errors.Is(err, safearchive.ErrTooLarge):
		return fmt.Errorf("%w: %w", ErrTooLarge, err)
	case errors.Is(err, safearchive.ErrUnsupportedEntry):
		return fmt.Errorf("%w: %w", ErrUnsupportedEntry, err)
	default:
		return fmt.Errorf("%w: %w", ErrInvalidArchive, err)
	}
}

func sortStrings(s []string) {
	for i := 0; i < len(s); i++ {
		for j := i + 1; j < len(s); j++ {
			if s[j] < s[i] {
				s[i], s[j] = s[j], s[i]
			}
		}
	}
}
