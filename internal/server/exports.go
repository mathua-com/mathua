package server

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/audit"
	"github.com/chuma-beep/mathua/internal/credentials"
	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/entitlements"
	"github.com/chuma-beep/mathua/internal/exports"
	"github.com/chuma-beep/mathua/internal/integrations"
	"github.com/chuma-beep/mathua/internal/jobs"
	"github.com/chuma-beep/mathua/internal/metering"
	"github.com/chuma-beep/mathua/internal/storage"
)

func (s *Server) exportStore() storage.DataExportStore {
	if provider, ok := s.repo.(interface {
		DataExports() storage.DataExportStore
	}); ok {
		return provider.DataExports()
	}
	return nil
}

func exportStoreError(w http.ResponseWriter, err error, action string) {
	switch {
	case errors.Is(err, exports.ErrNotFound):
		writeError(w, "export not found", http.StatusNotFound)
	case errors.Is(err, exports.ErrConflict):
		writeError(w, "idempotency key was already used with a different export", http.StatusConflict)
	case errors.Is(err, exports.ErrExpired):
		writeError(w, "export has expired", http.StatusGone)
	case errors.Is(err, exports.ErrInvalid):
		writeError(w, "invalid export request", http.StatusBadRequest)
	case errors.Is(err, exports.ErrNotReady):
		writeError(w, "export is not ready", http.StatusConflict)
	default:
		log.Printf("exports: %s: %v", action, err)
		writeError(w, "export storage unavailable", http.StatusInternalServerError)
	}
}

func transcriptRows(catalog []engine.CourseStatus) []exports.TranscriptRow {
	rows := make([]exports.TranscriptRow, 0, len(catalog))
	for _, cs := range catalog {
		row := exports.TranscriptRow{Course: cs.Name, Grade: cs.Grade}
		if cs.Progress != nil {
			row.Total = cs.Progress.Total
			row.Mastered = cs.Progress.Mastered
			row.Pct = cs.Progress.Pct
			row.DaysRemaining = cs.Progress.DaysRemaining
			switch {
			case cs.Progress.Mastered > 0 && cs.Progress.Mastered < cs.Progress.Total:
				row.Status = "in_progress"
			case cs.Progress.Total > 0 && cs.Progress.Mastered == cs.Progress.Total:
				row.Status = "complete"
			default:
				row.Status = "not_started"
			}
		} else {
			row.Status = "not_started"
		}
		rows = append(rows, row)
	}
	return rows
}

func (s *Server) buildStudyReport(studentID string, now time.Time) (*exports.StudyReport, error) {
	report := &exports.StudyReport{GeneratedAt: now.UTC()}
	if st, err := s.repo.GetStudent(studentID); err != nil {
		return nil, err
	} else if st != nil {
		report.Learner = exports.StudyLearner{
			Name:           st.Name,
			Username:       st.Username,
			XPTotal:        st.XPTotal,
			DailyXPGoal:    st.DailyXPGoal,
			DiagnosticDone: st.DiagnosticCompleted,
			CreatedAt:      st.CreatedAt,
		}
	}
	catalog, err := s.eng.CourseCatalog(studentID)
	if err != nil {
		return nil, err
	}
	report.Courses = transcriptRows(catalog)
	for _, c := range report.Courses {
		report.MasteredCount += c.Mastered
	}
	progress, err := s.eng.GetProgress(studentID)
	if err != nil {
		return nil, err
	}
	report.Progress = make([]exports.ProgressRow, 0, len(progress))
	for id, p := range progress {
		if p == nil {
			continue
		}
		report.Progress = append(report.Progress, exports.ProgressRow{
			ConceptID:       id,
			Status:          p.Status,
			Streak:          p.Streak,
			BestStreak:      p.BestStreak,
			Attempts:        p.Attempts,
			AvgResponseTime: p.AvgResponseTime,
			LastAttempted:   p.LastAttempted,
			LastReviewed:    p.LastReviewed,
			NextReviewDue:   p.NextReviewDue,
			MasteredAt:      p.MasteredAt,
			WeaknessScore:   p.WeaknessScore,
			PlacementSeeded: p.PlacementSeeded,
			IsProvisional:   p.IsProvisional,
		})
	}
	exports.SortProgress(report.Progress)
	attempts, err := s.repo.GetAttemptsForStudent(studentID)
	if err != nil {
		return nil, err
	}
	report.Attempts = make([]exports.AttemptRow, 0, len(attempts))
	for _, a := range attempts {
		report.Attempts = append(report.Attempts, exports.AttemptRow{
			ID:             a.ID,
			ConceptID:      a.ConceptID,
			Answer:         a.Answer,
			Correct:        a.Correct,
			ElapsedSeconds: a.ElapsedSeconds,
			Timestamp:      a.Timestamp,
			Question:       a.Question,
			Source:         a.Source,
		})
	}
	sort.SliceStable(report.Attempts, func(i, j int) bool {
		return report.Attempts[i].Timestamp.Before(report.Attempts[j].Timestamp)
	})
	report.AttemptCount = len(report.Attempts)
	report.MasteredCount = 0
	for _, p := range report.Progress {
		if p.Status == "MASTERED" {
			report.MasteredCount++
		}
	}
	return report, nil
}

