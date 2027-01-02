package integrations

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"regexp"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/integrations/oauth"
)

const (
	notionAPIBaseURL      = "https://api.notion.com"
	notionOAuthAuthorize  = "https://api.notion.com/v1/oauth/authorize"
	notionOAuthToken      = "https://api.notion.com/v1/oauth/token"
	notionAPIVersion      = "2022-06-28"
	notionAPITimeout      = 20 * time.Second
	notionMaxResponseSize = 8 << 20
	notionMaxRetry        = 2
	notionRetryFallback   = 500 * time.Millisecond
	notionRetryMaxWait    = 30 * time.Second
	notionSearchPageSize  = 25
	notionMaxBlockDepth   = 16
	notionMaxBlocks       = 2000
)

var notionIDPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{4}-?[0-9a-fA-F]{12}$`)

// NotionConfig holds the Notion OAuth application registration.
type NotionConfig struct {
	ClientID     string
	ClientSecret string
	RedirectURL  string
	HTTPClient   *http.Client
}

// NotionProvider connects learner-owned Notion workspaces through OAuth.
type NotionProvider struct {
	client      *notionClient
	oauthConfig oauth.Config
}

// NewNotionProvider validates config and returns a provider that talks to the
// fixed public Notion API.
func NewNotionProvider(cfg NotionConfig) (*NotionProvider, error) {
	return newNotionProvider(cfg, notionAPIBaseURL)
}

func newNotionProvider(cfg NotionConfig, baseURL string) (*NotionProvider, error) {
	cfg.ClientID = strings.TrimSpace(cfg.ClientID)
	cfg.ClientSecret = strings.TrimSpace(cfg.ClientSecret)
	cfg.RedirectURL = strings.TrimSpace(cfg.RedirectURL)
	if cfg.ClientID == "" || cfg.ClientSecret == "" || cfg.RedirectURL == "" {
		return nil, errors.New("notion: client id, client secret and redirect URL are required")
	}
	redirect, err := url.Parse(cfg.RedirectURL)
	if err != nil || redirect.Host == "" || (redirect.Scheme != "http" && redirect.Scheme != "https") {
		return nil, errors.New("notion: redirect URL is invalid")
	}
	base, err := url.Parse(strings.TrimSpace(baseURL))
	if err != nil || base.Host == "" || (base.Scheme != "http" && base.Scheme != "https") || base.User != nil || base.RawQuery != "" || base.Fragment != "" {
		return nil, errors.New("notion: API base URL is invalid")
	}
	client := cfg.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: notionAPITimeout}
	} else if client.Timeout == 0 {
		copy := *client
		copy.Timeout = notionAPITimeout
		client = &copy
	}
	return &NotionProvider{
		client: &notionClient{baseURL: strings.TrimRight(base.String(), "/"), http: client},
		oauthConfig: oauth.Config{
			Provider:        "notion",
			ClientID:        cfg.ClientID,
			ClientSecret:    cfg.ClientSecret,
			AuthURL:         notionOAuthAuthorize,
			TokenURL:        notionOAuthToken,
			RedirectURL:     cfg.RedirectURL,
			ClientAuth:      oauth.ClientAuthBasic,
			ExtraAuthParams: map[string]string{"owner": "user"},
			HTTPClient:      client,
		},
	}, nil
}

func (n *NotionProvider) Name() string  { return "notion" }
func (n *NotionProvider) Label() string { return "Notion" }

func (n *NotionProvider) OAuthConfig() oauth.Config {
	cfg := n.oauthConfig
	if cfg.ExtraAuthParams != nil {
		extra := make(map[string]string, len(cfg.ExtraAuthParams))
		for key, value := range cfg.ExtraAuthParams {
			extra[key] = value
		}
		cfg.ExtraAuthParams = extra
	}
	return cfg
}

func (n *NotionProvider) FetchAccount(ctx context.Context, token oauth.Token) (Account, error) {
	var user notionUser
	if err := n.client.do(ctx, token.AccessToken, http.MethodGet, "/v1/users/me", nil, &user); err != nil {
		return Account{}, err
	}
	id := strings.TrimSpace(user.ID)
	if id == "" {
		return Account{}, fmt.Errorf("%w: account identity is missing", ErrNoteRequest)
	}
	name := strings.TrimSpace(user.Bot.WorkspaceName)
	if name == "" {
		name = strings.TrimSpace(user.Name)
	}
	if name == "" {
		name = "Notion workspace"
	}
	return Account{ID: id, Name: name}, nil
}

func (n *NotionProvider) Notes() NotesAPI { return notionNotesAPI{provider: n} }

type notionNotesAPI struct{ provider *NotionProvider }

func (a notionNotesAPI) SearchPages(ctx context.Context, accessToken, query, cursor string) (NotePageList, error) {
	return a.provider.searchPages(ctx, accessToken, query, cursor)
}

func (a notionNotesAPI) ExportPage(ctx context.Context, accessToken, pageID string) (NoteDocument, error) {
	return a.provider.exportPage(ctx, accessToken, pageID)
}

func (n *NotionProvider) searchPages(ctx context.Context, accessToken, query, cursor string) (NotePageList, error) {
	body := map[string]any{
		"filter":    map[string]string{"property": "object", "value": "page"},
		"page_size": notionSearchPageSize,
	}
	if q := strings.TrimSpace(query); q != "" {
		body["query"] = q
	}
	if c := strings.TrimSpace(cursor); c != "" {
		body["start_cursor"] = c
	}
	var response struct {
		Results    []notionPageObject `json:"results"`
		NextCursor string             `json:"next_cursor"`
		HasMore    bool               `json:"has_more"`
	}
	if err := n.client.do(ctx, accessToken, http.MethodPost, "/v1/search", body, &response); err != nil {
		return NotePageList{}, err
	}
	pages := make([]NotePage, 0, len(response.Results))
	for _, page := range response.Results {
		if page.Object != "" && page.Object != "page" {
			continue
		}
		if !notionIDPattern.MatchString(page.ID) {
			continue
		}
		title := notionPageTitle(page.Properties)
		if title == "" {
			title = "Untitled"
		}
		pages = append(pages, NotePage{
			ID:             page.ID,
			Title:          title,
			URL:            notionSafeURL(page.URL),
			LastEditedTime: page.LastEditedTime,
		})
	}
	return NotePageList{Pages: pages, NextCursor: response.NextCursor, HasMore: response.HasMore}, nil
}

func (n *NotionProvider) exportPage(ctx context.Context, accessToken, pageID string) (NoteDocument, error) {
	id := strings.TrimSpace(pageID)
	if !notionIDPattern.MatchString(id) {
		return NoteDocument{}, fmt.Errorf("%w: invalid page id", ErrNoteInvalid)
	}
	var page notionPageObject
	if err := n.client.do(ctx, accessToken, http.MethodGet, "/v1/pages/"+url.PathEscape(id), nil, &page); err != nil {
		return NoteDocument{}, err
	}
	documentID := page.ID
	if !notionIDPattern.MatchString(documentID) {
		documentID = id
	}
	title := notionPageTitle(page.Properties)
	if title == "" {
		title = "Untitled"
	}
	converter := &notionConverter{
		client:   n.client,
		token:    accessToken,
		warnings: make(map[string]struct{}),
		seen:     make(map[string]struct{}),
	}
	body, err := converter.renderChildren(ctx, documentID, 0)
	if err != nil {
		return NoteDocument{}, err
	}
	parts := make([]string, 0, len(body)+1)
	parts = append(parts, "# "+escapeNotionText(title))
	parts = append(parts, body...)
	markdown := strings.Join(parts, "\n\n")
	if strings.TrimSpace(markdown) != "" {
		markdown += "\n"
	}
	return NoteDocument{
		PageID:         documentID,
		Title:          title,
		URL:            notionSafeURL(page.URL),
		Markdown:       markdown,
		Warnings:       converter.sortedWarnings(),
		LastEditedTime: page.LastEditedTime,
	}, nil
}

type notionClient struct {
	baseURL string
	http    *http.Client
}

func (c *notionClient) do(ctx context.Context, token, method, endpoint string, payload any, out any) error {
	if strings.TrimSpace(token) == "" {
		return fmt.Errorf("%w: access token is required", ErrNoteInvalid)
	}
	var body []byte
	if payload != nil {
		var err error
		body, err = json.Marshal(payload)
		if err != nil {
			return fmt.Errorf("%w: could not encode request", ErrNoteRequest)
		}
	}
	for attempt := 0; ; attempt++ {
		var reader io.Reader
		if payload != nil {
			reader = bytes.NewReader(body)
		}
		req, err := http.NewRequestWithContext(ctx, method, c.baseURL+endpoint, reader)
		if err != nil {
			return fmt.Errorf("%w: could not build request", ErrNoteRequest)
		}
		req.Header.Set("Authorization", "Bearer "+token)
		req.Header.Set("Notion-Version", notionAPIVersion)
		req.Header.Set("Accept", "application/json")
		if payload != nil {
			req.Header.Set("Content-Type", "application/json")
		}
		resp, err := c.http.Do(req)
		if err != nil {
			if ctx.Err() != nil {
				return ctx.Err()
			}
			return fmt.Errorf("%w: request failed", ErrNoteRequest)
		}
		data, readErr := io.ReadAll(io.LimitReader(resp.Body, notionMaxResponseSize+1))
		_ = resp.Body.Close()
		if readErr != nil {
			return fmt.Errorf("%w: could not read response", ErrNoteRequest)
		}
		if len(data) > notionMaxResponseSize {
			return ErrNoteTooLarge
		}
		if resp.StatusCode == http.StatusTooManyRequests && attempt < notionMaxRetry {
			wait := notionRetryAfter(resp.Header.Get("Retry-After"))
			if wait > 0 {
				timer := time.NewTimer(wait)
				select {
				case <-ctx.Done():
					timer.Stop()
					return ctx.Err()
				case <-timer.C:
				}
			}
			continue
		}
		if resp.StatusCode >= 400 {
			return notionHTTPError(resp.StatusCode)
		}
		if out != nil && len(data) > 0 {
			if err := json.Unmarshal(data, out); err != nil {
				return fmt.Errorf("%w: response is not valid JSON", ErrNoteRequest)
			}
		}
		return nil
	}
}

func notionHTTPError(status int) error {
	switch status {
	case http.StatusBadRequest:
		return fmt.Errorf("%w: status %d", ErrNoteInvalid, status)
	case http.StatusUnauthorized, http.StatusForbidden:
		return fmt.Errorf("%w: status %d", ErrNoteForbidden, status)
	case http.StatusNotFound:
		return fmt.Errorf("%w: status %d", ErrNoteNotFound, status)
	case http.StatusRequestEntityTooLarge:
		return fmt.Errorf("%w: status %d", ErrNoteTooLarge, status)
	case http.StatusTooManyRequests:
		return fmt.Errorf("%w: status %d", ErrNoteRateLimited, status)
	default:
		return fmt.Errorf("%w: status %d", ErrNoteRequest, status)
	}
}

func notionRetryAfter(value string) time.Duration {
	value = strings.TrimSpace(value)
	if value == "" {
		return notionRetryFallback
	}
	if seconds, err := strconv.Atoi(value); err == nil {
		if seconds <= 0 {
			return 0
		}
		wait := time.Duration(seconds) * time.Second
		if wait > notionRetryMaxWait {
			return notionRetryMaxWait
		}
		return wait
	}
	if when, err := http.ParseTime(value); err == nil {
		wait := time.Until(when)
		if wait <= 0 {
			return 0
		}
		if wait > notionRetryMaxWait {
			return notionRetryMaxWait
		}
		return wait
	}
	return notionRetryFallback
}

func notionSafeURL(raw string) string {
	raw = strings.TrimSpace(raw)
	if raw == "" {
		return ""
	}
	parsed, err := url.Parse(raw)
	if err != nil || parsed.Host == "" || (parsed.Scheme != "http" && parsed.Scheme != "https") {
		return ""
	}
	return parsed.String()
}

func notionMarkdownLink(label, target string) string {
	target = strings.NewReplacer("(", "%28", ")", "%29", " ", "%20").Replace(target)
	return "[" + label + "](" + target + ")"
}

type notionUser struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Bot  struct {
		WorkspaceName string `json:"workspace_name"`
	} `json:"bot"`
}

type notionPageObject struct {
	Object         string                    `json:"object"`
	ID             string                    `json:"id"`
	URL            string                    `json:"url"`
	LastEditedTime string                    `json:"last_edited_time"`
	Properties     map[string]notionProperty `json:"properties"`
}

type notionProperty struct {
	Type  string           `json:"type"`
	Title []notionRichText `json:"title"`
}

func notionPageTitle(properties map[string]notionProperty) string {
	for _, property := range properties {
		if property.Type != "title" {
			continue
		}
		var text strings.Builder
		for _, part := range property.Title {
			text.WriteString(part.PlainText)
		}
		if title := strings.TrimSpace(text.String()); title != "" {
			return title
		}
	}
	return ""
}

type notionRichText struct {
	Type        string `json:"type"`
	PlainText   string `json:"plain_text"`
	Href        string `json:"href"`
	Annotations struct {
		Bold          bool `json:"bold"`
		Italic        bool `json:"italic"`
		Strikethrough bool `json:"strikethrough"`
		Code          bool `json:"code"`
		Underline     bool `json:"underline"`
	} `json:"annotations"`
	Equation struct {
		Expression string `json:"expression"`
	} `json:"equation"`
}

type notionBlockEnvelope struct {
	ID          string `json:"id"`
	Type        string `json:"type"`
	HasChildren bool   `json:"has_children"`
}

type notionTextBlock struct {
	RichText []notionRichText `json:"rich_text"`
}

type notionToDoBlock struct {
	RichText []notionRichText `json:"rich_text"`
	Checked  bool             `json:"checked"`
}

type notionCodeBlock struct {
	RichText []notionRichText `json:"rich_text"`
	Language string           `json:"language"`
}

type notionTableBlock struct {
	TableWidth      int  `json:"table_width"`
	HasColumnHeader bool `json:"has_column_header"`
	HasRowHeader    bool `json:"has_row_header"`
}

type notionTableRowBlock struct {
	Cells [][]notionRichText `json:"cells"`
}

type notionMediaBlock struct {
	Type     string `json:"type"`
	External *struct {
		URL string `json:"url"`
	} `json:"external"`
	File *struct {
		URL string `json:"url"`
	} `json:"file"`
	Caption []notionRichText `json:"caption"`
}

type notionURLBlock struct {
	URL     string           `json:"url"`
	Caption []notionRichText `json:"caption"`
}

type notionChildPageBlock struct {
	Title string `json:"title"`
}

type notionEquationBlock struct {
	Expression string `json:"expression"`
}

type notionConverter struct {
	client   *notionClient
	token    string
	warnings map[string]struct{}
	seen     map[string]struct{}
	blocks   int
}

func (c *notionConverter) warn(message string) {
	if message == "" {
		return
	}
	c.warnings[message] = struct{}{}
}

func (c *notionConverter) sortedWarnings() []string {
	out := make([]string, 0, len(c.warnings))
	for message := range c.warnings {
		out = append(out, message)
	}
	sort.Strings(out)
	return out
}

func (c *notionConverter) children(ctx context.Context, blockID string) ([]json.RawMessage, error) {
	var out []json.RawMessage
	cursor := ""
	baseEndpoint := "/v1/blocks/" + url.PathEscape(blockID) + "/children?page_size=100"
	for {
		endpoint := baseEndpoint
		if cursor != "" {
			endpoint = fmt.Sprintf("%s&start_cursor=%s", baseEndpoint, url.QueryEscape(cursor))
		}
		var response struct {
			Results    []json.RawMessage `json:"results"`
			NextCursor string            `json:"next_cursor"`
			HasMore    bool              `json:"has_more"`
		}
		if err := c.client.do(ctx, c.token, http.MethodGet, endpoint, nil, &response); err != nil {
			return nil, err
		}
		out = append(out, response.Results...)
		if !response.HasMore || response.NextCursor == "" {
			return out, nil
		}
		cursor = response.NextCursor
	}
}

func (c *notionConverter) renderChildren(ctx context.Context, parentID string, depth int) ([]string, error) {
	if depth > notionMaxBlockDepth {
		c.warn("Blocks nested deeper than 16 levels were skipped.")
		return nil, nil
	}
	raw, err := c.children(ctx, parentID)
	if err != nil {
		return nil, err
	}
	parts := make([]string, 0, len(raw))
	for _, block := range raw {
		c.blocks++
		if c.blocks > notionMaxBlocks {
			return nil, fmt.Errorf("%w: page has too many blocks", ErrNoteTooLarge)
		}
		part, err := c.renderBlock(ctx, block, depth)
		if err != nil {
			return nil, err
		}
		if strings.TrimSpace(part) != "" {
			parts = append(parts, part)
		}
	}
	return parts, nil
}

func decodeNotionBlock[T any](raw json.RawMessage) (T, error) {
	var value T
	if len(raw) == 0 {
		return value, fmt.Errorf("%w: block data is missing", ErrNoteRequest)
	}
	if err := json.Unmarshal(raw, &value); err != nil {
		return value, fmt.Errorf("%w: block data is invalid", ErrNoteRequest)
	}
	return value, nil
}

func (c *notionConverter) renderBlock(ctx context.Context, raw json.RawMessage, depth int) (string, error) {
	var envelope notionBlockEnvelope
	if err := json.Unmarshal(raw, &envelope); err != nil {
		return "", fmt.Errorf("%w: block is invalid", ErrNoteRequest)
	}
	if envelope.ID != "" {
		if _, seen := c.seen[envelope.ID]; seen {
			c.warn("A repeated block was skipped.")
			return "", nil
		}
		c.seen[envelope.ID] = struct{}{}
	}
	var all map[string]json.RawMessage
	if err := json.Unmarshal(raw, &all); err != nil {
		return "", fmt.Errorf("%w: block is invalid", ErrNoteRequest)
	}
	payload := all[envelope.Type]
	switch envelope.Type {
	case "paragraph":
		block, err := decodeNotionBlock[notionTextBlock](payload)
		if err != nil {
			return "", err
		}
		return c.withChildren(ctx, envelope, notionInline(block.RichText), depth, false)
	case "heading_1", "heading_2", "heading_3":
		block, err := decodeNotionBlock[notionTextBlock](payload)
		if err != nil {
			return "", err
		}
		level := 1
		if envelope.Type == "heading_2" {
			level = 2
		} else if envelope.Type == "heading_3" {
			level = 3
		}
		text := strings.Repeat("#", level) + " " + notionInline(block.RichText)
		return c.withChildren(ctx, envelope, text, depth, false)
	case "bulleted_list_item":
		block, err := decodeNotionBlock[notionTextBlock](payload)
		if err != nil {
			return "", err
		}
		return c.withChildren(ctx, envelope, "- "+notionInline(block.RichText), depth, true)
	case "numbered_list_item":
		block, err := decodeNotionBlock[notionTextBlock](payload)
		if err != nil {
			return "", err
		}
		return c.withChildren(ctx, envelope, "1. "+notionInline(block.RichText), depth, true)
	case "to_do":
		block, err := decodeNotionBlock[notionToDoBlock](payload)
		if err != nil {
			return "", err
		}
		prefix := "- [ ] "
		if block.Checked {
			prefix = "- [x] "
		}
		return c.withChildren(ctx, envelope, prefix+notionInline(block.RichText), depth, true)
	case "toggle":
		block, err := decodeNotionBlock[notionTextBlock](payload)
		if err != nil {
			return "", err
		}
		return c.withChildren(ctx, envelope, "- "+notionInline(block.RichText), depth, true)
	case "quote", "callout":
		block, err := decodeNotionBlock[notionTextBlock](payload)
		if err != nil {
			return "", err
		}
		text := notionInline(block.RichText)
		if envelope.Type == "callout" && text != "" {
			text = "**Note:** " + text
		}
		value, err := c.withChildren(ctx, envelope, text, depth, false)
		if err != nil {
			return "", err
		}
		return prefixNotionLines(value, "> "), nil
	case "code":
		block, err := decodeNotionBlock[notionCodeBlock](payload)
		if err != nil {
			return "", err
		}
		var code strings.Builder
		for _, part := range block.RichText {
			code.WriteString(part.PlainText)
		}
		language := strings.TrimSpace(block.Language)
		if language == "plain text" {
			language = ""
		}
		return notionCodeFence(code.String(), language), nil
	case "equation":
		block, err := decodeNotionBlock[notionEquationBlock](payload)
		if err != nil {
			return "", err
		}
		expression := strings.TrimSpace(block.Expression)
		if expression == "" {
			return "", nil
		}
		return "$$\n" + expression + "\n$$", nil
	case "divider":
		return "---", nil
	case "table":
		block, err := decodeNotionBlock[notionTableBlock](payload)
		if err != nil {
			return "", err
		}
		return c.renderTable(ctx, envelope, block)
	case "table_row":
		c.warn("A table row outside a table was skipped.")
		return "", nil
	case "image", "file", "video", "audio", "pdf":
		block, err := decodeNotionBlock[notionMediaBlock](payload)
		if err != nil {
			return "", err
		}
		return c.renderMedia(ctx, envelope, block, depth)
	case "bookmark", "link_preview", "embed":
		block, err := decodeNotionBlock[notionURLBlock](payload)
		if err != nil {
			return "", err
		}
		link := notionSafeURL(block.URL)
		if link == "" {
			c.warn("A link block did not have a usable URL.")
			return "", nil
		}
		caption := strings.TrimSpace(notionInline(block.Caption))
		if caption == "" {
			caption = link
		}
		return notionMarkdownLink(caption, link), nil
	case "child_page":
		block, err := decodeNotionBlock[notionChildPageBlock](payload)
		if err != nil {
			return "", err
		}
		title := strings.TrimSpace(block.Title)
		if title == "" {
			title = "Untitled child page"
		}
		c.warn("A child page was named but not imported. Select it separately to import it.")
		return "**Child page:** " + escapeNotionText(title), nil
	case "child_database":
		c.warn("A child database was skipped.")
		return "", nil
	case "column_list", "column", "synced_block":
		return c.withChildren(ctx, envelope, "", depth, false)
	case "unsupported":
		c.warn("An unsupported Notion block was skipped.")
		return "", nil
	default:
		c.warn("Unsupported Notion block: " + notionBlockType(envelope.Type))
		if envelope.HasChildren {
			children, err := c.withChildren(ctx, envelope, "", depth, false)
			if err == nil && strings.TrimSpace(children) != "" {
				return children, nil
			}
			if err != nil {
				return "", err
			}
		}
		return "> [Unsupported Notion block: " + notionBlockType(envelope.Type) + "]", nil
	}
}

func (c *notionConverter) withChildren(ctx context.Context, envelope notionBlockEnvelope, text string, depth int, indent bool) (string, error) {
	if !envelope.HasChildren {
		return text, nil
	}
	if envelope.ID == "" {
		c.warn("Nested content without a block ID was skipped.")
		return text, nil
	}
	children, err := c.renderChildren(ctx, envelope.ID, depth+1)
	if err != nil {
		if errors.Is(err, ErrNoteNotFound) || errors.Is(err, ErrNoteForbidden) {
			c.warn("Some nested blocks could not be read.")
			return text, nil
		}
		return "", err
	}
	if len(children) == 0 {
		return text, nil
	}
	nested := strings.Join(children, "\n\n")
	if indent {
		nested = indentNotionLines(nested, "  ")
	}
	if strings.TrimSpace(text) == "" {
		return nested, nil
	}
	return text + "\n" + nested, nil
}

func (c *notionConverter) renderTable(ctx context.Context, envelope notionBlockEnvelope, table notionTableBlock) (string, error) {
	if envelope.ID == "" {
		c.warn("A table without a block ID was skipped.")
		return "", nil
	}
	rawRows, err := c.children(ctx, envelope.ID)
	if err != nil {
		return "", err
	}
	rows := make([][]string, 0, len(rawRows))
	for _, raw := range rawRows {
		c.blocks++
		if c.blocks > notionMaxBlocks {
			return "", fmt.Errorf("%w: page has too many blocks", ErrNoteTooLarge)
		}
		var rowEnvelope notionBlockEnvelope
		if err := json.Unmarshal(raw, &rowEnvelope); err != nil {
			return "", fmt.Errorf("%w: table row is invalid", ErrNoteRequest)
		}
		if rowEnvelope.Type != "table_row" {
			c.warn("A block other than a table row was skipped inside a table.")
			continue
		}
		var all map[string]json.RawMessage
		if err := json.Unmarshal(raw, &all); err != nil {
			return "", fmt.Errorf("%w: table row is invalid", ErrNoteRequest)
		}
		row, err := decodeNotionBlock[notionTableRowBlock](all["table_row"])
		if err != nil {
			return "", err
		}
		cells := make([]string, len(row.Cells))
		for i, cell := range row.Cells {
			value := strings.NewReplacer("|", "\\|", "\r", " ", "\n", " ").Replace(notionInline(cell))
			cells[i] = value
		}
		rows = append(rows, cells)
	}
	if len(rows) == 0 {
		c.warn("An empty table was skipped.")
		return "", nil
	}
	width := len(rows[0])
	if width == 0 {
		c.warn("An empty table was skipped.")
		return "", nil
	}
	var out strings.Builder
	out.WriteString("| " + strings.Join(rows[0], " | ") + " |\n")
	out.WriteString("|")
	for i := 0; i < width; i++ {
		out.WriteString(" --- |")
	}
	for _, row := range rows[1:] {
		cells := row
		if len(cells) < width {
			padding := make([]string, width-len(cells))
			cells = append(cells, padding...)
		} else if len(cells) > width {
			cells = cells[:width]
		}
		out.WriteString("\n| " + strings.Join(cells, " | ") + " |")
	}
	return out.String(), nil
}

func (c *notionConverter) renderMedia(ctx context.Context, envelope notionBlockEnvelope, block notionMediaBlock, depth int) (string, error) {
	link := ""
	if block.External != nil {
		link = notionSafeURL(block.External.URL)
	}
	if link == "" && block.File != nil {
		link = notionSafeURL(block.File.URL)
	}
	if link == "" {
		c.warn("A media block did not have a usable link.")
		return "", nil
	}
	caption := strings.TrimSpace(notionInline(block.Caption))
	if caption == "" {
		caption = "Media"
	}
	c.warn("Media was linked but not downloaded.")
	return notionMarkdownLink(caption, link), nil
}

func notionInline(parts []notionRichText) string {
	var out strings.Builder
	for _, part := range parts {
		if part.Type == "equation" && strings.TrimSpace(part.Equation.Expression) != "" {
			out.WriteString("$" + strings.TrimSpace(part.Equation.Expression) + "$")
			continue
		}
		text := part.PlainText
		if text == "" {
			continue
		}
		if part.Annotations.Code {
			text = notionInlineCode(text)
		} else {
			text = escapeNotionText(text)
		}
		if part.Annotations.Bold {
			text = "**" + text + "**"
		}
		if part.Annotations.Italic {
			text = "*" + text + "*"
		}
		if part.Annotations.Strikethrough {
			text = "~~" + text + "~~"
		}
		if href := notionSafeURL(part.Href); href != "" {
			text = notionMarkdownLink(text, href)
		}
		out.WriteString(text)
	}
	return out.String()
}

func notionInlineCode(value string) string {
	ticks := 1
	for strings.Contains(value, strings.Repeat("`", ticks)) {
		ticks++
	}
	fence := strings.Repeat("`", ticks)
	if strings.HasPrefix(value, "`") || strings.HasSuffix(value, "`") {
		return fence + " " + value + " " + fence
	}
	return fence + value + fence
}

