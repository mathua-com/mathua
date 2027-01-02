package integrations

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strings"
)

const (
	notionPublishBatchSize = 100
	notionPublishMaxBlocks = 1000
)

var (
	// ErrNoteMarkerMissing means the mapped Notion page no longer carries the
	// marker Mathua writes when it creates a page.
	ErrNoteMarkerMissing = errors.New("integrations: notion page marker is missing")
	// ErrNoteMarkerAmbiguous means more than one page under the destination has
	// the same Mathua marker, so Mathua cannot choose one safely.
	ErrNoteMarkerAmbiguous = errors.New("integrations: notion page marker is ambiguous")
)

// NoteBlockKind identifies one block in a generated publication.
type NoteBlockKind string

const (
	NoteBlockParagraph        NoteBlockKind = "paragraph"
	NoteBlockHeading1         NoteBlockKind = "heading_1"
	NoteBlockHeading2         NoteBlockKind = "heading_2"
	NoteBlockHeading3         NoteBlockKind = "heading_3"
	NoteBlockBulletedListItem NoteBlockKind = "bulleted_list_item"
	NoteBlockNumberedListItem NoteBlockKind = "numbered_list_item"
	NoteBlockCode             NoteBlockKind = "code"
)

// NoteBlock is one generated paragraph, heading, list item or code block.
type NoteBlock struct {
	Kind     NoteBlockKind `json:"kind"`
	Text     string        `json:"text"`
	Language string        `json:"language,omitempty"`
}

// PublishNoteRequest creates or replaces a generated page under one destination.
type PublishNoteRequest struct {
	ParentPageID string
	PageID       string
	Marker       string
	Title        string
	Blocks       []NoteBlock
}

// PublishNoteResult names the remote page written by Mathua.
type PublishNoteResult struct {
	PageID string
	URL    string
}

type notionPublishChildren struct {
	Results    []json.RawMessage `json:"results"`
	HasMore    bool              `json:"has_more"`
	NextCursor string            `json:"next_cursor"`
}

func (a notionNotesAPI) PublishNote(ctx context.Context, accessToken string, request PublishNoteRequest) (PublishNoteResult, error) {
	return a.provider.publishNote(ctx, accessToken, request)
}

func (n *NotionProvider) publishNote(ctx context.Context, accessToken string, request PublishNoteRequest) (PublishNoteResult, error) {
	request.Title = strings.TrimSpace(request.Title)
	request.Marker = strings.TrimSpace(request.Marker)
	if request.Marker == "" || request.Title == "" {
		return PublishNoteResult{}, fmt.Errorf("%w: title and marker are required", ErrNoteInvalid)
	}
	if len(request.Blocks) > notionPublishMaxBlocks {
		return PublishNoteResult{}, fmt.Errorf("%w: too many blocks", ErrNoteTooLarge)
	}
	if strings.TrimSpace(request.PageID) == "" {
		if !notionIDPattern.MatchString(strings.TrimSpace(request.ParentPageID)) {
			return PublishNoteResult{}, fmt.Errorf("%w: parent page id is invalid", ErrNoteInvalid)
		}
	} else if !notionIDPattern.MatchString(strings.TrimSpace(request.PageID)) {
		return PublishNoteResult{}, fmt.Errorf("%w: page id is invalid", ErrNoteInvalid)
	}

	blocks := make([]any, 0, len(request.Blocks))
	for _, block := range request.Blocks {
		if strings.TrimSpace(block.Text) == "" {
			continue
		}
		blocks = append(blocks, notionPublishBlock(block))
	}

	if strings.TrimSpace(request.PageID) == "" {
		existing, err := n.findChildPageByMarker(ctx, accessToken, request.ParentPageID, request.Marker)
		if err != nil {
			return PublishNoteResult{}, err
		}
		if existing == "" {
			marker := notionPublishBlock(NoteBlock{Kind: NoteBlockParagraph, Text: request.Marker})
			page, err := n.createNotionPage(ctx, accessToken, request.ParentPageID, request.Title, append([]any{marker}, blocks...))
			if err != nil {
				return PublishNoteResult{}, err
			}
			return PublishNoteResult{PageID: page.ID, URL: notionSafeURL(page.URL)}, nil
		}
		request.PageID = existing
	}

	markerBlockID, err := n.markerBlockInPage(ctx, accessToken, request.PageID, request.Marker)
	if err != nil {
		return PublishNoteResult{}, err
	}
	if err := n.replaceNotionPageBody(ctx, accessToken, request.PageID, markerBlockID, blocks); err != nil {
		return PublishNoteResult{}, err
	}
	if err := n.updateNotionPageTitle(ctx, accessToken, request.PageID, request.Title); err != nil {
		return PublishNoteResult{}, err
	}
	page, err := n.getNotionPage(ctx, accessToken, request.PageID)
	if err != nil {
		return PublishNoteResult{}, err
	}
	return PublishNoteResult{PageID: page.ID, URL: notionSafeURL(page.URL)}, nil
}

