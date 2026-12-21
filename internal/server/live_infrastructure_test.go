package server

import (
	"encoding/base64"
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func clearLiveInfrastructureEnv(t *testing.T) {
	t.Helper()
	for _, key := range []string{
		"MATHUA_LIVE_FLY_TOKEN",
		"MATHUA_LIVE_FLY_APPS",
		"MATHUA_LIVE_NEON_API_KEY",
		"MATHUA_LIVE_NEON_PROJECT_ID",
		"MATHUA_LIVE_NEON_ORG_ID",
		"MATHUA_LIVE_NEON_BRANCHES",
		"UPSTASH_EMAIL",
		"UPSTASH_API_KEY",
		"UPSTASH_DATABASE_ID",
	} {
		t.Setenv(key, "")
	}
}

func TestAdminLiveInfrastructureRequiresAdminAndDoesNotCallUnconfiguredProviders(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	var calls atomic.Int32
	provider := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		calls.Add(1)
		http.Error(w, "unexpected provider call", http.StatusInternalServerError)
	}))
	defer provider.Close()

	e := newAdminEnv(t)
	e.srv.liveInfra.baseURLs = liveInfrastructureBaseURLs{
		Fly:     provider.URL + "/v1",
		Neon:    provider.URL + "/api/v2",
		Upstash: provider.URL + "/v2",
	}

	if rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", "", ""); rec.Code != http.StatusUnauthorized {
		t.Errorf("unauthenticated = %d, want 401", rec.Code)
	}
	if rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.studentTok, ""); rec.Code != http.StatusForbidden {
		t.Errorf("learner = %d, want 403", rec.Code)
	}
	if rec := e.do(t, http.MethodPost, "/api/admin/infrastructure/live", e.adminTok, ""); rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("POST = %d, want 405", rec.Code)
	}
	rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.adminTok, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("admin = %d %s", rec.Code, rec.Body.String())
	}
	if calls.Load() != 0 {
		t.Fatalf("unconfigured providers called %d times, want 0", calls.Load())
	}
	if got := rec.Header().Get("Cache-Control"); got != "private, no-store" {
		t.Errorf("Cache-Control = %q, want private, no-store", got)
	}
	if got := rec.Header().Get("Content-Type"); !strings.HasPrefix(got, "application/json") {
		t.Errorf("Content-Type = %q, want application/json", got)
	}
	var out adminLiveInfrastructureResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatalf("decode: %v", err)
	}
	if _, err := time.Parse(time.RFC3339, out.GeneratedAt); err != nil {
		t.Errorf("generated_at = %q: %v", out.GeneratedAt, err)
	}
	for _, key := range []string{"scope", "not_billing", "credentials"} {
		if strings.TrimSpace(out.Notes[key]) == "" {
			t.Errorf("notes.%s is missing", key)
		}
	}
	if out.Providers.Fly.Configured || out.Providers.Fly.Available || out.Providers.Fly.Error != "" {
		t.Errorf("fly unconfigured = %+v", out.Providers.Fly)
	}
	if out.Providers.Fly.Apps == nil || len(out.Providers.Fly.Apps) != 0 {
		t.Errorf("fly apps = %#v, want []", out.Providers.Fly.Apps)
	}
	if out.Providers.Fly.AppsSummary.Regions == nil || out.Providers.Fly.AppsSummary.ReleaseVersions == nil ||
		out.Providers.Fly.AppsSummary.Images == nil || out.Providers.Fly.AppsSummary.ByRole == nil {
		t.Errorf("fly apps_summary arrays must be non-nil: %+v", out.Providers.Fly.AppsSummary)
	}
	if out.Providers.Neon.Configured || out.Providers.Neon.Available || out.Providers.Neon.Error != "" {
		t.Errorf("neon unconfigured = %+v", out.Providers.Neon)
	}
	if out.Providers.Neon.Endpoints == nil || len(out.Providers.Neon.Endpoints) != 0 {
		t.Errorf("neon endpoints = %#v, want []", out.Providers.Neon.Endpoints)
	}
	if out.Providers.Upstash.Configured || out.Providers.Upstash.Available || out.Providers.Upstash.Error != "" {
		t.Errorf("upstash unconfigured = %+v", out.Providers.Upstash)
	}
	if out.Providers.Upstash.Database != nil {
		t.Errorf("upstash database = %+v, want nil", out.Providers.Upstash.Database)
	}
}

