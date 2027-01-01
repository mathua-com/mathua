package server

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/ai"
	"github.com/chuma-beep/mathua/internal/credentials"
	"github.com/chuma-beep/mathua/internal/storage"
)

type sseTestEvent struct {
	Event string
	Data  string
}

func parseSSEEvents(body string) []sseTestEvent {
	var out []sseTestEvent
	var cur sseTestEvent
	for _, raw := range strings.Split(body, "\n") {
		line := strings.TrimSuffix(raw, "\r")
		switch {
		case strings.HasPrefix(line, "event:"):
			cur.Event = strings.TrimSpace(strings.TrimPrefix(line, "event:"))
		case strings.HasPrefix(line, "data:"):
			cur.Data = strings.TrimSpace(strings.TrimPrefix(line, "data:"))
		case line == "":
			if cur.Event != "" || cur.Data != "" {
				out = append(out, cur)
				cur = sseTestEvent{}
			}
		}
	}
	if cur.Event != "" || cur.Data != "" {
		out = append(out, cur)
	}
	return out
}

type assistantStreamProvider struct {
	id     string
	pol    ai.Policy
	deltas []string
	err    error
	calls  int
}

func (p *assistantStreamProvider) ID() string        { return p.id }
func (p *assistantStreamProvider) Policy() ai.Policy { return p.pol }
func (p *assistantStreamProvider) Capabilities() ai.Capabilities {
	return ai.Capabilities{Streaming: true}
}

func (p *assistantStreamProvider) Chat(_ context.Context, req ai.Request) (ai.Response, error) {
	p.calls++
	return ai.Response{Text: strings.Join(p.deltas, ""), Model: req.Model}, p.err
}

func (p *assistantStreamProvider) ChatStream(_ context.Context, req ai.Request, onDelta func(string)) (ai.Response, error) {
	p.calls++
	var b strings.Builder
	for _, d := range p.deltas {
		b.WriteString(d)
		if onDelta != nil {
			onDelta(d)
		}
	}
	if p.err != nil {
		return ai.Response{}, p.err
	}
	return ai.Response{
		Text:         b.String(),
		Model:        "stream-model",
		PromptTokens: 10,
		OutputTokens: 5,
	}, nil
}

func aiStreamPost(t *testing.T, mux *http.ServeMux, body, ip string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodPost, "/api/ai/assistant", strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	if ip != "" {
		req.Header.Set("Fly-Client-IP", ip)
	}
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func TestAIAssistantStreamEmitsDeltasAndDone(t *testing.T) {
	provider := &assistantStreamProvider{
		id:     "streamy",
		pol:    prodPolicy(),
		deltas: []string{"Try the ", "[[glossary]]", " first."},
	}
	_, mux, _ := aiTestServer(t, 5, provider)
	rec := aiStreamPost(t, mux, `{"message":"where do I start?","stream":true}`, "1.2.3.4")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}
	if ct := rec.Header().Get("Content-Type"); ct != "text/event-stream" {
		t.Errorf("Content-Type = %q, want text/event-stream", ct)
	}
	if cc := rec.Header().Get("Cache-Control"); cc != "no-cache" {
		t.Errorf("Cache-Control = %q, want no-cache", cc)
	}
	events := parseSSEEvents(rec.Body.String())
	if len(events) != 4 {
		t.Fatalf("events = %+v, want 3 deltas and done", events)
	}
	var gotText strings.Builder
	for i := 0; i < 3; i++ {
		if events[i].Event != "delta" {
			t.Fatalf("event %d = %q, want delta", i, events[i].Event)
		}
		var payload struct {
			Text string `json:"text"`
		}
		if err := json.Unmarshal([]byte(events[i].Data), &payload); err != nil {
			t.Fatalf("decode delta %d: %v", i, err)
		}
		gotText.WriteString(payload.Text)
	}
	if gotText.String() != "Try the [[glossary]] first." {
		t.Errorf("delta text = %q", gotText.String())
	}
	if events[3].Event != "done" {
		t.Fatalf("last event = %q, want done", events[3].Event)
	}
	var done aiAssistantResponse
	if err := json.Unmarshal([]byte(events[3].Data), &done); err != nil {
		t.Fatalf("decode done: %v", err)
	}
	if done.Reply != "Try the Glossary first." {
		t.Errorf("reply = %q, want marker resolved", done.Reply)
	}
	if len(done.Segments) != 3 || done.Segments[1].Link == nil || done.Segments[1].Link.Href != "/glossary" {
		t.Errorf("segments = %+v, want inline glossary link", done.Segments)
	}
	if provider.calls != 1 {
		t.Errorf("provider calls = %d, want 1", provider.calls)
	}
}

