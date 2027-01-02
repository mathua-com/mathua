package integrations

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

func newPublishTestServer(t *testing.T, handler http.HandlerFunc) *NotionProvider {
	t.Helper()
	server := httptest.NewServer(handler)
	t.Cleanup(server.Close)
	provider, err := newNotionProvider(NotionConfig{
		ClientID:     "client",
		ClientSecret: "secret",
		RedirectURL:  "https://mathua.example/api/integrations/notion/callback",
	}, server.URL)
	if err != nil {
		t.Fatal(err)
	}
	return provider
}

func TestNotionPublishCreatesPageWithMarker(t *testing.T) {
	const (
		parentID = "22222222-2222-2222-2222-222222222222"
		pageID   = "33333333-3333-3333-3333-333333333333"
	)
	var createdBody map[string]any
	provider := newPublishTestServer(t, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/blocks/"+parentID+"/children" && r.URL.Path != "/v1/pages" {
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
			http.NotFound(w, r)
			return
		}
		if r.Header.Get("Notion-Version") != notionAPIVersion {
			t.Errorf("version header = %q", r.Header.Get("Notion-Version"))
		}
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/v1/blocks/"+parentID+"/children":
			_, _ = io.WriteString(w, `{"results":[],"has_more":false}`)
		case r.Method == http.MethodPost && r.URL.Path == "/v1/pages":
			if err := json.NewDecoder(r.Body).Decode(&createdBody); err != nil {
				t.Errorf("decode create: %v", err)
			}
			_, _ = io.WriteString(w, `{"object":"page","id":"`+pageID+`","url":"https://www.notion.so/mathua"}`)
		default:
			http.NotFound(w, r)
		}
	})

	result, err := provider.Notes().PublishNote(context.Background(), "token", PublishNoteRequest{
		ParentPageID: parentID,
		Marker:       "mathua_id: study_report:latest",
		Title:        "Mathua study report",
		Blocks: []NoteBlock{
			{Kind: NoteBlockHeading2, Text: "Summary"},
			{Kind: NoteBlockBulletedListItem, Text: "Total XP: 42"},
		},
	})
	if err != nil {
		t.Fatalf("PublishNote: %v", err)
	}
	if result.PageID != pageID || result.URL != "https://www.notion.so/mathua" {
		t.Fatalf("result = %+v", result)
	}
	raw, _ := json.Marshal(createdBody)
	body := string(raw)
	for _, want := range []string{"mathua_id: study_report:latest", "Mathua study report", "Summary", "Total XP: 42", parentID} {
		if !strings.Contains(body, want) {
			t.Fatalf("create body missing %q: %s", want, body)
		}
	}
	children, _ := createdBody["children"].([]any)
	if len(children) != 3 {
		t.Fatalf("children = %d, want 3", len(children))
	}
}

