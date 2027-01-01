package server

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/ai"
	"github.com/chuma-beep/mathua/internal/ai/ecosystem"
	"github.com/chuma-beep/mathua/internal/audit"
	"github.com/chuma-beep/mathua/internal/credentials"
)

const (
	byokProviderPrefix = "byok:"
	byokDefaultAccount = "default"
	maxBYOKBodyBytes   = 4 << 10
	minBYOKKeyLen      = 12
	maxBYOKKeyLen      = 512
	maxBYOKModelLen    = 80
)

type byokProviderSpec struct {
	Name         string `json:"name"`
	Label        string `json:"label"`
	DefaultModel string `json:"default_model"`
	Placeholder  string `json:"placeholder"`
	baseURL      string
	kind         string // "openai" or "anthropic"
}

// byokCatalog is derived from the ecosystem registry so the legacy single-key
// BYOK endpoints list the same cloud providers as the modern connection flow.
// Local runtimes, custom endpoints and non-chat wire formats use the modern
// connection flow because they need per-connection URLs instead of one key.
var byokCatalog = buildBYOKCatalog()

func buildBYOKCatalog() []byokProviderSpec {
	manifests := ecosystem.AllManifests()
	out := make([]byokProviderSpec, 0, len(manifests))
	for _, m := range manifests {
		if !m.RequiresAPIKey || m.SupportsCustomBaseURL || (m.WireFormat != "openai" && m.WireFormat != "anthropic") {
			continue
		}
		baseURL := ""
		for _, region := range m.Regions {
			if strings.TrimSpace(region.BaseURL) != "" {
				baseURL = region.BaseURL
				break
			}
		}
		if baseURL == "" {
			continue
		}
		out = append(out, byokProviderSpec{
			Name:         m.ID,
			Label:        m.Name,
			DefaultModel: m.DefaultModel,
			Placeholder:  m.KeyPlaceholder,
			baseURL:      baseURL,
			kind:         m.WireFormat,
		})
	}
	return out
}

func lookupBYOKSpec(name string) (byokProviderSpec, bool) {
	for _, spec := range byokCatalog {
		if spec.Name == name {
			return spec, true
		}
	}
	return byokProviderSpec{}, false
}

type byokKeyMetadata struct {
	Provider  string    `json:"provider"`
	Label     string    `json:"label"`
	KeyHint   string    `json:"key_hint"`
	Model     string    `json:"model"`
	UpdatedAt time.Time `json:"updated_at"`
}

