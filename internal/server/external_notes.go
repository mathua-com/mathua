package server

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/credentials"
	"github.com/chuma-beep/mathua/internal/engine"
	"github.com/chuma-beep/mathua/internal/entitlements"
	"github.com/chuma-beep/mathua/internal/exports"
	"github.com/chuma-beep/mathua/internal/externalnotes"
	"github.com/chuma-beep/mathua/internal/imports"
	"github.com/chuma-beep/mathua/internal/integrations"
	"github.com/chuma-beep/mathua/internal/jobs"
	"github.com/chuma-beep/mathua/internal/metering"
	"github.com/chuma-beep/mathua/internal/storage"
)

const notionPublishJobKind = "notion_publish"

var (
	notionDestinationPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$`)
	errNotionCourseMissing   = errors.New("course not found")
)

func (s *Server) externalNotesStore() storage.ExternalNoteStore {
	repo, ok := s.repo.(interface {
		ExternalNotes() storage.ExternalNoteStore
	})
	if !ok {
		return nil
	}
	return repo.ExternalNotes()
}

type notionPublishContent struct {
	Title  string
	Blocks []integrations.NoteBlock
}

func (c notionPublishContent) checksum() string {
	data, _ := json.Marshal(c)
	return imports.Checksum(data)
}

func notionPublishMarker(kind, id string) string {
	return "mathua_id: " + externalnotes.ResourceKey(kind, id)
}

func (s *Server) handleExternalNotePublish(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	if r.Method != http.MethodPost {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	store := s.externalNotesStore()
	if store == nil {
		writeError(w, "external notes are not enabled", http.StatusServiceUnavailable)
		return
	}
	if s.jobQueue == nil || !s.jobsEnabled {
		writeError(w, "background work is not enabled", http.StatusServiceUnavailable)
		return
	}
	if s.integrations == nil || !s.integrationsEnabled {
		writeError(w, "integrations are not enabled", http.StatusNotFound)
		return
	}
	entitlement := s.entitlementForStudent(studentID)
	if !entitlement.Allows(entitlements.CapabilityExport) || !entitlement.Allows(entitlements.CapabilityIntegrations) {
		writeError(w, "capability not available on this plan", http.StatusForbidden)
		return
	}

	var req struct {
		ResourceKind  string `json:"resource_kind"`
		ResourceID    string `json:"resource_id"`
		DestinationID string `json:"destination_id"`
		Account       string `json:"account"`
	}
	dec := json.NewDecoder(http.MaxBytesReader(w, r.Body, 4<<10))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeError(w, "invalid publish request", http.StatusBadRequest)
		return
	}
	if err := dec.Decode(&struct{}{}); !errors.Is(err, io.EOF) {
		writeError(w, "invalid publish request", http.StatusBadRequest)
		return
	}

	kind := strings.ToLower(strings.TrimSpace(req.ResourceKind))
	resourceID := strings.TrimSpace(req.ResourceID)
	switch kind {
	case externalnotes.KindStudyReport:
		if resourceID != "" && resourceID != externalnotes.StudyReportResourceID {
			writeError(w, "invalid publish resource", http.StatusBadRequest)
			return
		}
		resourceID = externalnotes.StudyReportResourceID
	case externalnotes.KindCourse:
		if resourceID == "" {
			writeError(w, "course resource id is required", http.StatusBadRequest)
			return
		}
		catalog, err := s.eng.CourseCatalog(studentID)
		if err != nil {
			writeError(w, "could not read the course catalog", http.StatusInternalServerError)
			return
		}
		found := false
		for _, course := range catalog {
			if course.Course != nil && course.ID == resourceID {
				found = true
				break
			}
		}
		if !found {
			writeError(w, "course not found", http.StatusNotFound)
			return
		}
	default:
		writeError(w, "invalid publish resource", http.StatusBadRequest)
		return
	}
	destinationID := strings.TrimSpace(req.DestinationID)
	if !notionDestinationPattern.MatchString(destinationID) {
		writeError(w, "invalid destination page", http.StatusBadRequest)
		return
	}
	account, status, message := s.resolveIntegrationAccount(r, studentID, "notion", strings.TrimSpace(req.Account))
	if status != 0 {
		writeError(w, message, status)
		return
	}
	mappingID, err := externalnotes.NewMappingID()
	if err != nil {
		writeError(w, "could not prepare publication", http.StatusInternalServerError)
		return
	}
	runToken, err := externalnotes.NewRunToken()
	if err != nil {
		writeError(w, "could not prepare publication", http.StatusInternalServerError)
		return
	}
	now := time.Now().UTC()
	mapping, err := store.BeginExternalNotePublish(r.Context(), externalnotes.Mapping{
		ID:                mappingID,
		StudentID:         studentID,
		Provider:          "notion",
		ExternalAccountID: account,
		DestinationID:     destinationID,
		ResourceKind:      kind,
		ResourceID:        resourceID,
		RunToken:          runToken,
	}, now)
	if err != nil {
		switch {
		case errors.Is(err, externalnotes.ErrMappingConflict):
			writeError(w, "a publication for this resource is already in progress", http.StatusConflict)
		case errors.Is(err, externalnotes.ErrMappingInvalid):
			writeError(w, "invalid publish request", http.StatusBadRequest)
		default:
			log.Printf("external notes: begin publish: %v", err)
			writeError(w, "could not prepare publication", http.StatusInternalServerError)
		}
		return
	}
	if !s.reserveQuota(w, r, metering.MetricExports) {
		_, _ = store.MarkExternalNoteFailed(r.Context(), studentID, mapping.ID, mapping.RunToken, "daily export limit reached", now)
		return
	}
	payload, _ := json.Marshal(map[string]string{"mapping_id": mapping.ID, "run_token": mapping.RunToken})
	job, err := s.jobQueue.Enqueue(r.Context(), jobs.EnqueueRequest{
		StudentID:      studentID,
		Kind:           notionPublishJobKind,
		IdempotencyKey: "notion-publish:" + mapping.ID + ":" + mapping.RunToken,
		Payload:        payload,
		MaxAttempts:    3,
	})
	if err != nil {
		_, _ = store.MarkExternalNoteFailed(r.Context(), studentID, mapping.ID, mapping.RunToken, "could not queue publication", now)
		log.Printf("external notes: enqueue publish %s: %v", mapping.ID, err)
		writeError(w, "could not queue the publication; try again later", http.StatusServiceUnavailable)
		return
	}
	writeJSONWithStatus(w, map[string]any{"mapping": mapping, "job_id": job.ID}, http.StatusAccepted)
}

func (s *Server) handleExternalNoteMappings(w http.ResponseWriter, r *http.Request) {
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
	store := s.externalNotesStore()
	if store == nil {
		writeError(w, "external notes are not enabled", http.StatusServiceUnavailable)
		return
	}
	mappings, err := store.ListExternalNoteMappings(r.Context(), studentID)
	if err != nil {
		log.Printf("external notes: list mappings: %v", err)
		writeError(w, "could not load publication mappings", http.StatusInternalServerError)
		return
	}
	writeJSON(w, map[string]any{"mappings": mappings})
}

func (s *Server) handleExternalNoteMappingItem(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "private, no-store")
	w.Header().Set("Pragma", "no-cache")
	if r.Method != http.MethodDelete {
		writeError(w, "method not allowed", http.StatusMethodNotAllowed)
		return
	}
	studentID, _ := r.Context().Value(authStudentKey{}).(string)
	if studentID == "" {
		writeError(w, "authentication required", http.StatusUnauthorized)
		return
	}
	store := s.externalNotesStore()
	if store == nil {
		writeError(w, "external notes are not enabled", http.StatusServiceUnavailable)
		return
	}
	rest := strings.Trim(strings.TrimPrefix(r.URL.Path, "/api/external-notes/mappings/"), "/")
	if rest == "" || strings.Contains(rest, "/") {
		writeError(w, "not found", http.StatusNotFound)
		return
	}
	deleted, err := store.DeleteExternalNoteMapping(r.Context(), studentID, rest)
	if err != nil {
		log.Printf("external notes: delete mapping: %v", err)
		writeError(w, "could not remove publication mapping", http.StatusInternalServerError)
		return
	}
	if !deleted {
		writeError(w, "publication mapping not found", http.StatusNotFound)
		return
	}
	writeJSON(w, map[string]any{"deleted": true})
}

func (s *Server) handleNotionPublishJob(ctx context.Context, job jobs.Job) error {
	store := s.externalNotesStore()
	if store == nil {
		return errors.New("external notes are not enabled")
	}
	var payload struct {
		MappingID string `json:"mapping_id"`
		RunToken  string `json:"run_token"`
	}
	if err := json.Unmarshal(job.Payload, &payload); err != nil {
		return fmt.Errorf("notion publish: payload: %w", err)
	}
	now := time.Now().UTC()
	mapping, claimed, err := store.ClaimExternalNotePublish(ctx, job.StudentID, payload.MappingID, payload.RunToken, now)
	if err != nil {
		return err
	}
	if !claimed {
		return nil
	}
	content, err := s.notionPublishContent(mapping.StudentID, mapping.ResourceKind, mapping.ResourceID, now)
	if err != nil {
		return s.failNotionPublish(ctx, store, mapping, err)
	}
	if s.integrations == nil || !s.integrationsEnabled {
		return s.failNotionPublish(ctx, store, mapping, errors.New("Notion integration is not enabled"))
	}
	binding := credentials.Binding{StudentID: mapping.StudentID, Provider: mapping.Provider, ExternalAccountID: mapping.ExternalAccountID}
	result, err := s.integrations.PublishNote(ctx, binding, integrations.PublishNoteRequest{
		ParentPageID: mapping.DestinationID,
		PageID:       mapping.RemotePageID,
		Marker:       notionPublishMarker(mapping.ResourceKind, mapping.ResourceID),
		Title:        content.Title,
		Blocks:       content.Blocks,
	})
	if err != nil {
		return s.failNotionPublish(ctx, store, mapping, err)
	}
	remotePageID := strings.TrimSpace(result.PageID)
	if remotePageID == "" {
		return s.failNotionPublish(ctx, store, mapping, errors.New("Notion did not return a page id"))
	}
	remoteURL := strings.TrimSpace(result.URL)
	if remoteURL == "" {
		remoteURL = mapping.RemoteURL
	}
	if _, err := store.MarkExternalNotePublished(ctx, mapping.StudentID, mapping.ID, mapping.RunToken, remotePageID, remoteURL, content.checksum(), time.Now().UTC()); err != nil {
		return err
	}
	return nil
}

func (s *Server) failNotionPublish(ctx context.Context, store storage.ExternalNoteStore, mapping *externalnotes.Mapping, cause error) error {
	message := "publication failed"
	switch {
	case errors.Is(cause, integrations.ErrNoteMarkerMissing):
		message = "the Notion page no longer has its Mathua marker; unlink it and publish again"
	case errors.Is(cause, integrations.ErrNoteMarkerAmbiguous):
		message = "more than one Notion page has this Mathua marker; remove the duplicate and retry"
	case errors.Is(cause, integrations.ErrNoteNotFound):
		message = "the Notion page or destination could not be found"
	case errors.Is(cause, integrations.ErrNoteForbidden), errors.Is(cause, integrations.ErrReconnectRequired):
		message = "Notion access was refused or expired; reconnect the account"
	case errors.Is(cause, integrations.ErrNoteRateLimited):
		message = "Notion rate limited the request; the task will retry"
	case errors.Is(cause, integrations.ErrNoteTooLarge):
		message = "the report is too large for Notion"
	case errors.Is(cause, errNotionCourseMissing):
		message = "the course no longer exists"
	}
	_, updateErr := store.MarkExternalNoteFailed(ctx, mapping.StudentID, mapping.ID, mapping.RunToken, message, time.Now().UTC())
	if updateErr != nil {
		log.Printf("external notes: mark publish failed %s: %v", mapping.ID, updateErr)
	}
	log.Printf("external notes: notion publish %s: %v", mapping.ID, cause)
	return cause
}

func (s *Server) notionPublishContent(studentID, kind, resourceID string, now time.Time) (notionPublishContent, error) {
	switch kind {
	case externalnotes.KindStudyReport:
		report, err := s.buildStudyReport(studentID, now)
		if err != nil {
			return notionPublishContent{}, err
		}
		return buildStudyReportPublishContent(report, now), nil
	case externalnotes.KindCourse:
		catalog, err := s.eng.CourseCatalog(studentID)
		if err != nil {
			return notionPublishContent{}, err
		}
		for _, course := range catalog {
			if course.Course != nil && course.ID == resourceID {
				return buildCoursePublishContent(course, now), nil
			}
		}
		return notionPublishContent{}, errNotionCourseMissing
	default:
		return notionPublishContent{}, errors.New("unsupported publication resource")
	}
}

func buildStudyReportPublishContent(report *exports.StudyReport, now time.Time) notionPublishContent {
	blocks := []integrations.NoteBlock{
		{Kind: integrations.NoteBlockParagraph, Text: "Generated from Mathua on " + now.UTC().Format("2006-01-02") + ". This is an aggregate study snapshot; it does not include individual answers."},
		{Kind: integrations.NoteBlockHeading2, Text: "Learner"},
	}
	identity := strings.TrimSpace(report.Learner.Name)
	if username := strings.TrimSpace(report.Learner.Username); username != "" {
		if identity == "" {
			identity = "@" + username
		} else {
			identity += " (@" + username + ")"
		}
	}
	if identity != "" {
		blocks = append(blocks, integrations.NoteBlock{Kind: integrations.NoteBlockBulletedListItem, Text: "Learner: " + identity})
	}
	diagnostic := "not completed"
	if report.Learner.DiagnosticDone {
		diagnostic = "completed"
	}
	blocks = append(blocks,
		integrations.NoteBlock{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Total XP: %d", report.Learner.XPTotal)},
		integrations.NoteBlock{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Daily XP goal: %d", report.Learner.DailyXPGoal)},
		integrations.NoteBlock{Kind: integrations.NoteBlockBulletedListItem, Text: "Diagnostic: " + diagnostic},
	)
	blocks = append(blocks, integrations.NoteBlock{Kind: integrations.NoteBlockHeading2, Text: "Courses"})
	courses := append([]exports.TranscriptRow(nil), report.Courses...)
	sort.Slice(courses, func(i, j int) bool { return courses[i].Course < courses[j].Course })
	if len(courses) == 0 {
		blocks = append(blocks, integrations.NoteBlock{Kind: integrations.NoteBlockParagraph, Text: "No courses are available in this snapshot."})
	} else {
		for _, course := range courses {
			pct := percentage(course.Mastered, course.Total)
			blocks = append(blocks, integrations.NoteBlock{
				Kind: integrations.NoteBlockBulletedListItem,
				Text: fmt.Sprintf("%s: %s, %d of %d concepts mastered (%.0f%%)", course.Course, displayStatus(course.Status), course.Mastered, course.Total, pct),
			})
		}
	}
	blocks = append(blocks,
		integrations.NoteBlock{Kind: integrations.NoteBlockHeading2, Text: "Mastery summary"},
		integrations.NoteBlock{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Concepts with progress: %d", len(report.Progress))},
		integrations.NoteBlock{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Mastered concepts: %d", report.MasteredCount)},
	)
	return notionPublishContent{Title: "Mathua study report — " + now.UTC().Format("2006-01-02"), Blocks: blocks}
}

func buildCoursePublishContent(course engine.CourseStatus, now time.Time) notionPublishContent {
	name := strings.TrimSpace(course.Name)
	if name == "" {
		name = course.ID
	}
	status := "not started"
	total, mastered, daysRemaining := 0, 0, 0
	if course.Progress != nil {
		total = course.Progress.Total
		mastered = course.Progress.Mastered
		daysRemaining = course.Progress.DaysRemaining
		switch {
		case total > 0 && mastered >= total:
			status = "complete"
		case mastered > 0:
			status = "in progress"
		}
	}
	blocks := []integrations.NoteBlock{
		{Kind: integrations.NoteBlockParagraph, Text: "Generated from Mathua on " + now.UTC().Format("2006-01-02") + ". This is an aggregate course progress snapshot; it does not include lesson text or individual answers."},
		{Kind: integrations.NoteBlockHeading2, Text: "Course progress"},
		{Kind: integrations.NoteBlockBulletedListItem, Text: "Course: " + name},
		{Kind: integrations.NoteBlockBulletedListItem, Text: "Status: " + status},
		{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Mastered: %d of %d concepts", mastered, total)},
		{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Progress: %.0f%%", percentage(mastered, total))},
		{Kind: integrations.NoteBlockBulletedListItem, Text: fmt.Sprintf("Estimated days remaining: %d", daysRemaining)},
	}
	return notionPublishContent{Title: "Mathua course progress — " + name, Blocks: blocks}
}

func percentage(mastered, total int) float64 {
	if total <= 0 {
		return 0
	}
	return 100 * float64(mastered) / float64(total)
}
