package ecosystem

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/ai"
)

func TestAIAPINetworkManifestPinsHost(t *testing.T) {
	m, ok := Lookup("aiapi_network")
	if !ok {
		t.Fatal("aiapi_network provider is not registered")
	}
	if m.Category != "aggregator" || m.WireFormat != "openai" || !m.RequiresAPIKey {
		t.Fatalf("unexpected aiapi_network manifest: %+v", m)
	}
	if m.SupportsCustomBaseURL {
		t.Fatal("aiapi_network must not accept a custom base URL: the key may only go to api.aiapi.network")
	}
	if len(m.ExtraHeaders) != 0 {
		t.Fatalf("aiapi_network must not send extra headers, got %v", m.ExtraHeaders)
	}
	if len(m.Regions) != 1 {
		t.Fatalf("expected exactly one aiapi_network endpoint, got %d", len(m.Regions))
	}
	u, err := url.Parse(m.Regions[0].BaseURL)
	if err != nil || u.Scheme != "https" || u.Host != "api.aiapi.network" || u.Path != "/v1" {
		t.Fatalf("aiapi_network base URL must be https://api.aiapi.network/v1, got %q", m.Regions[0].BaseURL)
	}
	if m.DiscoveryModelType != "text" {
		t.Fatalf("aiapi_network discovery must keep only text models, got %q", m.DiscoveryModelType)
	}
	if m.DefaultModel != "gpt-6.1-terra" {
		t.Fatalf("aiapi_network default model must be gpt-6.1-terra, got %q", m.DefaultModel)
	}
	foundDefault := false
	for _, cm := range m.CuratedModels {
		if cm.ModelID == m.DefaultModel {
			foundDefault = true
			if cm.ContextWindow != 1050000 || !cm.SupportsTools || !cm.SupportsStreaming {
				t.Fatalf("aiapi_network default model metadata is incomplete: %+v", cm)
			}
		}
	}
	if !foundDefault {
		t.Fatalf("aiapi_network default model %q missing from curated catalogue", m.DefaultModel)
	}
}

func TestAIAPINetworkDiscoveryKeepsOnlyTextModels(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/models" || r.Header.Get("Authorization") != "Bearer aiapi-test-key" {
			http.Error(w, "unexpected request", http.StatusUnauthorized)
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"data": []map[string]any{
				{"id": "gpt-6.1-terra", "type": "text", "name": "GPT-6.1 Terra", "context_length": 1050000, "max_output_tokens": 128000},
				{"id": "text-no-limits", "type": "text", "name": "No limits", "context_length": nil, "max_output_tokens": nil},
				{"id": "some-image-model", "type": "image", "name": "Image"},
			},
		})
	}))
	defer ts.Close()

	m, _ := Lookup("aiapi_network")
	res := DiscoverModels(context.Background(), m, ts.URL, "aiapi-test-key", ts.Client())
	if res.Source != "live_discovery" || len(res.Models) != 2 {
		t.Fatalf("expected two discovered text models, got %+v", res)
	}
	got := res.Models[0]
	if got.ModelID != "gpt-6.1-terra" || got.DisplayName != "GPT-6.1 Terra" || got.ContextWindow != 1050000 || got.MaxOutputTokens != 128000 {
		t.Fatalf("unexpected aiapi_network model metadata: %+v", got)
	}
	if got.UnderlyingProvider != "" {
		t.Fatalf("model ids have no vendor prefix, got underlying provider %q", got.UnderlyingProvider)
	}

	fallback := DiscoverModels(context.Background(), m, ts.URL, "", ts.Client())
	if fallback.Source != "curated_fallback" || len(fallback.Models) != len(m.CuratedModels) {
		t.Fatalf("discovery without a key must show the curated catalogue, got %+v", fallback)
	}
	conn := TestConnection(context.Background(), m, ts.URL, "", "", ts.Client())
	if conn.OK || !strings.Contains(conn.Error, "API key is required") {
		t.Fatalf("aiapi_network connection without a key must fail, got %+v", conn)
	}
}

func TestAIAPINetworkChatSendsDefaultModelAndKey(t *testing.T) {
	var path, auth, model string
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		path, auth = r.URL.Path, r.Header.Get("Authorization")
		var body struct {
			Model string `json:"model"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		model = body.Model
		_, _ = w.Write([]byte(`{"model":"gpt-6.1-terra","choices":[{"message":{"role":"assistant","content":"OK"},"finish_reason":"stop"}]}`))
	}))
	defer ts.Close()

	m, _ := Lookup("aiapi_network")
	prov, err := BuildProvider(m, ts.URL, "aiapi-test-key", "", ts.Client())
	if err != nil {
		t.Fatalf("BuildProvider aiapi_network: %v", err)
	}
	res, err := prov.Chat(context.Background(), ai.Request{Messages: []ai.Message{{Role: ai.RoleUser, Content: "Hi"}}})
	if err != nil || res.Text != "OK" {
		t.Fatalf("unexpected chat result %+v, err %v", res, err)
	}
	if path != "/chat/completions" || auth != "Bearer aiapi-test-key" || model != "gpt-6.1-terra" {
		t.Fatalf("unexpected chat request: path=%q auth=%q model=%q", path, auth, model)
	}
}
