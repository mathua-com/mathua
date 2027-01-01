package ecosystem

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"sync/atomic"
	"testing"

	"github.com/chuma-beep/mathua/internal/ai"
)

func TestMartLLMManifestPinsOfficialHost(t *testing.T) {
	m, ok := Lookup("martllm")
	if !ok {
		t.Fatal("martllm provider is not registered")
	}
	if m.Category != "aggregator" || m.WireFormat != "openai" || !m.RequiresAPIKey {
		t.Fatalf("unexpected martllm manifest: %+v", m)
	}
	if m.SupportsCustomBaseURL {
		t.Fatal("martllm must not accept a custom base URL: the key may only go to api.martllm.com")
	}
	if len(m.ExtraHeaders) != 0 {
		t.Fatalf("martllm must not send extra headers, got %v", m.ExtraHeaders)
	}
	if len(m.Regions) != 1 {
		t.Fatalf("expected exactly one martllm endpoint, got %d", len(m.Regions))
	}
	u, err := url.Parse(m.Regions[0].BaseURL)
	if err != nil || u.Scheme != "https" || u.Host != "api.martllm.com" || u.Path != "/v1" {
		t.Fatalf("martllm base URL must be https://api.martllm.com/v1, got %q", m.Regions[0].BaseURL)
	}
	if m.DiscoveryModelType != "chat" {
		t.Fatalf("martllm discovery must keep only chat models, got %q", m.DiscoveryModelType)
	}
	if m.DefaultModel != "deepseek/deepseek-chat" {
		t.Fatalf("martllm default model must be deepseek/deepseek-chat, got %q", m.DefaultModel)
	}
	foundDefault := false
	for _, cm := range m.CuratedModels {
		if cm.ModelID == m.DefaultModel {
			foundDefault = true
			if cm.ContextWindow != 163840 || !cm.SupportsTools || !cm.SupportsStreaming {
				t.Fatalf("martllm default model metadata is incomplete: %+v", cm)
			}
		}
	}
	if !foundDefault {
		t.Fatalf("martllm default model %q missing from curated catalogue", m.DefaultModel)
	}
	all := AllManifests()
	if len(all) == 0 || all[0].ID != "openrouter" {
		t.Fatalf("openrouter must stay the first registry entry, got %q", all[0].ID)
	}
}

func TestMartLLMDiscoveryKeepsOnlyChatModelsAndReadsMaxOutputTokens(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/models" {
			http.NotFound(w, r)
			return
		}
		if got := r.Header.Get("Authorization"); got != "" {
			t.Errorf("martllm discovery should work without a key, got Authorization %q", got)
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"data": []map[string]any{
				// Same id under another type first: must not hide the chat entry.
				{"id": "deepseek/deepseek-chat", "type": "image", "display_name": "Wrong type"},
				{
					"id":                   "deepseek/deepseek-chat",
					"type":                 "chat",
					"display_name":         "DeepSeek V3",
					"context_length":       163840,
					"max_output_tokens":    16000,
					"supports_tools":       true,
					"supports_reasoning":   false,
					"supports_vision":      false,
					"supported_parameters": []string{"tools", "structured_outputs"},
				},
				{"id": "flux/schnell", "type": "image"},
			},
		})
	}))
	defer ts.Close()

	m, _ := Lookup("martllm")
	res := DiscoverModels(context.Background(), m, ts.URL, "", ts.Client())
	if res.Source != "live_discovery" {
		t.Fatalf("unexpected martllm discovery: %+v", res)
	}
	if len(res.Models) != 1 {
		t.Fatalf("expected only chat models, got %+v", res.Models)
	}
	got := res.Models[0]
	if got.ModelID != "deepseek/deepseek-chat" || got.DisplayName != "DeepSeek V3" {
		t.Fatalf("unexpected martllm model identity: %+v", got)
	}
	if got.ContextWindow != 163840 || got.MaxOutputTokens != 16000 {
		t.Fatalf("unexpected martllm token metadata: %+v", got)
	}
	if got.UnderlyingProvider != "deepseek" || !got.SupportsTools || !got.SupportsStructuredOutput {
		t.Fatalf("unexpected martllm model metadata: %+v", got)
	}

	conn := TestConnection(context.Background(), m, ts.URL, "", "", ts.Client())
	if conn.OK || !strings.Contains(conn.Error, "API key is required") {
		t.Fatalf("martllm connection without a key must fail, got %+v", conn)
	}
}

func TestMartLLMKeyNotForwardedOnCrossHostRedirect(t *testing.T) {
	var leaked atomic.Value
	leaked.Store("")
	foreign := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		leaked.Store(r.Header.Get("Authorization"))
		_ = json.NewEncoder(w).Encode(map[string]any{"data": []map[string]any{}})
	}))
	defer foreign.Close()
	// Different hostname (localhost vs 127.0.0.1) so the client treats it as a foreign host.
	foreignURL := strings.Replace(foreign.URL, "127.0.0.1", "localhost", 1)

	origin := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Redirect(w, r, foreignURL+r.URL.Path, http.StatusFound)
	}))
	defer origin.Close()

	m, _ := Lookup("martllm")
	_ = DiscoverModels(context.Background(), m, origin.URL, "martllm-secret-key", origin.Client())
	if got := leaked.Load().(string); got != "" {
		t.Fatalf("API key leaked to foreign host on redirect: %q", got)
	}

	prov, err := BuildProvider(m, origin.URL, "martllm-secret-key", "", origin.Client())
	if err != nil {
		t.Fatalf("BuildProvider martllm: %v", err)
	}
	_, _ = prov.Chat(context.Background(), ai.Request{Messages: []ai.Message{{Role: ai.RoleUser, Content: "Hi"}}})
	if got := leaked.Load().(string); got != "" {
		t.Fatalf("API key leaked to foreign host on chat redirect: %q", got)
	}
}
