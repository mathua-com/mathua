package server

import (
	"context"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/ai"
	"github.com/chuma-beep/mathua/internal/auth"
	"github.com/chuma-beep/mathua/internal/concepts"
	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/entitlements"
	"github.com/chuma-beep/mathua/internal/generator"
	"github.com/chuma-beep/mathua/internal/metering"
	"github.com/chuma-beep/mathua/internal/storage"
)

func meteringTestServer(t *testing.T, store *storage.SQLiteStore, meter *metering.Meter, quota *metering.Quota, opts ...Option) (*Server, *http.ServeMux, storage.Repository, *auth.AuthService) {
	t.Helper()
	d, _ := concepts.Build([]concepts.Concept{
		{ID: "a", Label: "A", Domain: "d", GradingType: "numeric", Prerequisites: []string{},
			MasteryThreshold: concepts.MasteryThreshold{Streak: 3, AvgTimeSeconds: 60}},
	})
	reg := generator.NewRegistry()
	reg.Register("a", &testGen{})
	authSvc := auth.New(store)
	all := append([]Option{WithMetering(meter, quota)}, opts...)
	s := New(engine.New(store, d, reg, nil, nil), store, authSvc, all...)
	mux := http.NewServeMux()
	s.Register(mux)
	return s, mux, store, authSvc
}

func TestMeteringAnonymousRequestRecordsSubjectAndSystem(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	_, mux, _, _ := meteringTestServer(t, store, m, metering.NewQuota(store))
	rec := httptest.NewRecorder()
	req := httptest.NewRequest("GET", "/api/health", nil)
	req.RemoteAddr = "198.51.100.7:12345"
	mux.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("health = %d", rec.Code)
	}
	if err := m.Flush(context.Background()); err != nil {
		t.Fatalf("flush: %v", err)
	}
	rows, err := store.UsageTotals(context.Background(), time.Now().UTC().Format("2006-01-02"), time.Now().UTC().Format("2006-01-02"))
	if err != nil {
		t.Fatalf("totals: %v", err)
	}
	var anonymous, system int64
	for _, r := range rows {
		if r.Metric != metering.MetricAPIRequests {
			continue
		}
		switch r.SubjectKind {
		case storage.UsageSubjectAnonymous:
			anonymous += r.Value
		case storage.UsageSubjectSystem:
			system += r.Value
		}
	}
	if anonymous != 1 || system != 1 {
		t.Errorf("anonymous=%d system=%d, want 1 each; rows=%+v", anonymous, system, rows)
	}
}

func TestMeteringAuthenticatedUsesPlanAndAccount(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	_, mux, repo, authSvc := meteringTestServer(t, store, m, metering.NewQuota(store))
	user, err := repo.CreateUser("Ada", "ada-meter-"+time.Now().Format("150405.000000"), "hash")
	if err != nil {
		t.Fatalf("create user: %v", err)
	}
	tok, err := authSvc.IssueSessionToken(user.ID)
	if err != nil {
		t.Fatalf("issue token: %v", err)
	}
	now := time.Now().UTC()
	if _, err := repo.(storage.EntitlementStore).SetEntitlement(storage.EntitlementRecord{
		StudentID: user.ID, Plan: "premium", Status: "active", ValidUntil: now.Add(24 * time.Hour),
	}); err != nil {
		t.Fatalf("set entitlement: %v", err)
	}
	req := httptest.NewRequest("GET", "/api/entitlements", nil)
	req.Header.Set("Authorization", "Bearer "+tok)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != 200 {
		t.Fatalf("entitlements = %d %s", rec.Code, rec.Body.String())
	}
	if err := m.Flush(context.Background()); err != nil {
		t.Fatalf("flush: %v", err)
	}
	today := now.Format("2006-01-02")
	rows, _ := store.UsageTotals(context.Background(), today, today)
	var found bool
	for _, r := range rows {
		if r.Metric == metering.MetricAPIRequests && r.SubjectKind == storage.UsageSubjectUser && r.Plan == metering.PlanPlus && r.Value == 1 {
			found = true
		}
	}
	if !found {
		t.Errorf("no plus user usage row found: %+v", rows)
	}
}

