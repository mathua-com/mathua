package integrations

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/integrations/oauth"
)

const notionTestPageID = "11111111-1111-1111-1111-111111111111"

func notionTestProvider(t *testing.T, handler http.Handler) *NotionProvider {
	t.Helper()
	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)
	provider, err := newNotionProvider(NotionConfig{
		ClientID:     "client-id",
		ClientSecret: "client-secret",
		RedirectURL:  "https://mathua.example/callback",
	}, server.URL)
	if err != nil {
		t.Fatalf("newNotionProvider: %v", err)
	}
	return provider
}

func notionTestRichText(text string, bold bool, href string) map[string]any {
	annotations := map[string]any{}
	if bold {
		annotations["bold"] = true
	}
	part := map[string]any{
		"type":        "text",
		"plain_text":  text,
		"annotations": annotations,
	}
	if href != "" {
		part["href"] = href
	}
	return part
}

func notionTestBlock(id, blockType string, hasChildren bool, payload map[string]any) map[string]any {
	return map[string]any{
		"object":       "block",
		"id":           id,
		"type":         blockType,
		"has_children": hasChildren,
		blockType:      payload,
	}
}

func writeNotionTestJSON(t *testing.T, w http.ResponseWriter, value any) {
	t.Helper()
	w.Header().Set("Content-Type", "application/json")
	if err := json.NewEncoder(w).Encode(value); err != nil {
		t.Errorf("encode response: %v", err)
	}
}

func checkNotionTestHeaders(t *testing.T, r *http.Request, token string) {
	t.Helper()
	if got := r.Header.Get("Authorization"); got != "Bearer "+token {
		t.Errorf("Authorization = %q", got)
	}
	if got := r.Header.Get("Notion-Version"); got != notionAPIVersion {
		t.Errorf("Notion-Version = %q", got)
	}
}

func TestNotionProviderOAuthConfigAndAccount(t *testing.T) {
	provider := notionTestProvider(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet || r.URL.Path != "/v1/users/me" {
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
			http.NotFound(w, r)
			return
		}
		checkNotionTestHeaders(t, r, "access-token")
		writeNotionTestJSON(t, w, map[string]any{
			"object": "user",
			"id":     "bot-123",
			"name":   "Mathua bot",
			"bot":    map[string]any{"workspace_name": "Ada's workspace"},
		})
	}))

	if provider.Name() != "notion" || provider.Label() != "Notion" {
		t.Fatalf("provider name/label = %q/%q", provider.Name(), provider.Label())
	}
	cfg := provider.OAuthConfig()
	if cfg.Provider != "notion" || cfg.ClientAuth != oauth.ClientAuthBasic {
		t.Fatalf("oauth config = %+v", cfg)
	}
	if cfg.AuthURL != notionOAuthAuthorize || cfg.TokenURL != notionOAuthToken || cfg.RedirectURL != "https://mathua.example/callback" {
		t.Fatalf("oauth urls = %+v", cfg)
	}
	if len(cfg.Scopes) != 0 || cfg.ExtraAuthParams["owner"] != "user" || cfg.UsePKCE {
		t.Fatalf("oauth extras = %+v", cfg)
	}

	account, err := provider.FetchAccount(context.Background(), oauth.Token{AccessToken: "access-token"})
	if err != nil {
		t.Fatalf("FetchAccount: %v", err)
	}
	if account.ID != "bot-123" || account.Name != "Ada's workspace" {
		t.Fatalf("account = %+v", account)
	}
}

