package server

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/credentials"
	"github.com/chuma-beep/mathua/internal/imports"
	"github.com/chuma-beep/mathua/internal/integrations"
	"github.com/chuma-beep/mathua/internal/integrations/oauth"
	"github.com/chuma-beep/mathua/internal/storage"
)

type fakeNotionNotesAPI struct {
	pages           []integrations.NotePage
	docs            map[string]integrations.NoteDocument
	searchQuery     string
	searchToken     string
	exportToken     string
	searchErr       error
	exportErrors    map[string]error
	publishRequests []integrations.PublishNoteRequest
	publishErr      error
	publishPageID   string
	publishURL      string
}

func (f *fakeNotionNotesAPI) SearchPages(_ context.Context, token, query, _ string) (integrations.NotePageList, error) {
	f.searchToken = token
	f.searchQuery = query
	if f.searchErr != nil {
		return integrations.NotePageList{}, f.searchErr
	}
	return integrations.NotePageList{Pages: f.pages}, nil
}

func (f *fakeNotionNotesAPI) ExportPage(_ context.Context, token, pageID string) (integrations.NoteDocument, error) {
	f.exportToken = token
	if err := f.exportErrors[pageID]; err != nil {
		return integrations.NoteDocument{}, err
	}
	doc, ok := f.docs[pageID]
	if !ok {
		return integrations.NoteDocument{}, integrations.ErrNoteNotFound
	}
	return doc, nil
}

type fakeNotionProvider struct {
	notes *fakeNotionNotesAPI
}

func (p *fakeNotionProvider) Name() string  { return "notion" }
func (p *fakeNotionProvider) Label() string { return "Notion" }

func (p *fakeNotionProvider) OAuthConfig() oauth.Config {
	return oauth.Config{
		Provider:     "notion",
		ClientID:     "client",
		ClientSecret: "secret",
		AuthURL:      "https://notion.example/auth",
		TokenURL:     "https://notion.example/token",
		RedirectURL:  "https://mathua.example/api/integrations/notion/callback",
		ClientAuth:   oauth.ClientAuthPost,
	}
}

func (p *fakeNotionProvider) FetchAccount(context.Context, oauth.Token) (integrations.Account, error) {
	return integrations.Account{ID: "notion-account", Name: "Notion test"}, nil
}

func (f *fakeNotionNotesAPI) PublishNote(_ context.Context, _ string, request integrations.PublishNoteRequest) (integrations.PublishNoteResult, error) {
	f.publishRequests = append(f.publishRequests, request)
	if f.publishErr != nil {
		return integrations.PublishNoteResult{}, f.publishErr
	}
	pageID := f.publishPageID
	if pageID == "" {
		pageID = "notion-page-1"
	}
	url := f.publishURL
	if url == "" {
		url = "https://www.notion.so/" + pageID
	}
	return integrations.PublishNoteResult{PageID: pageID, URL: url}, nil
}

func (p *fakeNotionProvider) Notes() integrations.NotesAPI { return p.notes }

type notionPreviewEnvelope struct {
	Preview struct {
		ID           string               `json:"id"`
		Kind         string               `json:"kind"`
		Status       string               `json:"status"`
		Issues       []imports.Issue      `json:"issues"`
		BundleSHA256 string               `json:"bundle_sha256"`
		Notes        []notionImportNote   `json:"notes"`
		Counts       obsidianImportCounts `json:"counts"`
	} `json:"preview"`
}

type notionCommitEnvelope struct {
	ReceiptID      string                       `json:"receipt_id"`
	PreviewID      string                       `json:"preview_id"`
	IdempotencyKey string                       `json:"idempotency_key"`
	BundleSHA256   string                       `json:"bundle_sha256"`
	Documents      []notionImportResultDocument `json:"documents"`
	Counts         obsidianImportCounts         `json:"counts"`
}