func TestAdminLiveInfrastructureAggregatesSafeProviderMetadata(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	const (
		flyToken       = "fly-sentinel-token"
		neonKey        = "neon-sentinel-key"
		upstashEmail   = "owner@example.com"
		upstashKey     = "upstash-sentinel-key"
		upstashDBID    = "96ad0856-03b1-4ee7-9666-e81abd0349e1"
		neonProjectID  = "delicate-dawn-54854667"
		envSecret      = "env-sentinel-value"
		metadataSecret = "metadata-sentinel-value"
	)
	t.Setenv("MATHUA_LIVE_FLY_TOKEN", flyToken)
	t.Setenv("MATHUA_LIVE_NEON_API_KEY", neonKey)
	t.Setenv("MATHUA_LIVE_NEON_PROJECT_ID", neonProjectID)
	t.Setenv("UPSTASH_EMAIL", upstashEmail)
	t.Setenv("UPSTASH_API_KEY", upstashKey)
	t.Setenv("UPSTASH_DATABASE_ID", upstashDBID)

	const flyMathua = `[
		{
			"id": "m-web-1",
			"state": "started",
			"region": "ams",
			"config": {
				"image": "registry.fly.io/mathua:deployment-1200",
				"env": {"DATABASE_URL": "postgres://user:pass@db/mathua", "SECRET": "` + envSecret + `"},
				"guest": {"cpu_kind": "performance", "cpus": 2, "memory_mb": 4096},
				"metadata": {
					"fly_process_group": "web",
					"fly_release_version": "v1200",
					"unused_secret": "` + metadataSecret + `"
				}
			}
		},
		{
			"id": "m-web-2",
			"state": "stopped",
			"region": "ams",
			"config": {
				"image": "registry.fly.io/mathua:deployment-1200",
				"guest": {"cpu_kind": "performance", "cpus": 2, "memory_mb": 4096},
				"metadata": {"fly_process_group": "web", "fly_release_version": "v1200"}
			}
		},
		{
			"id": "m-web-3",
			"state": "starting",
			"region": "ams",
			"config": {
				"image": "registry.fly.io/mathua:deployment-1200@sha256:abcdef",
				"guest": {"cpu_kind": "performance", "cpus": 2, "memory_mb": 4096},
				"metadata": {"fly_process_group": "web", "fly_release_version": "v1200"}
			}
		},
		{
			"id": "m-worker-1",
			"state": "started",
			"region": "fra",
			"config": {
				"image": "registry.fly.io/mathua-worker:deployment-1199",
				"guest": {"cpu_kind": "shared", "cpus": 1, "memory_mb": 2048},
				"metadata": {"fly_process_group": "worker", "fly_release_version": "v1199"}
			}
		}
	]`
	const flySympy = `{
		"machines": [
			{
				"id": "m-sympy-1",
				"state": "started",
				"region": "ams",
				"config": {
					"image": "registry.fly.io/mathua-sympy:deployment-1201",
					"guest": {"cpu_kind": "performance", "cpus": 2, "memory_mb": 4096},
					"metadata": {"fly_process_group": "sympy-worker", "fly_release_version": "v1201"}
				}
			}
		]
	}`

	var flyCalls atomic.Int32
	flyServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "method sentinel", http.StatusMethodNotAllowed)
			return
		}
		if r.Header.Get("Authorization") != "Bearer "+flyToken {
			http.Error(w, "auth sentinel", http.StatusUnauthorized)
			return
		}
		switch r.URL.Path {
		case "/v1/apps/mathua/machines":
			flyCalls.Add(1)
			w.Header().Set("Content-Type", "application/json")
			_, _ = io.WriteString(w, flyMathua)
		case "/v1/apps/mathua-sympy/machines":
			flyCalls.Add(1)
			w.Header().Set("Content-Type", "application/json")
			_, _ = io.WriteString(w, flySympy)
		default:
			http.NotFound(w, r)
		}
	}))
	defer flyServer.Close()

	const neonBody = `{
		"endpoints": [
			{
				"id": "ep-prod",
				"branch_id": "br-prod",
				"type": "read_write",
				"current_state": "active",
				"region_id": "aws-eu-central-1",
				"autoscaling_limit_min_cu": 0.25,
				"autoscaling_limit_max_cu": 8,
				"suspend_timeout_seconds": 0,
				"pooler_enabled": false,
				"disabled": false,
				"host": "ep-prod.example.neon.tech",
				"proxy_host": "ep-prod.pooler.example.neon.tech",
				"connection_uri": "postgres://user:neon-sentinel-password@ep-prod.example.neon.tech/mathua",
				"password": "neon-sentinel-password"
			},
			{
				"id": "ep-stage",
				"branch_id": "br-stage",
				"type": "read_write",
				"current_state": "suspended",
				"region_id": "aws-eu-central-1",
				"autoscaling_limit_min_cu": 0.25,
				"autoscaling_limit_max_cu": 4,
				"suspend_timeout_seconds": 300,
				"pooler_enabled": true,
				"disabled": false
			},
			{
				"id": "ep-idle",
				"branch_id": "br-prod",
				"type": "read_only",
				"current_state": "init",
				"region_id": "aws-eu-central-1",
				"autoscaling_limit_min_cu": 0.25,
				"autoscaling_limit_max_cu": 2,
				"suspend_timeout_seconds": 60,
				"pooler_enabled": false,
				"disabled": true
			}
		]
	}`
	neonServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet || r.URL.Path != "/api/v2/projects/"+neonProjectID+"/endpoints" {
			http.Error(w, "path sentinel", http.StatusNotFound)
			return
		}
		if r.Header.Get("Authorization") != "Bearer "+neonKey {
			http.Error(w, "auth sentinel", http.StatusUnauthorized)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, neonBody)
	}))
	defer neonServer.Close()

	const upstashBody = `{
		"database_id": "` + upstashDBID + `",
		"database_name": "mathua-prod",
		"database_type": "Pay as You Go",
		"type": "Redis",
		"plan": "pay-as-you-go",
		"state": "active",
		"region": "eu-west-1",
		"tls": true,
		"max_requests_limit": 500000,
		"max_bandwidth": 104857600,
		"budget": 12.5,
		"max_clients": 1000,
		"max_entry_size": 1048576,
		"eviction": false,
		"prod_pack_enabled": true,
		"rest_token": "rest-token-sentinel",
		"read_only_rest_token": "read-only-rest-token-sentinel",
		"password": "upstash-password-sentinel",
		"user_email": "` + upstashEmail + `",
		"endpoint": "eu1-mathua-prod.upstash.io"
	}`
	var upstashCalls atomic.Int32
	upstashServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet || r.URL.Path != "/v2/redis/database/"+upstashDBID {
			http.Error(w, "path sentinel", http.StatusNotFound)
			return
		}
		if r.URL.Query().Get("credentials") != "hide" {
			http.Error(w, "credentials sentinel", http.StatusBadRequest)
			return
		}
		user, pass, ok := r.BasicAuth()
		if !ok || user != upstashEmail || pass != upstashKey {
			http.Error(w, "auth sentinel", http.StatusUnauthorized)
			return
		}
		wantAuth := "Basic " + base64.StdEncoding.EncodeToString([]byte(upstashEmail+":"+upstashKey))
		if got := r.Header.Get("Authorization"); got != wantAuth {
			http.Error(w, "auth header sentinel", http.StatusUnauthorized)
			return
		}
		upstashCalls.Add(1)
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, upstashBody)
	}))
	defer upstashServer.Close()

	e := newAdminEnv(t)
	e.srv.liveInfra.baseURLs = liveInfrastructureBaseURLs{
		Fly:     flyServer.URL + "/v1",
		Neon:    neonServer.URL + "/api/v2",
		Upstash: upstashServer.URL + "/v2",
	}
	rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.adminTok, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("admin = %d %s", rec.Code, rec.Body.String())
	}
	body := rec.Body.String()
	for _, forbidden := range []string{
		flyToken,
		neonKey,
		upstashKey,
		upstashEmail,
		envSecret,
		metadataSecret,
		"rest-token-sentinel",
		"read-only-rest-token-sentinel",
		"upstash-password-sentinel",
		"neon-sentinel-password",
		"postgres://",
		"registry.fly.io",
		"eu1-mathua-prod.upstash.io",
		"ep-prod.example.neon.tech",
		"ep-prod.pooler.example.neon.tech",
	} {
		if strings.Contains(body, forbidden) {
			t.Errorf("live infrastructure response leaked %q", forbidden)
		}
	}
	if flyCalls.Load() != 2 || upstashCalls.Load() != 1 {
		t.Errorf("provider calls fly=%d upstash=%d, want 2 and 1", flyCalls.Load(), upstashCalls.Load())
	}

	var out adminLiveInfrastructureResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatalf("decode: %v", err)
	}
	fly := out.Providers.Fly
	if !fly.Configured || !fly.Available || fly.Error != "" {
		t.Fatalf("fly status = %+v", fly)
	}
	if len(fly.Apps) != 2 || fly.Apps[0].App != "mathua" || fly.Apps[1].App != "mathua-sympy" {
		t.Fatalf("fly apps = %+v", fly.Apps)
	}
	mathua := fly.Apps[0]
	if !mathua.Available || mathua.Error != "" || len(mathua.Machines) != 4 {
		t.Fatalf("mathua app = %+v", mathua)
	}
	if mathua.Summary.Total != 4 || mathua.Summary.Started != 2 || mathua.Summary.Stopped != 1 || mathua.Summary.Other != 1 {
		t.Errorf("mathua summary = %+v", mathua.Summary)
	}
	if len(mathua.Summary.Regions) != 2 || mathua.Summary.Regions[0] != "ams" || mathua.Summary.Regions[1] != "fra" {
		t.Errorf("mathua regions = %v", mathua.Summary.Regions)
	}
	if len(mathua.Summary.ReleaseVersions) != 2 || mathua.Summary.ReleaseVersions[0] != "v1199" || mathua.Summary.ReleaseVersions[1] != "v1200" {
		t.Errorf("mathua releases = %v", mathua.Summary.ReleaseVersions)
	}
	for _, image := range mathua.Summary.Images {
		if strings.Contains(image, "registry.fly.io") {
			t.Errorf("image tag kept registry host: %q", image)
		}
	}
	roles := map[string]liveFlyRoleCount{}
	for _, row := range mathua.Summary.ByRole {
		roles[row.Role] = row
	}
	if roles["web"] != (liveFlyRoleCount{Role: "web", Total: 3, Started: 1, Stopped: 1, Other: 1}) {
		t.Errorf("web role counts = %+v", roles["web"])
	}
	if roles["worker"] != (liveFlyRoleCount{Role: "worker", Total: 1, Started: 1}) {
		t.Errorf("worker role counts = %+v", roles["worker"])
	}
	if _, ok := roles["other"]; ok {
		t.Errorf("unexpected other role counts: %+v", roles)
	}
	byID := map[string]liveFlyMachine{}
	for _, machine := range mathua.Machines {
		byID[machine.ID] = machine
	}
	webOne := byID["m-web-1"]
	if webOne.State != "started" || webOne.Region != "ams" || webOne.Role != "web" ||
		webOne.ProcessGroup != "web" || webOne.ReleaseVersion != "v1200" ||
		webOne.ImageTag != "mathua:deployment-1200" || webOne.GuestCPUKind != "performance" ||
		webOne.GuestCPUs != 2 || webOne.GuestMemoryMB != 4096 {
		t.Errorf("machine m-web-1 = %+v", webOne)
	}
	if byID["m-web-3"].ImageTag != "mathua:deployment-1200" {
		t.Errorf("digest image tag = %q", byID["m-web-3"].ImageTag)
	}
	if byID["m-worker-1"].Role != "worker" || byID["m-worker-1"].ProcessGroup != "worker" {
		t.Errorf("worker machine = %+v", byID["m-worker-1"])
	}
	sympy := fly.Apps[1]
	if !sympy.Available || len(sympy.Machines) != 1 || sympy.Machines[0].Role != "sympy" ||
		sympy.Machines[0].ProcessGroup != "sympy-worker" || sympy.Summary.Total != 1 || sympy.Summary.Started != 1 {
		t.Errorf("sympy app = %+v", sympy)
	}
	if fly.AppsSummary.Total != 5 || fly.AppsSummary.Started != 3 || fly.AppsSummary.Stopped != 1 || fly.AppsSummary.Other != 1 {
		t.Errorf("fly apps_summary = %+v", fly.AppsSummary)
	}
	if len(fly.AppsSummary.ByRole) != 3 {
		t.Errorf("fly apps_summary roles = %+v", fly.AppsSummary.ByRole)
	}

	neon := out.Providers.Neon
	if !neon.Configured || !neon.Available || neon.Error != "" {
		t.Fatalf("neon status = %+v", neon)
	}
	if len(neon.Endpoints) != 3 || neon.Summary != (liveNeonSummary{Total: 3, Active: 1, Suspended: 1, Other: 1, MinCU: 0.25, MaxCU: 8}) {
		t.Errorf("neon summary = %+v endpoints=%+v", neon.Summary, neon.Endpoints)
	}
	neonByID := map[string]liveNeonEndpoint{}
	for _, endpoint := range neon.Endpoints {
		neonByID[endpoint.ID] = endpoint
	}
	if got := neonByID["ep-prod"]; got.BranchID != "br-prod" || got.Type != "read_write" || got.CurrentState != "active" ||
		got.RegionID != "aws-eu-central-1" || got.AutoscalingLimitMinCU != 0.25 || got.AutoscalingLimitMaxCU != 8 ||
		got.SuspendTimeoutSeconds != 0 || got.PoolerEnabled || got.Disabled {
		t.Errorf("ep-prod = %+v", got)
	}
	if got := neonByID["ep-stage"]; got.CurrentState != "suspended" || !got.PoolerEnabled || got.SuspendTimeoutSeconds != 300 {
		t.Errorf("ep-stage = %+v", got)
	}
	if got := neonByID["ep-idle"]; got.CurrentState != "init" || !got.Disabled || got.Type != "read_only" {
		t.Errorf("ep-idle = %+v", got)
	}

	upstash := out.Providers.Upstash
	if !upstash.Configured || !upstash.Available || upstash.Error != "" || upstash.Database == nil {
		t.Fatalf("upstash status = %+v", upstash)
	}
	db := upstash.Database
	if db.Name != "mathua-prod" || db.DatabaseType != "Pay as You Go" || db.Type != "Redis" ||
		db.Plan != "pay-as-you-go" || db.State != "active" || db.Region != "eu-west-1" {
		t.Errorf("upstash metadata = %+v", db)
	}
	if db.TLS == nil || !*db.TLS || db.Eviction == nil || *db.Eviction || db.ProdPackEnabled == nil || !*db.ProdPackEnabled {
		t.Errorf("upstash booleans = %+v", db)
	}
	if db.MaxRequestsLimit == nil || *db.MaxRequestsLimit != 500000 || db.MaxBandwidth == nil || *db.MaxBandwidth != 104857600 ||
		db.MaxClients == nil || *db.MaxClients != 1000 || db.MaxEntrySize == nil || *db.MaxEntrySize != 1048576 ||
		db.Budget == nil || *db.Budget != 12.5 {
		t.Errorf("upstash limits = %+v", db)
	}
}

