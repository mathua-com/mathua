package server

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/credentials"
	"github.com/chuma-beep/mathua/internal/documents"
	"github.com/chuma-beep/mathua/internal/imports"
)

const (
	notionImportMaxPages    = 25
	notionImportMaxBytes    = 5 << 20
	notionImportMaxIDLength = 64
	notionImportMaxWarnings = 100
	notionImportMaxName     = 300
	notionImportMaxMessage  = 500
)

type notionImportPreviewRequest struct {
	Provider string   `json:"provider"`
	Account  string   `json:"account,omitempty"`
	PageIDs  []string `json:"page_ids"`
}

type notionImportNote struct {
	PageID             string `json:"page_id"`
	Title              string `json:"title"`
	URL                string `json:"url,omitempty"`
	SHA256             string `json:"sha256"`
	Size               int64  `json:"size"`
	Change             string `json:"change"`
	ExistingDocumentID string `json:"existing_document_id,omitempty"`
}

type notionImportPayload struct {
	BundleSHA256 string               `json:"bundle_sha256"`
	Notes        []notionImportNote   `json:"notes"`
	Counts       obsidianImportCounts `json:"counts"`
}

type notionImportBundle struct {
	Pages []notionImportBundlePage `json:"pages"`
}

type notionImportBundlePage struct {
	PageID         string `json:"page_id"`
	Title          string `json:"title"`
	URL            string `json:"url,omitempty"`
	Markdown       string `json:"markdown"`
	SHA256         string `json:"sha256"`
	LastEditedTime string `json:"last_edited_time,omitempty"`
}

type notionImportResultDocument struct {
	ID       string `json:"id"`
	PageID   string `json:"page_id"`
	Title    string `json:"title"`
	Revision int    `json:"revision"`
	SHA256   string `json:"sha256"`
	Change   string `json:"change"`
}

type notionImportResult struct {
	BundleSHA256 string                       `json:"bundle_sha256"`
	Documents    []notionImportResultDocument `json:"documents"`
	Counts       obsidianImportCounts         `json:"counts"`
}

