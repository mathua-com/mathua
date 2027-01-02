package server

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/chuma-beep/mathua/internal/externalnotes"
	"github.com/chuma-beep/mathua/internal/jobs"
	"github.com/chuma-beep/mathua/internal/storage"
)

func TestExternalNotePublishRunsJobAndUnlink(t *testing.T) {
	remotePageID := "33333333-3333-3333-3333-333333333333"
	destinationID := "22222222-2222-2222-2222-222222222222"
	fake := &fakeNotionNotesAPI{
		publishPageID: remotePageID,
		publishURL:    "https://www.notion.so/mathua-study-report",
	}
	mux, repo, token, studentID, server := newNotionRouteTestServer(t, fake)
	body := `{"resource_kind":"study_report","resource_id":"latest","destination_id":"` + destinationID + `"}`

	rec := postNotionJSON(t, mux, "/api/external-notes/publish", token, "", body)
	if rec.Code != http.StatusAccepted {
		t.Fatalf("publish status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var published struct {
		Mapping externalnotes.Mapping `json:"mapping"`
		JobID   string                `json:"job_id"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &published); err != nil {
		t.Fatalf("decode publish: %v", err)
	}
	if published.Mapping.ID == "" || published.Mapping.Status != externalnotes.MappingStatusPending {
		t.Fatalf("mapping = %+v", published.Mapping)
	}
	if published.JobID == "" {
		t.Fatal("publish response has no job id")
	}

	conflict := postNotionJSON(t, mux, "/api/external-notes/publish", token, "", body)
	if conflict.Code != http.StatusConflict {
		t.Fatalf("conflicting publish status = %d, body = %s", conflict.Code, conflict.Body.String())
	}

	sqlite, ok := repo.(*storage.SQLiteStore)
	if !ok {
		t.Fatalf("store type = %T", repo)
	}
	queued, err := sqlite.Jobs().List(context.Background(), studentID, 20)
	if err != nil {
		t.Fatal(err)
	}
	var job *jobs.Job
	for i := range queued {
		if queued[i].ID == published.JobID {
			job = queued[i]
			break
		}
	}
	if job == nil || job.Kind != notionPublishJobKind {
		t.Fatalf("queued job = %+v", queued)
	}
	handler, ok := server.JobHandlers()[notionPublishJobKind]
	if !ok {
		t.Fatal("notion publish job handler is not registered")
	}
	if err := handler(context.Background(), *job); err != nil {
		t.Fatalf("publish job: %v", err)
	}

	mapping, err := server.externalNotesStore().GetExternalNoteMapping(context.Background(), studentID, published.Mapping.ID)
	if err != nil {
		t.Fatal(err)
	}
	if mapping == nil || mapping.Status != externalnotes.MappingStatusPublished || mapping.RemotePageID != remotePageID {
		t.Fatalf("mapping after job = %+v", mapping)
	}
	if mapping.RemoteURL != fake.publishURL || mapping.Checksum == "" {
		t.Fatalf("mapping remote details = %+v", mapping)
	}
	if len(fake.publishRequests) != 1 {
		t.Fatalf("publish requests = %d", len(fake.publishRequests))
	}
	request := fake.publishRequests[0]
	if request.ParentPageID != destinationID || request.PageID != "" {
		t.Fatalf("publish request = %+v", request)
	}
	if request.Marker != "mathua_id: study_report:latest" {
		t.Fatalf("marker = %q", request.Marker)
	}
	if !strings.HasPrefix(request.Title, "Mathua study report") {
		t.Fatalf("title = %q", request.Title)
	}
	hasCourses := false
	for _, block := range request.Blocks {
		if block.Text == "Courses" {
			hasCourses = true
		}
	}
	if !hasCourses {
		t.Fatalf("published blocks do not include the course summary: %+v", request.Blocks)
	}

	req := httptest.NewRequest(http.MethodGet, "/api/external-notes/mappings", nil)
	req.Header.Set("Authorization", "Bearer "+token)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusOK {
		t.Fatalf("list mappings status = %d, body = %s", rec.Code, rec.Body.String())
	}
	var listed struct {
		Mappings []externalnotes.Mapping `json:"mappings"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &listed); err != nil {
		t.Fatalf("decode mappings: %v", err)
	}
	if len(listed.Mappings) != 1 || listed.Mappings[0].ID != published.Mapping.ID {
		t.Fatalf("listed mappings = %+v", listed.Mappings)
	}

	deleteReq := httptest.NewRequest(http.MethodDelete, "/api/external-notes/mappings/"+published.Mapping.ID, nil)
	deleteReq.Header.Set("Authorization", "Bearer "+token)
	rec = httptest.NewRecorder()
	mux.ServeHTTP(rec, deleteReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("unlink status = %d, body = %s", rec.Code, rec.Body.String())
	}
	mapping, err = server.externalNotesStore().GetExternalNoteMapping(context.Background(), studentID, published.Mapping.ID)
	if err != nil {
		t.Fatal(err)
	}
	if mapping != nil {
		t.Fatalf("mapping remained after unlink: %+v", mapping)
	}
}
