package server

import (
	"archive/zip"
	"bytes"
	"context"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"sort"
	"strings"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/documents"
	"github.com/chuma-beep/mathua/internal/imports"
)

type obsidianPrimeEnvelope struct {
	Preview struct {
		ID             string               `json:"id"`
		Kind           string               `json:"kind"`
		Scope          string               `json:"scope"`
		Status         string               `json:"status"`
		Checksum       string               `json:"checksum"`
		IdempotencyKey string               `json:"idempotency_key"`
		Issues         []imports.Issue      `json:"issues"`
		ArchiveSHA256  string               `json:"archive_sha256"`
		Profile        string               `json:"profile"`
		Notes          []obsidianImportNote `json:"notes"`
		Counts         obsidianImportCounts `json:"counts"`
	} `json:"preview"`
}

type obsidianCommitEnvelope struct {
	ReceiptID      string                         `json:"receipt_id"`
	PreviewID      string                         `json:"preview_id"`
	IdempotencyKey string                         `json:"idempotency_key"`
	CommittedAt    time.Time                      `json:"committed_at"`
	ArchiveSHA256  string                         `json:"archive_sha256"`
	Documents      []obsidianImportResultDocument `json:"documents"`
	Counts         obsidianImportCounts           `json:"counts"`
}

func TestObsidianImportPreviewCommitAndRevision(t *testing.T) {
	mux, rawStore, _, srv := newIntegrationTestServer(t)
	token, studentID := integrationGuest(t, mux, rawStore)
	ctx := context.Background()

	firstVault := obsidianVaultArchive(t, map[string]string{
		"Notes/limits.md": "# Limits\nA limit describes how a value approaches another value.\n",
		"README.md":       "Root note for the vault.\n",
	}, nil)

	preview := uploadObsidianVaultPreview(t, mux, token, firstVault, "obsidian-preview-1")
	if preview.Code != http.StatusCreated {
		t.Fatalf("preview status = %d, body = %s", preview.Code, preview.Body.String())
	}
	if strings.Contains(preview.Body.String(), "A limit describes") {
		t.Fatal("preview response leaked note content")
	}
	var previewBody obsidianPrimeEnvelope
	decodeJSONResponse(t, preview.Body.Bytes(), &previewBody)
	if previewBody.Preview.ID == "" || previewBody.Preview.Kind != imports.KindObsidianVault {
		t.Fatalf("preview = %#v", previewBody.Preview)
	}
	if previewBody.Preview.Scope != "documents" || previewBody.Preview.Status != imports.StatusReady {
		t.Fatalf("preview scope/status = %q/%q", previewBody.Preview.Scope, previewBody.Preview.Status)
	}
	if len(previewBody.Preview.Notes) != 2 || previewBody.Preview.Counts.New != 2 {
		t.Fatalf("preview notes/counts = %d/%#v", len(previewBody.Preview.Notes), previewBody.Preview.Counts)
	}
	if previewBody.Preview.ArchiveSHA256 != imports.Checksum(firstVault) || previewBody.Preview.Checksum != imports.Checksum(firstVault) {
		t.Fatalf("archive checksum mismatch: %#v", previewBody.Preview)
	}
	for _, note := range previewBody.Preview.Notes {
		if note.Change != "new" || note.ExistingDocumentID != "" {
			t.Fatalf("new note marked as %#v", note)
		}
	}
	if docs, err := srv.documents.List(ctx, studentID, 100); err != nil || len(docs) != 0 {
		t.Fatalf("preview created documents: docs=%d err=%v", len(docs), err)
	}

	replay := uploadObsidianVaultPreview(t, mux, token, firstVault, "obsidian-preview-1")
	if replay.Code != http.StatusOK {
		t.Fatalf("preview replay status = %d, body = %s", replay.Code, replay.Body.String())
	}
	var replayBody obsidianPrimeEnvelope
	decodeJSONResponse(t, replay.Body.Bytes(), &replayBody)
	if replayBody.Preview.ID != previewBody.Preview.ID {
		t.Fatalf("preview replay id = %q, want %q", replayBody.Preview.ID, previewBody.Preview.ID)
	}

	otherToken, _ := integrationGuest(t, mux, rawStore)
	foreign := commitObsidianVaultPreview(t, mux, otherToken, previewBody.Preview.ID, "obsidian-foreign")
	if foreign.Code != http.StatusNotFound {
		t.Fatalf("foreign commit status = %d, body = %s", foreign.Code, foreign.Body.String())
	}

	committed := commitObsidianVaultPreview(t, mux, token, previewBody.Preview.ID, "obsidian-commit-1")
	if committed.Code != http.StatusCreated {
		t.Fatalf("commit status = %d, body = %s", committed.Code, committed.Body.String())
	}
	var commitBody obsidianCommitEnvelope
	decodeJSONResponse(t, committed.Body.Bytes(), &commitBody)
	if commitBody.ReceiptID == "" || commitBody.PreviewID != previewBody.Preview.ID {
		t.Fatalf("commit = %#v", commitBody)
	}
	if len(commitBody.Documents) != 2 || commitBody.Counts.New != 2 {
		t.Fatalf("commit documents/counts = %d/%#v", len(commitBody.Documents), commitBody.Counts)
	}

	docs, err := srv.documents.List(ctx, studentID, 100)
	if err != nil {
		t.Fatalf("list documents: %v", err)
	}
	if len(docs) != 2 {
		t.Fatalf("imported documents = %d, want 2", len(docs))
	}
	limits := findObsidianDocument(t, docs, "Notes/limits.md")
	readme := findObsidianDocument(t, docs, "README.md")
	if limits.Provider != "obsidian" || limits.ContentType != "text/markdown" || limits.Revision != 1 {
		t.Fatalf("limits document = %#v", limits)
	}
	if readme.Revision != 1 {
		t.Fatalf("readme document = %#v", readme)
	}
	originalLimitsID := limits.ID

	retry := commitObsidianVaultPreview(t, mux, token, previewBody.Preview.ID, "obsidian-commit-1")
	if retry.Code != http.StatusOK {
		t.Fatalf("commit retry status = %d, body = %s", retry.Code, retry.Body.String())
	}
	var retryBody obsidianCommitEnvelope
	decodeJSONResponse(t, retry.Body.Bytes(), &retryBody)
	if retryBody.ReceiptID != commitBody.ReceiptID {
		t.Fatalf("commit replay receipt = %q, want %q", retryBody.ReceiptID, commitBody.ReceiptID)
	}
	if docs, err := srv.documents.List(ctx, studentID, 100); err != nil || len(docs) != 2 {
		t.Fatalf("commit retry changed documents: docs=%d err=%v", len(docs), err)
	}
	extra := commitObsidianVaultPreview(t, mux, token, previewBody.Preview.ID, "obsidian-commit-extra")
	if extra.Code != http.StatusConflict {
		t.Fatalf("committed preview with new key = %d, body = %s", extra.Code, extra.Body.String())
	}

	changedVault := obsidianVaultArchive(t, map[string]string{
		"Notes/limits.md": "# Limits\nA limit shows how a value approaches another value.\n",
		"README.md":       "Root note for the vault.\n",
	}, nil)
	changed := uploadObsidianVaultPreview(t, mux, token, changedVault, "obsidian-preview-2")
	if changed.Code != http.StatusCreated {
		t.Fatalf("changed preview status = %d, body = %s", changed.Code, changed.Body.String())
	}
	var changedBody obsidianPrimeEnvelope
	decodeJSONResponse(t, changed.Body.Bytes(), &changedBody)
	if changedBody.Preview.Counts.Revision != 1 || changedBody.Preview.Counts.Unchanged != 1 || changedBody.Preview.Counts.New != 0 {
		t.Fatalf("changed counts = %#v", changedBody.Preview.Counts)
	}
	var changedLimits, unchangedReadme *obsidianImportNote
	for i := range changedBody.Preview.Notes {
		note := &changedBody.Preview.Notes[i]
		switch note.Path {
		case "Notes/limits.md":
			changedLimits = note
		case "README.md":
			unchangedReadme = note
		}
	}
	if changedLimits == nil || changedLimits.Change != "revision" || changedLimits.ExistingDocumentID != originalLimitsID {
		t.Fatalf("changed limits note = %#v", changedLimits)
	}
	if unchangedReadme == nil || unchangedReadme.Change != "unchanged" || unchangedReadme.ExistingDocumentID != readme.ID {
		t.Fatalf("unchanged readme note = %#v", unchangedReadme)
	}

	changedCommit := commitObsidianVaultPreview(t, mux, token, changedBody.Preview.ID, "obsidian-commit-2")
	if changedCommit.Code != http.StatusCreated {
		t.Fatalf("changed commit status = %d, body = %s", changedCommit.Code, changedCommit.Body.String())
	}
	docs, err = srv.documents.List(ctx, studentID, 100)
	if err != nil {
		t.Fatalf("list documents after revision: %v", err)
	}
	if len(docs) != 2 {
		t.Fatalf("current documents after revision = %d, want 2", len(docs))
	}
	revised := findObsidianDocument(t, docs, "Notes/limits.md")
	if revised.Revision != 2 || revised.PreviousID != originalLimitsID || revised.ID == originalLimitsID {
		t.Fatalf("revised document = %#v", revised)
	}
	if findObsidianDocument(t, docs, "README.md").Revision != 1 {
		t.Fatalf("unchanged document was revised")
	}
}