func TestQuotaPolicyFreeVsPlusAndEnforcement(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	q := metering.NewQuota(store)
	s, _, repo, authSvc := meteringTestServer(t, store, m, q, WithResourcePolicy(func(ent entitlements.Entitlement) entitlements.ResourceLimits {
		if ent.Premium {
			return entitlements.ResourceLimits{AIRequestsDaily: 3, AIRequestsMonthly: 5}
		}
		return entitlements.ResourceLimits{AIRequestsDaily: 1, AIRequestsMonthly: 1}
	}))
	freeLimits := s.limitsFor(entitlements.NewResolver().Resolve(nil))
	plusLimits := s.limitsFor(entitlements.OwnerGrant())
	if freeLimits.AIRequestsDaily >= plusLimits.AIRequestsDaily {
		t.Errorf("free limit %d must be lower than plus limit %d", freeLimits.AIRequestsDaily, plusLimits.AIRequestsDaily)
	}
	user, _ := repo.CreateUser("Quota", "quota-user-"+time.Now().Format("150405.000000"), "hash")
	tok, _ := authSvc.IssueSessionToken(user.ID)
	req := httptest.NewRequest("POST", "/api/ai/assistant", nil)
	req.Header.Set("Authorization", "Bearer "+tok)
	ctx := context.WithValue(req.Context(), authStudentKey{}, user.ID)
	ctx = context.WithValue(ctx, authGuestKey{}, false)
	req = req.WithContext(ctx)
	rec := httptest.NewRecorder()
	if !s.reserveQuota(rec, req, metering.MetricAIRequests) {
		t.Fatalf("first quota should pass: %d %s", rec.Code, rec.Body.String())
	}
	rec = httptest.NewRecorder()
	if s.reserveQuota(rec, req, metering.MetricAIRequests) {
		t.Fatal("second quota should be denied by daily cap 1")
	}
	if rec.Code != http.StatusTooManyRequests {
		t.Errorf("denied code = %d, want 429", rec.Code)
	}
}

func TestMeteringFailureDoesNotFailRequest(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(&failingUsageStore{}, metering.Options{FlushInterval: time.Hour})
	_, mux, _, _ := meteringTestServer(t, store, m, metering.NewQuota(store))
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest("GET", "/api/health", nil))
	if rec.Code != 200 {
		t.Fatalf("health failed when meter store is down: %d", rec.Code)
	}
	if err := m.Flush(context.Background()); err == nil {
		t.Fatal("expected flush error from failing store")
	}
}

type failingUsageStore struct{}

func (failingUsageStore) AddUsage(context.Context, []storage.UsageDelta) error {
	return errors.New("down")
}
func (failingUsageStore) SetGauges(context.Context, []storage.UsageGauge) error {
	return errors.New("down")
}
func (failingUsageStore) ReserveUsage(context.Context, storage.UsageReservation) (bool, error) {
	return false, errors.New("down")
}
func (failingUsageStore) UsageTotals(context.Context, string, string) ([]storage.UsageTotal, error) {
	return nil, nil
}
func (failingUsageStore) UsageDaily(context.Context, string, string) ([]storage.UsageDayPoint, error) {
	return nil, nil
}
func (failingUsageStore) UsageMonthlyTotals(context.Context, string) ([]storage.UsageTotal, error) {
	return nil, nil
}
func (failingUsageStore) LatestGauges(context.Context, string) ([]storage.UsageGaugeValue, error) {
	return nil, nil
}

func TestGuestRateLimitKeyUsesIPNotMintableGuestID(t *testing.T) {
	req := httptest.NewRequest("GET", "/api/health", nil)
	req.RemoteAddr = "203.0.113.5:1234"
	ctx := context.WithValue(req.Context(), authStudentKey{}, "guest-row-id")
	ctx = context.WithValue(ctx, authGuestKey{}, true)
	req = req.WithContext(ctx)
	if got := requestIdentityKey(req, ""); got != "ip:203.0.113.5" {
		t.Errorf("guest rate key = %q, want IP bucket", got)
	}
	ctx = context.WithValue(req.Context(), authGuestKey{}, false)
	req = req.WithContext(ctx)
	if got := requestIdentityKey(req, ""); got != "student:guest-row-id" {
		t.Errorf("registered rate key = %q, want student bucket", got)
	}
}

func TestAbuseTrackerFlagsAtThresholdAndResets(t *testing.T) {
	now := time.Date(2026, 12, 18, 10, 0, 0, 0, time.UTC)
	a := &abuseTracker{entries: map[string]abuseEntry{}, maxKeys: 10, threshold: 3, window: time.Minute, now: func() time.Time { return now }}
	for i := 0; i < 2; i++ {
		if a.Observe("ip:1") {
			t.Fatalf("flagged early at %d", i+1)
		}
	}
	if !a.Observe("ip:1") {
		t.Fatal("did not flag at threshold")
	}
	if a.Flagged() != 1 {
		t.Errorf("flagged = %d, want 1", a.Flagged())
	}
	now = now.Add(2 * time.Minute)
	if a.Observe("ip:1") {
		t.Error("window did not reset")
	}
}

type fakeAICompleter struct {
	res   ai.Result
	err   error
	calls int
}

func (f *fakeAICompleter) Complete(context.Context, ai.DataClass, ai.Request) (ai.Result, error) {
	f.calls++
	return f.res, f.err
}