func TestAdminLiveInfrastructureNeonBranchFilter(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	const (
		neonKey       = "neon-filter-key"
		projectID     = "delicate-dawn-54854667"
		upstashMarker = "should-not-be-called"
	)
	t.Setenv("MATHUA_LIVE_NEON_API_KEY", neonKey)
	t.Setenv("MATHUA_LIVE_NEON_PROJECT_ID", projectID)
	t.Setenv("MATHUA_LIVE_NEON_BRANCHES", " br-stage , ")

	var upstashCalls atomic.Int32
	unused := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		upstashCalls.Add(1)
		http.Error(w, upstashMarker, http.StatusInternalServerError)
	}))
	defer unused.Close()
	neonServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, `{"endpoints":[
			{"id":"ep-prod","branch_id":"br-prod","type":"read_write","current_state":"active","region_id":"aws-eu-central-1","autoscaling_limit_min_cu":0.25,"autoscaling_limit_max_cu":8},
			{"id":"ep-stage","branch_id":"br-stage","type":"read_write","current_state":"suspended","region_id":"aws-eu-central-1","autoscaling_limit_min_cu":0.25,"autoscaling_limit_max_cu":4}
		]}`)
	}))
	defer neonServer.Close()

	e := newAdminEnv(t)
	e.srv.liveInfra.baseURLs = liveInfrastructureBaseURLs{
		Fly:     unused.URL,
		Neon:    neonServer.URL + "/api/v2",
		Upstash: unused.URL,
	}
	rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.adminTok, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("admin = %d %s", rec.Code, rec.Body.String())
	}
	if upstashCalls.Load() != 0 {
		t.Errorf("unused provider called %d times", upstashCalls.Load())
	}
	var out adminLiveInfrastructureResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatalf("decode: %v", err)
	}
	neon := out.Providers.Neon
	if !neon.Configured || !neon.Available || len(neon.Endpoints) != 1 || neon.Endpoints[0].BranchID != "br-stage" {
		t.Fatalf("neon filtered = %+v", neon)
	}
	if neon.Summary != (liveNeonSummary{Total: 1, Suspended: 1, MinCU: 0.25, MaxCU: 4}) {
		t.Errorf("neon filtered summary = %+v", neon.Summary)
	}
	if out.Providers.Fly.Configured || out.Providers.Upstash.Configured {
		t.Errorf("unconfigured providers should stay unconfigured: %+v", out.Providers)
	}
}