func TestObsidianImportPreviewWarningsAndInvalidArchive(t *testing.T) {
	mux, rawStore, _, srv := newIntegrationTestServer(t)
	token, studentID := integrationGuest(t, mux, rawStore)

	vault := obsidianVaultArchive(t, map[string]string{
		"Note.md":            "# Note\nSome Markdown.\n",
		".obsidian/app.json": `{"vimMode":true}`,
		"image.png":          "\x89PNG\r\n\x1a\n",
	}, nil)
	preview := uploadObsidianVaultPreview(t, mux, token, vault, "obsidian-warnings")
	if preview.Code != http.StatusCreated {
		t.Fatalf("warnings preview status = %d, body = %s", preview.Code, preview.Body.String())
	}
	var previewBody obsidianPrimeEnvelope
	decodeJSONResponse(t, preview.Body.Bytes(), &previewBody)
	if previewBody.Preview.Status != imports.StatusReady || len(previewBody.Preview.Notes) != 1 {
		t.Fatalf("warnings preview = %#v", previewBody.Preview)
	}
	if !hasObsidianIssue(previewBody.Preview.Issues, "obsidian_config_ignored", false) ||
		!hasObsidianIssue(previewBody.Preview.Issues, "unsupported_file_skipped", false) {
		t.Fatalf("warnings issues = %#v", previewBody.Preview.Issues)
	}

	bad := uploadObsidianVaultPreview(t, mux, token, []byte("this is not a zip"), "obsidian-bad-preview")
	if bad.Code != http.StatusCreated {
		t.Fatalf("invalid preview status = %d, body = %s", bad.Code, bad.Body.String())
	}
	var badBody obsidianPrimeEnvelope
	decodeJSONResponse(t, bad.Body.Bytes(), &badBody)
	if badBody.Preview.Status != imports.StatusInvalid || len(badBody.Preview.Notes) != 0 {
		t.Fatalf("invalid preview = %#v", badBody.Preview)
	}
	if !hasBlockingObsidianIssue(badBody.Preview.Issues) {
		t.Fatalf("invalid preview issues = %#v", badBody.Preview.Issues)
	}
	commit := commitObsidianVaultPreview(t, mux, token, badBody.Preview.ID, "obsidian-bad-commit")
	if commit.Code != http.StatusUnprocessableEntity {
		t.Fatalf("commit invalid preview status = %d, body = %s", commit.Code, commit.Body.String())
	}
	if docs, err := srv.documents.List(context.Background(), studentID, 100); err != nil || len(docs) != 0 {
		t.Fatalf("invalid import created documents: docs=%d err=%v", len(docs), err)
	}
}

