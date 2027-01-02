package server

import (
	"archive/zip"
	"bytes"
	"context"
	"errors"
	"fmt"
	"io"
	"net/http"
	"path"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/entitlements"
	"github.com/chuma-beep/mathua/internal/exports"
	"github.com/chuma-beep/mathua/internal/metering"
)

type pluginVaultFile struct {
	Path    string `json:"path"`
	Content string `json:"content"`
}

type pluginVaultExport struct {
	Profile     string            `json:"profile"`
	GeneratedAt string            `json:"generated_at"`
	Filename    string            `json:"filename"`
	ContentType string            `json:"content_type"`
	Files       []pluginVaultFile `json:"files"`
}

// authenticateVaultPlugin accepts only a scoped Mathua personal access token.
func (s *Server) authenticateVaultPlugin(w http.ResponseWriter, r *http.Request, requiredScope string) (*http.Request, string, bool) {
	store := s.personalTokenStore()
	if store == nil {
		writeError(w, "personal access tokens are unavailable", http.StatusServiceUnavailable)
		return r, "", false
	}
	raw := extractBearerToken(r.Header.Get("Authorization"))
	if !strings.HasPrefix(raw, personalTokenPrefix) {
		writeError(w, "valid personal access token required", http.StatusUnauthorized)
		return r, "", false
	}
	now := time.Now().UTC()
	tok, err := store.LookupPersonalTokenByHash(hashPersonalToken(raw), now)
	if err != nil || tok == nil {
		writeError(w, "invalid, expired or revoked access token", http.StatusUnauthorized)
		return r, "", false
	}
	if !hasMCPScope(tok.Scopes, requiredScope) {
		writeError(w, fmt.Sprintf("token lacks required %s scope", requiredScope), http.StatusForbidden)
		return r, "", false
	}
	_ = store.TouchPersonalToken(tok.ID, now)
	ctx := context.WithValue(r.Context(), authStudentKey{}, tok.StudentID)
	ctx = context.WithValue(ctx, authGuestKey{}, strings.HasPrefix(tok.StudentID, "guest_"))
	return r.WithContext(ctx), tok.StudentID, true
}

// handleVaultPlugin serves the Obsidian companion plugin endpoints under
// /api/vault/. Every action requires its own least-privilege PAT scope.
func (s *Server) handleVaultPlugin(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	rest := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/vault"), "/")
	switch rest {
	case "export":
		if r.Method != http.MethodGet {
			writeError(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		r, studentID, ok := s.authenticateVaultPlugin(w, r, personalScopeVaultExport)
		if !ok {
			return
		}
		s.handleVaultPluginExport(w, r, studentID)
	case "import/preview", "import/commit":
		if r.Method != http.MethodPost {
			writeError(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		r, studentID, ok := s.authenticateVaultPlugin(w, r, personalScopeVaultImport)
		if !ok {
			return
		}
		if s.documents == nil {
			writeError(w, "the document library is not enabled", http.StatusNotFound)
			return
		}
		s.requireCapability(entitlements.CapabilityCourseMapper, func(w http.ResponseWriter, r *http.Request) {
			if rest == "import/preview" {
				s.handleObsidianImportPreview(w, r, studentID)
				return
			}
			s.handleObsidianImportCommit(w, r, studentID)
		})(w, r)
	default:
		writeError(w, "not found", http.StatusNotFound)
	}
}

func (s *Server) handleVaultPluginExport(w http.ResponseWriter, r *http.Request, studentID string) {
	if !s.entitlementForStudent(studentID).Allows(entitlements.CapabilityExport) {
		writeError(w, "capability not available on this plan", http.StatusForbidden)
		return
	}
	profile, ok := vaultProfileFor(r.URL.Query().Get("profile"))
	if !ok {
		writeError(w, "invalid vault profile", http.StatusBadRequest)
		return
	}
	format := strings.ToLower(strings.TrimSpace(r.URL.Query().Get("format")))
	if format == "" {
		format = "json"
	}
	if format != "json" && format != "zip" {
		writeError(w, "invalid export format", http.StatusBadRequest)
		return
	}
	if !s.reserveQuota(w, r, metering.MetricExports) {
		return
	}

	kind := exports.KindObsidianVault
	switch profile {
	case vaultProfileMarkdown:
		kind = exports.KindMarkdownVault
	case vaultProfileLogseq:
		kind = exports.KindLogseqVault
	}
	data, filename, contentType, err := s.buildExportPayload(studentID, kind)
	if err != nil {
		s.recordExportAudit(r.Context(), studentID, "plugin", "failed", map[string]string{
			"channel": "obsidian_plugin",
			"profile": string(profile),
			"reason":  "build_failed",
		})
		writeError(w, "could not build the vault export", http.StatusInternalServerError)
		return
	}
	metadata := map[string]string{
		"channel": "obsidian_plugin",
		"kind":    kind,
		"profile": string(profile),
		"format":  format,
	}
	if format == "zip" {
		s.recordExportAudit(r.Context(), studentID, "plugin", "ok", metadata)
		w.Header().Set("Content-Type", contentType)
		w.Header().Set("Content-Disposition", `attachment; filename="`+strings.NewReplacer(`"`, "", "\r", "", "\n", "").Replace(filename)+`"`)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(data)
		return
	}
	files, err := pluginVaultFiles(data)
	if err != nil {
		writeError(w, "could not build the vault export", http.StatusInternalServerError)
		return
	}
	metadata["bytes"] = fmt.Sprintf("%d", len(data))
	s.recordExportAudit(r.Context(), studentID, "plugin", "ok", metadata)
	writeJSON(w, pluginVaultExport{
		Profile:     string(profile),
		GeneratedAt: time.Now().UTC().Format(time.RFC3339),
		Filename:    filename,
		ContentType: contentType,
		Files:       files,
	})
}

func pluginVaultFiles(data []byte) ([]pluginVaultFile, error) {
	zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
	if err != nil {
		return nil, err
	}
	files := make([]pluginVaultFile, 0, len(zr.File))
	for _, entry := range zr.File {
		if entry.FileInfo().IsDir() {
			continue
		}
		name := path.Clean(strings.ReplaceAll(entry.Name, "\\", "/"))
		if name == "." || name == ".." || strings.HasPrefix(name, "../") || strings.HasPrefix(name, "/") {
			return nil, errors.New("invalid vault path")
		}
		rc, err := entry.Open()
		if err != nil {
			return nil, err
		}
		body, readErr := io.ReadAll(io.LimitReader(rc, exports.MaxPayloadBytes+1))
		closeErr := rc.Close()
		if readErr != nil {
			return nil, readErr
		}
		if closeErr != nil {
			return nil, closeErr
		}
		if len(body) > exports.MaxPayloadBytes {
			return nil, errors.New("vault export entry is too large")
		}
		files = append(files, pluginVaultFile{Path: name, Content: string(body)})
	}
	sort.Slice(files, func(i, j int) bool { return files[i].Path < files[j].Path })
	return files, nil
}