func (s *Server) handleNotionImportPreview(w http.ResponseWriter, r *http.Request, studentID string) {
	if r.Method != http.MethodPost {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	if s.integrations == nil || !s.integrationsEnabled {
		writeError(w, "integrations are not enabled", http.StatusNotFound)
		return
	}
	if s.documents == nil {
		writeError(w, "the document library is not enabled", http.StatusNotFound)
		return
	}
	store := s.importsStore()
	if store == nil {
		writeError(w, "import previews are not enabled", http.StatusServiceUnavailable)
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, 8<<10)
	var req notionImportPreviewRequest
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil {
		var maxErr *http.MaxBytesError
		if errors.As(err, &maxErr) {
			writeError(w, "request is too large", http.StatusRequestEntityTooLarge)
			return
		}
		writeError(w, "invalid request", http.StatusBadRequest)
		return
	}
	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(w, "invalid request", http.StatusBadRequest)
		return
	}
	if strings.ToLower(strings.TrimSpace(req.Provider)) != "notion" {
		writeError(w, "provider must be notion", http.StatusBadRequest)
		return
	}
	ids, ok := notionImportPageIDs(req.PageIDs)
	if !ok {
		writeError(w, "choose between 1 and 25 valid Notion pages", http.StatusBadRequest)
		return
	}
	key := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
	if key == "" {
		generated, err := imports.NewID("notionprev_")
		if err != nil {
			writeError(w, "could not prepare the import preview", http.StatusInternalServerError)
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
	account, status, message := s.resolveIntegrationAccount(r, studentID, "notion", strings.TrimSpace(req.Account))
	if status != 0 {
		writeError(w, message, status)
		return
	}
	binding := credentials.Binding{StudentID: studentID, Provider: "notion", ExternalAccountID: account}
	now := time.Now().UTC()
	issues := make([]imports.Issue, 0)
	warningSeen := make(map[string]bool)
	warningsCapped := false
	blocked := false
	addWarning := func(message string) {
		if warningsCapped {
			return
		}
		message = notionOneLine(message, notionImportMaxMessage)
		if message == "" || warningSeen[message] {
			return
		}
		if len(warningSeen) >= notionImportMaxWarnings {
			warningsCapped = true
			issues = append(issues, imports.Issue{Code: "notion_warning", Message: "More warnings were omitted."})
			return
		}
		warningSeen[message] = true
		issues = append(issues, imports.Issue{Code: "notion_warning", Message: message})
	}
	addBlocking := func(code, message string) {
		blocked = true
		issues = append(issues, imports.Issue{
			Code:     code,
			Message:  notionOneLine(message, notionImportMaxMessage),
			Blocking: true,
		})
	}
	pages := make([]notionImportBundlePage, 0, len(ids))
	notes := make([]notionImportNote, 0, len(ids))
	counts := obsidianImportCounts{}
	totalBytes := 0
	for _, pageID := range ids {
		document, err := s.integrations.ExportNote(r.Context(), binding, pageID)
		if err != nil {
			log.Printf("integrations: notion page %s: %v", pageID, err)
			addBlocking("notion_page_unavailable", fmt.Sprintf("A selected Notion page could not be read: %s", notesClientMessage(err)))
			continue
		}
		docID := strings.TrimSpace(document.PageID)
		if docID == "" {
			docID = pageID
		}
		title := notionTitle(document.Title, docID)
		markdown := strings.TrimRight(document.Markdown, "\r\n")
		if strings.TrimSpace(markdown) == "" {
			markdown = fmt.Sprintf("# %s\n", title)
		} else {
			markdown = fmt.Sprintf("%s\n", markdown)
		}
		totalBytes += len(markdown)
		if totalBytes > notionImportMaxBytes {
			addBlocking("notes_too_large", "The selected Notion pages exceed 5 MiB of text.")
			break
		}
		sum := imports.Checksum([]byte(markdown))
		existing, err := s.documents.FindBySource(r.Context(), studentID, "notion", docID)
		if err != nil {
			log.Printf("documents: find notion source: %v", err)
			writeError(w, "could not read the document library", http.StatusInternalServerError)
			return
		}
		change := "new"
		existingID := ""
		if existing != nil {
			existingID = existing.ID
			if existing.SHA256 == sum {
				change = "unchanged"
			} else {
				change = "revision"
			}
		}
		switch change {
		case "new":
			counts.New++
		case "unchanged":
			counts.Unchanged++
		case "revision":
			counts.Revision++
		}
		pages = append(pages, notionImportBundlePage{
			PageID:         docID,
			Title:          title,
			URL:            document.URL,
			Markdown:       markdown,
			SHA256:         sum,
			LastEditedTime: document.LastEditedTime,
		})
		notes = append(notes, notionImportNote{
			PageID:             docID,
			Title:              title,
			URL:                document.URL,
			SHA256:             sum,
			Size:               int64(len(markdown)),
			Change:             change,
			ExistingDocumentID: existingID,
		})
		for _, warning := range document.Warnings {
			addWarning(warning)
		}
	}
	if blocked {
		checksum := imports.Checksum([]byte(strings.Join(ids, "\x00")))
		s.createNotionPreviewResponse(w, studentID, key, checksum, nil, notionImportPayload{}, issues, imports.StatusInvalid, now)
		return
	}
	bundleBytes, err := json.Marshal(notionImportBundle{Pages: pages})
	if err != nil {
		writeError(w, "could not prepare the import preview", http.StatusInternalServerError)
		return
	}
	bundleSum := imports.Checksum(bundleBytes)
	payload := notionImportPayload{
		BundleSHA256: bundleSum,
		Notes:        notes,
		Counts:       counts,
	}
	s.createNotionPreviewResponse(w, studentID, key, bundleSum, bundleBytes, payload, issues, imports.StatusReady, now)
}

func notionImportPageIDs(raw []string) ([]string, bool) {
	if len(raw) == 0 {
		return nil, false
	}
	seen := make(map[string]bool, len(raw))
	ids := make([]string, 0, len(raw))
	for _, item := range raw {
		id := strings.TrimSpace(item)
		if id == "" || len(id) > notionImportMaxIDLength {
			return nil, false
		}
		if seen[id] {
			continue
		}
		seen[id] = true
		ids = append(ids, id)
	}
	if len(ids) == 0 || len(ids) > notionImportMaxPages {
		return nil, false
	}
	sort.Strings(ids)
	return ids, true
}

func notionMarkdownName(title string) string {
	title = notionOneLine(title, notionImportMaxName-3)
	if title == "" {
		title = "Notion page"
	}
	return title + ".md"
}

func notionTitle(value, fallback string) string {
	value = notionOneLine(value, notionImportMaxName)
	if value == "" {
		value = notionOneLine(fallback, notionImportMaxName)
	}
	if value == "" {
		return "Notion page"
	}
	return value
}

func notionOneLine(value string, limit int) string {
	value = strings.Join(strings.Fields(value), " ")
	runes := []rune(value)
	if len(runes) > limit {
		return string(runes[:limit])
	}
	return value
}

func (s *Server) createNotionPreviewResponse(
	w http.ResponseWriter,
	studentID, idempotencyKey, checksum string,
	source []byte,
	payload notionImportPayload,
	issues []imports.Issue,
	status string,
	now time.Time,
) {
	store := s.importsStore()
	if store == nil {
		writeError(w, "import previews are not enabled", http.StatusServiceUnavailable)
		return
	}
	normalized, blocked, err := imports.NormalizeIssues(issues)
	if err != nil {
		writeError(w, "invalid import preview", http.StatusBadRequest)
		return
	}
	if blocked {
		status = imports.StatusInvalid
	}
	payloadJSON := "{}"
	if status == imports.StatusReady {
		data, err := json.Marshal(payload)
		if err != nil {
			writeError(w, "could not prepare the import preview", http.StatusInternalServerError)
			return
		}
		payloadJSON = string(data)
	} else {
		source = nil
	}
	issuesJSON, err := json.Marshal(normalized)
	if err != nil {
		writeError(w, "invalid import preview", http.StatusBadRequest)
		return
	}
	preview, created, err := store.CreateImportPreview(imports.Preview{
		StudentID:      studentID,
		Kind:           imports.KindNotionImport,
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
		if errors.Is(err, imports.ErrConflict) {
			writeError(w, "idempotency key was already used with a different upload", http.StatusConflict)
			return
		}
		if errors.Is(err, imports.ErrInvalid) {
			writeError(w, "invalid import preview", http.StatusBadRequest)
			return
		}
		log.Printf("imports: store notion preview: %v", err)
		writeError(w, "could not store the import preview", http.StatusInternalServerError)
		return
	}
	code := http.StatusOK
	if created {
		code = http.StatusCreated
	}
	writeJSONWithStatus(w, notionPreviewJSON(preview, now), code)
}

func notionPreviewJSON(preview *imports.Preview, now time.Time) map[string]any {
	view := map[string]any{
		"id":              preview.ID,
		"kind":            preview.Kind,
		"scope":           preview.Scope,
		"status":          imports.EffectiveStatus(preview, now),
		"checksum":        preview.Checksum,
		"idempotency_key": preview.IdempotencyKey,
		"expires_at":      preview.ExpiresAt,
		"created_at":      preview.CreatedAt,
	}
	issues := []imports.Issue{}
	if strings.TrimSpace(preview.IssuesJSON) != "" {
		_ = json.Unmarshal([]byte(preview.IssuesJSON), &issues)
	}
	view["issues"] = issues
	if payloadJSON := strings.TrimSpace(preview.PayloadJSON); payloadJSON != "" && payloadJSON != "{}" {
		var payload notionImportPayload
		if err := json.Unmarshal([]byte(payloadJSON), &payload); err == nil {
			view["bundle_sha256"] = payload.BundleSHA256
			view["notes"] = payload.Notes
			view["counts"] = payload.Counts
		}
	}
	return map[string]any{"preview": view}
}

func (s *Server) handleNotionImportCommit(
	w http.ResponseWriter,
	r *http.Request,
	studentID string,
	preview *imports.Preview,
	key string,
	now time.Time,
) {
	if s.documents == nil {
		writeError(w, "the document library is not enabled", http.StatusNotFound)
		return
	}
	store := s.importsStore()
	if store == nil {
		writeError(w, "import previews are not enabled", http.StatusServiceUnavailable)
		return
	}
	existing, err := store.GetImportCommitByKey(studentID, imports.KindNotionImport, key)
	if err != nil {
		writeNotionImportError(w, err)
		return
	}
	if existing != nil {
		if existing.PreviewID != preview.ID {
			writeError(w, "idempotency key was already used for another import", http.StatusConflict)
			return
		}
		writeNotionCommitResponse(w, existing, false)
		return
	}
	if preview.Status == imports.StatusCommitted {
		writeNotionImportError(w, imports.ErrAlreadyCommit)
		return
	}
	if imports.IsExpired(preview, now) {
		writeNotionImportError(w, imports.ErrExpired)
		return
	}
	if preview.Status != imports.StatusReady {
		writeNotionImportError(w, imports.ErrNotReady)
		return
	}
	var payload notionImportPayload
	if err := json.Unmarshal([]byte(preview.PayloadJSON), &payload); err != nil {
		writeError(w, "import preview is not valid", http.StatusConflict)
		return
	}
	if payload.BundleSHA256 == "" || payload.BundleSHA256 != preview.Checksum {
		writeError(w, "import preview does not match its source", http.StatusConflict)
		return
	}
	if len(preview.Source) == 0 || imports.Checksum(preview.Source) != preview.Checksum {
		writeError(w, "import preview does not match its source", http.StatusConflict)
		return
	}
	var bundle notionImportBundle
	if err := json.Unmarshal(preview.Source, &bundle); err != nil {
		writeError(w, "import preview does not match its source", http.StatusConflict)
		return
	}
	if !notionBundleMatchesPayload(bundle.Pages, payload.Notes) {
		writeError(w, "import preview is out of date", http.StatusConflict)
		return
	}
	results := make([]notionImportResultDocument, 0, len(payload.Notes))
	importedNew := make([]documents.Document, 0)
	for i, note := range payload.Notes {
		page := bundle.Pages[i]
		if imports.Checksum([]byte(page.Markdown)) != note.SHA256 {
			s.cleanupNotionNewDocuments(r.Context(), studentID, importedNew)
			writeError(w, "import preview is out of date", http.StatusConflict)
			return
		}
		document, err := s.documents.Import(r.Context(), documents.ImportRequest{
			StudentID: studentID,
			Source: documents.Source{
				Provider:   "notion",
				ExternalID: note.PageID,
				Name:       notionMarkdownName(note.Title),
			},
			Body: io.NopCloser(strings.NewReader(page.Markdown)),
		})
		if err != nil {
			s.cleanupNotionNewDocuments(r.Context(), studentID, importedNew)
			log.Printf("documents: import notion page %s: %v", note.PageID, err)
			writeError(w, "could not import Notion pages", http.StatusInternalServerError)
			return
		}
		if note.ExistingDocumentID == "" && document.Revision == 1 {
			importedNew = append(importedNew, document)
		}
		results = append(results, notionImportResultDocument{
			ID:       document.ID,
			PageID:   note.PageID,
			Title:    note.Title,
			Revision: document.Revision,
			SHA256:   document.SHA256,
			Change:   note.Change,
		})
	}
	resultJSON, err := json.Marshal(notionImportResult{
		BundleSHA256: payload.BundleSHA256,
		Documents:    results,
		Counts:       payload.Counts,
	})
	if err != nil {
		s.cleanupNotionNewDocuments(r.Context(), studentID, importedNew)
		writeError(w, "could not import Notion pages", http.StatusInternalServerError)
		return
	}
	commit, created, err := store.CommitImportReceipt(studentID, preview.ID, key, imports.KindNotionImport, string(resultJSON), now)
	if err != nil {
		if !errors.Is(err, imports.ErrAlreadyCommit) && !errors.Is(err, imports.ErrConflict) {
			s.cleanupNotionNewDocuments(r.Context(), studentID, importedNew)
		}
		writeNotionImportError(w, err)
		return
	}
	writeNotionCommitResponse(w, commit, created)
}

func notionBundleMatchesPayload(pages []notionImportBundlePage, notes []notionImportNote) bool {
	if len(pages) != len(notes) {
		return false
	}
	for i := range pages {
		if pages[i].PageID != notes[i].PageID ||
			pages[i].Title != notes[i].Title ||
			pages[i].SHA256 != notes[i].SHA256 ||
			int64(len(pages[i].Markdown)) != notes[i].Size {
			return false
		}
	}
	return true
}

func (s *Server) cleanupNotionNewDocuments(ctx context.Context, studentID string, docs []documents.Document) {
	for _, doc := range docs {
		if strings.TrimSpace(doc.ID) == "" {
			continue
		}
		if err := s.documents.Delete(ctx, studentID, doc.ID); err != nil {
			log.Printf("documents: clean up notion import %s: %v", doc.ID, err)
		}
	}
}

func writeNotionCommitResponse(w http.ResponseWriter, commit *imports.Commit, created bool) {
	var result notionImportResult
	if err := json.Unmarshal([]byte(commit.ResultJSON), &result); err != nil {
		writeError(w, "could not read the import receipt", http.StatusInternalServerError)
		return
	}
	code := http.StatusOK
	if created {
		code = http.StatusCreated
	}
	writeJSONWithStatus(w, map[string]any{
		"receipt_id":      commit.ID,
		"preview_id":      commit.PreviewID,
		"idempotency_key": commit.IdempotencyKey,
		"committed_at":    commit.CreatedAt,
		"bundle_sha256":   result.BundleSHA256,
		"documents":       result.Documents,
		"counts":          result.Counts,
	}, code)
}

func writeNotionImportError(w http.ResponseWriter, err error) {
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
		writeError(w, "idempotency key was already used for another preview", http.StatusConflict)
	case errors.Is(err, imports.ErrInvalid):
		writeError(w, "invalid import request", http.StatusBadRequest)
	default:
		writeError(w, "could not commit the import", http.StatusInternalServerError)
	}
}