func newNotionRouteTestServer(t *testing.T, fake *fakeNotionNotesAPI) (*http.ServeMux, storage.Repository, string, string, *Server) {
	t.Helper()
	mux, repo, _, server := newIntegrationTestServer(t)
	sqlite, ok := repo.(*storage.SQLiteStore)
	if !ok {
		t.Fatalf("store type = %T, want *storage.SQLiteStore", repo)
	}
	token, studentID := integrationGuest(t, mux, repo)
	ring, err := credentials.NewStaticKeyring(1, map[int][]byte{1: []byte("0123456789abcdef0123456789abcdef")})
	if err != nil {
		t.Fatal(err)
	}
	vault, err := credentials.NewVault(ring, sqlite.Credentials())
	if err != nil {
		t.Fatal(err)
	}
	manager, err := integrations.NewManager([]integrations.Provider{&fakeNotionProvider{notes: fake}}, sqlite.OAuthStates(), vault)
	if err != nil {
		t.Fatal(err)
	}
	server.integrations = manager
	server.integrationsEnabled = true
	if err := vault.Put(
		context.Background(),
		credentials.Binding{StudentID: studentID, Provider: "notion", ExternalAccountID: "notion-account"},
		credentials.Tokens{AccessToken: "notion-access"},
		nil,
		time.Time{},
	); err != nil {
		t.Fatal(err)
	}
	return mux, repo, token, studentID, server
}