func (s *Server) buildExportPayload(studentID, kind string) ([]byte, string, string, error) {
	now := time.Now().UTC()
	switch kind {
	case exports.KindTranscriptCSV:
		catalog, err := s.eng.CourseCatalog(studentID)
		if err != nil {
			return nil, "", "", err
		}
		data := exports.RenderTranscriptCSV(transcriptRows(catalog))
		return data, exports.DefaultFilename(kind), exports.ContentType(kind), nil
	case exports.KindObsidianVault, exports.KindMarkdownVault, exports.KindLogseqVault:
		report, err := s.buildStudyReport(studentID, now)
		if err != nil {
			return nil, "", "", err
		}
		catalog, err := s.eng.CourseCatalog(studentID)
		if err != nil {
			return nil, "", "", err
		}
		ids := make([]string, 0, len(report.Progress))
		for _, progress := range report.Progress {
			ids = append(ids, progress.ConceptID)
		}
		var data []byte
		switch kind {
		case exports.KindMarkdownVault:
			data, err = buildMarkdownVault(report, catalog, s.eng.ConceptInfos(ids))
		case exports.KindLogseqVault:
			data, err = buildLogseqVault(report, catalog, s.eng.ConceptInfos(ids))
		default:
			data, err = buildObsidianVault(report, catalog, s.eng.ConceptInfos(ids))
		}
		if err != nil {
			return nil, "", "", err
		}
		return data, exports.DefaultFilename(kind), exports.ContentType(kind), nil
	case exports.KindAnkiTSV:
		report, err := s.buildStudyReport(studentID, now)
		if err != nil {
			return nil, "", "", err
		}
		ids := make([]string, 0, len(report.Progress))
		for _, progress := range report.Progress {
			ids = append(ids, progress.ConceptID)
		}
		data := buildAnkiExport(report, s.eng.ConceptInfos(ids))
		return data, exports.DefaultFilename(kind), exports.ContentType(kind), nil
	case exports.KindStudyReport:
		report, err := s.buildStudyReport(studentID, now)
		if err != nil {
			return nil, "", "", err
		}
		data, err := json.MarshalIndent(report, "", "  ")
		if err != nil {
			return nil, "", "", err
		}
		return data, exports.DefaultFilename(kind), exports.ContentType(kind), nil
	default:
		return nil, "", "", fmt.Errorf("unsupported export kind %q", kind)
	}
}

func (s *Server) recordExportAudit(ctx context.Context, studentID, exportID, outcome string, metadata map[string]string) {
	if s.audit == nil || studentID == "" {
		return
	}
	if metadata == nil {
		metadata = map[string]string{}
	}
	if err := s.audit.Record(ctx, audit.Event{
		StudentID:  studentID,
		Action:     "data.export",
		TargetType: "export",
		TargetID:   exportID,
		Outcome:    outcome,
		Metadata:   metadata,
	}); err != nil {
		log.Printf("audit: data.export: %v", err)
	}
}

// handleExportJob is the worker handler for a queued formatted export.
func (s *Server) handleExportJob(ctx context.Context, job jobs.Job) error {
	store := s.exportStore()
	if store == nil {
		return nil
	}
	var payload struct {
		ExportID string `json:"export_id"`
	}
	if err := json.Unmarshal(job.Payload, &payload); err != nil || strings.TrimSpace(payload.ExportID) == "" {
		return fmt.Errorf("export job: invalid payload")
	}
	export, err := store.GetExport(ctx, job.StudentID, payload.ExportID, false)
	if err != nil {
		return err
	}
	if export == nil {
		return nil
	}
	if export.Status == exports.StatusReady {
		return nil
	}
	data, filename, contentType, err := s.buildExportPayload(job.StudentID, export.Kind)
	if err != nil {
		_, _ = store.MarkExportFailed(ctx, job.StudentID, export.ID, err.Error(), time.Now().UTC())
		s.recordExportAudit(ctx, job.StudentID, export.ID, "failed", map[string]string{"reason": "build_failed"})
		return err
	}
	now := time.Now().UTC()
	if _, err := store.MarkExportReady(ctx, job.StudentID, export.ID, data, filename, contentType, now.Add(exports.DefaultTTL), now); err != nil {
		_, _ = store.MarkExportFailed(ctx, job.StudentID, export.ID, "export could not be stored: "+err.Error(), now)
		s.recordExportAudit(ctx, job.StudentID, export.ID, "failed", map[string]string{"reason": "store_failed"})
		if errors.Is(err, exports.ErrInvalid) {
			return nil
		}
		return err
	}
	s.recordExportAudit(ctx, job.StudentID, export.ID, "ok", map[string]string{"kind": export.Kind, "bytes": fmt.Sprintf("%d", len(data))})
	return nil
}