func TestAITokenCeilingReservesReconcilesAndReleases(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	q := metering.NewQuota(store)
	s, _, repo, authSvc := meteringTestServer(t, store, m, q, WithResourcePolicy(func(ent entitlements.Entitlement) entitlements.ResourceLimits {
		return entitlements.ResourceLimits{AITokensDaily: 700}
	}))
	user, _ := repo.CreateUser("Tokens", "token-user-"+time.Now().Format("150405.000000"), "hash")
	tok, _ := authSvc.IssueSessionToken(user.ID)
	req := httptest.NewRequest("POST", "/api/ai/assistant", strings.NewReader(`{"message":"hi"}`))
	req.Header.Set("Authorization", "Bearer "+tok)
	ctx := context.WithValue(req.Context(), authStudentKey{}, user.ID)
	ctx = context.WithValue(ctx, authGuestKey{}, false)
	req = req.WithContext(ctx)
	aiReq := ai.Request{Messages: []ai.Message{{Role: ai.RoleUser, Content: "hi"}}, MaxTokens: 100}
	// Failed provider call releases the reserved estimate.
	failing := &fakeAICompleter{err: errors.New("provider down")}
	rec := httptest.NewRecorder()
	if _, err, handled := s.completeAI(rec, req, failing, false, aiReq); err == nil || handled {
		t.Fatalf("failing call: err=%v handled=%v", err, handled)
	}
	day := time.Now().UTC().Format("2006-01-02")
	rows, _ := store.UsageTotals(context.Background(), day, day)
	var used int64
	for _, r := range rows {
		if r.Metric == metering.MetricAITokens && r.SubjectKind == storage.UsageSubjectSystem {
			used = r.Value
		}
	}
	if used != 0 {
		t.Fatalf("failed call left %d token units reserved", used)
	}
	okComp := &fakeAICompleter{res: ai.Result{Response: ai.Response{PromptTokens: 100, OutputTokens: 50}}}
	for i := 0; i < 3; i++ {
		rec = httptest.NewRecorder()
		if _, err, handled := s.completeAI(rec, req, okComp, false, aiReq); err != nil || handled {
			t.Fatalf("call %d: err=%v handled=%v", i+1, err, handled)
		}
	}
	rows, _ = store.UsageTotals(context.Background(), day, day)
	used = 0
	for _, r := range rows {
		if r.Metric == metering.MetricAITokens && r.SubjectKind == storage.UsageSubjectSystem {
			used = r.Value
		}
	}
	if used != 450 {
		t.Fatalf("reconciled token usage = %d, want 450", used)
	}
	rec = httptest.NewRecorder()
	if _, _, handled := s.completeAI(rec, req, okComp, false, aiReq); !handled {
		t.Fatal("fourth call was not denied by token ceiling")
	}
	if rec.Code != http.StatusTooManyRequests {
		t.Errorf("denied token call code = %d, want 429", rec.Code)
	}
}

type fakeAIStreamCompleter struct {
	res   ai.Result
	err   error
	calls int
}

func (f *fakeAIStreamCompleter) CompleteStream(_ context.Context, _ ai.DataClass, req ai.Request, onDelta func(string)) (ai.Result, error) {
	f.calls++
	if f.err != nil {
		return ai.Result{}, f.err
	}
	if onDelta != nil && f.res.Response.Text != "" {
		onDelta(f.res.Response.Text)
	}
	return f.res, nil
}

