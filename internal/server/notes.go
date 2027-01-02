package server

import (
	"errors"
	"log"
	"net/http"
	"strings"

	"github.com/chuma-beep/mathua/internal/credentials"
	"github.com/chuma-beep/mathua/internal/integrations"
)

const (
	maxNotesQueryLength  = 200
	maxNotesCursorLength = 512
)

func (s *Server) handleIntegrationNotes(w http.ResponseWriter, r *http.Request, provider string) {
	if r.Method != http.MethodGet {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	if s.integrations == nil || !s.integrationsEnabled {
		writeError(w, "integrations are not enabled", http.StatusNotFound)
		return
	}
	requested := strings.TrimSpace(r.URL.Query().Get("account"))
	account, status, message := s.resolveIntegrationAccount(r, studentID, provider, requested)
	if status != 0 {
		s.recordIntegrationAudit(r, studentID, "integration.browse", provider, "failed", map[string]string{"reason": "no_account"})
		writeError(w, message, status)
		return
	}
	query := strings.TrimSpace(r.URL.Query().Get("q"))
	cursor := strings.TrimSpace(r.URL.Query().Get("cursor"))
	if len(query) > maxNotesQueryLength || len(cursor) > maxNotesCursorLength {
		writeError(w, "invalid search query", http.StatusBadRequest)
		return
	}
	binding := credentials.Binding{StudentID: studentID, Provider: provider, ExternalAccountID: account}
	pages, err := s.integrations.SearchNotes(r.Context(), binding, query, cursor)
	if err != nil {
		s.recordIntegrationAudit(r, studentID, "integration.browse", provider, "failed", map[string]string{"reason": notesAuditReason(err)})
		log.Printf("integrations: notes %s: %v", provider, err)
		writeError(w, notesClientMessage(err), notesClientStatus(err))
		return
	}
	s.recordIntegrationAudit(r, studentID, "integration.browse", provider, "ok", nil)
	writeJSON(w, pages)
}

func notesClientStatus(err error) int {
	switch {
	case errors.Is(err, integrations.ErrProviderNotFound), errors.Is(err, integrations.ErrNoteNotFound):
		return http.StatusNotFound
	case errors.Is(err, integrations.ErrNoteForbidden), errors.Is(err, integrations.ErrReconnectRequired):
		return http.StatusConflict
	case errors.Is(err, integrations.ErrNoteRateLimited):
		return http.StatusTooManyRequests
	case errors.Is(err, integrations.ErrNoteTooLarge):
		return http.StatusRequestEntityTooLarge
	case errors.Is(err, integrations.ErrNoteInvalid):
		return http.StatusBadRequest
	default:
		return http.StatusBadGateway
	}
}

func notesClientMessage(err error) string {
	switch {
	case errors.Is(err, integrations.ErrProviderNotFound):
		return "notes are not available for this provider"
	case errors.Is(err, integrations.ErrNoteNotFound):
		return "that page could not be found"
	case errors.Is(err, integrations.ErrNoteForbidden), errors.Is(err, integrations.ErrReconnectRequired):
		return "reconnect the account to continue"
	case errors.Is(err, integrations.ErrNoteRateLimited):
		return "the provider is busy, try again shortly"
	case errors.Is(err, integrations.ErrNoteTooLarge):
		return "that page is too large to import"
	case errors.Is(err, integrations.ErrNoteInvalid):
		return "invalid notes request"
	default:
		return "could not load pages"
	}
}

func notesAuditReason(err error) string {
	switch {
	case errors.Is(err, integrations.ErrProviderNotFound):
		return "not_supported"
	case errors.Is(err, integrations.ErrNoteNotFound):
		return "not_found"
	case errors.Is(err, integrations.ErrNoteForbidden):
		return "forbidden"
	case errors.Is(err, integrations.ErrReconnectRequired):
		return "reconnect_required"
	case errors.Is(err, integrations.ErrNoteRateLimited):
		return "rate_limited"
	case errors.Is(err, integrations.ErrNoteTooLarge):
		return "too_large"
	case errors.Is(err, integrations.ErrNoteInvalid):
		return "invalid"
	default:
		return "provider_error"
	}
}