func (n *NotionProvider) createNotionPage(ctx context.Context, accessToken, parentID, title string, blocks []any) (notionPageObject, error) {
	first := blocks
	var rest []any
	if len(first) > notionPublishBatchSize {
		first = blocks[:notionPublishBatchSize]
		rest = blocks[notionPublishBatchSize:]
	}
	body := map[string]any{
		"parent":     map[string]any{"page_id": parentID},
		"properties": map[string]any{"title": map[string]any{"title": notionTextObjects(title)}},
		"children":   first,
	}
	var page notionPageObject
	if err := n.client.do(ctx, accessToken, http.MethodPost, "/v1/pages", body, &page); err != nil {
		return notionPageObject{}, err
	}
	if strings.TrimSpace(page.ID) == "" {
		return notionPageObject{}, fmt.Errorf("%w: created page id is missing", ErrNoteRequest)
	}
	if len(rest) > 0 {
		if err := n.appendNotionBlocks(ctx, accessToken, page.ID, rest); err != nil {
			return notionPageObject{}, err
		}
	}
	return page, nil
}

func (n *NotionProvider) getNotionPage(ctx context.Context, accessToken, pageID string) (notionPageObject, error) {
	var page notionPageObject
	if err := n.client.do(ctx, accessToken, http.MethodGet, "/v1/pages/"+url.PathEscape(pageID), nil, &page); err != nil {
		return notionPageObject{}, err
	}
	if strings.TrimSpace(page.ID) == "" {
		page.ID = pageID
	}
	return page, nil
}

func (n *NotionProvider) listBlockChildren(ctx context.Context, accessToken, blockID string) ([]json.RawMessage, error) {
	out := make([]json.RawMessage, 0)
	cursor := ""
	basePath := "/v1/blocks/" + url.PathEscape(blockID) + "/children?page_size=100"
	for {
		path := basePath
		if cursor != "" {
			path = fmt.Sprintf("%s&start_cursor=%s", basePath, url.QueryEscape(cursor))
		}
		var page notionPublishChildren
		if err := n.client.do(ctx, accessToken, http.MethodGet, path, nil, &page); err != nil {
			return nil, err
		}
		out = append(out, page.Results...)
		if !page.HasMore || strings.TrimSpace(page.NextCursor) == "" {
			break
		}
		cursor = page.NextCursor
	}
	return out, nil
}

func (n *NotionProvider) findChildPageByMarker(ctx context.Context, accessToken, parentID, marker string) (string, error) {
	children, err := n.listBlockChildren(ctx, accessToken, parentID)
	if err != nil {
		return "", err
	}
	found := ""
	for _, raw := range children {
		var envelope notionBlockEnvelope
		if err := json.Unmarshal(raw, &envelope); err != nil {
			return "", fmt.Errorf("%w: block shape", ErrNoteRequest)
		}
		if envelope.Type != "child_page" || strings.TrimSpace(envelope.ID) == "" {
			continue
		}
		if _, err := n.markerBlockInPage(ctx, accessToken, envelope.ID, marker); err != nil {
			if errors.Is(err, ErrNoteMarkerMissing) || errors.Is(err, ErrNoteNotFound) || errors.Is(err, ErrNoteForbidden) {
				continue
			}
			return "", err
		}
		if found != "" {
			return "", fmt.Errorf("%w: more than one Notion page has this marker", ErrNoteMarkerAmbiguous)
		}
		found = envelope.ID
	}
	return found, nil
}