func postNotionJSON(t *testing.T, mux *http.ServeMux, path, token, idempotencyKey, body string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)
	if idempotencyKey != "" {
		req.Header.Set("Idempotency-Key", idempotencyKey)
	}
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func TestIntegrationNotesListsSharedPages(t *testing.T) {
	fake := &fakeNotionNotesAPI{pages: []integrations.NotePage{{ID: "page-1", Title: "Limits"}}}
	mux, _, token, _, _ := newNotionRouteTestServer(t, fake)

	req := httptest.NewRequest(http.MethodGet, "/api/integrations/notion/notes?q=limits", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("notes status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if fake.searchQuery != "limits" || fake.searchToken != "notion-access" {
		t.Fatalf("search query/token = %q %q", fake.searchQuery, fake.searchToken)
	}
	var list integrations.NotePageList
	if err := json.Unmarshal(rec.Body.Bytes(), &list); err != nil {
		t.Fatalf("decode notes: %v", err)
	}
	if len(list.Pages) != 1 || list.Pages[0].Title != "Limits" {
		t.Fatalf("pages = %+v", list.Pages)
	}
}

func TestNotionImportPreviewAndCommit(t *testing.T) {
	pageID := "11111111-1111-1111-1111-111111111111"
	fake := &fakeNotionNotesAPI{
		docs: map[string]integrations.NoteDocument{
			pageID: {
				PageID:   pageID,
				Title:    "Limits",
				URL:      "https://www.notion.so/limits",
				Markdown: "# Limits\n\nA limit describes approach.\n",
			},
		},
	}
	mux, repo, token, studentID, server := newNotionRouteTestServer(t, fake)

	previewBody := `{"provider":"notion","page_ids":["` + pageID + `"]}`
	rec := postNotionJSON(t, mux, "/api/documents/import/preview", token, "notion-preview-1", previewBody)
	if rec.Code != http.StatusCreated {
		t.Fatalf("preview status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var preview notionPreviewEnvelope
	if err := json.Unmarshal(rec.Body.Bytes(), &preview); err != nil {
		t.Fatalf("decode preview: %v", err)
	}
	if preview.Preview.ID == "" || preview.Preview.Kind != imports.KindNotionImport || preview.Preview.Status != imports.StatusReady {
		t.Fatalf("preview = %+v", preview.Preview)
	}
	if len(preview.Preview.Notes) != 1 || preview.Preview.Notes[0].Title != "Limits" || preview.Preview.Counts.New != 1 {
		t.Fatalf("preview notes = %+v counts = %+v", preview.Preview.Notes, preview.Preview.Counts)
	}
	if preview.Preview.BundleSHA256 == "" {
		t.Fatal("preview bundle checksum is empty")
	}

	docs, err := server.documents.List(context.Background(), studentID, 100)
	if err != nil {
		t.Fatal(err)
	}
	if len(docs) != 0 {
		t.Fatalf("preview created %d documents", len(docs))
	}

	otherToken, _ := integrationGuest(t, mux, repo)
	commitBody := `{"preview_id":"` + preview.Preview.ID + `","idempotency_key":"notion-commit-1"}`
	foreign := postNotionJSON(t, mux, "/api/documents/import/commit", otherToken, "", commitBody)
	if foreign.Code != http.StatusNotFound {
		t.Fatalf("foreign commit status = %d, body = %s", foreign.Code, foreign.Body.String())
	}

	rec = postNotionJSON(t, mux, "/api/documents/import/commit", token, "", commitBody)
	if rec.Code != http.StatusCreated {
		t.Fatalf("commit status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var commit notionCommitEnvelope
	if err := json.Unmarshal(rec.Body.Bytes(), &commit); err != nil {
		t.Fatalf("decode commit: %v", err)
	}
	if commit.ReceiptID == "" || commit.PreviewID != preview.Preview.ID || len(commit.Documents) != 1 {
		t.Fatalf("commit = %+v", commit)
	}
	if commit.Documents[0].PageID != pageID || commit.Documents[0].Title != "Limits" {
		t.Fatalf("commit documents = %+v", commit.Documents)
	}

	retry := postNotionJSON(t, mux, "/api/documents/import/commit", token, "", commitBody)
	if retry.Code != http.StatusOK {
		t.Fatalf("commit retry status = %d, body = %s", retry.Code, retry.Body.String())
	}
	var retryCommit notionCommitEnvelope
	if err := json.Unmarshal(retry.Body.Bytes(), &retryCommit); err != nil {
		t.Fatalf("decode commit retry: %v", err)
	}
	if retryCommit.ReceiptID != commit.ReceiptID {
		t.Fatalf("retry receipt = %q, want %q", retryCommit.ReceiptID, commit.ReceiptID)
	}

	docs, err = server.documents.List(context.Background(), studentID, 100)
	if err != nil {
		t.Fatal(err)
	}
	if len(docs) != 1 || docs[0].Provider != "notion" || docs[0].ExternalID != pageID || docs[0].ContentType != "text/markdown" {
		t.Fatalf("documents after commit = %+v", docs)
	}

	fake.docs[pageID] = integrations.NoteDocument{
		PageID:   pageID,
		Title:    "Limits",
		URL:      "https://www.notion.so/limits",
		Markdown: "# Limits\n\nA limit describes approach more precisely.\n",
	}
	rec = postNotionJSON(t, mux, "/api/documents/import/preview", token, "notion-preview-2", previewBody)
	if rec.Code != http.StatusCreated {
		t.Fatalf("revision preview status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var second notionPreviewEnvelope
	if err := json.Unmarshal(rec.Body.Bytes(), &second); err != nil {
		t.Fatalf("decode revision preview: %v", err)
	}
	if len(second.Preview.Notes) != 1 || second.Preview.Notes[0].Change != "revision" || second.Preview.Counts.Revision != 1 {
		t.Fatalf("revision preview notes = %+v counts = %+v", second.Preview.Notes, second.Preview.Counts)
	}
	rec = postNotionJSON(t, mux, "/api/documents/import/commit", token, "", `{"preview_id":"`+second.Preview.ID+`","idempotency_key":"notion-commit-2"}`)
	if rec.Code != http.StatusCreated {
		t.Fatalf("revision commit status = %d, body = %s", rec.Code, rec.Body.String())
	}
	docs, err = server.documents.List(context.Background(), studentID, 100)
	if err != nil {
		t.Fatal(err)
	}
	if len(docs) != 1 || docs[0].Revision != 2 {
		t.Fatalf("documents after revision = %+v", docs)
	}
}
