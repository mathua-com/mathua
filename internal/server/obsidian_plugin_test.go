package server

import (
	"bytes"
	"context"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/storage"
)

func createTestPAT(t *testing.T, mux *http.ServeMux, jwtToken, body string) (string, string) {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/tokens", strings.NewReader(body))
	req.Header.Set("Authorization", "Bearer "+jwtToken)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("POST /api/tokens = %d: %s", rec.Code, rec.Body.String())
	}
	var out struct {
		Token  string `json:"token"`
		Record struct {
			Scopes string `json:"scopes"`
		} `json:"record"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatalf("decode token response: %v", err)
	}
	return out.Token, out.Record.Scopes
}

func TestPersonalTokenScopesAndObsidianVaultExport(t *testing.T) {
	_, mux, store, jwtToken, sid := courseMapperServer(t)
	seedPremium(t, store, sid)

	exportToken, scopes := createTestPAT(t, mux, jwtToken, `{"name":"Obsidian export","scopes":["vault:export"]}`)
	if scopes != personalScopeVaultExport {
		t.Fatalf("export token scopes = %q", scopes)
	}
	readToken, readScopes := createTestPAT(t, mux, jwtToken, `{"name":"MCP read"}`)
	if readScopes != personalScopeReadStudy {
		t.Fatalf("default scopes = %q", readScopes)
	}
	importToken, importScopes := createTestPAT(t, mux, jwtToken, `{"name":"Obsidian import","scopes":["vault:import"]}`)
	if importScopes != personalScopeVaultImport {
		t.Fatalf("import token scopes = %q", importScopes)
	}
	bothToken, bothScopes := createTestPAT(t, mux, jwtToken, `{"name":"Obsidian both","scopes":["vault:import","vault:export"]}`)
	if bothScopes != personalScopeVaultExport+" "+personalScopeVaultImport {
		t.Fatalf("combined scopes = %q", bothScopes)
	}

	bad := httptest.NewRequest(http.MethodPost, "/api/tokens", strings.NewReader(`{"name":"Bad","scopes":["vault:delete"]}`))
	bad.Header.Set("Authorization", "Bearer "+jwtToken)
	bad.Header.Set("Content-Type", "application/json")
	badRec := httptest.NewRecorder()
	mux.ServeHTTP(badRec, bad)
	if badRec.Code != http.StatusBadRequest {
		t.Fatalf("unknown scope = %d: %s", badRec.Code, badRec.Body.String())
	}

	// Session JWTs and wrong-scope tokens are not accepted by plugin endpoints.
	req := httptest.NewRequest(http.MethodGet, "/api/vault/export?profile=obsidian&format=json", nil)
	req.Header.Set("Authorization", "Bearer "+jwtToken)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("JWT vault export = %d: %s", rec.Code, rec.Body.String())
	}
	for _, tok := range []string{readToken, importToken} {
		req := httptest.NewRequest(http.MethodGet, "/api/vault/export?profile=obsidian&format=json", nil)
		req.Header.Set("Authorization", "Bearer "+tok)
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		if rec.Code != http.StatusForbidden {
			t.Fatalf("wrong-scope export = %d: %s", rec.Code, rec.Body.String())
		}
	}

	req = httptest.NewRequest(http.MethodGet, "/api/vault/export?profile=obsidian&format=json", nil)
	req.Header.Set("Authorization", "Bearer "+exportToken)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("vault export = %d: %s", rec.Code, rec.Body.String())
	}
	var exported pluginVaultExport
	if err := json.Unmarshal(rec.Body.Bytes(), &exported); err != nil {
		t.Fatalf("decode vault export: %v", err)
	}
	if exported.Profile != "obsidian" || len(exported.Files) == 0 {
		t.Fatalf("vault export = %+v", exported)
	}
	foundReadme, foundReport := false, false
	for _, file := range exported.Files {
		if file.Path == "README.md" && strings.Contains(file.Content, "Mathua study vault") {
			foundReadme = true
		}
		if file.Path == "Progress/Study-report.md" {
			foundReport = true
		}
		if strings.Contains(file.Content, "SECRET_ANSWER") || strings.Contains(file.Content, "SECRET_LESSON") {
			t.Fatalf("export leaked private content in %s", file.Path)
		}
	}
	if !foundReadme || !foundReport {
		t.Fatalf("vault export missing expected files: %+v", exported.Files)
	}

	zipReq := httptest.NewRequest(http.MethodGet, "/api/vault/export?profile=obsidian&format=zip", nil)
	zipReq.Header.Set("Authorization", "Bearer "+exportToken)
	zipRec := httptest.NewRecorder()
	mux.ServeHTTP(zipRec, zipReq)
	if zipRec.Code != http.StatusOK || !strings.Contains(zipRec.Header().Get("Content-Disposition"), "mathua-obsidian-vault.zip") {
		t.Fatalf("zip vault export = %d headers=%v", zipRec.Code, zipRec.Header())
	}

	// A vault export token still cannot call MCP or import.
	mcpRec := mcpCall(t, mux, exportToken, map[string]any{"jsonrpc": "2.0", "id": 1, "method": "ping"})
	if mcpRec.Code != http.StatusForbidden {
		t.Fatalf("vault token on MCP = %d: %s", mcpRec.Code, mcpRec.Body.String())
	}
	importReq := httptest.NewRequest(http.MethodPost, "/api/vault/import/preview", strings.NewReader("{}"))
	importReq.Header.Set("Authorization", "Bearer "+importToken)
	importReq.Header.Set("Content-Type", "application/json")
	importRec := httptest.NewRecorder()
	mux.ServeHTTP(importRec, importReq)
	if importRec.Code != http.StatusNotFound {
		t.Fatalf("import without document library = %d: %s", importRec.Code, importRec.Body.String())
	}
	importReq = httptest.NewRequest(http.MethodPost, "/api/vault/import/preview", strings.NewReader("{}"))
	importReq.Header.Set("Authorization", "Bearer "+exportToken)
	importReq.Header.Set("Content-Type", "application/json")
	importRec = httptest.NewRecorder()
	mux.ServeHTTP(importRec, importReq)
	if importRec.Code != http.StatusForbidden {
		t.Fatalf("vault:export token on import = %d: %s", importRec.Code, importRec.Body.String())
	}
	_ = bothToken
}

func TestObsidianPluginImportPreviewAndCommit(t *testing.T) {
	mux, repo, _, srv := newIntegrationTestServer(t)
	_, studentID := integrationGuest(t, mux, repo)
	raw, prefix, hash, err := generatePersonalToken()
	if err != nil {
		t.Fatal(err)
	}
	expires := time.Now().UTC().Add(time.Hour)
	tokens := repo.(*storage.SQLiteStore).PersonalTokens()
	if err := tokens.CreatePersonalToken(storage.PersonalAccessToken{
		ID:          "tok_vault_import",
		StudentID:   studentID,
		Name:        "Obsidian import",
		TokenPrefix: prefix,
		TokenHash:   hash,
		Scopes:      personalScopeVaultImport,
		CreatedAt:   time.Now().UTC(),
		ExpiresAt:   &expires,
	}); err != nil {
		t.Fatal(err)
	}
	exportRaw, exportPrefix, exportHash, err := generatePersonalToken()
	if err != nil {
		t.Fatal(err)
	}
	if err := tokens.CreatePersonalToken(storage.PersonalAccessToken{
		ID:          "tok_vault_export_only",
		StudentID:   studentID,
		Name:        "Obsidian export",
		TokenPrefix: exportPrefix,
		TokenHash:   exportHash,
		Scopes:      personalScopeVaultExport,
		CreatedAt:   time.Now().UTC(),
		ExpiresAt:   &expires,
	}); err != nil {
		t.Fatal(err)
	}

	archive := obsidianVaultArchive(t, map[string]string{
		"notes/limits.md":    "# Limits\nA note from Obsidian.\n",
		".obsidian/app.json": "ignored\n",
	}, nil)
	upload := func(token string) *httptest.ResponseRecorder {
		var body bytes.Buffer
		mw := multipart.NewWriter(&body)
		part, err := mw.CreateFormFile("vault", "vault.zip")
		if err != nil {
			t.Fatal(err)
		}
		if _, err := part.Write(archive); err != nil {
			t.Fatal(err)
		}
		if err := mw.WriteField("profile", "obsidian"); err != nil {
			t.Fatal(err)
		}
		if err := mw.Close(); err != nil {
			t.Fatal(err)
		}
		req := httptest.NewRequest(http.MethodPost, "/api/vault/import/preview", &body)
		req.Header.Set("Content-Type", mw.FormDataContentType())
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("Idempotency-Key", "plugin-preview-1")
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		return rec
	}

	forbidden := upload(exportRaw)
	if forbidden.Code != http.StatusForbidden {
		t.Fatalf("vault:export token on import = %d: %s", forbidden.Code, forbidden.Body.String())
	}
	preview := upload(raw)
	if preview.Code != http.StatusCreated {
		t.Fatalf("plugin preview = %d: %s", preview.Code, preview.Body.String())
	}
	var envelope obsidianPrimeEnvelope
	if err := json.Unmarshal(preview.Body.Bytes(), &envelope); err != nil {
		t.Fatalf("decode preview: %v", err)
	}
	if envelope.Preview.Status != "ready" || len(envelope.Preview.Notes) != 1 {
		t.Fatalf("preview = %+v", envelope.Preview)
	}
	hasWarning := false
	for _, issue := range envelope.Preview.Issues {
		if issue.Code == "obsidian_config_ignored" {
			hasWarning = true
		}
	}
	if !hasWarning {
		t.Fatalf("obsidian warning missing: %+v", envelope.Preview.Issues)
	}
	commitBody, _ := json.Marshal(map[string]string{
		"preview_id":      envelope.Preview.ID,
		"idempotency_key": "plugin-commit-1",
	})
	commitReq := httptest.NewRequest(http.MethodPost, "/api/vault/import/commit", bytes.NewReader(commitBody))
	commitReq.Header.Set("Content-Type", "application/json")
	commitReq.Header.Set("Authorization", "Bearer "+raw)
	commitRec := httptest.NewRecorder()
	mux.ServeHTTP(commitRec, commitReq)
	if commitRec.Code != http.StatusCreated {
		t.Fatalf("plugin commit = %d: %s", commitRec.Code, commitRec.Body.String())
	}
	docs, err := srv.documents.List(context.Background(), studentID, 100)
	if err != nil {
		t.Fatal(err)
	}
	found := false
	for _, doc := range docs {
		if doc.Provider == obsidianProvider && doc.ExternalID == "notes/limits.md" {
			found = true
		}
	}
	if !found {
		t.Fatalf("obsidian document missing: %+v", docs)
	}
}