func TestNotionSearchPages(t *testing.T) {
	provider := notionTestProvider(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost || r.URL.Path != "/v1/search" {
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
			http.NotFound(w, r)
			return
		}
		checkNotionTestHeaders(t, r, "access-token")
		var body struct {
			Filter struct {
				Property string `json:"property"`
				Value    string `json:"value"`
			} `json:"filter"`
			Query       string `json:"query"`
			PageSize    int    `json:"page_size"`
			StartCursor string `json:"start_cursor"`
		}
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Errorf("decode search body: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		if body.Filter.Property != "object" || body.Filter.Value != "page" || body.Query != "limits" || body.PageSize != 25 || body.StartCursor != "cursor-1" {
			t.Errorf("search body = %+v", body)
		}
		writeNotionTestJSON(t, w, map[string]any{
			"object":      "list",
			"has_more":    true,
			"next_cursor": "cursor-2",
			"results": []any{
				map[string]any{
					"object": "page",
					"id":     notionTestPageID,
					"url":    "https://www.notion.so/limits-" + notionTestPageID,
					"properties": map[string]any{
						"Name": map[string]any{
							"type":  "title",
							"title": []any{notionTestRichText("Limits", false, "")},
						},
					},
				},
				map[string]any{
					"object": "database",
					"id":     "22222222-2222-2222-2222-222222222222",
				},
			},
		})
	}))

	got, err := provider.Notes().SearchPages(context.Background(), "access-token", "limits", "cursor-1")
	if err != nil {
		t.Fatalf("SearchPages: %v", err)
	}
	if len(got.Pages) != 1 || !got.HasMore || got.NextCursor != "cursor-2" {
		t.Fatalf("page list = %+v", got)
	}
	page := got.Pages[0]
	if page.ID != notionTestPageID || page.Title != "Limits" || page.URL == "" {
		t.Fatalf("page = %+v", page)
	}
}