func TestAIAssistantStreamFallsBackToChatOnlyProvider(t *testing.T) {
	stub := &ai.Stub{IDValue: "groq", Pol: prodPolicy(), Reply: "Whole reply."}
	_, mux, _ := aiTestServer(t, 5, stub)
	rec := aiStreamPost(t, mux, `{"message":"hi","stream":true}`, "1.2.3.4")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}
	events := parseSSEEvents(rec.Body.String())
	if len(events) != 2 || events[0].Event != "delta" || events[1].Event != "done" {
		t.Fatalf("events = %+v, want one delta then done", events)
	}
	var delta struct {
		Text string `json:"text"`
	}
	_ = json.Unmarshal([]byte(events[0].Data), &delta)
	if delta.Text != "Whole reply." {
		t.Errorf("delta text = %q", delta.Text)
	}
	var done aiAssistantResponse
	_ = json.Unmarshal([]byte(events[1].Data), &done)
	if done.Reply != "Whole reply." {
		t.Errorf("done reply = %q", done.Reply)
	}
	if stub.Calls() != 1 {
		t.Errorf("Chat calls = %d, want 1", stub.Calls())
	}
}

func TestAIAssistantStreamFailsOverBeforeDelta(t *testing.T) {
	first := &assistantStreamProvider{
		id:  "first",
		pol: prodPolicy(),
		err: ai.NewTransient(503, 0, errors.New("first down")),
	}
	second := &assistantStreamProvider{
		id:     "second",
		pol:    prodPolicy(),
		deltas: []string{"second ", "answer"},
	}
	_, mux, _ := aiTestServer(t, 5, first, second)
	rec := aiStreamPost(t, mux, `{"message":"hi","stream":true}`, "1.2.3.4")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}
	events := parseSSEEvents(rec.Body.String())
	if len(events) != 3 {
		t.Fatalf("events = %+v, want two deltas and done", events)
	}
	var text strings.Builder
	for _, ev := range events[:2] {
		var payload struct {
			Text string `json:"text"`
		}
		_ = json.Unmarshal([]byte(ev.Data), &payload)
		text.WriteString(payload.Text)
	}
	if text.String() != "second answer" {
		t.Errorf("streamed text = %q", text.String())
	}
	var done aiAssistantResponse
	_ = json.Unmarshal([]byte(events[2].Data), &done)
	if done.Reply != "second answer" {
		t.Errorf("reply = %q", done.Reply)
	}
	if first.calls != 1 || second.calls != 1 {
		t.Errorf("calls: first=%d second=%d, want 1 each", first.calls, second.calls)
	}
}

func TestAIAssistantStreamErrorEventIsSafe(t *testing.T) {
	const secret = "SECRET-provider-internal-detail"
	provider := &assistantStreamProvider{
		id:     "streamy",
		pol:    prodPolicy(),
		deltas: []string{"partial "},
		err:    ai.NewTransient(503, 0, errors.New(secret)),
	}
	_, mux, _ := aiTestServer(t, 5, provider)
	rec := aiStreamPost(t, mux, `{"message":"hi","stream":true}`, "1.2.3.4")
	if rec.Code != http.StatusOK {
		t.Fatalf("status = %d, body = %s", rec.Code, rec.Body.String())
	}
	body := rec.Body.String()
	if strings.Contains(body, secret) {
		t.Errorf("SSE error leaked provider internals: %s", body)
	}
	events := parseSSEEvents(body)
	if len(events) != 2 || events[0].Event != "delta" || events[1].Event != "error" {
		t.Fatalf("events = %+v, want delta then error", events)
	}
	var payload struct {
		Error string `json:"error"`
	}
	if err := json.Unmarshal([]byte(events[1].Data), &payload); err != nil {
		t.Fatalf("decode error event: %v", err)
	}
	if payload.Error != "ai request failed" {
		t.Errorf("error message = %q, want ai request failed", payload.Error)
	}
}