// handleBYOKList serves GET /api/byok. It reads only non-secret vault metadata
// (masked key hint and chosen model) and never decrypts stored keys.
func (s *Server) handleBYOKList(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	if s.credVault == nil {
		writeError(w, "encrypted key storage is not enabled", http.StatusNotFound)
		return
	}
	if r.Method != http.MethodGet {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	keys, err := s.listBYOKKeys(r.Context(), studentID)
	if err != nil {
		log.Printf("byok: list keys: %v", err)
		writeError(w, "could not read saved api keys", http.StatusInternalServerError)
		return
	}
	writeJSON(w, map[string]any{
		"enabled":   true,
		"providers": byokCatalog,
		"keys":      keys,
	})
}

// handleBYOKProvider serves PUT and DELETE on /api/byok/{provider}.
func (s *Server) handleBYOKProvider(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	if s.credVault == nil {
		writeError(w, "encrypted key storage is not enabled", http.StatusNotFound)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	provider := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/byok/"), "/")
	if provider == "" || strings.Contains(provider, "/") {
		writeError(w, "provider is required", http.StatusBadRequest)
		return
	}
	spec, ok := lookupBYOKSpec(provider)
	if !ok {
		writeError(w, "unknown provider", http.StatusNotFound)
		return
	}

	switch r.Method {
	case http.MethodPut:
		var req struct {
			APIKey string `json:"api_key"`
			Model  string `json:"model"`
		}
		dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBYOKBodyBytes))
		dec.DisallowUnknownFields()
		if err := dec.Decode(&req); err != nil && !errors.Is(err, io.EOF) {
			writeError(w, "invalid request", http.StatusBadRequest)
			return
		}
		apiKey := strings.TrimSpace(req.APIKey)
		if !validBYOKKey(apiKey) {
			writeError(w, "enter a valid api key with no spaces or line breaks", http.StatusBadRequest)
			return
		}
		model := strings.TrimSpace(req.Model)
		if model == "" {
			model = spec.DefaultModel
		} else if !validBYOKModel(model) {
			writeError(w, "invalid model name", http.StatusBadRequest)
			return
		}
		hint := maskBYOKKey(apiKey)
		binding := credentials.Binding{
			StudentID:         studentID,
			Provider:          byokProviderPrefix + spec.Name,
			ExternalAccountID: byokDefaultAccount,
		}
		tokens := credentials.Tokens{
			AccessToken:  apiKey,
			RefreshToken: model,
		}
		scopes := []string{"hint:" + hint, "model:" + model}
		if err := s.credVault.Put(r.Context(), binding, tokens, scopes, time.Time{}); err != nil {
			log.Printf("byok: put %s: %v", spec.Name, err)
			writeError(w, "could not store api key", http.StatusInternalServerError)
			return
		}
		s.recordBYOKAudit(r, studentID, "byok.save", spec.Name, "ok")
		writeJSON(w, byokKeyMetadata{
			Provider:  spec.Name,
			Label:     spec.Label,
			KeyHint:   hint,
			Model:     model,
			UpdatedAt: time.Now().UTC(),
		})
	case http.MethodDelete:
		binding := credentials.Binding{
			StudentID:         studentID,
			Provider:          byokProviderPrefix + spec.Name,
			ExternalAccountID: byokDefaultAccount,
		}
		if err := s.credVault.Delete(r.Context(), binding); err != nil {
			log.Printf("byok: delete %s: %v", spec.Name, err)
			writeError(w, "could not remove api key", http.StatusInternalServerError)
			return
		}
		if ecoStore := s.aiEcosystemStore(); ecoStore != nil {
			_, _ = ecoStore.DeleteAIConnection(studentID, "legacy_"+spec.Name)
		}
		s.recordBYOKAudit(r, studentID, "byok.delete", spec.Name, "ok")
		w.WriteHeader(http.StatusNoContent)
	default:
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func (s *Server) listBYOKKeys(ctx context.Context, studentID string) ([]byokKeyMetadata, error) {
	if s.credVault == nil || studentID == "" {
		return []byokKeyMetadata{}, nil
	}
	conns, err := s.credVault.List(ctx, studentID)
	if err != nil {
		return nil, err
	}
	out := make([]byokKeyMetadata, 0)
	for _, conn := range conns {
		if !strings.HasPrefix(conn.Provider, byokProviderPrefix) {
			continue
		}
		name := strings.TrimPrefix(conn.Provider, byokProviderPrefix)
		spec, ok := lookupBYOKSpec(name)
		if !ok {
			continue
		}
		hint := "saved"
		model := spec.DefaultModel
		for _, sc := range conn.Scopes {
			if strings.HasPrefix(sc, "hint:") {
				hint = strings.TrimPrefix(sc, "hint:")
			} else if strings.HasPrefix(sc, "model:") {
				if m := strings.TrimSpace(strings.TrimPrefix(sc, "model:")); m != "" {
					model = m
				}
			}
		}
		out = append(out, byokKeyMetadata{
			Provider:  spec.Name,
			Label:     spec.Label,
			KeyHint:   hint,
			Model:     model,
			UpdatedAt: conn.UpdatedAt,
		})
	}
	sort.Slice(out, func(i, j int) bool {
		if !out[i].UpdatedAt.Equal(out[j].UpdatedAt) {
			return out[i].UpdatedAt.After(out[j].UpdatedAt)
		}
		return out[i].Provider < out[j].Provider
	})
	return out, nil
}

// aiChainForStudent returns a per-learner AI chain if the learner has
// connected one or more AI providers, otherwise falling back to the server's
// configured AI chain. The boolean reports whether a user-configured chain was
// built.
func (s *Server) aiChainForStudent(ctx context.Context, studentID string) (*ai.Chain, bool) {
	return s.aiChainForStudentTask(ctx, studentID, "default")
}

func (s *Server) buildBYOKChain(ctx context.Context, studentID string) *ai.Chain {
	conns, err := s.credVault.List(ctx, studentID)
	if err != nil {
		return nil
	}
	var byokConns []credentials.Connection
	for _, conn := range conns {
		if strings.HasPrefix(conn.Provider, byokProviderPrefix) {
			byokConns = append(byokConns, conn)
		}
	}
	if len(byokConns) == 0 {
		return nil
	}
	// Prefer the most recently saved key first.
	sort.Slice(byokConns, func(i, j int) bool {
		if !byokConns[i].UpdatedAt.Equal(byokConns[j].UpdatedAt) {
			return byokConns[i].UpdatedAt.After(byokConns[j].UpdatedAt)
		}
		return byokConns[i].Provider < byokConns[j].Provider
	})

	providers := make([]ai.Provider, 0, len(byokConns))
	pol := ai.Policy{
		MaxClass:            ai.DataPseudonymous,
		ProductionPermitted: true,
		Retention:           ai.RetentionTemporary,
		Source:              "learner-supplied BYOK key",
	}
	caps := ai.Capabilities{JSON: true}

	for _, conn := range byokConns {
		name := strings.TrimPrefix(conn.Provider, byokProviderPrefix)
		spec, ok := lookupBYOKSpec(name)
		if !ok {
			continue
		}
		tokens, _, err := s.credVault.Get(ctx, credentials.Binding{
			StudentID:         studentID,
			Provider:          conn.Provider,
			ExternalAccountID: conn.ExternalAccountID,
		})
		if err != nil || strings.TrimSpace(tokens.AccessToken) == "" {
			continue
		}
		model := strings.TrimSpace(tokens.RefreshToken)
		if model == "" {
			model = spec.DefaultModel
		}
		baseURL := spec.baseURL
		if override, ok := s.byokBaseURLs[spec.Name]; ok && override != "" {
			baseURL = override
		}
		var prov ai.Provider
		switch spec.kind {
		case "anthropic":
			prov, err = ai.NewAnthropicProvider(ai.AnthropicConfig{
				ID:           "byok-" + spec.Name,
				BaseURL:      baseURL,
				APIKey:       tokens.AccessToken,
				Model:        model,
				Policy:       pol,
				Capabilities: caps,
			})
		default:
			prov, err = ai.NewOpenAIProvider(ai.OpenAIConfig{
				ID:           "byok-" + spec.Name,
				BaseURL:      baseURL,
				APIKey:       tokens.AccessToken,
				Model:        model,
				Policy:       pol,
				Capabilities: caps,
			})
		}
		if err != nil {
			continue
		}
		providers = append(providers, prov)
	}
	if len(providers) == 0 {
		return nil
	}
	reg, err := ai.NewRegistry(providers, ai.Options{Production: true})
	if err != nil {
		return nil
	}
	return ai.NewChain(reg)
}

func (s *Server) recordBYOKAudit(r *http.Request, studentID, action, provider, outcome string) {
	if s.audit == nil || studentID == "" {
		return
	}
	if err := s.audit.Record(r.Context(), audit.Event{
		StudentID:  studentID,
		Action:     action,
		TargetType: "byok",
		TargetID:   provider,
		Outcome:    outcome,
	}); err != nil {
		log.Printf("audit: %s: %v", action, err)
	}
}

func validBYOKKey(key string) bool {
	if len(key) < minBYOKKeyLen || len(key) > maxBYOKKeyLen {
		return false
	}
	for _, c := range key {
		if c <= 0x20 || c >= 0x7f {
			return false
		}
	}
	return true
}

func validBYOKModel(model string) bool {
	if len(model) == 0 || len(model) > maxBYOKModelLen {
		return false
	}
	for _, c := range model {
		ok := (c >= 'a' && c <= 'z') ||
			(c >= 'A' && c <= 'Z') ||
			(c >= '0' && c <= '9') ||
			c == '.' || c == '_' || c == '-' || c == ':' || c == '/'
		if !ok {
			return false
		}
	}
	return true
}

func maskBYOKKey(key string) string {
	if len(key) < 10 {
		return "***"
	}
	return key[:3] + "..." + key[len(key)-4:]
}