func TestObsidianVaultParserRejectsUnsafeEntries(t *testing.T) {
	cases := []struct {
		name  string
		files map[string]string
		modes map[string]os.FileMode
		code  string
	}{
		{
			name:  "executable markdown",
			files: map[string]string{"note.md": "# Note\n"},
			modes: map[string]os.FileMode{"note.md": 0o755},
			code:  "executable_entry",
		},
		{
			name:  "symlink",
			files: map[string]string{"link.md": "outside\n"},
			modes: map[string]os.FileMode{"link.md": os.ModeSymlink | 0o777},
			code:  "symlink_entry",
		},
		{
			name:  "path traversal",
			files: map[string]string{"../escape.md": "outside\n"},
			code:  "invalid_archive",
		},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			archive := obsidianVaultArchive(t, tc.files, tc.modes)
			_, issues := parseObsidianVault(archive)
			if !hasObsidianIssue(issues, tc.code, true) {
				t.Fatalf("issues = %#v, want blocking %q", issues, tc.code)
			}
		})
	}
}

func obsidianVaultArchive(t *testing.T, files map[string]string, modes map[string]os.FileMode) []byte {
	t.Helper()
	var buf bytes.Buffer
	zw := zip.NewWriter(&buf)
	names := make([]string, 0, len(files))
	for name := range files {
		names = append(names, name)
	}
	sort.Strings(names)
	for _, name := range names {
		header := &zip.FileHeader{Name: name, Method: zip.Deflate}
		if mode, ok := modes[name]; ok {
			header.SetMode(mode)
		}
		writer, err := zw.CreateHeader(header)
		if err != nil {
			t.Fatalf("create %s: %v", name, err)
		}
		if _, err := writer.Write([]byte(files[name])); err != nil {
			t.Fatalf("write %s: %v", name, err)
		}
	}
	if err := zw.Close(); err != nil {
		t.Fatalf("close vault: %v", err)
	}
	return buf.Bytes()
}