func (n *NotionProvider) markerBlockInPage(ctx context.Context, accessToken, pageID, marker string) (string, error) {
	children, err := n.listBlockChildren(ctx, accessToken, pageID)
	if err != nil {
		return "", err
	}
	found := ""
	for _, raw := range children {
		var envelope notionBlockEnvelope
		if err := json.Unmarshal(raw, &envelope); err != nil {
			return "", fmt.Errorf("%w: block shape", ErrNoteRequest)
		}
		if notionBlockPlainText(raw, envelope.Type) != marker {
			continue
		}
		if found != "" {
			return "", fmt.Errorf("%w: the page has more than one Mathua marker", ErrNoteMarkerAmbiguous)
		}
		if strings.TrimSpace(envelope.ID) == "" {
			return "", fmt.Errorf("%w: marker block id is missing", ErrNoteRequest)
		}
		found = envelope.ID
	}
	if found == "" {
		return "", ErrNoteMarkerMissing
	}
	return found, nil
}

func notionBlockPlainText(raw json.RawMessage, blockType string) string {
	var all map[string]json.RawMessage
	if err := json.Unmarshal(raw, &all); err != nil {
		return ""
	}
	payload, ok := all[blockType]
	if !ok {
		return ""
	}
	var body struct {
		RichText []notionRichText `json:"rich_text"`
	}
	if err := json.Unmarshal(payload, &body); err != nil {
		return ""
	}
	var b strings.Builder
	for _, part := range body.RichText {
		b.WriteString(part.PlainText)
	}
	return b.String()
}

func (n *NotionProvider) replaceNotionPageBody(ctx context.Context, accessToken, pageID, markerBlockID string, blocks []any) error {
	children, err := n.listBlockChildren(ctx, accessToken, pageID)
	if err != nil {
		return err
	}
	for _, raw := range children {
		var envelope notionBlockEnvelope
		if err := json.Unmarshal(raw, &envelope); err != nil {
			return fmt.Errorf("%w: block shape", ErrNoteRequest)
		}
		if strings.TrimSpace(envelope.ID) == "" || envelope.ID == markerBlockID {
			continue
		}
		if err := n.client.do(ctx, accessToken, http.MethodDelete, "/v1/blocks/"+url.PathEscape(envelope.ID), nil, nil); err != nil {
			if errors.Is(err, ErrNoteNotFound) {
				continue
			}
			return err
		}
	}
	return n.appendNotionBlocks(ctx, accessToken, pageID, blocks)
}

func (n *NotionProvider) appendNotionBlocks(ctx context.Context, accessToken, pageID string, blocks []any) error {
	for len(blocks) > 0 {
		size := notionPublishBatchSize
		if len(blocks) < size {
			size = len(blocks)
		}
		body := map[string]any{"children": blocks[:size]}
		if err := n.client.do(ctx, accessToken, http.MethodPatch, "/v1/blocks/"+url.PathEscape(pageID)+"/children", body, nil); err != nil {
			return err
		}
		blocks = blocks[size:]
	}
	return nil
}

func (n *NotionProvider) updateNotionPageTitle(ctx context.Context, accessToken, pageID, title string) error {
	body := map[string]any{
		"properties": map[string]any{
			"title": map[string]any{"title": notionTextObjects(title)},
		},
	}
	return n.client.do(ctx, accessToken, http.MethodPatch, "/v1/pages/"+url.PathEscape(pageID), body, nil)
}

func notionPublishBlock(block NoteBlock) map[string]any {
	blockType := string(block.Kind)
	switch block.Kind {
	case NoteBlockParagraph, NoteBlockHeading1, NoteBlockHeading2, NoteBlockHeading3,
		NoteBlockBulletedListItem, NoteBlockNumberedListItem, NoteBlockCode:
	default:
		blockType = string(NoteBlockParagraph)
	}
	payload := map[string]any{"rich_text": notionTextObjects(block.Text)}
	if block.Kind == NoteBlockCode {
		language := strings.TrimSpace(block.Language)
		if language == "" {
			language = "plain text"
		}
		payload["language"] = language
	}
	return map[string]any{"object": "block", "type": blockType, blockType: payload}
}

func notionTextObjects(text string) []any {
	runes := []rune(text)
	if len(runes) == 0 {
		return []any{map[string]any{"type": "text", "text": map[string]any{"content": ""}}}
	}
	const chunk = 2000
	out := make([]any, 0, (len(runes)+chunk-1)/chunk)
	for len(runes) > 0 {
		size := chunk
		if len(runes) < size {
			size = len(runes)
		}
		out = append(out, map[string]any{
			"type": "text",
			"text": map[string]any{"content": string(runes[:size])},
		})
		runes = runes[size:]
	}
	return out
}
