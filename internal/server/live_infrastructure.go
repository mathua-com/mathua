package server

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"math"
	"net"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"
)

const (
	liveInfraDefaultFlyBaseURL      = "https://api.machines.dev/v1"
	liveInfraDefaultNeonBaseURL     = "https://console.neon.tech/api/v2"
	liveInfraDefaultUpstashBaseURL  = "https://api.upstash.com/v2"
	liveInfraDefaultFlyApps         = "mathua,mathua-sympy"
	liveInfraDefaultOverallTimeout  = 5 * time.Second
	liveInfraDefaultProviderTimeout = 4 * time.Second
	liveInfraMaxResponseBytes       = 2 << 20
	liveInfraMaxTextLength          = 120
)

var (
	liveInfraIdentifierPattern = regexp.MustCompile(`^[A-Za-z0-9][A-Za-z0-9_-]{0,127}$`)
	liveInfraFlyAppPattern     = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,62}$`)
	liveInfraDefaultClient     = &http.Client{Timeout: liveInfraDefaultProviderTimeout}
)

type liveInfrastructureBaseURLs struct {
	Fly     string
	Neon    string
	Upstash string
}

type liveInfrastructureDeps struct {
	client          *http.Client
	baseURLs        liveInfrastructureBaseURLs
	overallTimeout  time.Duration
	providerTimeout time.Duration
}

// liveInfrastructureRuntimeConfig holds injection points on Server for tests.
// Zero values use the production provider URLs and bounded default timeouts.
type liveInfrastructureRuntimeConfig struct {
	client          *http.Client
	baseURLs        liveInfrastructureBaseURLs
	overallTimeout  time.Duration
	providerTimeout time.Duration
}

func (d liveInfrastructureDeps) normalized() liveInfrastructureDeps {
	if d.client == nil {
		d.client = liveInfraDefaultClient
	}
	if strings.TrimSpace(d.baseURLs.Fly) == "" {
		d.baseURLs.Fly = liveInfraDefaultFlyBaseURL
	}
	if strings.TrimSpace(d.baseURLs.Neon) == "" {
		d.baseURLs.Neon = liveInfraDefaultNeonBaseURL
	}
	if strings.TrimSpace(d.baseURLs.Upstash) == "" {
		d.baseURLs.Upstash = liveInfraDefaultUpstashBaseURL
	}
	if d.overallTimeout <= 0 {
		d.overallTimeout = liveInfraDefaultOverallTimeout
	}
	if d.providerTimeout <= 0 {
		d.providerTimeout = liveInfraDefaultProviderTimeout
	}
	return d
}

// liveInfrastructureConfig is server-only configuration read from the
// process environment on each request. Secret values stay in this struct and
// are only used to build outbound Authorization headers.
type liveInfrastructureConfig struct {
	flyConfigured     bool
	flyInvalid        bool
	flyToken          string
	flyApps           []string
	neonConfigured    bool
	neonInvalid       bool
	neonAPIKey        string
	neonProjectID     string
	neonOrgID         string
	neonBranches      map[string]bool
	upstashConfigured bool
	upstashInvalid    bool
	upstashEmail      string
	upstashAPIKey     string
	upstashDatabaseID string
}

func liveSingleLineValue(raw string) bool {
	for _, r := range raw {
		if unicode.IsControl(r) {
			return false
		}
	}
	return true
}

func liveNoWhitespaceValue(raw string) bool {
	for _, r := range raw {
		if unicode.IsSpace(r) || unicode.IsControl(r) {
			return false
		}
	}
	return true
}

func parseLiveFlyApps(raw string) ([]string, bool) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		raw = liveInfraDefaultFlyApps
	}
	apps := make([]string, 0, 2)
	seen := make(map[string]bool)
	invalid := false
	for _, part := range strings.Split(raw, ",") {
		name := strings.TrimSpace(part)
		if name == "" {
			continue
		}
		if !liveInfraFlyAppPattern.MatchString(name) {
			invalid = true
			continue
		}
		if seen[name] {
			continue
		}
		seen[name] = true
		apps = append(apps, name)
	}
	if len(apps) == 0 {
		invalid = true
	}
	return apps, invalid
}

func parseLiveNeonBranches(raw string) (map[string]bool, bool) {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return nil, false
	}
	branches := make(map[string]bool)
	invalid := false
	for _, part := range strings.Split(raw, ",") {
		id := strings.TrimSpace(part)
		if id == "" {
			continue
		}
		if !liveInfraIdentifierPattern.MatchString(id) {
			invalid = true
			continue
		}
		branches[id] = true
	}
	if len(branches) == 0 {
		return nil, invalid
	}
	return branches, invalid
}

func loadLiveInfrastructureConfig() liveInfrastructureConfig {
	var cfg liveInfrastructureConfig

	flyToken := strings.TrimSpace(os.Getenv("MATHUA_LIVE_FLY_TOKEN"))
	if flyToken != "" {
		cfg.flyConfigured = true
		if liveSingleLineValue(flyToken) {
			cfg.flyToken = flyToken
		} else {
			cfg.flyInvalid = true
		}
	}
	apps, flyAppsInvalid := parseLiveFlyApps(os.Getenv("MATHUA_LIVE_FLY_APPS"))
	cfg.flyApps = apps
	if flyAppsInvalid {
		cfg.flyInvalid = true
	}

	neonKey := strings.TrimSpace(os.Getenv("MATHUA_LIVE_NEON_API_KEY"))
	neonProject := strings.TrimSpace(os.Getenv("MATHUA_LIVE_NEON_PROJECT_ID"))
	if neonKey != "" && neonProject != "" {
		cfg.neonConfigured = true
		if liveSingleLineValue(neonKey) && liveInfraIdentifierPattern.MatchString(neonProject) {
			cfg.neonAPIKey = neonKey
			cfg.neonProjectID = neonProject
		} else {
			cfg.neonInvalid = true
		}
	}
	neonOrg := strings.TrimSpace(os.Getenv("MATHUA_LIVE_NEON_ORG_ID"))
	if neonOrg != "" {
		if liveInfraIdentifierPattern.MatchString(neonOrg) {
			cfg.neonOrgID = neonOrg
		} else {
			cfg.neonInvalid = true
		}
	}
	branches, neonBranchesInvalid := parseLiveNeonBranches(os.Getenv("MATHUA_LIVE_NEON_BRANCHES"))
	cfg.neonBranches = branches
	if neonBranchesInvalid {
		cfg.neonInvalid = true
	}

	upstashEmail := strings.TrimSpace(os.Getenv("UPSTASH_EMAIL"))
	upstashKey := strings.TrimSpace(os.Getenv("UPSTASH_API_KEY"))
	upstashID := strings.TrimSpace(os.Getenv("UPSTASH_DATABASE_ID"))
	if upstashEmail != "" && upstashKey != "" && upstashID != "" {
		cfg.upstashConfigured = true
		emailValid := liveNoWhitespaceValue(upstashEmail) && !strings.Contains(upstashEmail, ":")
		if emailValid && liveNoWhitespaceValue(upstashKey) && liveInfraIdentifierPattern.MatchString(upstashID) {
			cfg.upstashEmail = upstashEmail
			cfg.upstashAPIKey = upstashKey
			cfg.upstashDatabaseID = upstashID
		} else {
			cfg.upstashInvalid = true
		}
	}

	return cfg
}

type adminLiveInfrastructureResponse struct {
	GeneratedAt string                           `json:"generated_at"`
	Notes       map[string]string                `json:"notes"`
	Providers   adminLiveInfrastructureProviders `json:"providers"`
	History     adminInfrastructureHistory       `json:"history"`
}

type adminLiveInfrastructureProviders struct {
	Fly     liveFlyProvider     `json:"fly"`
	Neon    liveNeonProvider    `json:"neon"`
	Upstash liveUpstashProvider `json:"upstash"`
}

type liveFlyProvider struct {
	Configured  bool           `json:"configured"`
	Available   bool           `json:"available"`
	Error       string         `json:"error"`
	Apps        []liveFlyApp   `json:"apps"`
	AppsSummary liveFlySummary `json:"apps_summary"`
}

type liveFlyApp struct {
	App       string           `json:"app"`
	Available bool             `json:"available"`
	Error     string           `json:"error"`
	Machines  []liveFlyMachine `json:"machines"`
	Summary   liveFlySummary   `json:"summary"`
}

type liveFlyMachine struct {
	ID             string `json:"id"`
	State          string `json:"state"`
	Region         string `json:"region"`
	Role           string `json:"role"`
	ProcessGroup   string `json:"process_group"`
	ReleaseVersion string `json:"release_version"`
	ImageTag       string `json:"image_tag"`
	GuestCPUKind   string `json:"guest_cpu_kind"`
	GuestCPUs      int    `json:"guest_cpus"`
	GuestMemoryMB  int    `json:"guest_memory_mb"`
}

type liveFlyRoleCount struct {
	Role    string `json:"role"`
	Total   int    `json:"total"`
	Started int    `json:"started"`
	Stopped int    `json:"stopped"`
	Other   int    `json:"other"`
}

type liveFlySummary struct {
	Total           int                `json:"total"`
	Started         int                `json:"started"`
	Stopped         int                `json:"stopped"`
	Other           int                `json:"other"`
	Regions         []string           `json:"regions"`
	ReleaseVersions []string           `json:"release_versions"`
	Images          []string           `json:"images"`
	ByRole          []liveFlyRoleCount `json:"by_role"`
}

type liveNeonProvider struct {
	Configured  bool                 `json:"configured"`
	Available   bool                 `json:"available"`
	Error       string               `json:"error"`
	Endpoints   []liveNeonEndpoint   `json:"endpoints"`
	Summary     liveNeonSummary      `json:"summary"`
	Consumption *liveNeonConsumption `json:"consumption,omitempty"`
}

// liveNeonConsumption reports the provider's hourly compute_unit_seconds
// converted to an average CU and a share of the configured maximum CU. The
// provider history is delayed, so this is not a live CPU percentage.
type liveNeonConsumption struct {
	Configured          bool    `json:"configured"`
	Available           bool    `json:"available"`
	Error               string  `json:"error"`
	Granularity         string  `json:"granularity"`
	Metric              string  `json:"metric"`
	TimeframeStart      string  `json:"timeframe_start"`
	TimeframeEnd        string  `json:"timeframe_end"`
	ComputeUnitSeconds  float64 `json:"compute_unit_seconds"`
	AverageCU           float64 `json:"average_cu"`
	MaxCU               float64 `json:"max_cu"`
	UtilizationPermille int64   `json:"utilization_permille"`
	DataLagSeconds      int64   `json:"data_lag_seconds"`
}

type liveNeonEndpoint struct {
	ID                    string  `json:"id"`
	BranchID              string  `json:"branch_id"`
	Type                  string  `json:"type"`
	CurrentState          string  `json:"current_state"`
	RegionID              string  `json:"region_id"`
	AutoscalingLimitMinCU float64 `json:"autoscaling_limit_min_cu"`
	AutoscalingLimitMaxCU float64 `json:"autoscaling_limit_max_cu"`
	SuspendTimeoutSeconds int64   `json:"suspend_timeout_seconds"`
	PoolerEnabled         bool    `json:"pooler_enabled"`
	Disabled              bool    `json:"disabled"`
}

type liveNeonSummary struct {
	Total     int     `json:"total"`
	Active    int     `json:"active"`
	Suspended int     `json:"suspended"`
	Other     int     `json:"other"`
	MinCU     float64 `json:"min_cu"`
	MaxCU     float64 `json:"max_cu"`
}

type liveUpstashProvider struct {
	Configured bool                 `json:"configured"`
	Available  bool                 `json:"available"`
	Error      string               `json:"error"`
	Database   *liveUpstashDatabase `json:"database"`
}

type liveUpstashDatabase struct {
	Name             string   `json:"name"`
	DatabaseType     string   `json:"database_type"`
	Type             string   `json:"type"`
	Plan             string   `json:"plan"`
	State            string   `json:"state"`
	Region           string   `json:"region"`
	TLS              *bool    `json:"tls"`
	MaxRequestsLimit *float64 `json:"max_requests_limit"`
	MaxBandwidth     *float64 `json:"max_bandwidth"`
	MaxClients       *float64 `json:"max_clients"`
	MaxEntrySize     *float64 `json:"max_entry_size"`
	Budget           *float64 `json:"budget"`
	Eviction         *bool    `json:"eviction"`
	ProdPackEnabled  *bool    `json:"prod_pack_enabled"`
}

func liveInfrastructureNotes() map[string]string {
	return map[string]string{
		"scope":       "Live provider inventory and status fetched server-side from read-only provider APIs. No provider resource or plan is changed.",
		"not_billing": "Live provider metadata only. It is not provider billing, imported usage, cost estimates or per-user allocations; those remain on Finance pages.",
		"credentials": "Provider credentials are server-side only. Responses include allowlisted metadata fields, not credentials or raw provider payloads.",
		"consumption": "Neon compute utilization is provider-reported hourly compute_unit_seconds converted to average CU and a share of the configured maximum CU. It is delayed and is not real-time CPU utilization.",
	}
}

func liveSafeText(raw string, max int) string {
	if max <= 0 {
		max = liveInfraMaxTextLength
	}
	var b strings.Builder
	for _, r := range raw {
		if r == '\r' || r == '\n' || r == '\t' || unicode.IsControl(r) {
			r = ' '
		}
		if b.Len()+len(string(r)) > max {
			break
		}
		b.WriteRune(r)
	}
	return strings.TrimSpace(b.String())
}

func liveFlyImageTag(raw string) string {
	text := liveSafeText(raw, 512)
	if i := strings.IndexAny(text, "?#"); i >= 0 {
		text = text[:i]
	}
	if i := strings.LastIndex(text, "/"); i >= 0 {
		text = text[i+1:]
	}
	if i := strings.Index(text, "@"); i >= 0 {
		text = text[:i]
	}
	return liveSafeText(text, liveInfraMaxTextLength)
}

func liveFlyMachineRole(app, processGroup string) string {
	if strings.EqualFold(strings.TrimSpace(app), "mathua-sympy") {
		return "sympy"
	}
	switch strings.ToLower(strings.TrimSpace(processGroup)) {
	case "web":
		return "web"
	case "worker":
		return "worker"
	default:
		return "other"
	}
}

func liveFlyStateBucket(state string) string {
	switch strings.ToLower(strings.TrimSpace(state)) {
	case "started":
		return "started"
	case "stopped":
		return "stopped"
	default:
		return "other"
	}
}

func emptyLiveFlySummary() liveFlySummary {
	return liveFlySummary{
		Regions:         []string{},
		ReleaseVersions: []string{},
		Images:          []string{},
		ByRole:          []liveFlyRoleCount{},
	}
}

func summarizeLiveFlyMachines(machines []liveFlyMachine) liveFlySummary {
	summary := emptyLiveFlySummary()
	roleCounts := make(map[string]*liveFlyRoleCount)
	regions := make(map[string]bool)
	releases := make(map[string]bool)
	images := make(map[string]bool)
	for _, machine := range machines {
		summary.Total++
		bucket := liveFlyStateBucket(machine.State)
		switch bucket {
		case "started":
			summary.Started++
		case "stopped":
			summary.Stopped++
		default:
			summary.Other++
		}
		role := machine.Role
		if role == "" {
			role = "other"
		}
		row := roleCounts[role]
		if row == nil {
			row = &liveFlyRoleCount{Role: role}
			roleCounts[role] = row
		}
		row.Total++
		switch bucket {
		case "started":
			row.Started++
		case "stopped":
			row.Stopped++
		default:
			row.Other++
		}
		if machine.Region != "" {
			regions[machine.Region] = true
		}
		if machine.ReleaseVersion != "" {
			releases[machine.ReleaseVersion] = true
		}
		if machine.ImageTag != "" {
			images[machine.ImageTag] = true
		}
	}
	summary.Regions = sortedLiveSet(regions)
	summary.ReleaseVersions = sortedLiveSet(releases)
	summary.Images = sortedLiveSet(images)
	roles := make([]string, 0, len(roleCounts))
	for role := range roleCounts {
		roles = append(roles, role)
	}
	sort.Strings(roles)
	for _, role := range roles {
		summary.ByRole = append(summary.ByRole, *roleCounts[role])
	}
	return summary
}

func sortedLiveSet(values map[string]bool) []string {
	out := make([]string, 0, len(values))
	for value := range values {
		out = append(out, value)
	}
	sort.Strings(out)
	return out
}

func summarizeLiveNeonEndpoints(endpoints []liveNeonEndpoint) liveNeonSummary {
	summary := liveNeonSummary{}
	minSet := false
	for _, endpoint := range endpoints {
		summary.Total++
		switch strings.ToLower(strings.TrimSpace(endpoint.CurrentState)) {
		case "active":
			summary.Active++
		case "suspended":
			summary.Suspended++
		default:
			summary.Other++
		}
		if endpoint.AutoscalingLimitMinCU > 0 && (!minSet || endpoint.AutoscalingLimitMinCU < summary.MinCU) {
			summary.MinCU = endpoint.AutoscalingLimitMinCU
			minSet = true
		}
		if endpoint.AutoscalingLimitMaxCU > summary.MaxCU {
			summary.MaxCU = endpoint.AutoscalingLimitMaxCU
		}
	}
	return summary
}

type liveFlyMachineWire struct {
	ID     string `json:"id"`
	State  string `json:"state"`
	Region string `json:"region"`
	Config struct {
		Image string `json:"image"`
		Guest struct {
			CPUKind  string `json:"cpu_kind"`
			CPUs     int    `json:"cpus"`
			MemoryMB int    `json:"memory_mb"`
		} `json:"guest"`
		Metadata map[string]string `json:"metadata"`
	} `json:"config"`
}

func decodeLiveFlyMachines(data []byte) ([]liveFlyMachineWire, string) {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 {
		return nil, "invalid_response"
	}
	switch trimmed[0] {
	case '[':
		var rows []liveFlyMachineWire
		if err := json.Unmarshal(trimmed, &rows); err != nil {
			return nil, "invalid_response"
		}
		return rows, ""
	case '{':
		var wrapper struct {
			Machines *[]liveFlyMachineWire `json:"machines"`
		}
		if err := json.Unmarshal(trimmed, &wrapper); err != nil || wrapper.Machines == nil {
			return nil, "invalid_response"
		}
		return *wrapper.Machines, ""
	default:
		return nil, "invalid_response"
	}
}

type liveNeonEndpointWire struct {
	ID                    string   `json:"id"`
	BranchID              string   `json:"branch_id"`
	Type                  string   `json:"type"`
	CurrentState          string   `json:"current_state"`
	RegionID              string   `json:"region_id"`
	AutoscalingLimitMinCU *float64 `json:"autoscaling_limit_min_cu"`
	AutoscalingLimitMaxCU *float64 `json:"autoscaling_limit_max_cu"`
	SuspendTimeoutSeconds *int64   `json:"suspend_timeout_seconds"`
	PoolerEnabled         *bool    `json:"pooler_enabled"`
	Disabled              *bool    `json:"disabled"`
}

func liveSafeFloat(value *float64) float64 {
	if value == nil {
		return 0
	}
	v := *value
	if math.IsNaN(v) || math.IsInf(v, 0) || v < 0 {
		return 0
	}
	return v
}

func liveSafeInt(value *int64) int64 {
	if value == nil || *value < 0 {
		return 0
	}
	return *value
}

func liveSafeBool(value *bool) bool {
	return value != nil && *value
}

type liveFlexNumber struct {
	Set   bool
	Value float64
}

func (n *liveFlexNumber) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		return nil
	}
	var value float64
	if err := json.Unmarshal(trimmed, &value); err == nil {
		if !math.IsNaN(value) && !math.IsInf(value, 0) && value >= 0 {
			n.Set = true
			n.Value = value
		}
		return nil
	}
	var text string
	if err := json.Unmarshal(trimmed, &text); err == nil {
		parsed, err := strconv.ParseFloat(strings.TrimSpace(text), 64)
		if err == nil && !math.IsNaN(parsed) && !math.IsInf(parsed, 0) && parsed >= 0 {
			n.Set = true
			n.Value = parsed
		}
	}
	return nil
}

func (n liveFlexNumber) Ptr() *float64 {
	if !n.Set {
		return nil
	}
	value := n.Value
	return &value
}

type liveFlexBool struct {
	Set   bool
	Value bool
}

func (b *liveFlexBool) UnmarshalJSON(data []byte) error {
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || bytes.Equal(trimmed, []byte("null")) {
		return nil
	}
	var value bool
	if err := json.Unmarshal(trimmed, &value); err == nil {
		b.Set = true
		b.Value = value
		return nil
	}
	var text string
	if err := json.Unmarshal(trimmed, &text); err == nil {
		switch strings.ToLower(strings.TrimSpace(text)) {
		case "true", "1", "yes":
			b.Set = true
			b.Value = true
		case "false", "0", "no":
			b.Set = true
		}
	}
	return nil
}

func (b liveFlexBool) Ptr() *bool {
	if !b.Set {
		return nil
	}
	value := b.Value
	return &value
}

type liveUpstashDatabaseWire struct {
	DatabaseName     string         `json:"database_name"`
	DatabaseType     string         `json:"database_type"`
	Type             string         `json:"type"`
	Plan             string         `json:"plan"`
	State            string         `json:"state"`
	Region           string         `json:"region"`
	TLS              liveFlexBool   `json:"tls"`
	MaxRequestsLimit liveFlexNumber `json:"max_requests_limit"`
	MaxBandwidth     liveFlexNumber `json:"max_bandwidth"`
	MaxClients       liveFlexNumber `json:"max_clients"`
	MaxEntrySize     liveFlexNumber `json:"max_entry_size"`
	Budget           liveFlexNumber `json:"budget"`
	Eviction         liveFlexBool   `json:"eviction"`
	ProdPackEnabled  liveFlexBool   `json:"prod_pack_enabled"`
}

func classifyLiveHTTPStatus(status int) string {
	switch {
	case status == http.StatusUnauthorized || status == http.StatusForbidden:
		return "unauthorized"
	case status == http.StatusNotFound:
		return "not_found"
	case status == http.StatusTooManyRequests:
		return "rate_limited"
	case status >= 500:
		return "upstream_error"
	default:
		return "http_error"
	}
}

func classifyLiveTransportError(ctx context.Context, err error) string {
	if ctx != nil && errors.Is(ctx.Err(), context.DeadlineExceeded) {
		return "timeout"
	}
	if errors.Is(err, context.DeadlineExceeded) {
		return "timeout"
	}
	if ctx != nil && errors.Is(ctx.Err(), context.Canceled) {
		return "canceled"
	}
	if errors.Is(err, context.Canceled) {
		return "canceled"
	}
	var netErr net.Error
	if errors.As(err, &netErr) && netErr.Timeout() {
		return "timeout"
	}
	return "network_error"
}

func liveProviderGET(ctx context.Context, client *http.Client, rawURL, bearerToken, basicUser, basicPassword string) ([]byte, string) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, rawURL, nil)
	if err != nil {
		return nil, "invalid_configuration"
	}
	req.Header.Set("Accept", "application/json")
	req.Header.Set("User-Agent", "mathua-live-infrastructure/1")
	if bearerToken != "" {
		req.Header.Set("Authorization", "Bearer "+bearerToken)
	} else if basicUser != "" {
		req.SetBasicAuth(basicUser, basicPassword)
	}
	resp, err := client.Do(req)
	if err != nil {
		return nil, classifyLiveTransportError(ctx, err)
	}
	defer resp.Body.Close()
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4096))
		return nil, classifyLiveHTTPStatus(resp.StatusCode)
	}
	data, err := io.ReadAll(io.LimitReader(resp.Body, liveInfraMaxResponseBytes+1))
	if err != nil {
		return nil, classifyLiveTransportError(ctx, err)
	}
	if len(data) > liveInfraMaxResponseBytes {
		return nil, "response_too_large"
	}
	return data, ""
}

func fetchLiveFlyApp(ctx context.Context, app, token string, deps liveInfrastructureDeps) liveFlyApp {
	out := liveFlyApp{
		App:      app,
		Machines: []liveFlyMachine{},
		Summary:  emptyLiveFlySummary(),
	}
	base := strings.TrimRight(deps.baseURLs.Fly, "/")
	rawURL := base + "/apps/" + url.PathEscape(app) + "/machines"
	data, failure := liveProviderGET(ctx, deps.client, rawURL, token, "", "")
	if failure != "" {
		out.Error = failure
		return out
	}
	wire, failure := decodeLiveFlyMachines(data)
	if failure != "" {
		out.Error = failure
		return out
	}
	rows := make([]liveFlyMachine, 0, len(wire))
	for _, machine := range wire {
		processGroup := liveSafeText(machine.Config.Metadata["fly_process_group"], 64)
		releaseVersion := liveSafeText(machine.Config.Metadata["fly_release_version"], 80)
		cpus := machine.Config.Guest.CPUs
		if cpus < 0 {
			cpus = 0
		}
		memoryMB := machine.Config.Guest.MemoryMB
		if memoryMB < 0 {
			memoryMB = 0
		}
		rows = append(rows, liveFlyMachine{
			ID:             liveSafeText(machine.ID, 80),
			State:          liveSafeText(machine.State, 40),
			Region:         liveSafeText(machine.Region, 60),
			Role:           liveFlyMachineRole(app, processGroup),
			ProcessGroup:   processGroup,
			ReleaseVersion: releaseVersion,
			ImageTag:       liveFlyImageTag(machine.Config.Image),
			GuestCPUKind:   liveSafeText(machine.Config.Guest.CPUKind, 40),
			GuestCPUs:      cpus,
			GuestMemoryMB:  memoryMB,
		})
	}
	sort.Slice(rows, func(i, j int) bool {
		if rows[i].Role != rows[j].Role {
			return rows[i].Role < rows[j].Role
		}
		if rows[i].ID != rows[j].ID {
			return rows[i].ID < rows[j].ID
		}
		return rows[i].State < rows[j].State
	})
	out.Machines = rows
	out.Summary = summarizeLiveFlyMachines(rows)
	out.Available = true
	return out
}

func fetchLiveFlyProvider(ctx context.Context, cfg liveInfrastructureConfig, deps liveInfrastructureDeps) liveFlyProvider {
	deps = deps.normalized()
	out := liveFlyProvider{
		Configured:  cfg.flyConfigured,
		Apps:        []liveFlyApp{},
		AppsSummary: emptyLiveFlySummary(),
	}
	if !cfg.flyConfigured {
		return out
	}
	if cfg.flyInvalid || len(cfg.flyApps) == 0 || cfg.flyToken == "" {
		out.Error = "invalid_configuration"
		return out
	}
	pctx, cancel := context.WithTimeout(ctx, deps.providerTimeout)
	defer cancel()

	apps := make([]liveFlyApp, len(cfg.flyApps))
	var wg sync.WaitGroup
	for i, app := range cfg.flyApps {
		wg.Add(1)
		go func(index int, appName string) {
			defer wg.Done()
			apps[index] = fetchLiveFlyApp(pctx, appName, cfg.flyToken, deps)
		}(i, app)
	}
	wg.Wait()
	out.Apps = apps

	succeeded := 0
	failed := 0
	firstError := ""
	allMachines := make([]liveFlyMachine, 0)
	for _, app := range out.Apps {
		if app.Available {
			succeeded++
			allMachines = append(allMachines, app.Machines...)
			continue
		}
		failed++
		if firstError == "" {
			firstError = app.Error
		}
	}
	if succeeded > 0 {
		out.Available = true
	}
	if failed > 0 {
		if succeeded == 0 {
			out.Error = firstError
		} else {
			out.Error = "partial_failure"
		}
	}
	out.AppsSummary = summarizeLiveFlyMachines(allMachines)
	return out
}

func fetchLiveNeonProvider(ctx context.Context, cfg liveInfrastructureConfig, deps liveInfrastructureDeps) liveNeonProvider {
	deps = deps.normalized()
	out := liveNeonProvider{
		Configured: cfg.neonConfigured,
		Endpoints:  []liveNeonEndpoint{},
	}
	if !cfg.neonConfigured {
		return out
	}
	if cfg.neonOrgID != "" {
		out.Consumption = &liveNeonConsumption{
			Configured:  true,
			Granularity: "hourly",
			Metric:      "compute_unit_seconds",
		}
	}
	fail := func(code string) liveNeonProvider {
		out.Error = code
		if out.Consumption != nil {
			out.Consumption.Error = code
		}
		return out
	}
	if cfg.neonInvalid || cfg.neonAPIKey == "" || cfg.neonProjectID == "" {
		return fail("invalid_configuration")
	}
	pctx, cancel := context.WithTimeout(ctx, deps.providerTimeout)
	defer cancel()

	base := strings.TrimRight(deps.baseURLs.Neon, "/")
	rawURL := base + "/projects/" + url.PathEscape(cfg.neonProjectID) + "/endpoints"
	data, failure := liveProviderGET(pctx, deps.client, rawURL, cfg.neonAPIKey, "", "")
	if failure != "" {
		return fail(failure)
	}
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || trimmed[0] != '{' {
		return fail("invalid_response")
	}
	var decoded struct {
		Endpoints *[]liveNeonEndpointWire `json:"endpoints"`
	}
	if err := json.Unmarshal(trimmed, &decoded); err != nil || decoded.Endpoints == nil {
		return fail("invalid_response")
	}
	rows := make([]liveNeonEndpoint, 0, len(*decoded.Endpoints))
	for _, endpoint := range *decoded.Endpoints {
		branchID := liveSafeText(endpoint.BranchID, 80)
		if len(cfg.neonBranches) > 0 && !cfg.neonBranches[branchID] {
			continue
		}
		rows = append(rows, liveNeonEndpoint{
			ID:                    liveSafeText(endpoint.ID, 80),
			BranchID:              branchID,
			Type:                  liveSafeText(endpoint.Type, 60),
			CurrentState:          liveSafeText(endpoint.CurrentState, 40),
			RegionID:              liveSafeText(endpoint.RegionID, 80),
			AutoscalingLimitMinCU: liveSafeFloat(endpoint.AutoscalingLimitMinCU),
			AutoscalingLimitMaxCU: liveSafeFloat(endpoint.AutoscalingLimitMaxCU),
			SuspendTimeoutSeconds: liveSafeInt(endpoint.SuspendTimeoutSeconds),
			PoolerEnabled:         liveSafeBool(endpoint.PoolerEnabled),
			Disabled:              liveSafeBool(endpoint.Disabled),
		})
	}
	sort.Slice(rows, func(i, j int) bool {
		if rows[i].BranchID != rows[j].BranchID {
			return rows[i].BranchID < rows[j].BranchID
		}
		return rows[i].ID < rows[j].ID
	})
	out.Endpoints = rows
	out.Summary = summarizeLiveNeonEndpoints(rows)
	out.Available = true
	if cfg.neonOrgID != "" {
		out.Consumption = fetchLiveNeonConsumption(pctx, cfg, deps, rows, out.Summary, time.Now().UTC())
	}
	return out
}

type liveNeonConsumptionWire struct {
	Branches []struct {
		BranchID string `json:"branch_id"`
		Periods  []struct {
			Consumption []struct {
				TimeframeStart string `json:"timeframe_start"`
				TimeframeEnd   string `json:"timeframe_end"`
				Metrics        []struct {
					MetricName string         `json:"metric_name"`
					Value      liveFlexNumber `json:"value"`
				} `json:"metrics"`
			} `json:"consumption"`
		} `json:"periods"`
	} `json:"branches"`
}

func fetchLiveNeonConsumption(ctx context.Context, cfg liveInfrastructureConfig, deps liveInfrastructureDeps, endpoints []liveNeonEndpoint, summary liveNeonSummary, now time.Time) *liveNeonConsumption {
	out := &liveNeonConsumption{
		Configured:  true,
		Granularity: "hourly",
		Metric:      "compute_unit_seconds",
	}
	if cfg.neonOrgID == "" || cfg.neonAPIKey == "" || cfg.neonProjectID == "" {
		out.Error = "invalid_configuration"
		return out
	}
	seenBranches := make(map[string]bool)
	branches := make([]string, 0, len(endpoints))
	for _, endpoint := range endpoints {
		if endpoint.BranchID == "" || seenBranches[endpoint.BranchID] {
			continue
		}
		seenBranches[endpoint.BranchID] = true
		branches = append(branches, endpoint.BranchID)
	}
	sort.Strings(branches)
	if len(branches) == 0 {
		out.Error = "no_branches"
		return out
	}
	if len(branches) > 100 {
		branches = branches[:100]
	}
	query := url.Values{}
	query.Set("org_id", cfg.neonOrgID)
	query.Set("project_ids", cfg.neonProjectID)
	query.Set("branch_ids", strings.Join(branches, ","))
	query.Set("from", now.UTC().Truncate(time.Hour).Add(-6*time.Hour).Format(time.RFC3339))
	query.Set("to", now.UTC().Format(time.RFC3339))
	query.Set("granularity", "hourly")
	query.Set("metrics", "compute_unit_seconds")
	base := strings.TrimRight(deps.baseURLs.Neon, "/")
	rawURL := base + "/consumption_history/v2/branches?" + query.Encode()
	data, failure := liveProviderGET(ctx, deps.client, rawURL, cfg.neonAPIKey, "", "")
	if failure != "" {
		out.Error = failure
		return out
	}
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || trimmed[0] != '{' {
		out.Error = "invalid_response"
		return out
	}
	var decoded liveNeonConsumptionWire
	if err := json.Unmarshal(trimmed, &decoded); err != nil {
		out.Error = "invalid_response"
		return out
	}
	type sample struct {
		start time.Time
		end   time.Time
		value float64
	}
	var samples []sample
	var latestEnd time.Time
	for _, branch := range decoded.Branches {
		for _, period := range branch.Periods {
			for _, entry := range period.Consumption {
				start, errStart := time.Parse(time.RFC3339, strings.TrimSpace(entry.TimeframeStart))
				end, errEnd := time.Parse(time.RFC3339, strings.TrimSpace(entry.TimeframeEnd))
				if errStart != nil || errEnd != nil || !end.After(start) {
					continue
				}
				value := 0.0
				found := false
				for _, metric := range entry.Metrics {
					if metric.MetricName == "compute_unit_seconds" && metric.Value.Set {
						value = metric.Value.Value
						found = true
						break
					}
				}
				if !found {
					continue
				}
				samples = append(samples, sample{start: start.UTC(), end: end.UTC(), value: value})
				if end.After(latestEnd) {
					latestEnd = end
				}
			}
		}
	}
	if len(samples) == 0 || latestEnd.IsZero() {
		out.Error = "no_data"
		return out
	}
	var (
		total      float64
		start      time.Time
		haveWindow bool
	)
	for _, item := range samples {
		if !item.end.Equal(latestEnd) {
			continue
		}
		total += item.value
		if !haveWindow || item.start.Before(start) {
			start = item.start
			haveWindow = true
		}
	}
	if !haveWindow || !latestEnd.After(start) {
		out.Error = "invalid_response"
		return out
	}
	duration := latestEnd.Sub(start).Seconds()
	if duration <= 0 {
		out.Error = "invalid_response"
		return out
	}
	averageCU := total / duration
	maxCU := summary.MaxCU
	if maxCU <= 0 {
		for _, endpoint := range endpoints {
			if endpoint.AutoscalingLimitMaxCU > maxCU {
				maxCU = endpoint.AutoscalingLimitMaxCU
			}
		}
	}
	utilization := int64(0)
	if maxCU > 0 {
		utilization = int64(math.Round(averageCU / maxCU * 1000))
	}
	lag := int64(0)
	if now.After(latestEnd) {
		lag = int64(now.Sub(latestEnd).Seconds())
	}
	out.Available = true
	out.TimeframeStart = start.UTC().Format(time.RFC3339)
	out.TimeframeEnd = latestEnd.UTC().Format(time.RFC3339)
	out.ComputeUnitSeconds = total
	out.AverageCU = averageCU
	out.MaxCU = maxCU
	out.UtilizationPermille = utilization
	out.DataLagSeconds = lag
	return out
}

func fetchLiveUpstashProvider(ctx context.Context, cfg liveInfrastructureConfig, deps liveInfrastructureDeps) liveUpstashProvider {
	deps = deps.normalized()
	out := liveUpstashProvider{Configured: cfg.upstashConfigured}
	if !cfg.upstashConfigured {
		return out
	}
	if cfg.upstashInvalid || cfg.upstashEmail == "" || cfg.upstashAPIKey == "" || cfg.upstashDatabaseID == "" {
		out.Error = "invalid_configuration"
		return out
	}
	pctx, cancel := context.WithTimeout(ctx, deps.providerTimeout)
	defer cancel()

	base := strings.TrimRight(deps.baseURLs.Upstash, "/")
	rawURL := base + "/redis/database/" + url.PathEscape(cfg.upstashDatabaseID) + "?credentials=hide"
	data, failure := liveProviderGET(pctx, deps.client, rawURL, "", cfg.upstashEmail, cfg.upstashAPIKey)
	if failure != "" {
		out.Error = failure
		return out
	}
	trimmed := bytes.TrimSpace(data)
	if len(trimmed) == 0 || trimmed[0] != '{' {
		out.Error = "invalid_response"
		return out
	}
	var wire liveUpstashDatabaseWire
	if err := json.Unmarshal(trimmed, &wire); err != nil {
		out.Error = "invalid_response"
		return out
	}
	out.Database = &liveUpstashDatabase{
		Name:             liveSafeText(wire.DatabaseName, liveInfraMaxTextLength),
		DatabaseType:     liveSafeText(wire.DatabaseType, 80),
		Type:             liveSafeText(wire.Type, 80),
		Plan:             liveSafeText(wire.Plan, 80),
		State:            liveSafeText(wire.State, 40),
		Region:           liveSafeText(wire.Region, 80),
		TLS:              wire.TLS.Ptr(),
		MaxRequestsLimit: wire.MaxRequestsLimit.Ptr(),
		MaxBandwidth:     wire.MaxBandwidth.Ptr(),
		MaxClients:       wire.MaxClients.Ptr(),
		MaxEntrySize:     wire.MaxEntrySize.Ptr(),
		Budget:           wire.Budget.Ptr(),
		Eviction:         wire.Eviction.Ptr(),
		ProdPackEnabled:  wire.ProdPackEnabled.Ptr(),
	}
	out.Available = true
	return out
}

func fetchLiveInfrastructureProviders(ctx context.Context, cfg liveInfrastructureConfig, deps liveInfrastructureDeps) adminLiveInfrastructureProviders {
	deps = deps.normalized()
	var (
		flyOut     liveFlyProvider
		neonOut    liveNeonProvider
		upstashOut liveUpstashProvider
		wg         sync.WaitGroup
	)
	wg.Add(3)
	go func() {
		defer wg.Done()
		flyOut = fetchLiveFlyProvider(ctx, cfg, deps)
	}()
	go func() {
		defer wg.Done()
		neonOut = fetchLiveNeonProvider(ctx, cfg, deps)
	}()
	go func() {
		defer wg.Done()
		upstashOut = fetchLiveUpstashProvider(ctx, cfg, deps)
	}()
	wg.Wait()
	return adminLiveInfrastructureProviders{Fly: flyOut, Neon: neonOut, Upstash: upstashOut}
}

func (s *Server) liveInfrastructureDeps() liveInfrastructureDeps {
	deps := liveInfrastructureDeps{
		client:          s.liveInfra.client,
		baseURLs:        s.liveInfra.baseURLs,
		overallTimeout:  s.liveInfra.overallTimeout,
		providerTimeout: s.liveInfra.providerTimeout,
	}
	return deps.normalized()
}

// GET /api/admin/infrastructure/live returns read-only provider inventory
// metadata from configured provider APIs. It never changes provider
// resources, never writes to the database and never returns credentials or
// raw provider payloads.
func (s *Server) handleAdminInfrastructureLive(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	w.Header().Set("Cache-Control", "private, no-store")
	deps := s.liveInfrastructureDeps()
	ctx, cancel := context.WithTimeout(r.Context(), deps.overallTimeout)
	defer cancel()
	cfg := loadLiveInfrastructureConfig()
	providers := fetchLiveInfrastructureProviders(ctx, cfg, deps)
	now := time.Now().UTC()
	writeJSON(w, adminLiveInfrastructureResponse{
		GeneratedAt: now.Format(time.RFC3339),
		Notes:       liveInfrastructureNotes(),
		Providers:   providers,
		History:     s.liveInfrastructureHistory(ctx, now),
	})
}
