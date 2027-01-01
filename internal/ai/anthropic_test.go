package ai

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestAnthropicProviderChatSuccess(t *testing.T) {
	var gotKey, gotVersion, gotSystem string
	var gotMessages int
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/v1/messages" {
			t.Errorf("path = %q, want /v1/messages", r.URL.Path)
		}
		gotKey = r.Header.Get("x-api-key")
		gotVersion = r.Header.Get("anthropic-version")
		var body anthropicRequest
		if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
			t.Errorf("decode request: %v", err)
		}
		gotSystem = body.System
		gotMessages = len(body.Messages)
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"model":"claude-3-5-haiku-latest",
			"stop_reason":"end_turn",
			"content":[{"type":"text","text":"{\"matches\":[]}"}],
			"usage":{"input_tokens":12,"output_tokens":7}
		}`))
	}))
	defer srv.Close()

	p, err := NewAnthropicProvider(AnthropicConfig{
		ID:      "byok-anthropic",
		BaseURL: srv.URL,
		APIKey:  "sk-ant-test-key",
		Model:   "claude-3-5-haiku-latest",
		Policy: Policy{
			MaxClass:            DataPseudonymous,
			ProductionPermitted: true,
			Retention:           RetentionTemporary,
			Source:              "learner-byok",
		},
	})
	if err != nil {
		t.Fatalf("NewAnthropicProvider: %v", err)
	}

	resp, err := p.Chat(context.Background(), Request{
		Messages: []Message{
			{Role: RoleSystem, Content: "Return JSON only."},
			{Role: RoleUser, Content: "Map vector spaces."},
		},
		MaxTokens: 256,
		JSON:      true,
	})
	if err != nil {
		t.Fatalf("Chat: %v", err)
	}
	if gotKey != "sk-ant-test-key" {
		t.Errorf("x-api-key = %q, want sk-ant-test-key", gotKey)
	}
	if gotVersion != anthropicAPIVersion {
		t.Errorf("anthropic-version = %q, want %q", gotVersion, anthropicAPIVersion)
	}
	if gotSystem != "Return JSON only." {
		t.Errorf("system = %q", gotSystem)
	}
	if gotMessages != 1 {
		t.Errorf("messages len = %d, want 1", gotMessages)
	}
	if resp.Text != `{"matches":[]}` || resp.PromptTokens != 12 || resp.OutputTokens != 7 {
		t.Errorf("unexpected response: %+v", resp)
	}
}

func TestAnthropicProviderErrorsAndTruncation(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.Header.Get("x-api-key") {
		case "bad-key":
			w.WriteHeader(http.StatusUnauthorized)
			_, _ = w.Write([]byte(`{"error":{"message":"invalid x-api-key"}}`))
		case "trunc-key":
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{"model":"claude","stop_reason":"max_tokens","content":[{"type":"text","text":"partial"}]}`))
		default:
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"error":{"message":"rate limited"}}`))
		}
	}))
	defer srv.Close()

	makeProv := func(key string) *AnthropicProvider {
		p, err := NewAnthropicProvider(AnthropicConfig{
			ID:      "byok-anthropic",
			BaseURL: srv.URL,
			APIKey:  key,
			Model:   "claude-3-5-haiku-latest",
		})
		if err != nil {
			t.Fatalf("NewAnthropicProvider: %v", err)
		}
		return p
	}

	_, err := makeProv("bad-key").Chat(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hi"}}})
	if err == nil || IsTransient(err) {
		t.Errorf("401 should be permanent error, got %v", err)
	}

	_, err = makeProv("trunc-key").Chat(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hi"}}})
	if !errors.Is(err, ErrTruncated) || !IsTransient(err) {
		t.Errorf("max_tokens should return transient ErrTruncated, got %v", err)
	}

	_, err = makeProv("rate-key").Chat(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hi"}}})
	if err == nil || !IsTransient(err) {
		t.Errorf("429 should be transient error, got %v", err)
	}
}

func TestAnthropicProviderChatStreamSuccess(t *testing.T) {
	var gotKey, gotVersion, gotPath string
	var reqBody anthropicRequest
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotPath = r.URL.Path
		gotKey = r.Header.Get("x-api-key")
		gotVersion = r.Header.Get("anthropic-version")
		if err := json.NewDecoder(r.Body).Decode(&reqBody); err != nil {
			t.Errorf("decode request: %v", err)
		}
		w.Header().Set("Content-Type", "text/event-stream")
		flusher, _ := w.(http.Flusher)
		events := []string{
			"event: message_start\ndata: {\"type\":\"message_start\",\"message\":{\"model\":\"claude-stream\",\"usage\":{\"input_tokens\":12,\"output_tokens\":1}}}\n\n",
			"event: content_block_start\ndata: {\"type\":\"content_block_start\",\"index\":0,\"content_block\":{\"type\":\"text\",\"text\":\"\"}}\n\n",
			"event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"text_delta\",\"text\":\"Try \"}}\n\n",
			"event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"text_delta\",\"text\":\"[[glossary]].\"}}\n\n",
			"event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"index\":0,\"delta\":{\"type\":\"thinking_delta\",\"thinking\":\"hidden\"}}\n\n",
			"event: message_delta\ndata: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"end_turn\"},\"usage\":{\"output_tokens\":15}}\n\n",
			"event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n",
		}
		for _, ev := range events {
			_, _ = fmt.Fprint(w, ev)
			if flusher != nil {
				flusher.Flush()
			}
		}
	}))
	defer srv.Close()

	p, err := NewAnthropicProvider(AnthropicConfig{
		ID:      "byok-anthropic",
		BaseURL: srv.URL,
		APIKey:  "sk-ant-stream",
		Model:   "claude-3-5-haiku-latest",
	})
	if err != nil {
		t.Fatalf("NewAnthropicProvider: %v", err)
	}
	var deltas []string
	resp, err := p.ChatStream(context.Background(), Request{
		Messages: []Message{
			{Role: RoleSystem, Content: "Return short replies."},
			{Role: RoleUser, Content: "hi"},
		},
		MaxTokens: 256,
	}, func(delta string) { deltas = append(deltas, delta) })
	if err != nil {
		t.Fatalf("ChatStream: %v", err)
	}
	if strings.Join(deltas, "") != "Try [[glossary]]." || len(deltas) != 2 {
		t.Errorf("deltas = %q, want two text chunks", deltas)
	}
	if resp.Text != "Try [[glossary]]." || resp.Model != "claude-stream" ||
		resp.PromptTokens != 12 || resp.OutputTokens != 15 || resp.FinishReason != "end_turn" {
		t.Errorf("unexpected response: %+v", resp)
	}
	if gotPath != "/v1/messages" || gotKey != "sk-ant-stream" || gotVersion != anthropicAPIVersion {
		t.Errorf("path=%q key=%q version=%q", gotPath, gotKey, gotVersion)
	}
	if !reqBody.Stream || reqBody.System != "Return short replies." || len(reqBody.Messages) != 1 || reqBody.MaxTokens != 256 {
		t.Errorf("stream request body = %+v", reqBody)
	}
}

func TestAnthropicProviderChatStreamErrors(t *testing.T) {
	makeProv := func(t *testing.T, handler http.HandlerFunc) *AnthropicProvider {
		t.Helper()
		srv := httptest.NewServer(handler)
		t.Cleanup(srv.Close)
		p, err := NewAnthropicProvider(AnthropicConfig{
			ID: "byok-anthropic", BaseURL: srv.URL, APIKey: "k", Model: "claude",
		})
		if err != nil {
			t.Fatalf("NewAnthropicProvider: %v", err)
		}
		return p
	}

	t.Run("truncated stream", func(t *testing.T) {
		p := makeProv(t, func(w http.ResponseWriter, r *http.Request) {
			_, _ = fmt.Fprint(w, "event: message_start\ndata: {\"type\":\"message_start\",\"message\":{\"model\":\"claude\",\"usage\":{\"input_tokens\":3}}}\n\n")
			_, _ = fmt.Fprint(w, "event: content_block_delta\ndata: {\"type\":\"content_block_delta\",\"delta\":{\"type\":\"text_delta\",\"text\":\"partial\"}}\n\n")
			_, _ = fmt.Fprint(w, "event: message_delta\ndata: {\"type\":\"message_delta\",\"delta\":{\"stop_reason\":\"max_tokens\"},\"usage\":{\"output_tokens\":8}}\n\n")
			_, _ = fmt.Fprint(w, "event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n")
		})
		var deltas []string
		_, err := p.ChatStream(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "x"}}, MaxTokens: 8}, func(d string) { deltas = append(deltas, d) })
		if !errors.Is(err, ErrTruncated) || !IsTransient(err) {
			t.Fatalf("max_tokens stream error = %v, want transient ErrTruncated", err)
		}
		if strings.Join(deltas, "") != "partial" {
			t.Errorf("deltas = %q", deltas)
		}
	})

	t.Run("empty stream", func(t *testing.T) {
		p := makeProv(t, func(w http.ResponseWriter, r *http.Request) {
			_, _ = fmt.Fprint(w, "event: message_start\ndata: {\"type\":\"message_start\",\"message\":{\"model\":\"claude\",\"usage\":{\"input_tokens\":3}}}\n\n")
			_, _ = fmt.Fprint(w, "event: message_stop\ndata: {\"type\":\"message_stop\"}\n\n")
		})
		_, err := p.ChatStream(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "x"}}}, nil)
		if !errors.Is(err, ErrEmptyCompletion) || !IsTransient(err) {
			t.Fatalf("empty stream error = %v, want transient ErrEmptyCompletion", err)
		}
	})

	t.Run("stream error event transient", func(t *testing.T) {
		p := makeProv(t, func(w http.ResponseWriter, r *http.Request) {
			_, _ = fmt.Fprint(w, "event: error\ndata: {\"type\":\"error\",\"error\":{\"type\":\"overloaded_error\",\"message\":\"overloaded\"}}\n\n")
		})
		_, err := p.ChatStream(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "x"}}}, nil)
		if err == nil || !IsTransient(err) {
			t.Fatalf("overloaded stream error = %v, want transient", err)
		}
	})

	t.Run("stream error event permanent", func(t *testing.T) {
		p := makeProv(t, func(w http.ResponseWriter, r *http.Request) {
			_, _ = fmt.Fprint(w, "event: error\ndata: {\"type\":\"error\",\"error\":{\"type\":\"invalid_request_error\",\"message\":\"bad\"}}\n\n")
		})
		_, err := p.ChatStream(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "x"}}}, nil)
		if err == nil || IsTransient(err) {
			t.Fatalf("invalid_request stream error = %v, want permanent", err)
		}
	})

	t.Run("http status before stream", func(t *testing.T) {
		p := makeProv(t, func(w http.ResponseWriter, r *http.Request) {
			w.WriteHeader(http.StatusTooManyRequests)
			_, _ = w.Write([]byte(`{"error":{"message":"rate limited"}}`))
		})
		_, err := p.ChatStream(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "x"}}}, nil)
		if err == nil || !IsTransient(err) {
			t.Fatalf("429 stream error = %v, want transient", err)
		}
	})
}