func TestAdminLiveInfrastructurePartialFlyFailure(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	t.Setenv("MATHUA_LIVE_FLY_TOKEN", "fly-partial-token")
	t.Setenv("MATHUA_LIVE_FLY_APPS", "mathua,mathua-sympy")

	flyServer := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/v1/apps/mathua/machines":
			w.Header().Set("Content-Type", "application/json")
			_, _ = io.WriteString(w, `[{"id":"m-1","state":"started","region":"ams","config":{"image":"registry.fly.io/mathua:deployment-1","metadata":{"fly_process_group":"web","fly_release_version":"v1"}}}]`)
		case "/v1/apps/mathua-sympy/machines":
			http.Error(w, "raw-provider-body-sentinel", http.StatusForbidden)
		default:
			http.NotFound(w, r)
		}
	}))
	defer flyServer.Close()
	unused := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		http.Error(w, "unused-sentinel", http.StatusInternalServerError)
	}))
	defer unused.Close()

	e := newAdminEnv(t)
	e.srv.liveInfra.baseURLs = liveInfrastructureBaseURLs{
		Fly:     flyServer.URL + "/v1",
		Neon:    unused.URL,
		Upstash: unused.URL,
	}
	rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.adminTok, "")
	if rec.Code != http.StatusOK {
		t.Fatalf("admin = %d %s", rec.Code, rec.Body.String())
	}
	if strings.Contains(rec.Body.String(), "raw-provider-body-sentinel") {
		t.Fatalf("raw provider body leaked: %s", rec.Body.String())
	}
	var out adminLiveInfrastructureResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
		t.Fatalf("decode: %v", err)
	}
	fly := out.Providers.Fly
	if !fly.Configured || !fly.Available || fly.Error != "partial_failure" {
		t.Errorf("fly partial status = %+v", fly)
	}
	if len(fly.Apps) != 2 {
		t.Fatalf("fly apps = %+v", fly.Apps)
	}
	if !fly.Apps[0].Available || fly.Apps[0].Error != "" || len(fly.Apps[0].Machines) != 1 {
		t.Errorf("successful app = %+v", fly.Apps[0])
	}
	if fly.Apps[1].Available || fly.Apps[1].Error != "unauthorized" || fly.Apps[1].Machines == nil || len(fly.Apps[1].Machines) != 0 {
		t.Errorf("failed app = %+v", fly.Apps[1])
	}
	if fly.AppsSummary.Total != 1 || fly.AppsSummary.Started != 1 {
		t.Errorf("partial summary = %+v", fly.AppsSummary)
	}
}