func TestNotionPublishFindsMarkedPageAndReplacesBody(t *testing.T) {
	const (
		parentID = "22222222-2222-2222-2222-222222222222"
		pageID   = "33333333-3333-3333-3333-333333333333"
		marker   = "mathua_id: course:calc1"
	)
	var mu sync.Mutex
	deleted := []string{}
	appended := map[string]any{}
	updated := map[string]any{}
	provider := newPublishTestServer(t, func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/v1/blocks/"+parentID+"/children":
			_, _ = io.WriteString(w, `{"results":[{"id":"`+pageID+`","type":"child_page","has_children":false,"child_page":{"title":"Old title"}}],"has_more":false}`)
		case r.Method == http.MethodGet && r.URL.Path == "/v1/blocks/"+pageID+"/children":
			_, _ = io.WriteString(w, `{"results":[{"id":"marker-block","type":"paragraph","paragraph":{"rich_text":[{"type":"text","plain_text":"`+marker+`"}]}},{"id":"old-block","type":"paragraph","paragraph":{"rich_text":[{"type":"text","plain_text":"Old body"}]}}],"has_more":false}`)
		case r.Method == http.MethodDelete && r.URL.Path == "/v1/blocks/old-block":
			mu.Lock()
			deleted = append(deleted, "old-block")
			mu.Unlock()
			w.WriteHeader(http.StatusNoContent)
		case r.Method == http.MethodPatch && r.URL.Path == "/v1/blocks/"+pageID+"/children":
			if err := json.NewDecoder(r.Body).Decode(&appended); err != nil {
				t.Errorf("decode append: %v", err)
			}
			_, _ = io.WriteString(w, `{"results":[]}`)
		case r.Method == http.MethodPatch && r.URL.Path == "/v1/pages/"+pageID:
			if err := json.NewDecoder(r.Body).Decode(&updated); err != nil {
				t.Errorf("decode title update: %v", err)
			}
			_, _ = io.WriteString(w, `{"object":"page","id":"`+pageID+`","url":"https://www.notion.so/mathua-updated"}`)
		case r.Method == http.MethodGet && r.URL.Path == "/v1/pages/"+pageID:
			_, _ = io.WriteString(w, `{"object":"page","id":"`+pageID+`","url":"https://www.notion.so/mathua-updated"}`)
		default:
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
			http.NotFound(w, r)
		}
	})

	result, err := provider.Notes().PublishNote(context.Background(), "token", PublishNoteRequest{
		ParentPageID: parentID,
		Marker:       marker,
		Title:        "Mathua course progress",
		Blocks: []NoteBlock{
			{Kind: NoteBlockHeading2, Text: "Course progress"},
			{Kind: NoteBlockBulletedListItem, Text: "Status: in progress"},
		},
	})
	if err != nil {
		t.Fatalf("PublishNote: %v", err)
	}
	if result.PageID != pageID || result.URL != "https://www.notion.so/mathua-updated" {
		t.Fatalf("result = %+v", result)
	}
	mu.Lock()
	defer mu.Unlock()
	if len(deleted) != 1 || deleted[0] != "old-block" {
		t.Fatalf("deleted blocks = %v, want only old-block", deleted)
	}
	raw, _ := json.Marshal(appended)
	body := string(raw)
	if !strings.Contains(body, "Course progress") || !strings.Contains(body, "Status: in progress") {
		t.Fatalf("appended blocks = %s", body)
	}
	if strings.Contains(body, marker) {
		t.Fatalf("append recreated the marker block: %s", body)
	}
	titleRaw, _ := json.Marshal(updated)
	if !strings.Contains(string(titleRaw), "Mathua course progress") {
		t.Fatalf("title update = %s", string(titleRaw))
	}
}

func TestNotionPublishRefusesPageWithoutMarker(t *testing.T) {
	const (
		pageID = "33333333-3333-3333-3333-333333333333"
		marker = "mathua_id: study_report:latest"
	)
	provider := newPublishTestServer(t, func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		switch {
		case r.Method == http.MethodGet && r.URL.Path == "/v1/blocks/"+pageID+"/children":
			_, _ = io.WriteString(w, `{"results":[{"id":"body","type":"paragraph","paragraph":{"rich_text":[{"type":"text","plain_text":"Learner text"}]}}],"has_more":false}`)
		case r.Method == http.MethodDelete:
			t.Errorf("unexpected delete for a page without the marker")
			http.Error(w, "unexpected", http.StatusInternalServerError)
		default:
			t.Errorf("unexpected request %s %s", r.Method, r.URL.Path)
			http.NotFound(w, r)
		}
	})
	_, err := provider.Notes().PublishNote(context.Background(), "token", PublishNoteRequest{
		PageID: pageID,
		Marker: marker,
		Title:  "Mathua study report",
		Blocks: []NoteBlock{{Kind: NoteBlockParagraph, Text: "Body"}},
	})
	if !errors.Is(err, ErrNoteMarkerMissing) {
		t.Fatalf("error = %v, want ErrNoteMarkerMissing", err)
	}
}