func TestNotionExportPageConvertsBlocks(t *testing.T) {
	const (
		tableID = "77777777-7777-7777-7777-777777777777"
		rowOne  = "88888888-8888-8888-8888-888888888881"
		rowTwo  = "88888888-8888-8888-8888-888888888882"
	)

	provider := notionTestProvider(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			t.Errorf("unexpected method %s", r.Method)
			http.NotFound(w, r)
			return
		}
		checkNotionTestHeaders(t, r, "access-token")
		switch r.URL.Path {
		case "/v1/pages/" + notionTestPageID:
			writeNotionTestJSON(t, w, map[string]any{
				"object":           "page",
				"id":               notionTestPageID,
				"url":              "https://www.notion.so/test-page-" + notionTestPageID,
				"last_edited_time": "2026-12-30T12:00:00.000Z",
				"properties": map[string]any{
					"Name": map[string]any{
						"type":  "title",
						"title": []any{notionTestRichText("Test page", false, "")},
					},
				},
			})
		case "/v1/blocks/" + notionTestPageID + "/children":
			writeNotionTestJSON(t, w, map[string]any{
				"has_more": false,
				"results": []any{
					notionTestBlock("10000000-0000-0000-0000-000000000001", "heading_1", false, map[string]any{
						"rich_text": []any{notionTestRichText("Welcome", false, "")},
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000002", "paragraph", false, map[string]any{
						"rich_text": []any{
							notionTestRichText("Bold", true, ""),
							notionTestRichText(" and ", false, ""),
							notionTestRichText("link", false, "https://example.com"),
						},
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000003", "bulleted_list_item", false, map[string]any{
						"rich_text": []any{notionTestRichText("First", false, "")},
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000004", "code", false, map[string]any{
						"rich_text": []any{notionTestRichText("x := 1", false, "")},
						"language":  "go",
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000005", "quote", false, map[string]any{
						"rich_text": []any{notionTestRichText("Remember", false, "")},
					}),
					notionTestBlock(tableID, "table", true, map[string]any{
						"table_width":       2,
						"has_column_header": true,
						"has_row_header":    false,
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000006", "image", false, map[string]any{
						"type":     "external",
						"external": map[string]any{"url": "https://example.com/diagram.png"},
						"caption":  []any{notionTestRichText("Diagram", false, "")},
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000007", "child_page", false, map[string]any{
						"title": "Child",
					}),
					notionTestBlock("10000000-0000-0000-0000-000000000008", "table_of_contents", false, map[string]any{}),
					notionTestBlock("10000000-0000-0000-0000-000000000009", "paragraph", false, map[string]any{
						"rich_text": []any{notionTestRichText("unsafe", false, "javascript:alert(1)")},
					}),
				},
			})
		case "/v1/blocks/" + tableID + "/children":
			writeNotionTestJSON(t, w, map[string]any{
				"has_more": false,
				"results": []any{
					notionTestBlock(rowOne, "table_row", false, map[string]any{
						"cells": []any{
							[]any{notionTestRichText("A", false, "")},
							[]any{notionTestRichText("B", false, "")},
						},
					}),
					notionTestBlock(rowTwo, "table_row", false, map[string]any{
						"cells": []any{
							[]any{notionTestRichText("1", false, "")},
							[]any{notionTestRichText("2", false, "")},
						},
					}),
				},
			})
		default:
			t.Errorf("unexpected path %s", r.URL.Path)
			http.NotFound(w, r)
		}
	}))

	doc, err := provider.Notes().ExportPage(context.Background(), "access-token", notionTestPageID)
	if err != nil {
		t.Fatalf("ExportPage: %v", err)
	}
	if doc.PageID != notionTestPageID || doc.Title != "Test page" || doc.URL == "" {
		t.Fatalf("document = %+v", doc)
	}
	for _, want := range []string{
		"# Test page",
		"# Welcome",
		"**Bold** and [link](https://example.com)",
		"- First",
		"```go\nx := 1\n```",
		"> Remember",
		"| A",
		"| B",
		"| 1",
		"| 2",
		"---",
		"[Diagram](https://example.com/diagram.png)",
		"**Child page:** Child",
		"> [Unsupported Notion block: table_of_contents]",
		"unsafe",
	} {
		if !strings.Contains(doc.Markdown, want) {
			t.Errorf("Markdown missing %q:\n%s", want, doc.Markdown)
		}
	}
	if strings.Contains(doc.Markdown, "javascript:") {
		t.Fatalf("Markdown kept unsafe link: %s", doc.Markdown)
	}
	for _, want := range []string{
		"Media was linked but not downloaded.",
		"A child page was named but not imported. Select it separately to import it.",
		"Unsupported Notion block: table_of_contents",
	} {
		found := false
		for _, warning := range doc.Warnings {
			if warning == want {
				found = true
				break
			}
		}
		if !found {
			t.Errorf("Warnings missing %q: %v", want, doc.Warnings)
		}
	}
}

func TestNotionExportPageRejectsInvalidID(t *testing.T) {
	provider := notionTestProvider(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		t.Errorf("unexpected request %s", r.URL.Path)
		http.NotFound(w, r)
	}))
	if _, err := provider.Notes().ExportPage(context.Background(), "access-token", "bad/id"); !errors.Is(err, ErrNoteInvalid) {
		t.Fatalf("ExportPage error = %v, want ErrNoteInvalid", err)
	}
}

func TestNotionSearchPagesRetriesRateLimit(t *testing.T) {
	attempts := 0
	provider := notionTestProvider(t, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		attempts++
		checkNotionTestHeaders(t, r, "access-token")
		if attempts == 1 {
			w.Header().Set("Retry-After", "0")
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"message":"rate limited"}`))
			return
		}
		var body map[string]any
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Errorf("decode retried search body: %v", err)
			http.Error(w, "bad request", http.StatusBadRequest)
			return
		}
		if body["query"] != "limits" {
			t.Errorf("retried search body = %+v", body)
		}
		writeNotionTestJSON(t, w, map[string]any{
			"has_more": false,
			"results":  []any{},
		})
	}))
	if _, err := provider.Notes().SearchPages(context.Background(), "access-token", "limits", ""); err != nil {
		t.Fatalf("SearchPages: %v", err)
	}
	if attempts != 2 {
		t.Fatalf("attempts = %d, want 2", attempts)
	}
}