func TestLiveProviderErrorClassification(t *testing.T) {
	cases := []struct {
		name   string
		status int
		body   string
		want   string
	}{
		{"unauthorized", http.StatusUnauthorized, "raw-body-unauthorized", "unauthorized"},
		{"forbidden", http.StatusForbidden, "raw-body-forbidden", "unauthorized"},
		{"not_found", http.StatusNotFound, "raw-body-not-found", "not_found"},
		{"rate_limited", http.StatusTooManyRequests, "raw-body-rate-limited", "rate_limited"},
		{"upstream_error", http.StatusServiceUnavailable, "raw-body-upstream", "upstream_error"},
		{"http_error", http.StatusTeapot, "raw-body-http", "http_error"},
		{"invalid_response", http.StatusOK, "not-json-raw-body-sentinel", "invalid_response"},
		{"invalid_object", http.StatusOK, "[]", "invalid_response"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				w.WriteHeader(tc.status)
				_, _ = io.WriteString(w, tc.body)
			}))
			defer server.Close()
			cfg := liveInfrastructureConfig{
				neonConfigured: true,
				neonAPIKey:     "neon-error-token",
				neonProjectID:  "project-id",
			}
			deps := liveInfrastructureDeps{
				client:          server.Client(),
				baseURLs:        liveInfrastructureBaseURLs{Neon: server.URL},
				providerTimeout: time.Second,
			}
			out := fetchLiveNeonProvider(t.Context(), cfg, deps)
			if out.Error != tc.want {
				t.Fatalf("error = %q, want %q", out.Error, tc.want)
			}
			if !out.Configured || out.Available || out.Endpoints == nil || len(out.Endpoints) != 0 {
				t.Errorf("unexpected provider output = %+v", out)
			}
			if strings.Contains(out.Error, "raw-body") || strings.Contains(out.Error, "not-json") {
				t.Errorf("error contains raw provider body: %q", out.Error)
			}
		})
	}
}