func TestStreamingTokenQuotaDeniedBeforeSSEHeaders(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	q := metering.NewQuota(store)
	provider := &assistantStreamProvider{id: "streamy", pol: prodPolicy(), deltas: []string{"ok"}}
	reg, err := ai.NewRegistry([]ai.Provider{provider}, ai.Options{AllowDev: true})
	if err != nil {
		t.Fatalf("ai registry: %v", err)
	}
	_, mux, _, _ := meteringTestServer(t, store, m, q,
		WithAI(ai.NewChain(reg), nil, AILimits{AssistantMaxTokens: 100}),
		WithResourcePolicy(func(entitlements.Entitlement) entitlements.ResourceLimits {
			return entitlements.ResourceLimits{AIRequestsDaily: 10, AITokensDaily: 50}
		}))
	post := func() *httptest.ResponseRecorder {
		req := httptest.NewRequest(http.MethodPost, "/api/ai/assistant", strings.NewReader(`{"message":"hi","stream":true}`))
		req.RemoteAddr = "198.51.100.9:1234"
		rec := httptest.NewRecorder()
		mux.ServeHTTP(rec, req)
		return rec
	}
	first := post()
	if first.Code != http.StatusOK {
		t.Fatalf("first stream status = %d: %s", first.Code, first.Body.String())
	}
	if provider.calls != 1 {
		t.Fatalf("provider calls after first stream = %d, want 1", provider.calls)
	}
	rec := post()
	if rec.Code != http.StatusTooManyRequests {
		t.Fatalf("token quota denial status = %d, want 429: %s", rec.Code, rec.Body.String())
	}
	if ct := rec.Header().Get("Content-Type"); ct != "application/json" {
		t.Errorf("Content-Type = %q, want JSON error before SSE", ct)
	}
	if ra := rec.Header().Get("Retry-After"); ra != "60" {
		t.Errorf("Retry-After = %q, want 60", ra)
	}
	if strings.Contains(rec.Body.String(), "event:") {
		t.Errorf("quota error wrote SSE: %s", rec.Body.String())
	}
	var errBody struct {
		Error string `json:"error"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &errBody); err != nil ||
		errBody.Error != "usage limit reached for this plan; try again later" {
		t.Errorf("quota error body = %s, err = %v", rec.Body.String(), err)
	}
	if provider.calls != 1 {
		t.Errorf("provider calls = %d, want 1 on denied stream", provider.calls)
	}
}

func TestStreamingTokenMeteringEstimatesMissingUsage(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	q := metering.NewQuota(store)
	s, _, _, _ := meteringTestServer(t, store, m, q,
		WithResourcePolicy(func(entitlements.Entitlement) entitlements.ResourceLimits {
			return entitlements.ResourceLimits{AIRequestsDaily: 10, AITokensDaily: 100000}
		}))
	req := httptest.NewRequest(http.MethodPost, "/api/ai/assistant", strings.NewReader(`{"message":"hi","stream":true}`))
	req.RemoteAddr = "198.51.100.10:1234"
	aiReq := ai.Request{Messages: []ai.Message{{Role: ai.RoleUser, Content: "hi"}}, MaxTokens: 100}

	if prompt, output := completionTokenCounts(aiReq, ai.Response{Text: "ignored", PromptTokens: 100, OutputTokens: 50}); prompt != 100 || output != 50 {
		t.Errorf("reported token counts changed: prompt=%d output=%d", prompt, output)
	}

	budget, ok := s.beginAIStream(httptest.NewRecorder(), req, false, aiReq)
	if !ok {
		t.Fatal("beginAIStream denied a request within quota")
	}
	stream := &fakeAIStreamCompleter{res: ai.Result{Response: ai.Response{Text: "hello world", Model: "m"}}}
	if _, err := s.completeAIStream(req, budget, stream, nil); err != nil {
		t.Fatalf("completeAIStream: %v", err)
	}
	if stream.calls != 1 {
		t.Fatalf("stream calls = %d, want 1", stream.calls)
	}
	day := time.Now().UTC().Format("2006-01-02")
	tokenTotal := func() int64 {
		rows, err := store.UsageTotals(context.Background(), day, day)
		if err != nil {
			t.Fatalf("totals: %v", err)
		}
		var total int64
		for _, r := range rows {
			if r.Metric == metering.MetricAITokens && r.SubjectKind == storage.UsageSubjectSystem {
				total += r.Value
			}
		}
		return total
	}
	// "hi" estimates to 1 prompt token and "hello world" to 2 output tokens.
	if got := tokenTotal(); got != 3 {
		t.Fatalf("reconciled token usage = %d, want estimated 3", got)
	}

	// A failed stream releases the reservation.
	budget, ok = s.beginAIStream(httptest.NewRecorder(), req, false, aiReq)
	if !ok {
		t.Fatal("second beginAIStream denied within quota")
	}
	failing := &fakeAIStreamCompleter{err: errors.New("stream broke")}
	if _, err := s.completeAIStream(req, budget, failing, nil); err == nil {
		t.Fatal("failing stream returned nil error")
	}
	if got := tokenTotal(); got != 3 {
		t.Errorf("failed stream left %d token units, want 3", got)
	}
}

func TestSharedAIQuotaCoversRoutedAndCourseMapPaths(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	q := metering.NewQuota(store)
	s, _, repo, authSvc := meteringTestServer(t, store, m, q, WithResourcePolicy(func(ent entitlements.Entitlement) entitlements.ResourceLimits {
		return entitlements.ResourceLimits{AITokensDaily: 700, CourseAIMapsDaily: 1, CourseAIMapsMonthly: 1}
	}))
	user, _ := repo.CreateUser("Routed", "routed-user-"+time.Now().Format("150405.000000"), "hash")
	tok, _ := authSvc.IssueSessionToken(user.ID)
	_ = tok
	ctx := context.WithValue(context.Background(), authStudentKey{}, user.ID)
	comp := &fakeAICompleter{res: ai.Result{Response: ai.Response{PromptTokens: 100, OutputTokens: 50}}}
	aiReq := ai.Request{Messages: []ai.Message{{Role: ai.RoleUser, Content: "hi"}}, MaxTokens: 100}
	for i := 0; i < 2; i++ {
		if _, err := s.callSharedAIForStudent(ctx, user.ID, comp, aiReq); err != nil {
			t.Fatalf("routed shared call %d: %v", i+1, err)
		}
	}
	if comp.calls != 2 {
		t.Fatalf("completer calls = %d, want 2", comp.calls)
	}
	if ok, err := s.reserveQuotaForStudent(ctx, user.ID, metering.MetricCourseAIMaps); err != nil || !ok {
		t.Fatalf("first course map quota: ok=%v err=%v", ok, err)
	}
	if ok, err := s.reserveQuotaForStudent(ctx, user.ID, metering.MetricCourseAIMaps); err != nil || ok {
		t.Fatalf("second course map quota: ok=%v err=%v, want denial", ok, err)
	}
}

func TestAdminInfrastructureReportEmptyArrays(t *testing.T) {
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("store: %v", err)
	}
	t.Cleanup(func() { store.Close() })
	server := New(nil, store, nil)
	rec := httptest.NewRecorder()
	server.handleAdminInfrastructure(rec, httptest.NewRequest("GET", "/api/admin/infrastructure?range=30d", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("report = %d %s", rec.Code, rec.Body.String())
	}
	var body struct {
		Usage struct {
			Totals  json.RawMessage `json:"totals"`
			Daily   json.RawMessage `json:"daily"`
			Monthly json.RawMessage `json:"monthly"`
			Gauges  json.RawMessage `json:"gauges"`
		} `json:"usage"`
		Cost struct {
			Actual struct {
				Records json.RawMessage `json:"records"`
			} `json:"actual_provider_reported"`
		} `json:"cost"`
		Imported     json.RawMessage `json:"imported_usage_samples"`
		UsageSummary struct {
			Providers json.RawMessage `json:"providers"`
		} `json:"imported_usage"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode report: %v", err)
	}
	for name, raw := range map[string]json.RawMessage{
		"usage.totals":                  body.Usage.Totals,
		"usage.daily":                   body.Usage.Daily,
		"usage.monthly":                 body.Usage.Monthly,
		"usage.gauges":                  body.Usage.Gauges,
		"cost.actual_provider_reported": body.Cost.Actual.Records,
		"imported_usage_samples":        body.Imported,
		"imported_usage.providers":      body.UsageSummary.Providers,
	} {
		if string(raw) != "[]" {
			t.Errorf("%s = %s, want [] not null", name, raw)
		}
	}
}

