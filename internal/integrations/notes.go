package integrations

import (
	"context"
	"errors"
)

var (
	// ErrNoteInvalid means a note request cannot be understood or a provider
	// rejected the request as malformed.
	ErrNoteInvalid = errors.New("integrations: note request is invalid")
	// ErrNoteRequest means a note provider could not complete a request.
	ErrNoteRequest = errors.New("integrations: note request failed")
	// ErrNoteNotFound means the provider could not find the requested note.
	ErrNoteNotFound = errors.New("integrations: note was not found")
	// ErrNoteForbidden means the provider refused access to the requested note.
	ErrNoteForbidden = errors.New("integrations: note access was denied")
	// ErrNoteRateLimited means the provider's rate limit was reached.
	ErrNoteRateLimited = errors.New("integrations: note rate limit reached")
	// ErrNoteTooLarge means a note or provider response exceeded a limit.
	ErrNoteTooLarge = errors.New("integrations: note is too large")
)

// NotePage is one page a connected note provider exposes for selection.
type NotePage struct {
	ID             string `json:"id"`
	Title          string `json:"title"`
	URL            string `json:"url,omitempty"`
	LastEditedTime string `json:"last_edited_time,omitempty"`
}

// NotePageList is one page of provider search results.
type NotePageList struct {
	Pages      []NotePage `json:"pages"`
	NextCursor string     `json:"next_cursor,omitempty"`
	HasMore    bool       `json:"has_more"`
}

// NoteDocument is one selected page rendered as Markdown.
type NoteDocument struct {
	PageID         string   `json:"page_id"`
	Title          string   `json:"title"`
	URL            string   `json:"url,omitempty"`
	Markdown       string   `json:"markdown"`
	Warnings       []string `json:"warnings,omitempty"`
	LastEditedTime string   `json:"last_edited_time,omitempty"`
}

// NotesAPI is the provider-owned note browsing and rendering surface.
type NotesAPI interface {
	SearchPages(ctx context.Context, accessToken, query, cursor string) (NotePageList, error)
	ExportPage(ctx context.Context, accessToken, pageID string) (NoteDocument, error)
	PublishNote(ctx context.Context, accessToken string, request PublishNoteRequest) (PublishNoteResult, error)
}