func TestAdminLiveInfrastructureTimeoutIsBounded(t *testing.T) {
	for _, tc := range []struct {
		name            string
		providerTimeout time.Duration
		overallTimeout  time.Duration
	}{
		{"provider_timeout", 40 * time.Millisecond, 2 * time.Second},
		{"overall_timeout", 2 * time.Second, 40 * time.Millisecond},
	} {
		t.Run(tc.name, func(t *testing.T) {
			clearLiveInfrastructureEnv(t)
			t.Setenv("MATHUA_LIVE_NEON_API_KEY", "neon-timeout-token")
			t.Setenv("MATHUA_LIVE_NEON_PROJECT_ID", "project-id")
			release := make(chan struct{})
			server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				select {
				case <-r.Context().Done():
				case <-release:
					http.Error(w, "late-response-sentinel", http.StatusInternalServerError)
				}
			}))
			defer func() {
				close(release)
				server.Close()
			}()
			e := newAdminEnv(t)
			e.srv.liveInfra.baseURLs = liveInfrastructureBaseURLs{Neon: server.URL}
			e.srv.liveInfra.providerTimeout = tc.providerTimeout
			e.srv.liveInfra.overallTimeout = tc.overallTimeout
			start := time.Now()
			rec := e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.adminTok, "")
			elapsed := time.Since(start)
			if rec.Code != http.StatusOK {
				t.Fatalf("admin = %d %s", rec.Code, rec.Body.String())
			}
			if elapsed > time.Second {
				t.Errorf("elapsed = %v, want bounded under 1s", elapsed)
			}
			if strings.Contains(rec.Body.String(), "late-response-sentinel") {
				t.Fatalf("late response leaked: %s", rec.Body.String())
			}
			var out adminLiveInfrastructureResponse
			if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
				t.Fatalf("decode: %v", err)
			}
			if !out.Providers.Neon.Configured || out.Providers.Neon.Available || out.Providers.Neon.Error != "timeout" {
				t.Errorf("neon timeout status = %+v", out.Providers.Neon)
			}
		})
	}
}

func TestAdminLiveInfrastructureFetchesProvidersConcurrently(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	t.Setenv("MATHUA_LIVE_FLY_TOKEN", "fly-concurrent-token")
	t.Setenv("MATHUA_LIVE_NEON_API_KEY", "neon-concurrent-token")
	t.Setenv("MATHUA_LIVE_NEON_PROJECT_ID", "project-id")
	t.Setenv("UPSTASH_EMAIL", "owner@example.com")
	t.Setenv("UPSTASH_API_KEY", "upstash-concurrent-key")
	t.Setenv("UPSTASH_DATABASE_ID", "database-id")

	arrived := make(chan string, 4)
	release := make(chan struct{})
	var releaseOnce atomic.Bool
	unblock := func() {
		if releaseOnce.CompareAndSwap(false, true) {
			close(release)
		}
	}
	defer unblock()
	handler := func(name, body string) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			arrived <- name
			select {
			case <-release:
			case <-r.Context().Done():
				return
			}
			w.Header().Set("Content-Type", "application/json")
			_, _ = io.WriteString(w, body)
		}
	}
	fly := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.HasSuffix(r.URL.Path, "/mathua-sympy/machines") {
			handler("fly-sympy", `{"machines":[]}`)(w, r)
			return
		}
		handler("fly-mathua", `[]`)(w, r)
	}))
	defer fly.Close()
	neon := httptest.NewServer(handler("neon", `{"endpoints":[]}`))
	defer neon.Close()
	upstash := httptest.NewServer(handler("upstash", `{"database_name":"mathua","state":"active"}`))
	defer upstash.Close()

	e := newAdminEnv(t)
	e.srv.liveInfra.baseURLs = liveInfrastructureBaseURLs{
		Fly:     fly.URL + "/v1",
		Neon:    neon.URL + "/api/v2",
		Upstash: upstash.URL + "/v2",
	}
	done := make(chan *httptest.ResponseRecorder, 1)
	go func() {
		done <- e.do(t, http.MethodGet, "/api/admin/infrastructure/live", e.adminTok, "")
	}()
	seen := map[string]bool{}
	timer := time.NewTimer(2 * time.Second)
	defer timer.Stop()
	for len(seen) < 4 {
		select {
		case name := <-arrived:
			seen[name] = true
		case <-timer.C:
			unblock()
			t.Fatalf("providers were not fetched concurrently; arrived: %v", seen)
		}
	}
	unblock()
	select {
	case rec := <-done:
		if rec.Code != http.StatusOK {
			t.Fatalf("admin = %d %s", rec.Code, rec.Body.String())
		}
		var out adminLiveInfrastructureResponse
		if err := json.Unmarshal(rec.Body.Bytes(), &out); err != nil {
			t.Fatalf("decode: %v", err)
		}
		if !out.Providers.Fly.Available || !out.Providers.Neon.Available || !out.Providers.Upstash.Available {
			t.Errorf("providers unavailable = %+v", out.Providers)
		}
	case <-time.After(2 * time.Second):
		t.Fatal("handler did not finish after providers were released")
	}
}