// handleMeExport is the free raw privacy export. It returns a synchronous
// owner-scoped JSON copy of profile, progress and attempt history. It excludes
// credentials, tokens and private model history.
func (s *Server) handleMeExport(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	if r.Method != http.MethodGet {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	now := time.Now().UTC()
	report, err := s.buildStudyReport(studentID, now)
	if err != nil {
		log.Printf("me export: build: %v", err)
		writeError(w, "could not build export", http.StatusInternalServerError)
		return
	}
	st, _ := s.repo.GetStudent(studentID)
	profile := map[string]any{}
	if st != nil {
		profile = map[string]any{
			"name":                 st.Name,
			"username":             st.Username,
			"email":                st.Email,
			"xp_total":             st.XPTotal,
			"daily_xp_goal":        st.DailyXPGoal,
			"diagnostic_completed": st.DiagnosticCompleted,
			"created_at":           st.CreatedAt,
		}
	}
	writeJSON(w, map[string]any{
		"exported_at":    now,
		"profile":        profile,
		"courses":        report.Courses,
		"progress":       report.Progress,
		"attempts":       report.Attempts,
		"attempt_count":  report.AttemptCount,
		"mastered_count": report.MasteredCount,
	})
}

func (s *Server) handleExports(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	store := s.exportStore()
	if store == nil {
		writeError(w, "exports are not enabled", http.StatusServiceUnavailable)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	if !s.entitlementForStudent(studentID).Allows(entitlements.CapabilityExport) {
		writeError(w, "capability not available on this plan", http.StatusForbidden)
		return
	}
	switch r.Method {
	case http.MethodGet:
		items, err := store.ListExports(r.Context(), studentID)
		if err != nil {
			exportStoreError(w, err, "list")
			return
		}
		views := make([]exports.PublicExport, 0, len(items))
		for i := range items {
			views = append(views, exports.Public(&items[i]))
		}
		writeJSON(w, map[string]any{"exports": views})
	case http.MethodPost:
		s.createExport(w, r, studentID, store)
	default:
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

func (s *Server) createExport(w http.ResponseWriter, r *http.Request, studentID string, store storage.DataExportStore) {
	if s.jobQueue == nil || !s.jobsEnabled {
		writeError(w, "background work is not enabled", http.StatusServiceUnavailable)
		return
	}
	var req struct {
		Kind           string `json:"kind"`
		Format         string `json:"format"`
		IdempotencyKey string `json:"idempotency_key"`
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 2<<10))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeError(w, "invalid export request", http.StatusBadRequest)
		return
	}
	if req.Kind == "" {
		req.Kind = exports.KindStudyReport
	}
	kind, format, err := exports.ValidateKindFormat(req.Kind, req.Format)
	if err != nil {
		writeError(w, "invalid export request", http.StatusBadRequest)
		return
	}
	key := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
	if key == "" {
		key = strings.TrimSpace(req.IdempotencyKey)
	}
	if key != "" {
		validated, err := exports.ValidateIdempotencyKey(key)
		if err != nil || validated == "" {
			writeError(w, "invalid idempotency key", http.StatusBadRequest)
			return
		}
		key = validated
	}
	if key != "" {
		existing, err := store.GetExportByIdempotencyKey(r.Context(), studentID, key)
		if err != nil {
			exportStoreError(w, err, "lookup")
			return
		}
		if existing != nil {
			if existing.Kind != kind || existing.Format != format {
				writeError(w, "idempotency key was already used with a different export", http.StatusConflict)
				return
			}
			writeJSON(w, map[string]any{"export": exports.Public(existing), "created": false})
			return
		}
	}
	if key == "" {
		key = exports.NewID()
	}
	now := time.Now().UTC()
	export, created, err := store.CreateExport(r.Context(), exports.Export{
		StudentID:      studentID,
		Kind:           kind,
		Format:         format,
		IdempotencyKey: key,
	}, now)
	if err != nil {
		exportStoreError(w, err, "create")
		return
	}
	if !created {
		writeJSON(w, map[string]any{"export": exports.Public(export), "created": false})
		return
	}
	if !s.reserveQuota(w, r, metering.MetricExports) {
		_, _ = store.DeleteExport(r.Context(), studentID, export.ID)
		return
	}
	payload, _ := json.Marshal(map[string]string{"export_id": export.ID})
	job, err := s.jobQueue.Enqueue(r.Context(), jobs.EnqueueRequest{
		StudentID:      studentID,
		Kind:           exports.JobKind,
		IdempotencyKey: "export:" + export.ID,
		Payload:        payload,
		MaxAttempts:    3,
	})
	if err != nil {
		_, _ = store.MarkExportFailed(r.Context(), studentID, export.ID, "could not queue export", now)
		s.recordExportAudit(r.Context(), studentID, export.ID, "failed", map[string]string{"reason": "enqueue_failed"})
		log.Printf("exports: enqueue %s: %v", export.ID, err)
		writeError(w, "could not queue the export; try again later", http.StatusServiceUnavailable)
		return
	}
	_ = store.AttachExportJob(r.Context(), studentID, export.ID, job.ID)
	if updated, getErr := store.GetExport(r.Context(), studentID, export.ID, false); getErr == nil && updated != nil {
		export = updated
	}
	s.recordExportAudit(r.Context(), studentID, export.ID, "ok", map[string]string{"kind": kind})
	writeJSONWithStatus(w, map[string]any{"export": exports.Public(export), "created": true}, http.StatusAccepted)
}

func (s *Server) handleExportItem(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	store := s.exportStore()
	if store == nil {
		writeError(w, "exports are not enabled", http.StatusServiceUnavailable)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	if r.Method != http.MethodDelete && !s.entitlementForStudent(studentID).Allows(entitlements.CapabilityExport) {
		writeError(w, "capability not available on this plan", http.StatusForbidden)
		return
	}
	rest := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/exports/"), "/")
	parts := strings.Split(rest, "/")
	if len(parts) == 2 && parts[1] == "download" {
		if r.Method != http.MethodGet {
			writeError(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		export, err := store.GetExport(r.Context(), studentID, parts[0], true)
		if err != nil {
			exportStoreError(w, err, "download")
			return
		}
		if export == nil {
			writeError(w, "export not found", http.StatusNotFound)
			return
		}
		if export.Status == exports.StatusExpired || (export.Status == exports.StatusReady && exports.Expired(export, time.Now().UTC())) {
			_, _ = store.ExpireExports(r.Context(), time.Now().UTC())
			writeError(w, "export has expired", http.StatusGone)
			return
		}
		if export.Status != exports.StatusReady {
			writeError(w, "export is not ready", http.StatusConflict)
			return
		}
		filename := export.Filename
		if filename == "" {
			filename = exports.DefaultFilename(export.Kind)
		}
		filename = strings.NewReplacer("\"", "", "\r", "", "\n", "").Replace(filename)
		contentType := export.ContentType
		if contentType == "" {
			contentType = exports.ContentType(export.Kind)
		}
		w.Header().Set("Content-Type", contentType)
		w.Header().Set("Content-Disposition", `attachment; filename="`+filename+`"`)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write(export.Payload)
		return
	}
	if len(parts) == 2 && parts[1] == "upload" {
		if r.Method != http.MethodPost {
			writeError(w, "method not allowed", http.StatusMethodNotAllowed)
			return
		}
		if !s.entitlementForStudent(studentID).Allows(entitlements.CapabilityIntegrations) {
			writeError(w, "capability not available on this plan", http.StatusForbidden)
			return
		}
		if !s.integrationsEnabled || s.integrations == nil {
			writeError(w, "integrations are not enabled", http.StatusServiceUnavailable)
			return
		}
		if s.integrationsPaused(w, r, studentID) {
			return
		}
		s.handleExportUpload(w, r, studentID, store, parts[0])
		return
	}
	if len(parts) != 1 || parts[0] == "" {
		writeError(w, "not found", http.StatusNotFound)
		return
	}
	id := parts[0]
	switch r.Method {
	case http.MethodGet:
		export, err := store.GetExport(r.Context(), studentID, id, false)
		if err != nil {
			exportStoreError(w, err, "get")
			return
		}
		if export == nil {
			writeError(w, "export not found", http.StatusNotFound)
			return
		}
		writeJSON(w, map[string]any{"export": exports.Public(export)})
	case http.MethodDelete:
		ok, err := store.DeleteExport(r.Context(), studentID, id)
		if err != nil {
			exportStoreError(w, err, "delete")
			return
		}
		if !ok {
			writeError(w, "export not found", http.StatusNotFound)
			return
		}
		writeJSON(w, map[string]any{"deleted": true})
	default:
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
	}
}

type exportUploadRequest struct {
	Provider string `json:"provider"`
	Account  string `json:"account,omitempty"`
	FolderID string `json:"folder_id,omitempty"`
}

func (s *Server) handleExportUpload(w http.ResponseWriter, r *http.Request, studentID string, store storage.DataExportStore, exportID string) {
	if strings.TrimSpace(exportID) == "" {
		writeError(w, "not found", http.StatusNotFound)
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, 4<<10)
	dec := json.NewDecoder(r.Body)
	dec.DisallowUnknownFields()
	var req exportUploadRequest
	if err := dec.Decode(&req); err != nil {
		writeError(w, "invalid request", http.StatusBadRequest)
		return
	}
	if err := dec.Decode(&struct{}{}); err != io.EOF {
		writeError(w, "invalid request", http.StatusBadRequest)
		return
	}
	provider := strings.TrimSpace(req.Provider)
	if provider == "" {
		writeError(w, "provider is required", http.StatusBadRequest)
		return
	}
	account := strings.TrimSpace(req.Account)
	folderID := strings.TrimSpace(req.FolderID)

	accountID, status, message := s.resolveIntegrationAccount(r, studentID, provider, account)
	if status != 0 {
		writeError(w, message, status)
		return
	}
	if provider == "onedrive" {
		connections, err := s.integrations.List(r.Context(), studentID)
		if err != nil {
			writeError(w, "could not read connections", http.StatusInternalServerError)
			return
		}
		writeScope := false
		for _, connection := range connections {
			if connection.Provider != provider || connection.ExternalAccountID != accountID {
				continue
			}
			for _, scope := range connection.Scopes {
				if scope == integrations.OneDriveFilesWrite {
					writeScope = true
				}
			}
		}
		if !writeScope {
			writeError(w, "reconnect Microsoft OneDrive to allow export uploads", http.StatusConflict)
			return
		}
		if folderID != "" {
			writeError(w, "OneDrive exports go to the Mathua app folder", http.StatusBadRequest)
			return
		}
	}

	now := time.Now().UTC()
	export, err := store.GetExport(r.Context(), studentID, exportID, true)
	if err != nil {
		exportStoreError(w, err, "upload")
		return
	}
	if export == nil {
		writeError(w, "export not found", http.StatusNotFound)
		return
	}
	if export.Status == exports.StatusExpired || (export.Status == exports.StatusReady && exports.Expired(export, now)) {
		_, _ = store.ExpireExports(r.Context(), now)
		writeError(w, "export has expired", http.StatusGone)
		return
	}
	if export.Status != exports.StatusReady {
		writeError(w, "export is not ready", http.StatusConflict)
		return
	}
	filename := strings.TrimSpace(export.Filename)
	if filename == "" {
		filename = exports.DefaultFilename(export.Kind)
	}
	filename = strings.NewReplacer("\"", "", "\r", "", "\n", "").Replace(filename)
	contentType := strings.TrimSpace(export.ContentType)
	if contentType == "" {
		contentType = exports.ContentType(export.Kind)
	}
	binding := credentials.Binding{StudentID: studentID, Provider: provider, ExternalAccountID: accountID}
	result, err := s.integrations.UploadDriveFile(r.Context(), binding, integrations.DriveUploadRequest{
		Name:     filename,
		MimeType: contentType,
		FolderID: folderID,
		Data:     export.Payload,
	})
	if err != nil {
		s.recordExportAudit(r.Context(), studentID, exportID, "failed", map[string]string{
			"kind":     export.Kind,
			"provider": provider,
			"reason":   driveAuditReason(err),
		})
		writeError(w, driveClientMessage(err), driveClientStatus(err))
		return
	}
	updated, err := store.MarkExportUploaded(r.Context(), studentID, exportID, exports.ExportUpload{
		Provider:  provider,
		AccountID: accountID,
		FileID:    result.ID,
		FileName:  result.Name,
		FileURL:   result.WebViewLink,
	}, now)
	if err != nil {
		exportStoreError(w, err, "upload")
		return
	}
	s.recordExportAudit(r.Context(), studentID, exportID, "ok", map[string]string{
		"kind":     export.Kind,
		"provider": provider,
		"bytes":    fmt.Sprintf("%d", len(export.Payload)),
	})
	writeJSON(w, map[string]any{"export": exports.Public(updated)})
}
