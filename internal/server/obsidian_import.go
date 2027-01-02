package server

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"path"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/documents"
	"github.com/chuma-beep/mathua/internal/entitlements"
	"github.com/chuma-beep/mathua/internal/imports"
	"github.com/chuma-beep/mathua/internal/safearchive"
)

const (
	obsidianProvider          = "obsidian"
	markdownProvider          = "markdown"
	logseqProvider            = "logseq"
	maxObsidianArchiveBytes   = 16 << 20
	maxObsidianArchiveEntries = 2000
	maxObsidianNotes          = 500
	maxObsidianNoteBytes      = 1 << 20
	maxObsidianTotalBytes     = 32 << 20
	maxObsidianNotePath       = 200
)

type obsidianImportNote struct {
	Path               string `json:"path"`
	SHA256             string `json:"sha256"`
	Size               int64  `json:"size"`
	Change             string `json:"change"`
	ExistingDocumentID string `json:"existing_document_id,omitempty"`
}

type obsidianImportCounts struct {
	New       int `json:"new"`
	Unchanged int `json:"unchanged"`
	Revision  int `json:"revision"`
}

type obsidianImportPayload struct {
	ArchiveSHA256 string               `json:"archive_sha256"`
	Profile       string               `json:"profile,omitempty"`
	Notes         []obsidianImportNote `json:"notes"`
	Counts        obsidianImportCounts `json:"counts"`
}

type obsidianImportResultDocument struct {
	ID       string `json:"id"`
	Path     string `json:"path"`
	Revision int    `json:"revision"`
	SHA256   string `json:"sha256"`
	Change   string `json:"change"`
}

type obsidianImportResult struct {
	ArchiveSHA256 string                         `json:"archive_sha256"`
	Documents     []obsidianImportResultDocument `json:"documents"`
	Counts        obsidianImportCounts           `json:"counts"`
}

type obsidianVaultNote struct {
	Path    string
	Size    int64
	SHA256  string
	Content []byte
}

type obsidianVaultParse struct {
	Notes []obsidianVaultNote
}

type obsidianImportPreviewRequest struct{}

type obsidianImportCommitRequest struct {
	PreviewID      string `json:"preview_id"`
	IdempotencyKey string `json:"idempotency_key"`
}

func isObsidianConfigPath(name string) bool {
	return name == ".obsidian" || strings.HasPrefix(name, ".obsidian/")
}

func isLogseqConfigPath(name string) bool {
	return name == "logseq" || strings.HasPrefix(name, "logseq/") || name == ".logseq" || strings.HasPrefix(name, ".logseq/")
}

func isMarkdownMetadataPath(name string) bool {
	for _, prefix := range []string{".git", ".hg", ".svn", ".trash", "node_modules"} {
		if name == prefix || strings.HasPrefix(name, prefix+"/") {
			return true
		}
	}
	return false
}

func vaultProfileFor(value string) (vaultProfile, bool) {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "", string(vaultProfileObsidian):
		return vaultProfileObsidian, true
	case string(vaultProfileMarkdown):
		return vaultProfileMarkdown, true
	case string(vaultProfileLogseq):
		return vaultProfileLogseq, true
	default:
		return "", false
	}
}

func vaultProvider(profile vaultProfile) string {
	switch profile {
	case vaultProfileMarkdown:
		return markdownProvider
	case vaultProfileLogseq:
		return logseqProvider
	default:
		return obsidianProvider
	}
}

func obsidianBlockingIssue(code, message string) imports.Issue {
	return imports.Issue{Code: code, Message: message, Blocking: true}
}

func obsidianSamplePaths(paths []string, limit int) string {
	if limit > len(paths) {
		limit = len(paths)
	}
	parts := make([]string, 0, limit)
	for _, name := range paths[:limit] {
		if len(name) > 60 {
			name = name[:60] + "..."
		}
		parts = append(parts, name)
	}
	if len(paths) > limit {
		parts = append(parts, fmt.Sprintf("and %d more", len(paths)-limit))
	}
	return strings.Join(parts, ", ")
}