func TestLiveNeonConsumptionAggregatesHourlyCompute(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	const (
		neonKey       = "neon-consumption-key"
		neonProjectID = "delicate-dawn-54854667"
		neonOrgID     = "org-steep-snow-84283711"
	)
	var consumptionCalls atomic.Int32
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodGet {
			http.Error(w, "method sentinel", http.StatusMethodNotAllowed)
			return
		}
		if r.Header.Get("Authorization") != "Bearer "+neonKey {
			http.Error(w, "auth sentinel", http.StatusUnauthorized)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		switch r.URL.Path {
		case "/projects/" + neonProjectID + "/endpoints":
			_, _ = io.WriteString(w, `{
				"endpoints": [
					{"id":"ep-a","branch_id":"br-a","type":"read_write","current_state":"active","autoscaling_limit_min_cu":0.25,"autoscaling_limit_max_cu":8},
					{"id":"ep-b","branch_id":"br-b","type":"read_write","current_state":"active","autoscaling_limit_min_cu":0.25,"autoscaling_limit_max_cu":8},
					{"id":"ep-a2","branch_id":"br-a","type":"read_only","current_state":"active","autoscaling_limit_min_cu":0.25,"autoscaling_limit_max_cu":4}
				]
			}`)
		case "/consumption_history/v2/branches":
			consumptionCalls.Add(1)
			q := r.URL.Query()
			if q.Get("org_id") != neonOrgID || q.Get("project_ids") != neonProjectID ||
				q.Get("branch_ids") != "br-a,br-b" || q.Get("granularity") != "hourly" ||
				q.Get("metrics") != "compute_unit_seconds" || q.Get("from") == "" || q.Get("to") == "" {
				http.Error(w, "query sentinel", http.StatusBadRequest)
				return
			}
			_, _ = io.WriteString(w, `{
				"branches": [
					{"branch_id":"br-a","periods":[{"consumption":[
						{"timeframe_start":"2026-12-21T10:00:00Z","timeframe_end":"2026-12-21T11:00:00Z","metrics":[{"metric_name":"compute_unit_seconds","value":1200}]},
						{"timeframe_start":"2026-12-21T11:00:00Z","timeframe_end":"2026-12-21T12:00:00Z","metrics":[{"metric_name":"compute_unit_seconds","value":1800}]}
					]}]},
					{"branch_id":"br-b","periods":[{"consumption":[
						{"timeframe_start":"2026-12-21T11:00:00Z","timeframe_end":"2026-12-21T12:00:00Z","metrics":[{"metric_name":"compute_unit_seconds","value":"900"}]}
					]}]}
				]
			}`)
		default:
			http.NotFound(w, r)
		}
	}))
	defer server.Close()

	cfg := liveInfrastructureConfig{
		neonConfigured: true,
		neonAPIKey:     neonKey,
		neonProjectID:  neonProjectID,
		neonOrgID:      neonOrgID,
	}
	deps := liveInfrastructureDeps{
		client:          server.Client(),
		baseURLs:        liveInfrastructureBaseURLs{Neon: server.URL},
		providerTimeout: time.Second,
	}
	out := fetchLiveNeonProvider(t.Context(), cfg, deps)
	if !out.Configured || !out.Available || out.Error != "" || len(out.Endpoints) != 3 {
		t.Fatalf("neon provider = %+v", out)
	}
	if consumptionCalls.Load() != 1 {
		t.Fatalf("consumption calls = %d, want 1", consumptionCalls.Load())
	}
	consumption := out.Consumption
	if consumption == nil || !consumption.Configured || !consumption.Available || consumption.Error != "" {
		t.Fatalf("consumption = %+v", consumption)
	}
	if consumption.Granularity != "hourly" || consumption.Metric != "compute_unit_seconds" ||
		consumption.TimeframeStart != "2026-12-21T11:00:00Z" || consumption.TimeframeEnd != "2026-12-21T12:00:00Z" ||
		consumption.ComputeUnitSeconds != 2700 || consumption.AverageCU != 0.75 || consumption.MaxCU != 8 ||
		consumption.UtilizationPermille != 94 || consumption.DataLagSeconds < 0 {
		t.Errorf("consumption metrics = %+v", consumption)
	}
	payload, err := json.Marshal(consumption)
	if err != nil {
		t.Fatalf("marshal consumption: %v", err)
	}
	for _, forbidden := range []string{neonKey, neonProjectID, neonOrgID, "br-a", "br-b", "ep-a"} {
		if strings.Contains(string(payload), forbidden) {
			t.Errorf("consumption response leaked %q", forbidden)
		}
	}
}

