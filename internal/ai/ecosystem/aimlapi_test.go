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

func TestAIMLAPIManifestPinsOfficialHost(t *testing.T) {
	m, ok := Lookup("aimlapi")
	if !ok {
		t.Fatal("aimlapi provider is not registered")
	}
	if m.Category != "aggregator" || m.WireFormat != "openai" || !m.RequiresAPIKey {
		t.Fatalf("unexpected aimlapi manifest: %+v", m)
	}
	if m.SupportsCustomBaseURL {
		t.Fatal("aimlapi must not accept a custom base URL: the key may only go to api.aimlapi.com")
	}
	if len(m.ExtraHeaders) != 0 {
		t.Fatalf("aimlapi must not send extra headers, got %v", m.ExtraHeaders)
	}
	if len(m.Regions) != 1 {
		t.Fatalf("expected exactly one aimlapi endpoint, got %d", len(m.Regions))
	}
	u, err := url.Parse(m.Regions[0].BaseURL)
	if err != nil || u.Scheme != "https" || u.Host != "api.aimlapi.com" || u.Path != "/v1" {
		t.Fatalf("aimlapi base URL must be https://api.aimlapi.com/v1, got %q", m.Regions[0].BaseURL)
	}
	if m.DiscoveryModelType != "openai/chat-completions" {
		t.Fatalf("aimlapi discovery must keep only chat-completions models, got %q", m.DiscoveryModelType)
	}
	foundDefault := false
	for _, cm := range m.CuratedModels {
		if cm.ModelID == m.DefaultModel {
			foundDefault = true
			if !cm.SupportsTools || !cm.SupportsVision || !cm.SupportsStreaming {
				t.Fatalf("aimlapi default model must support tools, vision and streaming: %+v", cm)
			}
		}
	}
	if !foundDefault {
		t.Fatalf("aimlapi default model %q missing from curated catalogue", m.DefaultModel)
	}
	for _, want := range []string{
		"deepseek/deepseek-v4.1-flash-1214",
		"anthropic/claude-opus-5.6",
		"zhipu/glm-5.4",
		"openai/gpt-6.3-astra",
		"moonshotai/kimi-k3.2-flash",
	} {
		found := false
		for _, cm := range m.CuratedModels {
			if cm.ModelID == want {
				found = true
				break
			}
		}
		if !found {
			t.Errorf("aimlapi curated catalogue missing recent model %q", want)
		}
	}
}

func TestAIMLAPIDiscoveryKeepsOnlyChatCompletionModels(t *testing.T) {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/models" {
			http.NotFound(w, r)
			return
		}
		if got := r.Header.Get("Authorization"); got != "Bearer aiml-test-key" {
			t.Errorf("expected bearer key on discovery, got %q", got)
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"data": []map[string]any{
				// Same id under another API type first: must not hide the chat entry.
				{"id": "google/gemini-2.5-flash", "type": "anthropic/messages"},
				{"id": "google/gemini-2.5-flash", "type": "openai/chat-completions"},
				{"id": "openai/gpt-4o-mini", "type": "openai/chat-completions"},
				{
					"id":   "moonshotai/kimi-k3.2-flash",
					"type": "openai/chat-completions",
					"info": map[string]any{
						"name":          "Kimi K3.2 Flash",
						"contextLength": 1048576,
						"outputMax":     1048576,
					},
				},
				{"id": "flux/schnell", "type": "openai/image-generations"},
				{"id": "kling/v2", "type": "internal/video-generations/submit"},
			},
		})
	}))
	defer ts.Close()

	m, _ := Lookup("aimlapi")
	res := DiscoverModels(context.Background(), m, ts.URL, "aiml-test-key", ts.Client())
	if res.Source != "live_discovery" {
		t.Fatalf("unexpected aimlapi discovery: %+v", res)
	}
	ids := make([]string, 0, len(res.Models))
	for _, mm := range res.Models {
		ids = append(ids, mm.ModelID)
	}
	if strings.Join(ids, ",") != "google/gemini-2.5-flash,moonshotai/kimi-k3.2-flash,openai/gpt-4o-mini" {
		t.Fatalf("expected only chat-completions models, got %v", ids)
	}
	if res.Models[0].UnderlyingProvider != "google" || !res.Models[0].SupportsTools || !res.Models[0].SupportsVision {
		t.Fatalf("unexpected aimlapi model metadata: %+v", res.Models[0])
	}
	var kimi ModelMetadata
	for _, mm := range res.Models {
		if mm.ModelID == "moonshotai/kimi-k3.2-flash" {
			kimi = mm
		}
	}
	if kimi.DisplayName != "Kimi K3.2 Flash" || kimi.ContextWindow != 1048576 || kimi.MaxOutputTokens != 1048576 {
		t.Fatalf("aimlapi nested info metadata was not parsed: %+v", kimi)
	}

	// Providers without a type filter keep every entry, as before.
	or, _ := Lookup("openrouter")
	if or.DiscoveryModelType != "" {
		t.Fatal("openrouter must not filter discovery by type")
	}
}

func TestAIMLAPIKeyNotForwardedOnCrossHostRedirect(t *testing.T) {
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

	m, _ := Lookup("aimlapi")
	_ = DiscoverModels(context.Background(), m, origin.URL, "aiml-secret-key", origin.Client())
	if got := leaked.Load().(string); got != "" {
		t.Fatalf("API key leaked to foreign host on redirect: %q", got)
	}

	prov, err := BuildProvider(m, origin.URL, "aiml-secret-key", "", origin.Client())
	if err != nil {
		t.Fatalf("BuildProvider aimlapi: %v", err)
	}
	_, _ = prov.Chat(context.Background(), ai.Request{Messages: []ai.Message{{Role: ai.RoleUser, Content: "Hi"}}})
	if got := leaked.Load().(string); got != "" {
		t.Fatalf("API key leaked to foreign host on chat redirect: %q", got)
	}
}