func TestAdminInfrastructureSummarizesImportedProviderUsage(t *testing.T) {
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("store: %v", err)
	}
	t.Cleanup(func() { store.Close() })
	ctx := context.Background()
	now := time.Now().UTC()
	periodStart := now.AddDate(0, 0, -5).Format("2006-01-02")
	billingEnd := now.AddDate(0, 0, -2).Format("2006-01-02")
	latestDay := now.AddDate(0, 0, -1).Format("2006-01-02")
	for _, sample := range []storage.InfraUsageSample{
		{
			Provider: "upstash", Resource: "redis", Metric: "month_to_date_billing_usd",
			PeriodStart: periodStart, PeriodEnd: billingEnd, Value: 12.5,
			Unit: "USD", Source: "upstash_developer_api",
		},
		{
			Provider: "upstash", Resource: "redis", Metric: "month_to_date_billing_usd",
			PeriodStart: periodStart, PeriodEnd: latestDay, Value: 13.75,
			Unit: "USD", Source: "upstash_developer_api",
		},
		{
			Provider: "upstash", Resource: "redis", Metric: "daily_net_commands",
			PeriodStart: latestDay, PeriodEnd: latestDay, Value: 4200,
			Unit: "commands", Source: "upstash_developer_api",
		},
		{
			Provider: "upstash", Resource: "redis", Metric: "month_to_date_requests",
			PeriodStart: periodStart, PeriodEnd: latestDay, Value: 500000,
			Unit: "requests", Source: "upstash_developer_api",
		},
		{
			Provider: "neon", Resource: "postgres", Metric: "compute_cu_hours",
			PeriodStart: latestDay, PeriodEnd: latestDay, Value: 2,
			Unit: "cu_hours", Source: "neon_consumption_history_v2",
		},
	} {
		if inserted, err := store.RecordInfraUsageSample(ctx, sample); err != nil || !inserted {
			t.Fatalf("record %s/%s: inserted=%v err=%v", sample.Provider, sample.Metric, inserted, err)
		}
	}
	server := New(nil, store, nil)
	rec := httptest.NewRecorder()
	server.handleAdminInfrastructure(rec, httptest.NewRequest("GET", "/api/admin/infrastructure?range=30d", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("report = %d %s", rec.Code, rec.Body.String())
	}
	var body struct {
		Cost struct {
			Actual struct {
				AmountMinor int64 `json:"amount_minor"`
			} `json:"actual_provider_reported"`
		} `json:"cost"`
		ImportedUsage struct {
			SampleCount int `json:"sample_count"`
			Providers   []struct {
				Provider    string `json:"provider"`
				SampleCount int    `json:"sample_count"`
				Latest      []struct {
					Metric      string  `json:"metric"`
					Value       float64 `json:"value"`
					Unit        string  `json:"unit"`
					PeriodStart string  `json:"period_start"`
					PeriodEnd   string  `json:"period_end"`
					Source      string  `json:"source"`
				} `json:"latest"`
			} `json:"providers"`
		} `json:"imported_usage"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if body.Cost.Actual.AmountMinor != 0 {
		t.Fatalf("provider usage snapshots leaked into actual bills: %d", body.Cost.Actual.AmountMinor)
	}
	if body.ImportedUsage.SampleCount != 5 || len(body.ImportedUsage.Providers) != 2 {
		t.Fatalf("imported usage summary = %+v", body.ImportedUsage)
	}
	if body.ImportedUsage.Providers[0].Provider != "neon" || body.ImportedUsage.Providers[1].Provider != "upstash" {
		t.Fatalf("provider order = %+v", body.ImportedUsage.Providers)
	}
	upstash := body.ImportedUsage.Providers[1]
	if upstash.SampleCount != 4 || len(upstash.Latest) != 3 {
		t.Fatalf("upstash summary = %+v", upstash)
	}
	latest := map[string]float64{}
	for _, point := range upstash.Latest {
		latest[point.Metric] = point.Value
		if point.PeriodStart == "" || point.PeriodEnd == "" || point.Unit == "" || point.Source != "upstash_developer_api" {
			t.Errorf("incomplete usage point: %+v", point)
		}
	}
	if latest["month_to_date_billing_usd"] != 13.75 || latest["daily_net_commands"] != 4200 || latest["month_to_date_requests"] != 500000 {
		t.Fatalf("latest upstash values = %+v", latest)
	}
}

func TestAdminInfrastructureActiveDailyTrend(t *testing.T) {
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("store: %v", err)
	}
	t.Cleanup(func() { store.Close() })
	now := time.Now().UTC()
	day := now.Format("2006-01-02")
	month := now.Format("2006-01")
	ctx := context.Background()
	if err := store.AddUsage(ctx, []storage.UsageDelta{
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectUser, SubjectHash: "u1", Plan: metering.PlanFree, Metric: metering.MetricAPIRequests, Value: 2},
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectAnonymous, SubjectHash: "guest1", Metric: metering.MetricAPIRequests, Value: 1},
	}); err != nil {
		t.Fatalf("seed usage: %v", err)
	}
	server := New(nil, store, nil)
	rec := httptest.NewRecorder()
	server.handleAdminInfrastructure(rec, httptest.NewRequest("GET", "/api/admin/infrastructure?range=7d", nil))
	if rec.Code != http.StatusOK {
		t.Fatalf("report = %d %s", rec.Code, rec.Body.String())
	}
	var body struct {
		Usage struct {
			ActiveDaily []storage.UsageDayActive `json:"active_daily"`
		} `json:"usage"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if len(body.Usage.ActiveDaily) != 7 {
		t.Fatalf("active_daily points = %d, want 7: %+v", len(body.Usage.ActiveDaily), body.Usage.ActiveDaily)
	}
	last := body.Usage.ActiveDaily[len(body.Usage.ActiveDaily)-1]
	if last.Day != day || last.Registered != 1 || last.Anonymous != 1 || last.Active != 2 {
		t.Errorf("last active point = %+v", last)
	}
	if body.Usage.ActiveDaily[0].Active != 0 {
		t.Errorf("first active point = %+v, want 0 active", body.Usage.ActiveDaily[0])
	}
}

func TestAdminInfrastructureReportAndImport(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	s, _, _, _ := meteringTestServer(t, store, m, metering.NewQuota(store))
	ctx := context.Background()
	day := time.Now().UTC().Format("2006-01-02")
	month := time.Now().UTC().Format("2006-01")
	if err := store.AddUsage(ctx, []storage.UsageDelta{
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectUser, SubjectHash: "u1", Plan: metering.PlanFree, Metric: metering.MetricAPIRequests, Value: 10},
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectUser, SubjectHash: "u2", Plan: metering.PlanPlus, Metric: metering.MetricAPIRequests, Value: 5},
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectSystem, Metric: metering.MetricAIRequests, Value: 2},
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectSystem, Metric: metering.MetricAIPromptTokens, Value: 1000},
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectSystem, Metric: metering.MetricAIOutputTokens, Value: 500},
	}); err != nil {
		t.Fatalf("seed usage: %v", err)
	}
	rec := httptest.NewRecorder()
	s.handleAdminInfrastructure(rec, httptest.NewRequest("GET", "/api/admin/infrastructure?range=30d", nil))
	if rec.Code != 200 {
		t.Fatalf("report = %d %s", rec.Code, rec.Body.String())
	}
	var body map[string]any
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("decode report: %v", err)
	}
	labels, _ := body["labels"].(map[string]any)
	if labels == nil || labels["estimated"] == nil || labels["actual_provider_reported"] == nil || labels["allocated_per_user"] == nil {
		t.Errorf("report must label actual, estimated and allocated cost: %v", labels)
	}
	costBody, _ := body["cost"].(map[string]any)
	if costBody == nil || costBody["estimated_monthly"] == nil {
		t.Errorf("missing estimated cost: %v", costBody)
	}
	// Import one actual billing record and confirm the report reflects it.
	importBody := `{"provider":"fly","period_start":"` + day + `","period_end":"` + day + `","currency":"USD","amount_minor":1234,"category":"compute","source":"test invoice"}`
	rec = httptest.NewRecorder()
	req := httptest.NewRequest("POST", "/api/admin/infrastructure/billing", strings.NewReader(importBody))
	req.Header.Set("Content-Type", "application/json")
	s.handleAdminInfrastructureBilling(rec, req)
	if rec.Code != 200 {
		t.Fatalf("import billing = %d %s", rec.Code, rec.Body.String())
	}
	rec = httptest.NewRecorder()
	s.handleAdminInfrastructure(rec, httptest.NewRequest("GET", "/api/admin/infrastructure?range=30d", nil))
	var after map[string]any
	_ = json.Unmarshal(rec.Body.Bytes(), &after)
	costAfter, _ := after["cost"].(map[string]any)
	actual, _ := costAfter["actual_provider_reported"].(map[string]any)
	if actual == nil || actual["amount_minor"].(float64) != 1234 {
		t.Errorf("actual billing not reflected: %v", actual)
	}
}