func uploadObsidianVaultPreview(t *testing.T, mux *http.ServeMux, token string, data []byte, idempotencyKey string, profile ...string) *httptest.ResponseRecorder {
	t.Helper()
	var body bytes.Buffer
	mw := multipart.NewWriter(&body)
	part, err := mw.CreateFormFile("vault", "vault.zip")
	if err != nil {
		t.Fatalf("create vault part: %v", err)
	}
	if _, err := part.Write(data); err != nil {
		t.Fatalf("write vault: %v", err)
	}
	if len(profile) > 0 && profile[0] != "" {
		if err := mw.WriteField("profile", profile[0]); err != nil {
			t.Fatalf("write profile: %v", err)
		}
	}
	if err := mw.Close(); err != nil {
		t.Fatalf("close multipart: %v", err)
	}
	req := httptest.NewRequest(http.MethodPost, "/api/documents/import/preview", &body)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	req.Header.Set("Authorization", "Bearer "+token)
	if idempotencyKey != "" {
		req.Header.Set("Idempotency-Key", idempotencyKey)
	}
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func TestMarkdownVaultImportUsesMarkdownProvider(t *testing.T) {
	mux, rawStore, _, srv := newIntegrationTestServer(t)
	token, studentID := integrationGuest(t, mux, rawStore)
	archive := obsidianVaultArchive(t, map[string]string{
		"notes/limits.md":    "# Limits\nA plain Markdown note.\n",
		".git/config":        "ignored metadata\n",
		".obsidian/app.json": "ignored config\n",
		"image.png":          "not markdown\n",
	}, nil)

	preview := uploadObsidianVaultPreview(t, mux, token, archive, "markdown-preview-1", "markdown")
	if preview.Code != http.StatusCreated {
		t.Fatalf("preview status = %d, body = %s", preview.Code, preview.Body.String())
	}
	var previewBody obsidianPrimeEnvelope
	decodeJSONResponse(t, preview.Body.Bytes(), &previewBody)
	if previewBody.Preview.Status != imports.StatusReady || len(previewBody.Preview.Notes) != 1 {
		t.Fatalf("preview = %#v", previewBody.Preview)
	}
	foundMetadataWarning := false
	for _, issue := range previewBody.Preview.Issues {
		if issue.Code == "vault_metadata_ignored" {
			foundMetadataWarning = true
		}
	}
	if !foundMetadataWarning {
		t.Fatalf("metadata warning missing: %#v", previewBody.Preview.Issues)
	}

	commit := commitObsidianVaultPreview(t, mux, token, previewBody.Preview.ID, "markdown-commit-1")
	if commit.Code != http.StatusCreated {
		t.Fatalf("commit status = %d, body = %s", commit.Code, commit.Body.String())
	}
	docs, err := srv.documents.List(context.Background(), studentID, 100)
	if err != nil {
		t.Fatal(err)
	}
	found := false
	for _, doc := range docs {
		if doc.Provider == "markdown" && doc.ExternalID == "notes/limits.md" && doc.ContentType == "text/markdown" {
			found = true
		}
	}
	if !found {
		t.Fatalf("markdown document not found: %+v", docs)
	}
}

func TestLogseqVaultImportUsesLogseqProvider(t *testing.T) {
	mux, rawStore, _, srv := newIntegrationTestServer(t)
	token, studentID := integrationGuest(t, mux, rawStore)
	archive := obsidianVaultArchive(t, map[string]string{
		"pages/notes___limits.md": "# Limits\nA Logseq page.\n",
		"logseq/config.edn":       "{:preferred-format \"Markdown\"}\n",
		".git/config":             "ignored metadata\n",
		"image.png":               "not markdown\n",
	}, nil)

	preview := uploadObsidianVaultPreview(t, mux, token, archive, "logseq-preview-1", "logseq")
	if preview.Code != http.StatusCreated {
		t.Fatalf("preview status = %d, body = %s", preview.Code, preview.Body.String())
	}
	var previewBody obsidianPrimeEnvelope
	decodeJSONResponse(t, preview.Body.Bytes(), &previewBody)
	if previewBody.Preview.Status != imports.StatusReady || len(previewBody.Preview.Notes) != 1 {
		t.Fatalf("preview = %#v", previewBody.Preview)
	}
	if previewBody.Preview.Profile != "logseq" {
		t.Fatalf("profile = %q", previewBody.Preview.Profile)
	}
	for _, code := range []string{"logseq_config_ignored", "vault_metadata_ignored", "unsupported_file_skipped"} {
		if !hasObsidianIssue(previewBody.Preview.Issues, code, false) {
			t.Fatalf("warning %s missing: %#v", code, previewBody.Preview.Issues)
		}
	}

	commit := commitObsidianVaultPreview(t, mux, token, previewBody.Preview.ID, "logseq-commit-1")
	if commit.Code != http.StatusCreated {
		t.Fatalf("commit status = %d, body = %s", commit.Code, commit.Body.String())
	}
	docs, err := srv.documents.List(context.Background(), studentID, 100)
	if err != nil {
		t.Fatal(err)
	}
	found := false
	for _, doc := range docs {
		if doc.Provider == "logseq" && doc.ExternalID == "pages/notes___limits.md" && doc.ContentType == "text/markdown" {
			found = true
		}
	}
	if !found {
		t.Fatalf("logseq document not found: %+v", docs)
	}
}

func commitObsidianVaultPreview(t *testing.T, mux *http.ServeMux, token, previewID, idempotencyKey string) *httptest.ResponseRecorder {
	t.Helper()
	body, err := json.Marshal(map[string]string{
		"preview_id":      previewID,
		"idempotency_key": idempotencyKey,
	})
	if err != nil {
		t.Fatalf("marshal commit: %v", err)
	}
	req := httptest.NewRequest(http.MethodPost, "/api/documents/import/commit", bytes.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func decodeJSONResponse(t *testing.T, data []byte, target any) {
	t.Helper()
	if err := json.Unmarshal(data, target); err != nil {
		t.Fatalf("decode response %s: %v", string(data), err)
	}
}

func findObsidianDocument(t *testing.T, docs []documents.Document, externalID string) documents.Document {
	t.Helper()
	for _, doc := range docs {
		if doc.Provider == "obsidian" && doc.ExternalID == externalID {
			return doc
		}
	}
	t.Fatalf("document %q not found in %#v", externalID, docs)
	return documents.Document{}
}

func hasBlockingObsidianIssue(issues []imports.Issue) bool {
	for _, issue := range issues {
		if issue.Blocking {
			return true
		}
	}
	return false
}

func hasObsidianIssue(issues []imports.Issue, code string, blocking bool) bool {
	for _, issue := range issues {
		if issue.Code == code && issue.Blocking == blocking {
			return true
		}
	}
	return false
}