func escapeNotionText(value string) string {
	return strings.NewReplacer(
		"\\", "\\\\",
		"`", "\\`",
		"*", "\\*",
		"_", "\\_",
		"[", "\\[",
		"]", "\\]",
		"<", "\\<",
		">", "\\>",
	).Replace(value)
}

func notionCodeFence(value, language string) string {
	ticks := 3
	for strings.Contains(value, strings.Repeat("`", ticks)) {
		ticks++
	}
	fence := strings.Repeat("`", ticks)
	return fence + language + "\n" + value + "\n" + fence
}

func indentNotionLines(value, prefix string) string {
	lines := strings.Split(value, "\n")
	for i, line := range lines {
		lines[i] = prefix + line
	}
	return strings.Join(lines, "\n")
}

func prefixNotionLines(value, prefix string) string {
	lines := strings.Split(value, "\n")
	for i, line := range lines {
		lines[i] = prefix + line
	}
	return strings.Join(lines, "\n")
}

func notionBlockType(value string) string {
	value = strings.TrimSpace(value)
	if value == "" {
		return "unknown"
	}
	var out strings.Builder
	for _, r := range value {
		switch {
		case r >= 'a' && r <= 'z', r >= 'A' && r <= 'Z', r >= '0' && r <= '9', r == '_', r == '-':
			out.WriteRune(r)
		default:
			out.WriteByte('_')
		}
	}
	if out.Len() == 0 {
		return "unknown"
	}
	return out.String()
}