func TestAIAssistantStreamQuotaDeniedBeforeSSE(t *testing.T) {
	stub := &ai.Stub{IDValue: "groq", Pol: prodPolicy(), Reply: "ok"}
	_, mux, _ := aiTestServer(t, 1, stub)
	first := aiStreamPost(t, mux, `{"message":"one","stream":true}`, "1.2.3.4")
	if first.Code != http.StatusOK {
		t.Fatalf("first status = %d, body = %s", first.Code, first.Body.String())
	}
	second := aiStreamPost(t, mux, `{"message":"two","stream":true}`, "1.2.3.4")
	if second.Code != http.StatusTooManyRequests {
		t.Fatalf("second status = %d, want 429: %s", second.Code, second.Body.String())
	}
	if ct := second.Header().Get("Content-Type"); ct != "application/json" {
		t.Errorf("quota error Content-Type = %q, want application/json", ct)
	}
	if strings.Contains(second.Body.String(), "event:") {
		t.Errorf("quota error wrote SSE: %s", second.Body.String())
	}
	var errBody struct {
		Error string `json:"error"`
	}
	if err := json.Unmarshal(second.Body.Bytes(), &errBody); err != nil || errBody.Error != "you have reached today's AI limit" {
		t.Errorf("quota error body = %s, err = %v", second.Body.String(), err)
	}
	if stub.Calls() != 1 {
		t.Errorf("provider calls = %d, want 1", stub.Calls())
	}
}

func TestAIAssistantStreamBYOK(t *testing.T) {
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("store: %v", err)
	}
	t.Cleanup(func() { _ = store.Close() })
	s, mux, repo, token, studentID := courseMapperServerOn(t, store, "streamuser", "Engine!n1")
	key := bytes.Repeat([]byte{0x24}, 32)
	kr, err := credentials.NewStaticKeyring(1, map[int][]byte{1: key})
	if err != nil {
		t.Fatalf("keyring: %v", err)
	}
	vault, err := credentials.NewVault(kr, store.Credentials())
	if err != nil {
		t.Fatalf("vault: %v", err)
	}
	s.credVault = vault
	seedPremium(t, repo, studentID)

	var gotStream bool
	providerSrv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var body map[string]any
		_ = json.NewDecoder(r.Body).Decode(&body)
		if v, _ := body["stream"].(bool); v {
			gotStream = true
		}
		w.Header().Set("Content-Type", "text/event-stream")
		_, _ = fmt.Fprint(w, "data: {\"model\":\"deepseek-chat\",\"choices\":[{\"delta\":{\"content\":\"BYOK \"}}]}\n\n")
		_, _ = fmt.Fprint(w, "data: {\"model\":\"deepseek-chat\",\"choices\":[{\"delta\":{\"content\":\"stream\"},\"finish_reason\":\"stop\"}],\"usage\":{\"prompt_tokens\":9,\"completion_tokens\":3}}\n\n")
		_, _ = fmt.Fprint(w, "data: [DONE]\n\n")
	}))
	defer providerSrv.Close()
	s.byokBaseURLs = map[string]string{"deepseek": providerSrv.URL}

	connReq := httptest.NewRequest(http.MethodPost, "/api/ai/connections", strings.NewReader(
		`{"provider_id":"deepseek","label":"My DeepSeek","api_key":"sk-deepseek-stream-123456","default_model":"deepseek-chat","set_as_default":true}`))
	connReq.Header.Set("Authorization", "Bearer "+token)
	connReq.Header.Set("Content-Type", "application/json")
	connRec := httptest.NewRecorder()
	mux.ServeHTTP(connRec, connReq)
	if connRec.Code != http.StatusOK {
		t.Fatalf("create connection = %d: %s", connRec.Code, connRec.Body.String())
	}

	req := httptest.NewRequest(http.MethodPost, "/api/ai/assistant", strings.NewReader(
		`{"message":"Explain derivatives","stream":true}`))
	req.Header.Set("Authorization", "Bearer "+token)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("BYOK stream = %d: %s", rec.Code, rec.Body.String())
	}
	if !gotStream {
		t.Error("BYOK provider request did not send stream=true")
	}
	events := parseSSEEvents(rec.Body.String())
	if len(events) != 3 {
		t.Fatalf("events = %+v, want two deltas and done", events)
	}
	var text strings.Builder
	for _, ev := range events[:2] {
		if ev.Event != "delta" {
			t.Fatalf("event = %q, want delta", ev.Event)
		}
		var payload struct {
			Text string `json:"text"`
		}
		_ = json.Unmarshal([]byte(ev.Data), &payload)
		text.WriteString(payload.Text)
	}
	if text.String() != "BYOK stream" {
		t.Errorf("deltas = %q, want BYOK stream", text.String())
	}
	if events[2].Event != "done" {
		t.Fatalf("last event = %q, want done", events[2].Event)
	}
	var done aiAssistantResponse
	if err := json.Unmarshal([]byte(events[2].Data), &done); err != nil {
		t.Fatalf("decode done: %v", err)
	}
	if !done.UsingUserModel || done.ProviderID != "deepseek" || done.ProviderName != "DeepSeek" ||
		done.ModelID != "deepseek-chat" || done.Reply != "BYOK stream" {
		t.Errorf("BYOK done payload = %+v", done)
	}
	usageEvents, err := s.aiEcosystemStore().ListAIUsageEvents(studentID, 10)
	if err != nil {
		t.Fatalf("list usage events: %v", err)
	}
	if len(usageEvents) == 0 || usageEvents[0].ProviderID != "deepseek" || usageEvents[0].TaskKey != "assistant" ||
		usageEvents[0].Status != "ok" || usageEvents[0].PromptTokens != 9 || usageEvents[0].OutputTokens != 3 {
		t.Errorf("usage events = %+v, want attributed streaming usage", usageEvents)
	}
}