func obsidianArchiveIssue(err error) imports.Issue {
	switch {
	case errors.Is(err, safearchive.ErrSymlink):
		return obsidianBlockingIssue("symlink_entry", "The vault archive contains a symbolic link and was rejected.")
	case errors.Is(err, safearchive.ErrArchiveBomb):
		return obsidianBlockingIssue("archive_bomb", "The vault archive expands beyond the allowed size and was rejected.")
	case errors.Is(err, safearchive.ErrTooLarge):
		return obsidianBlockingIssue("archive_too_large", "The vault archive contains a file or total content that is too large.")
	case errors.Is(err, safearchive.ErrUnsupportedEntry):
		return obsidianBlockingIssue("unsupported_entry", "The vault archive contains an unsupported entry and was rejected.")
	default:
		return obsidianBlockingIssue("invalid_archive", "The vault archive could not be read.")
	}
}

func parseObsidianVault(data []byte) (obsidianVaultParse, []imports.Issue) {
	return parseVault(data, vaultProfileObsidian)
}

func parseVault(data []byte, profile vaultProfile) (obsidianVaultParse, []imports.Issue) {
	skip := func(name string) bool {
		if isObsidianConfigPath(name) {
			return true
		}
		if profile == vaultProfileLogseq && isLogseqConfigPath(name) {
			return true
		}
		if profile != vaultProfileObsidian && isMarkdownMetadataPath(name) {
			return true
		}
		ext := strings.ToLower(path.Ext(name))
		return ext != ".md" && ext != ".markdown"
	}
	archive, err := safearchive.ReadZip(data, safearchive.Options{
		MaxEntries:          maxObsidianArchiveEntries,
		MaxFileBytes:        maxObsidianNoteBytes,
		MaxTotalBytes:       maxObsidianTotalBytes,
		MaxCompressionRatio: 100,
		AllowedExtensions:   []string{".md", ".markdown"},
		Skip:                skip,
	})
	if err != nil {
		return obsidianVaultParse{}, []imports.Issue{obsidianArchiveIssue(err)}
	}

	var issues []imports.Issue
	var skippedConfig, skippedLogseq, skippedMetadata, skippedOther []string
	for _, name := range archive.Skipped {
		switch {
		case isObsidianConfigPath(name):
			skippedConfig = append(skippedConfig, name)
		case profile == vaultProfileLogseq && isLogseqConfigPath(name):
			skippedLogseq = append(skippedLogseq, name)
		case profile != vaultProfileObsidian && isMarkdownMetadataPath(name):
			skippedMetadata = append(skippedMetadata, name)
		default:
			skippedOther = append(skippedOther, name)
		}
	}
	if len(skippedConfig) > 0 {
		issues = append(issues, imports.Issue{
			Code:    "obsidian_config_ignored",
			Message: fmt.Sprintf("Ignored %d Obsidian configuration %s.", len(skippedConfig), pluralize(len(skippedConfig), "entry", "entries")),
		})
	}
	if len(skippedLogseq) > 0 {
		issues = append(issues, imports.Issue{
			Code:    "logseq_config_ignored",
			Message: fmt.Sprintf("Ignored %d Logseq configuration %s.", len(skippedLogseq), pluralize(len(skippedLogseq), "entry", "entries")),
		})
	}
	if len(skippedMetadata) > 0 {
		issues = append(issues, imports.Issue{
			Code: "vault_metadata_ignored",
			Message: fmt.Sprintf("Ignored %d vault metadata %s, including %s.",
				len(skippedMetadata), pluralize(len(skippedMetadata), "entry", "entries"), obsidianSamplePaths(skippedMetadata, 3)),
		})
	}
	if len(skippedOther) > 0 {
		issues = append(issues, imports.Issue{
			Code: "unsupported_file_skipped",
			Message: fmt.Sprintf("Skipped %d non-Markdown %s, including %s.",
				len(skippedOther), pluralize(len(skippedOther), "file", "files"), obsidianSamplePaths(skippedOther, 3)),
		})
	}

	if len(archive.Files) == 0 {
		issues = append(issues, obsidianBlockingIssue("no_notes", "The vault contains no Markdown notes."))
		return obsidianVaultParse{}, issues
	}
	if len(archive.Files) > maxObsidianNotes {
		issues = append(issues, obsidianBlockingIssue("too_many_notes",
			fmt.Sprintf("The vault contains %d Markdown notes. The limit is %d.", len(archive.Files), maxObsidianNotes)))
	}
	if len(archive.StrippedExecutables) > 0 {
		issues = append(issues, obsidianBlockingIssue("executable_entry",
			"The vault contains executable entries and was rejected: "+obsidianSamplePaths(archive.StrippedExecutables, 3)+"."))
	}

	paths := make([]string, 0, len(archive.Files))
	for name := range archive.Files {
		paths = append(paths, name)
	}
	sort.Strings(paths)

	parsed := obsidianVaultParse{Notes: make([]obsidianVaultNote, 0, len(paths))}
	var tooLong []string
	for _, name := range paths {
		if len(name) > maxObsidianNotePath {
			tooLong = append(tooLong, name)
		}
		content := archive.Files[name]
		parsed.Notes = append(parsed.Notes, obsidianVaultNote{
			Path:    name,
			Size:    int64(len(content)),
			SHA256:  imports.Checksum(content),
			Content: content,
		})
	}
	if len(tooLong) > 0 {
		issues = append(issues, obsidianBlockingIssue("path_too_long",
			fmt.Sprintf("The vault contains %d note %s with paths longer than %d characters, including %s.",
				len(tooLong), pluralize(len(tooLong), "path", "paths"), maxObsidianNotePath, obsidianSamplePaths(tooLong, 3))))
	}
	return parsed, issues
}