func TestAdminInfrastructureBudgetTrackingConfiguredAndUnconfigured(t *testing.T) {
	store, err := storage.NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatalf("store: %v", err)
	}
	t.Cleanup(func() { store.Close() })
	now := time.Now().UTC()
	monthStart := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
	monthEnd := monthStart.AddDate(0, 1, -1)
	prevEnd := monthStart.AddDate(0, 0, -1)
	prevStart := time.Date(prevEnd.Year(), prevEnd.Month(), 1, 0, 0, 0, 0, time.UTC)
	ctx := context.Background()
	infra := store
	if _, err := infra.RecordInfraBillingRecord(ctx, storage.InfraBillingRecord{
		Provider: "fly", PeriodStart: monthStart.Format("2006-01-02"), PeriodEnd: monthEnd.Format("2006-01-02"),
		Currency: "USD", AmountMinor: 1500, Category: "compute", Source: "test current month",
	}); err != nil {
		t.Fatalf("record current month bill: %v", err)
	}
	if _, err := infra.RecordInfraBillingRecord(ctx, storage.InfraBillingRecord{
		Provider: "fly", PeriodStart: prevStart.Format("2006-01-02"), PeriodEnd: prevEnd.Format("2006-01-02"),
		Currency: "USD", AmountMinor: 9900, Category: "compute", Source: "test prior month",
	}); err != nil {
		t.Fatalf("record prior month bill: %v", err)
	}
	server := New(nil, store, nil)

	type budgetTrackingBody struct {
		Cost struct {
			MonthlyBudgetUSD float64 `json:"monthly_budget_usd"`
			BudgetExceeded   bool    `json:"budget_exceeded"`
			EstimatedMonthly struct {
				TotalUSD float64 `json:"total_usd"`
			} `json:"estimated_monthly"`
			BudgetTracking struct {
				Configured                  bool    `json:"configured"`
				Status                      string  `json:"status"`
				MonthlyBudgetUSD            float64 `json:"monthly_budget_usd"`
				EstimatedMonthlyUSD         float64 `json:"estimated_monthly_usd"`
				RemainingUSD                float64 `json:"remaining_usd"`
				OverBudgetUSD               float64 `json:"over_budget_usd"`
				UsedPercent                 float64 `json:"used_percent"`
				CalendarMonth               string  `json:"calendar_month"`
				MonthStart                  string  `json:"month_start"`
				MonthEnd                    string  `json:"month_end"`
				DaysInMonth                 int     `json:"days_in_month"`
				DaysElapsed                 int     `json:"days_elapsed"`
				DaysRemaining               int     `json:"days_remaining"`
				CalendarProgressPercent     float64 `json:"calendar_progress_percent"`
				ImportedRecordsCurrentMonth struct {
					AmountMinor int64  `json:"amount_minor"`
					RecordCount int    `json:"record_count"`
					Note        string `json:"note"`
				} `json:"imported_records_current_month"`
			} `json:"budget_tracking"`
		} `json:"cost"`
	}
	get := func() budgetTrackingBody {
		t.Helper()
		rec := httptest.NewRecorder()
		server.handleAdminInfrastructure(rec, httptest.NewRequest("GET", "/api/admin/infrastructure?range=30d", nil))
		if rec.Code != http.StatusOK {
			t.Fatalf("report = %d %s", rec.Code, rec.Body.String())
		}
		var body budgetTrackingBody
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Fatalf("decode: %v", err)
		}
		return body
	}

	t.Setenv("MATHUA_MONTHLY_BUDGET_USD", "")
	unconfigured := get().Cost
	bt := unconfigured.BudgetTracking
	if unconfigured.MonthlyBudgetUSD != 0 || unconfigured.BudgetExceeded {
		t.Errorf("unconfigured backward-compatible fields = %+v", unconfigured)
	}
	if bt.Configured || bt.Status != "not_configured" || bt.RemainingUSD != 0 || bt.OverBudgetUSD != 0 || bt.UsedPercent != 0 {
		t.Errorf("unconfigured budget tracking = %+v", bt)
	}
	if bt.CalendarMonth != now.Format("2006-01") || bt.MonthStart != monthStart.Format("2006-01-02") || bt.MonthEnd != monthEnd.Format("2006-01-02") {
		t.Errorf("calendar range = %+v", bt)
	}
	if bt.DaysInMonth != monthEnd.Day() || bt.DaysElapsed != now.Day() || bt.DaysRemaining != monthEnd.Day()-now.Day() {
		t.Errorf("calendar days = %+v", bt)
	}
	if bt.ImportedRecordsCurrentMonth.AmountMinor != 1500 || bt.ImportedRecordsCurrentMonth.RecordCount != 1 {
		t.Errorf("current month imported records = %+v", bt.ImportedRecordsCurrentMonth)
	}
	if bt.ImportedRecordsCurrentMonth.Note == "" {
		t.Error("current month imported records note is empty")
	}

	t.Setenv("MATHUA_MONTHLY_BUDGET_USD", "1000")
	within := get().Cost
	if !within.BudgetTracking.Configured || within.BudgetTracking.Status != "within_budget" || within.BudgetExceeded {
		t.Errorf("within budget tracking = %+v", within)
	}
	if math.Abs(within.BudgetTracking.MonthlyBudgetUSD-1000) > 0.001 {
		t.Errorf("monthly budget = %v", within.BudgetTracking.MonthlyBudgetUSD)
	}
	if math.Abs(within.BudgetTracking.EstimatedMonthlyUSD-within.EstimatedMonthly.TotalUSD) > 0.01 {
		t.Errorf("estimated monthly = %v, cost estimate = %v", within.BudgetTracking.EstimatedMonthlyUSD, within.EstimatedMonthly.TotalUSD)
	}
	if within.BudgetTracking.RemainingUSD <= 0 || within.BudgetTracking.OverBudgetUSD != 0 || within.BudgetTracking.UsedPercent <= 0 {
		t.Errorf("within amounts = %+v", within.BudgetTracking)
	}

	t.Setenv("MATHUA_MONTHLY_BUDGET_USD", "1")
	over := get().Cost
	if !over.BudgetTracking.Configured || over.BudgetTracking.Status != "over_budget" || !over.BudgetExceeded {
		t.Errorf("over budget tracking = %+v", over)
	}
	if over.BudgetTracking.RemainingUSD != 0 || over.BudgetTracking.OverBudgetUSD <= 0 || over.BudgetTracking.UsedPercent <= 100 {
		t.Errorf("over amounts = %+v", over.BudgetTracking)
	}
}