func TestAIAssistantFeedbackValidationAndStorage(t *testing.T) {
	s, mux, repo, token, ada := courseMapperServer(t)
	store, ok := repo.(storage.AssistantFeedbackStore)
	if !ok {
		t.Fatalf("%T does not implement storage.AssistantFeedbackStore", repo)
	}

	postFeedback := func(auth, body string) *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(body))
		req.Header.Set("Content-Type", "application/json")
		if auth != "" {
			req.Header.Set("Authorization", "Bearer "+auth)
		}
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		return rec
	}
	getFeedback := func(studentID, turnID string) *storage.AssistantFeedback {
		t.Helper()
		got, err := store.GetAssistantFeedback(studentID, turnID)
		if err != nil {
			t.Fatalf("get feedback %s/%s: %v", studentID, turnID, err)
		}
		return got
	}

	rec := postFeedback(token, `{"turnId":"turn-1","rating":"up","provider":"deepseek","model":"deepseek-chat"}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("feedback status = %d: %s", rec.Code, rec.Body.String())
	}
	var okResp map[string]bool
	if err := json.Unmarshal(rec.Body.Bytes(), &okResp); err != nil || !okResp["ok"] {
		t.Fatalf("feedback response = %s", rec.Body.String())
	}
	stored := getFeedback(ada, "turn-1")
	if stored == nil || stored.Rating != "up" || stored.Provider != "deepseek" || stored.Model != "deepseek-chat" || stored.UpdatedAt.IsZero() {
		t.Fatalf("stored feedback = %+v, want up with provider and model", stored)
	}

	// Changing the rating overwrites the same turn row rather than adding a second one.
	rec = postFeedback(token, `{"turnId":"turn-1","rating":"down","provider":"groq","model":"llama-3"}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("changed feedback status = %d: %s", rec.Code, rec.Body.String())
	}
	stored = getFeedback(ada, "turn-1")
	if stored == nil || stored.Rating != "down" || stored.Provider != "groq" || stored.Model != "llama-3" {
		t.Fatalf("changed feedback = %+v, want down with updated attribution", stored)
	}

	// Another learner using the same turn id gets an isolated row.
	bobToken, bobUser, err := s.auth.Signup("Bob Feedback", "bobfeedback", "Engine!n1")
	if err != nil {
		t.Fatalf("signup bob: %v", err)
	}
	rec = postFeedback(bobToken, `{"turnId":"turn-1","rating":"up","provider":"openai","model":"gpt-4o-mini"}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("bob feedback status = %d: %s", rec.Code, rec.Body.String())
	}
	bobStored := getFeedback(bobUser.ID, "turn-1")
	if bobStored == nil || bobStored.Rating != "up" || bobStored.Provider != "openai" || bobStored.Model != "gpt-4o-mini" {
		t.Fatalf("bob feedback = %+v", bobStored)
	}
	stored = getFeedback(ada, "turn-1")
	if stored == nil || stored.Rating != "down" || stored.Provider != "groq" {
		t.Fatalf("ada feedback changed after bob's rating: %+v", stored)
	}

	// Clear removes only that learner's row for the turn.
	rec = postFeedback(token, `{"turnId":"turn-1","rating":"clear"}`)
	if rec.Code != http.StatusOK {
		t.Fatalf("clear feedback status = %d: %s", rec.Code, rec.Body.String())
	}
	if got := getFeedback(ada, "turn-1"); got != nil {
		t.Fatalf("cleared feedback still present: %+v", got)
	}
	if got := getFeedback(bobUser.ID, "turn-1"); got == nil || got.Rating != "up" {
		t.Fatalf("bob feedback changed after ada cleared: %+v", got)
	}
	// Clearing again is idempotent.
	if rec = postFeedback(token, `{"turnId":"turn-1","rating":"clear"}`); rec.Code != http.StatusOK {
		t.Fatalf("repeat clear status = %d: %s", rec.Code, rec.Body.String())
	}

	// Anonymous callers get ok:true and change no learner state.
	if rec = postFeedback("", `{"turnId":"anon-turn","rating":"up","provider":"deepseek","model":"deepseek-chat"}`); rec.Code != http.StatusOK {
		t.Fatalf("anonymous feedback status = %d: %s", rec.Code, rec.Body.String())
	}
	if rec = postFeedback("", `{"turnId":"turn-1","rating":"clear"}`); rec.Code != http.StatusOK {
		t.Fatalf("anonymous clear status = %d: %s", rec.Code, rec.Body.String())
	}
	if got := getFeedback(bobUser.ID, "turn-1"); got == nil || got.Rating != "up" {
		t.Fatalf("anonymous feedback changed bob: %+v", got)
	}

	// Validation happens before any feedback is stored.
	if rec = postFeedback(token, `{"turnId":"turn-2","rating":"up"}`); rec.Code != http.StatusOK {
		t.Fatalf("seed validation row status = %d: %s", rec.Code, rec.Body.String())
	}
	ctx := context.WithValue(context.Background(), authStudentKey{}, ada)
	cases := []struct {
		name string
		req  *http.Request
		code int
	}{
		{"method", httptest.NewRequest(http.MethodGet, "/api/ai/assistant/feedback", nil), http.StatusMethodNotAllowed},
		{"bad json", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{`)), http.StatusBadRequest},
		{"empty turn", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"","rating":"up"}`)), http.StatusBadRequest},
		{"long turn", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"`+strings.Repeat("a", 129)+`","rating":"up"}`)), http.StatusBadRequest},
		{"unsafe turn", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"bad id","rating":"up"}`)), http.StatusBadRequest},
		{"control turn", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader("{\"turnId\":\"bad\nid\",\"rating\":\"up\"}")), http.StatusBadRequest},
		{"legacy snake_case", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turn_id":"turn-2","rating":1}`)), http.StatusBadRequest},
		{"numeric rating", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"turn-2","rating":1}`)), http.StatusBadRequest},
		{"unknown rating", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"turn-2","rating":"meh"}`)), http.StatusBadRequest},
		{"missing rating", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"turn-2"}`)), http.StatusBadRequest},
		{"long provider", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"turn-2","rating":"up","provider":"`+strings.Repeat("p", 65)+`"}`)), http.StatusBadRequest},
		{"long model", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"turn-2","rating":"up","model":"`+strings.Repeat("m", 65)+`"}`)), http.StatusBadRequest},
		{"control provider", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader("{\"turnId\":\"turn-2\",\"rating\":\"up\",\"provider\":\"bad\nname\"}")), http.StatusBadRequest},
		{"oversized", httptest.NewRequest(http.MethodPost, "/api/ai/assistant/feedback", strings.NewReader(`{"turnId":"`+strings.Repeat("a", maxAIBody+100)+`","rating":"up"}`)), http.StatusBadRequest},
	}
	for _, tc := range cases {
		req := tc.req.WithContext(ctx)
		rr := httptest.NewRecorder()
		s.handleAIAssistantFeedback(rr, req)
		if rr.Code != tc.code {
			t.Errorf("%s: status = %d, want %d (%s)", tc.name, rr.Code, tc.code, rr.Body.String())
		}
	}
	if got := getFeedback(ada, "turn-2"); got == nil || got.Rating != "up" {
		t.Fatalf("invalid feedback changed stored row: %+v", got)
	}
}