func pluralize(count int, one, many string) string {
	if count == 1 {
		return one
	}
	return many
}

func (s *Server) handleObsidianImportPreview(w http.ResponseWriter, r *http.Request, studentID string) {
	if r.Method != http.MethodPost {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	store := s.importsStore()
	if store == nil {
		writeError(w, "import previews are not enabled", http.StatusServiceUnavailable)
		return
	}
	if strings.HasPrefix(strings.ToLower(r.Header.Get("Content-Type")), "application/json") {
		s.requireCapability(entitlements.CapabilityIntegrations, func(w http.ResponseWriter, r *http.Request) {
			s.handleNotionImportPreview(w, r, studentID)
		})(w, r)
		return
	}
	if !strings.HasPrefix(strings.ToLower(r.Header.Get("Content-Type")), "multipart/form-data") {
		writeError(w, "multipart form data is required", http.StatusBadRequest)
		return
	}

	key := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
	if key == "" {
		generated, err := imports.NewID("obsprev_")
		if err != nil {
			log.Printf("obsidian import: generate idempotency key: %v", err)
			writeError(w, "could not start the import preview", http.StatusInternalServerError)
			return
		}
		key = generated
	} else {
		validated, err := imports.ValidateIdempotencyKey(key)
		if err != nil {
			writeError(w, "invalid idempotency key", http.StatusBadRequest)
			return
		}
		key = validated
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxObsidianArchiveBytes+(1<<20))
	if err := r.ParseMultipartForm(4 << 20); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, "vault archive is too large", http.StatusRequestEntityTooLarge)
			return
		}
		writeError(w, "invalid multipart upload", http.StatusBadRequest)
		return
	}
	if r.MultipartForm != nil {
		defer r.MultipartForm.RemoveAll()
	}

	profile, ok := vaultProfileFor(r.FormValue("profile"))
	if !ok {
		writeError(w, "invalid vault profile", http.StatusBadRequest)
		return
	}

	file, _, err := r.FormFile("vault")
	if err != nil {
		writeError(w, "choose a vault ZIP file", http.StatusBadRequest)
		return
	}
	defer file.Close()

	data, err := io.ReadAll(io.LimitReader(file, maxObsidianArchiveBytes+1))
	if err != nil {
		writeError(w, "could not read the vault archive", http.StatusBadRequest)
		return
	}
	if len(data) > maxObsidianArchiveBytes {
		writeError(w, "vault archive is too large", http.StatusRequestEntityTooLarge)
		return
	}
	if len(data) == 0 {
		writeError(w, "vault archive is empty", http.StatusBadRequest)
		return
	}

	now := time.Now().UTC()
	checksum := imports.Checksum(data)
	parsed, issues := parseVault(data, profile)
	_, blocked, err := imports.NormalizeIssues(issues)
	if err != nil {
		writeError(w, "invalid import preview", http.StatusBadRequest)
		return
	}

	payload := obsidianImportPayload{ArchiveSHA256: checksum, Profile: string(profile)}
	status := imports.StatusReady
	var source []byte
	if blocked {
		status = imports.StatusInvalid
	} else {
		notes := make([]obsidianImportNote, 0, len(parsed.Notes))
		counts := obsidianImportCounts{}
		provider := vaultProvider(profile)
		for _, note := range parsed.Notes {
			existing, err := s.documents.FindBySource(r.Context(), studentID, provider, note.Path)
			if err != nil {
				log.Printf("obsidian import: find existing document: %v", err)
				writeError(w, "could not check your document library", http.StatusInternalServerError)
				return
			}
			item := obsidianImportNote{Path: note.Path, SHA256: note.SHA256, Size: note.Size}
			switch {
			case existing == nil:
				item.Change = "new"
				counts.New++
			case existing.SHA256 == note.SHA256:
				item.Change = "unchanged"
				item.ExistingDocumentID = existing.ID
				counts.Unchanged++
			default:
				item.Change = "revision"
				item.ExistingDocumentID = existing.ID
				counts.Revision++
			}
			notes = append(notes, item)
		}
		payload.Notes = notes
		payload.Counts = counts
		source = data
	}

	s.createObsidianPreviewResponse(w, studentID, key, checksum, source, payload, issues, status, now)
}