func TestCourseUploadsQuotaExemptsStaffAndAppliesToURLImports(t *testing.T) {
	store, _ := storage.NewSQLiteStore(":memory:")
	t.Cleanup(func() { store.Close() })
	m := metering.New(store, metering.Options{FlushInterval: time.Hour})
	q := metering.NewQuota(store)
	s, _, repo, _ := meteringTestServer(t, store, m, q, WithResourcePolicy(func(ent entitlements.Entitlement) entitlements.ResourceLimits {
		if ent.Premium {
			return entitlements.ResourceLimits{CourseUploadsDaily: 1}
		}
		return entitlements.ResourceLimits{CourseUploadsDaily: 0}
	}))

	// Admin account bypasses the daily course upload cap.
	admin, err := repo.CreateUser("Admin", "admin-cm-quota-"+time.Now().Format("150405.000000"), "hash")
	if err != nil {
		t.Fatalf("create admin: %v", err)
	}
	if err := repo.SetStudentRole(admin.ID, storage.RoleAdmin); err != nil {
		t.Fatalf("set role: %v", err)
	}
	for i := 0; i < 3; i++ {
		req := httptest.NewRequest(http.MethodPost, "/api/course-mapper/documents", nil)
		ctx := context.WithValue(req.Context(), authStudentKey{}, admin.ID)
		ctx = context.WithValue(ctx, authGuestKey{}, false)
		rec := httptest.NewRecorder()
		if !s.reserveQuota(rec, req.WithContext(ctx), metering.MetricCourseUploads) {
			t.Fatalf("admin course upload %d was denied: %d %s", i+1, rec.Code, rec.Body.String())
		}
	}

	// Regular Plus learner is capped consistently across upload and URL import.
	plusUser, err := repo.CreateUser("Plus", "plus-cm-quota-"+time.Now().Format("150405.000000"), "hash")
	if err != nil {
		t.Fatalf("create plus user: %v", err)
	}
	if _, err := repo.(storage.EntitlementStore).SetEntitlement(storage.EntitlementRecord{
		StudentID: plusUser.ID, Plan: "premium", Status: "active", ValidUntil: time.Now().UTC().Add(24 * time.Hour),
	}); err != nil {
		t.Fatalf("set entitlement: %v", err)
	}
	req1 := httptest.NewRequest(http.MethodPost, "/api/course-mapper/documents", nil)
	ctx := context.WithValue(req1.Context(), authStudentKey{}, plusUser.ID)
	ctx = context.WithValue(ctx, authGuestKey{}, false)
	rec1 := httptest.NewRecorder()
	if !s.reserveQuota(rec1, req1.WithContext(ctx), metering.MetricCourseUploads) {
		t.Fatalf("first Plus upload should pass: %d %s", rec1.Code, rec1.Body.String())
	}
	req2 := httptest.NewRequest(http.MethodPost, "/api/course-mapper/documents/from-url", strings.NewReader(`{"url":"https://example.com/syllabus.pdf"}`))
	rec2 := httptest.NewRecorder()
	s.handleCourseMapperFromURL(rec2, req2.WithContext(ctx), plusUser.ID)
	if rec2.Code != http.StatusTooManyRequests {
		t.Fatalf("second Plus import via URL status = %d, want 429; body=%s", rec2.Code, rec2.Body.String())
	}
}