func TestLiveNeonConsumptionFailureKeepsEndpointsAvailable(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/consumption_history/v2/branches" {
			http.Error(w, "raw-consumption-body-sentinel", http.StatusForbidden)
			return
		}
		if r.URL.Path == "/projects/project-id/endpoints" {
			_, _ = io.WriteString(w, `{"endpoints":[{"id":"ep-a","branch_id":"br-a","current_state":"active","autoscaling_limit_min_cu":0.25,"autoscaling_limit_max_cu":8}]}`)
			return
		}
		http.NotFound(w, r)
	}))
	defer server.Close()
	cfg := liveInfrastructureConfig{
		neonConfigured: true,
		neonAPIKey:     "neon-key",
		neonProjectID:  "project-id",
		neonOrgID:      "org-id",
	}
	deps := liveInfrastructureDeps{
		client:          server.Client(),
		baseURLs:        liveInfrastructureBaseURLs{Neon: server.URL},
		providerTimeout: time.Second,
	}
	out := fetchLiveNeonProvider(t.Context(), cfg, deps)
	if !out.Available || out.Error != "" || len(out.Endpoints) != 1 {
		t.Fatalf("endpoint fetch failed with consumption error: %+v", out)
	}
	if out.Consumption == nil || !out.Consumption.Configured || out.Consumption.Available || out.Consumption.Error != "unauthorized" {
		t.Fatalf("consumption error = %+v", out.Consumption)
	}
	if strings.Contains(out.Consumption.Error, "raw-consumption") {
		t.Errorf("consumption error leaked raw body: %q", out.Consumption.Error)
	}
}

func TestLoadLiveInfrastructureConfigInvalidValues(t *testing.T) {
	clearLiveInfrastructureEnv(t)
	t.Setenv("MATHUA_LIVE_FLY_TOKEN", "fly-token\ninjected")
	t.Setenv("MATHUA_LIVE_FLY_APPS", "Bad App")
	if cfg := loadLiveInfrastructureConfig(); !cfg.flyConfigured || !cfg.flyInvalid || cfg.flyToken != "" {
		t.Errorf("invalid fly config = %+v", cfg)
	}

	clearLiveInfrastructureEnv(t)
	t.Setenv("MATHUA_LIVE_NEON_API_KEY", "neon-key")
	t.Setenv("MATHUA_LIVE_NEON_PROJECT_ID", "project-id")
	t.Setenv("MATHUA_LIVE_NEON_BRANCHES", "br-good, bad/branch")
	if cfg := loadLiveInfrastructureConfig(); !cfg.neonConfigured || !cfg.neonInvalid {
		t.Errorf("invalid neon branch config = %+v", cfg)
	}

	clearLiveInfrastructureEnv(t)
	t.Setenv("MATHUA_LIVE_NEON_API_KEY", "neon-key")
	t.Setenv("MATHUA_LIVE_NEON_PROJECT_ID", "project-id")
	t.Setenv("MATHUA_LIVE_NEON_ORG_ID", "bad org id")
	if cfg := loadLiveInfrastructureConfig(); !cfg.neonConfigured || !cfg.neonInvalid || cfg.neonOrgID != "" {
		t.Errorf("invalid neon org config = %+v", cfg)
	}

	clearLiveInfrastructureEnv(t)
	t.Setenv("UPSTASH_EMAIL", "owner@example.com")
	t.Setenv("UPSTASH_API_KEY", "upstash-key")
	t.Setenv("UPSTASH_DATABASE_ID", "bad database id")
	if cfg := loadLiveInfrastructureConfig(); !cfg.upstashConfigured || !cfg.upstashInvalid {
		t.Errorf("invalid upstash config = %+v", cfg)
	}

	clearLiveInfrastructureEnv(t)
	t.Setenv("MATHUA_LIVE_FLY_TOKEN", "FlyV1 token-with-space")
	t.Setenv("MATHUA_LIVE_FLY_APPS", "mathua, mathua-sympy, mathua")
	cfg := loadLiveInfrastructureConfig()
	if !cfg.flyConfigured || cfg.flyInvalid || cfg.flyToken != "FlyV1 token-with-space" ||
		len(cfg.flyApps) != 2 || cfg.flyApps[0] != "mathua" || cfg.flyApps[1] != "mathua-sympy" {
		t.Errorf("valid fly config = %+v", cfg)
	}
}