func (s *Server) createObsidianPreviewResponse(w http.ResponseWriter, studentID, idempotencyKey, checksum string, source []byte, payload obsidianImportPayload, issues []imports.Issue, status string, now time.Time) {
	store := s.importsStore()
	normalized, blocked, err := imports.NormalizeIssues(issues)
	if err != nil {
		writeError(w, "invalid import preview", http.StatusBadRequest)
		return
	}
	if blocked {
		status = imports.StatusInvalid
	}
	if status != imports.StatusReady {
		source = nil
	}

	payloadJSON := "{}"
	if status == imports.StatusReady {
		data, err := json.Marshal(payload)
		if err != nil {
			log.Printf("obsidian import: marshal preview: %v", err)
			writeError(w, "could not store the import preview", http.StatusInternalServerError)
			return
		}
		payloadJSON = string(data)
	}
	issuesJSON, err := json.Marshal(normalized)
	if err != nil {
		log.Printf("obsidian import: marshal issues: %v", err)
		writeError(w, "could not store the import preview", http.StatusInternalServerError)
		return
	}

	preview, created, err := store.CreateImportPreview(imports.Preview{
		StudentID:      studentID,
		Kind:           imports.KindObsidianVault,
		Scope:          "documents",
		IdempotencyKey: idempotencyKey,
		Checksum:       checksum,
		Status:         status,
		PayloadJSON:    payloadJSON,
		IssuesJSON:     string(issuesJSON),
		Source:         source,
		ExpiresAt:      now.Add(imports.DefaultPreviewTTL),
		CreatedAt:      now,
		UpdatedAt:      now,
	})
	if err != nil {
		switch {
		case errors.Is(err, imports.ErrConflict):
			writeError(w, "idempotency key was already used with a different upload", http.StatusConflict)
		case errors.Is(err, imports.ErrInvalid):
			writeError(w, "invalid import preview", http.StatusBadRequest)
		default:
			log.Printf("obsidian import: store preview: %v", err)
			writeError(w, "could not store the import preview", http.StatusInternalServerError)
		}
		return
	}

	out := obsidianPreviewJSON(preview, now)
	if created {
		writeJSONWithStatus(w, out, http.StatusCreated)
		return
	}
	writeJSONWithStatus(w, out, http.StatusOK)
}

func obsidianPreviewJSON(p *imports.Preview, now time.Time) map[string]any {
	view := map[string]any{
		"id":              p.ID,
		"kind":            p.Kind,
		"scope":           p.Scope,
		"status":          imports.EffectiveStatus(p, now),
		"checksum":        p.Checksum,
		"idempotency_key": p.IdempotencyKey,
		"expires_at":      p.ExpiresAt,
		"created_at":      p.CreatedAt,
	}
	issues := []imports.Issue{}
	if strings.TrimSpace(p.IssuesJSON) != "" {
		_ = json.Unmarshal([]byte(p.IssuesJSON), &issues)
	}
	view["issues"] = issues
	if strings.TrimSpace(p.PayloadJSON) != "" && p.PayloadJSON != "{}" {
		var payload obsidianImportPayload
		if err := json.Unmarshal([]byte(p.PayloadJSON), &payload); err == nil {
			view["archive_sha256"] = payload.ArchiveSHA256
			view["profile"] = payload.Profile
			view["notes"] = payload.Notes
			view["counts"] = payload.Counts
		}
	}
	return map[string]any{"preview": view}
}

