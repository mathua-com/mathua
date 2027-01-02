package storage

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/chuma-beep/mathua/internal/externalnotes"
)

func TestExternalNoteMappingsLifecycle(t *testing.T) {
	store, err := NewSQLiteStore(":memory:")
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = store.Close() })
	student, err := store.CreateStudent("Ada")
	if err != nil {
		t.Fatal(err)
	}
	notes := store.ExternalNotes()
	ctx := context.Background()
	now := time.Date(2027, 1, 2, 3, 4, 5, 0, time.UTC)
	candidate := externalnotes.Mapping{
		StudentID:         student.ID,
		Provider:          "notion",
		ExternalAccountID: "notion-account",
		DestinationID:     "destination-1",
		ResourceKind:      externalnotes.KindStudyReport,
		ResourceID:        externalnotes.StudyReportResourceID,
		RunToken:          "run-1",
	}
	first, err := notes.BeginExternalNotePublish(ctx, candidate, now)
	if err != nil {
		t.Fatalf("BeginExternalNotePublish: %v", err)
	}
	if first.ID == "" || first.Status != externalnotes.MappingStatusPending || first.RemotePageID != "" {
		t.Fatalf("first mapping = %+v", first)
	}
	if _, err := notes.BeginExternalNotePublish(ctx, externalnotes.Mapping{
		StudentID:         student.ID,
		Provider:          "notion",
		ExternalAccountID: "notion-account",
		DestinationID:     "destination-1",
		ResourceKind:      externalnotes.KindStudyReport,
		ResourceID:        externalnotes.StudyReportResourceID,
		RunToken:          "run-2",
	}, now.Add(time.Minute)); !errors.Is(err, externalnotes.ErrMappingConflict) {
		t.Fatalf("active mapping begin error = %v, want conflict", err)
	}

	if _, claimed, err := notes.ClaimExternalNotePublish(ctx, student.ID, first.ID, "wrong-token", now); err != nil || claimed {
		t.Fatalf("wrong-token claim = %v, %v", claimed, err)
	}
	claimed, ok, err := notes.ClaimExternalNotePublish(ctx, student.ID, first.ID, "run-1", now)
	if err != nil || !ok || claimed.Status != externalnotes.MappingStatusRunning {
		t.Fatalf("claim = %+v, %v, %v", claimed, ok, err)
	}
	if ok, err := notes.MarkExternalNotePublished(ctx, student.ID, first.ID, "wrong-token", "page-1", "https://notion.example/page-1", "sum-1", now); err != nil || ok {
		t.Fatalf("wrong-token mark published = %v, %v", ok, err)
	}
	if ok, err := notes.MarkExternalNotePublished(ctx, student.ID, first.ID, "run-1", "page-1", "https://notion.example/page-1", "sum-1", now); err != nil || !ok {
		t.Fatalf("mark published = %v, %v", ok, err)
	}
	published, err := notes.GetExternalNoteMapping(ctx, student.ID, first.ID)
	if err != nil {
		t.Fatal(err)
	}
	if published == nil || published.Status != externalnotes.MappingStatusPublished || published.RemotePageID != "page-1" || published.Checksum != "sum-1" {
		t.Fatalf("published mapping = %+v", published)
	}

	again, err := notes.BeginExternalNotePublish(ctx, externalnotes.Mapping{
		StudentID:         student.ID,
		Provider:          "notion",
		ExternalAccountID: "notion-account",
		DestinationID:     "destination-1",
		ResourceKind:      externalnotes.KindStudyReport,
		ResourceID:        externalnotes.StudyReportResourceID,
		RunToken:          "run-3",
	}, now.Add(2*time.Minute))
	if err != nil {
		t.Fatalf("republish begin: %v", err)
	}
	if again.ID != first.ID || again.Status != externalnotes.MappingStatusPending || again.RemotePageID != "page-1" {
		t.Fatalf("republish mapping = %+v", again)
	}
	if _, ok, err := notes.ClaimExternalNotePublish(ctx, student.ID, again.ID, "run-3", now.Add(2*time.Minute)); err != nil || !ok {
		t.Fatalf("republish claim = %v, %v", ok, err)
	}
	if ok, err := notes.MarkExternalNoteFailed(ctx, student.ID, again.ID, "run-3", "temp failure", now.Add(2*time.Minute)); err != nil || !ok {
		t.Fatalf("mark failed = %v, %v", ok, err)
	}
	if _, ok, err := notes.ClaimExternalNotePublish(ctx, student.ID, again.ID, "run-3", now.Add(3*time.Minute)); err != nil || !ok {
		t.Fatalf("retry claim = %v, %v", ok, err)
	}
	if ok, err := notes.MarkExternalNotePublished(ctx, student.ID, again.ID, "run-3", "page-1", "https://notion.example/page-1", "sum-2", now.Add(3*time.Minute)); err != nil || !ok {
		t.Fatalf("retry publish = %v, %v", ok, err)
	}

	list, err := notes.ListExternalNoteMappings(ctx, student.ID)
	if err != nil || len(list) != 1 || list[0].ID != first.ID {
		t.Fatalf("list = %+v, %v", list, err)
	}
	if deleted, err := notes.DeleteExternalNoteMapping(ctx, student.ID, first.ID); err != nil || !deleted {
		t.Fatalf("delete = %v, %v", deleted, err)
	}
	if gone, err := notes.GetExternalNoteMapping(ctx, student.ID, first.ID); err != nil || gone != nil {
		t.Fatalf("deleted lookup = %+v, %v", gone, err)
	}

	if _, err := notes.BeginExternalNotePublish(ctx, candidate, now.Add(4*time.Minute)); err != nil {
		t.Fatalf("begin before account delete: %v", err)
	}
	if err := store.DeleteAccount(student.ID); err != nil {
		t.Fatalf("DeleteAccount: %v", err)
	}
	empty, err := notes.ListExternalNoteMappings(ctx, student.ID)
	if err != nil {
		t.Fatal(err)
	}
	if len(empty) != 0 {
		t.Fatalf("mappings after account delete = %+v", empty)
	}
}