func (s *Server) handleObsidianImportCommit(w http.ResponseWriter, r *http.Request, studentID string) {
	if r.Method != http.MethodPost {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	store := s.importsStore()
	if store == nil {
		writeError(w, "import previews are not enabled", http.StatusServiceUnavailable)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 8<<10)
	var req obsidianImportCommitRequest
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil {
		writeError(w, "invalid request", http.StatusBadRequest)
		return
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		writeError(w, "invalid request", http.StatusBadRequest)
		return
	}

	key := strings.TrimSpace(req.IdempotencyKey)
	if key == "" {
		key = strings.TrimSpace(r.Header.Get("Idempotency-Key"))
	}
	key, err := imports.ValidateIdempotencyKey(key)
	if err != nil {
		writeError(w, "invalid idempotency key", http.StatusBadRequest)
		return
	}
	previewID := strings.TrimSpace(req.PreviewID)
	if previewID == "" {
		writeError(w, "preview_id is required", http.StatusBadRequest)
		return
	}

	preview, err := store.GetImportPreview(studentID, previewID)
	if err != nil {
		log.Printf("obsidian import: get preview: %v", err)
		writeError(w, "could not read the import preview", http.StatusInternalServerError)
		return
	}
	if preview == nil {
		writeError(w, "import preview not found", http.StatusNotFound)
		return
	}
	if preview.Kind == imports.KindNotionImport {
		s.requireCapability(entitlements.CapabilityIntegrations, func(w http.ResponseWriter, r *http.Request) {
			s.handleNotionImportCommit(w, r, studentID, preview, key, time.Now().UTC())
		})(w, r)
		return
	}
	if preview.Kind != imports.KindObsidianVault {
		writeError(w, "unsupported import preview", http.StatusBadRequest)
		return
	}

	existing, err := store.GetImportCommitByKey(studentID, imports.KindObsidianVault, key)
	if err != nil {
		log.Printf("obsidian import: get receipt: %v", err)
		writeError(w, "could not read the import receipt", http.StatusInternalServerError)
		return
	}
	if existing != nil {
		if existing.PreviewID != preview.ID {
			writeError(w, "idempotency key was already used for another import", http.StatusConflict)
			return
		}
		writeObsidianCommitResponse(w, existing, false)
		return
	}
	if preview.Status == imports.StatusCommitted {
		writeError(w, "import preview was already committed", http.StatusConflict)
		return
	}
	now := time.Now().UTC()
	if imports.IsExpired(preview, now) {
		writeError(w, "import preview has expired", http.StatusGone)
		return
	}
	if preview.Status != imports.StatusReady {
		writeError(w, "import preview is not ready to commit", http.StatusUnprocessableEntity)
		return
	}

	var payload obsidianImportPayload
	if err := json.Unmarshal([]byte(preview.PayloadJSON), &payload); err != nil {
		writeError(w, "import preview is invalid", http.StatusConflict)
		return
	}
	profile, ok := vaultProfileFor(payload.Profile)
	if !ok {
		writeError(w, "import preview is invalid", http.StatusConflict)
		return
	}
	provider := vaultProvider(profile)
	if len(preview.Source) == 0 || imports.Checksum(preview.Source) != preview.Checksum {
		writeError(w, "import preview does not match its archive", http.StatusConflict)
		return
	}
	parsed, issues := parseVault(preview.Source, profile)
	if _, blocked, err := imports.NormalizeIssues(issues); err != nil || blocked {
		writeError(w, "import preview no longer matches the uploaded archive", http.StatusConflict)
		return
	}
	if !obsidianNotesMatchPayload(parsed.Notes, payload.Notes) {
		writeError(w, "import preview no longer matches the uploaded archive", http.StatusConflict)
		return
	}

	changes := make(map[string]obsidianImportNote, len(payload.Notes))
	for _, note := range payload.Notes {
		changes[note.Path] = note
	}
	result := obsidianImportResult{ArchiveSHA256: preview.Checksum, Counts: payload.Counts}
	var newDocuments []documents.Document
	for _, note := range parsed.Notes {
		change := changes[note.Path]
		document, err := s.documents.Import(r.Context(), documents.ImportRequest{
			StudentID: studentID,
			Source: documents.Source{
				Provider:   provider,
				ExternalID: note.Path,
				Name:       note.Path,
			},
			Body: io.NopCloser(bytes.NewReader(note.Content)),
		})
		if err != nil {
			s.cleanupObsidianNewDocuments(r.Context(), studentID, newDocuments)
			log.Printf("obsidian import: import note: %v", err)
			writeError(w, "could not import the vault notes", http.StatusInternalServerError)
			return
		}
		if change.ExistingDocumentID == "" && document.Revision == 1 {
			newDocuments = append(newDocuments, document)
		}
		result.Documents = append(result.Documents, obsidianImportResultDocument{
			ID:       document.ID,
			Path:     note.Path,
			Revision: document.Revision,
			SHA256:   document.SHA256,
			Change:   change.Change,
		})
	}
	resultJSON, err := json.Marshal(result)
	if err != nil {
		s.cleanupObsidianNewDocuments(r.Context(), studentID, newDocuments)
		log.Printf("obsidian import: marshal result: %v", err)
		writeError(w, "could not import the vault notes", http.StatusInternalServerError)
		return
	}
	commit, created, err := store.CommitImportReceipt(studentID, preview.ID, key, imports.KindObsidianVault, string(resultJSON), now)
	if err != nil {
		if !errors.Is(err, imports.ErrAlreadyCommit) && !errors.Is(err, imports.ErrConflict) {
			s.cleanupObsidianNewDocuments(r.Context(), studentID, newDocuments)
		}
		writeObsidianImportError(w, err)
		return
	}
	writeObsidianCommitResponse(w, commit, created)
}

func obsidianNotesMatchPayload(parsed []obsidianVaultNote, payload []obsidianImportNote) bool {
	if len(parsed) != len(payload) {
		return false
	}
	for i := range parsed {
		if parsed[i].Path != payload[i].Path || parsed[i].SHA256 != payload[i].SHA256 || parsed[i].Size != payload[i].Size {
			return false
		}
	}
	return true
}

func (s *Server) cleanupObsidianNewDocuments(ctx context.Context, studentID string, docs []documents.Document) {
	for _, document := range docs {
		if document.Revision != 1 {
			continue
		}
		if err := s.documents.Delete(ctx, studentID, document.ID); err != nil {
			log.Printf("obsidian import: cleanup new document: %v", err)
		}
	}
}

func writeObsidianCommitResponse(w http.ResponseWriter, commit *imports.Commit, created bool) {
	var result obsidianImportResult
	if err := json.Unmarshal([]byte(commit.ResultJSON), &result); err != nil {
		log.Printf("obsidian import: decode receipt: %v", err)
		writeError(w, "could not read the import receipt", http.StatusInternalServerError)
		return
	}
	response := map[string]any{
		"receipt_id":      commit.ID,
		"preview_id":      commit.PreviewID,
		"idempotency_key": commit.IdempotencyKey,
		"committed_at":    commit.CreatedAt,
		"archive_sha256":  result.ArchiveSHA256,
		"documents":       result.Documents,
		"counts":          result.Counts,
	}
	if created {
		writeJSONWithStatus(w, response, http.StatusCreated)
		return
	}
	writeJSONWithStatus(w, response, http.StatusOK)
}

func writeObsidianImportError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, imports.ErrNotFound):
		writeError(w, "import preview not found", http.StatusNotFound)
	case errors.Is(err, imports.ErrExpired):
		writeError(w, "import preview has expired", http.StatusGone)
	case errors.Is(err, imports.ErrNotReady):
		writeError(w, "import preview is not ready to commit", http.StatusUnprocessableEntity)
	case errors.Is(err, imports.ErrAlreadyCommit):
		writeError(w, "import preview was already committed", http.StatusConflict)
	case errors.Is(err, imports.ErrConflict):
		writeError(w, "idempotency key or import preview conflicts with an earlier request", http.StatusConflict)
	case errors.Is(err, imports.ErrInvalid):
		writeError(w, "invalid import request", http.StatusBadRequest)
	default:
		log.Printf("obsidian import: commit: %v", err)
		writeError(w, "could not commit the import preview", http.StatusInternalServerError)
	}
}
