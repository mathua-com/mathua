package ai

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

const (
	anthropicAPIVersion   = "2023-06-01"
	anthropicDefaultLimit = 1024
)

// AnthropicProvider speaks the Anthropic Messages API so learner-supplied
// Anthropic keys work through the same Provider interface and failover chain as
// OpenAI-compatible providers.
type AnthropicProvider struct {
	id      string
	baseURL string
	apiKey  string
	model   string
	pol     Policy
	caps    Capabilities
	client  *http.Client
}

// AnthropicConfig builds an AnthropicProvider.
type AnthropicConfig struct {
	ID           string
	BaseURL      string
	APIKey       string
	Model        string
	Policy       Policy
	Capabilities Capabilities
	Timeout      time.Duration
}

// NewAnthropicProvider validates cfg and returns a ready provider.
func NewAnthropicProvider(cfg AnthropicConfig) (*AnthropicProvider, error) {
	if strings.TrimSpace(cfg.ID) == "" {
		return nil, fmt.Errorf("ai: provider id is required")
	}
	baseURL := strings.TrimSpace(cfg.BaseURL)
	if baseURL == "" {
		baseURL = "https://api.anthropic.com"
	}
	if strings.TrimSpace(cfg.Model) == "" {
		return nil, fmt.Errorf("ai: provider %q needs a model", cfg.ID)
	}
	if strings.TrimSpace(cfg.APIKey) == "" {
		return nil, fmt.Errorf("ai: provider %q needs an api key", cfg.ID)
	}
	timeout := cfg.Timeout
	if timeout <= 0 {
		timeout = DefaultProviderTimeout
	}
	return &AnthropicProvider{
		id:      cfg.ID,
		baseURL: strings.TrimRight(baseURL, "/"),
		apiKey:  cfg.APIKey,
		model:   cfg.Model,
		pol:     cfg.Policy,
		caps:    cfg.Capabilities,
		client:  &http.Client{Timeout: timeout},
	}, nil
}

func (p *AnthropicProvider) ID() string                 { return p.id }
func (p *AnthropicProvider) Policy() Policy             { return p.pol }
func (p *AnthropicProvider) Capabilities() Capabilities { return p.caps }

type anthropicMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type anthropicRequest struct {
	Model     string             `json:"model"`
	MaxTokens int                `json:"max_tokens"`
	System    string             `json:"system,omitempty"`
	Messages  []anthropicMessage `json:"messages"`
	Stream    bool               `json:"stream,omitempty"`
}

type anthropicResponse struct {
	Model   string `json:"model"`
	Content []struct {
		Type string `json:"type"`
		Text string `json:"text"`
	} `json:"content"`
	StopReason string `json:"stop_reason"`
	Usage      struct {
		InputTokens  int `json:"input_tokens"`
		OutputTokens int `json:"output_tokens"`
	} `json:"usage"`
}

type anthropicStreamEvent struct {
	Type    string `json:"type"`
	Message *struct {
		Model string `json:"model"`
		Usage struct {
			InputTokens  int `json:"input_tokens"`
			OutputTokens int `json:"output_tokens"`
		} `json:"usage"`
	} `json:"message"`
	Delta *struct {
		Type       string `json:"type"`
		Text       string `json:"text"`
		StopReason string `json:"stop_reason"`
	} `json:"delta"`
	Usage *struct {
		InputTokens  int `json:"input_tokens"`
		OutputTokens int `json:"output_tokens"`
	} `json:"usage"`
	Error *struct {
		Type    string `json:"type"`
		Message string `json:"message"`
	} `json:"error"`
}

func (p *AnthropicProvider) buildRequest(req Request, stream bool) (anthropicRequest, int, error) {
	model := req.Model
	if model == "" {
		model = p.model
	}
	maxTokens := req.MaxTokens
	if maxTokens <= 0 {
		maxTokens = anthropicDefaultLimit
	}
	var systemParts []string
	messages := make([]anthropicMessage, 0, len(req.Messages))
	for _, m := range req.Messages {
		if m.Role == RoleSystem {
			if s := strings.TrimSpace(m.Content); s != "" {
				systemParts = append(systemParts, s)
			}
			continue
		}
		role := string(m.Role)
		if role != "user" && role != "assistant" {
			role = "user"
		}
		messages = append(messages, anthropicMessage{Role: role, Content: m.Content})
	}
	if len(messages) == 0 {
		return anthropicRequest{}, maxTokens, NewPermanent(0, fmt.Errorf("%s: at least one non-system message is required", p.id))
	}
	return anthropicRequest{
		Model:     model,
		MaxTokens: maxTokens,
		System:    strings.Join(systemParts, "\n\n"),
		Messages:  messages,
		Stream:    stream,
	}, maxTokens, nil
}

func (p *AnthropicProvider) newHTTPRequest(ctx context.Context, payload []byte) (*http.Request, error) {
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, p.baseURL+"/v1/messages", bytes.NewReader(payload))
	if err != nil {
		return nil, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("x-api-key", p.apiKey)
	httpReq.Header.Set("anthropic-version", anthropicAPIVersion)
	return httpReq, nil
}

func (p *AnthropicProvider) statusError(resp *http.Response) error {
	raw, _ := io.ReadAll(io.LimitReader(resp.Body, maxErrorBody))
	msg := providerErrorSummary(resp.StatusCode, raw)
	retryAfter := parseRetryAfter(resp.Header.Get("Retry-After"))
	if isTransientStatus(resp.StatusCode) {
		return NewTransient(resp.StatusCode, retryAfter, fmt.Errorf("%s: %s: %s", p.id, resp.Status, msg))
	}
	return NewPermanent(resp.StatusCode, fmt.Errorf("%s: %s: %s", p.id, resp.Status, msg))
}

// Chat sends one Anthropic Messages completion. System prompts are extracted
// into the top-level system field as required by the Messages API.
func (p *AnthropicProvider) Chat(ctx context.Context, req Request) (Response, error) {
	body, maxTokens, err := p.buildRequest(req, false)
	if err != nil {
		return Response{}, err
	}
	payload, err := json.Marshal(body)
	if err != nil {
		return Response{}, NewPermanent(0, fmt.Errorf("marshal request: %w", err))
	}
	httpReq, err := p.newHTTPRequest(ctx, payload)
	if err != nil {
		return Response{}, NewPermanent(0, fmt.Errorf("build request: %w", err))
	}
	resp, err := p.client.Do(httpReq)
	if err != nil {
		if ctx.Err() != nil {
			return Response{}, &Error{Kind: ErrPermanent, Err: ctx.Err()}
		}
		return Response{}, NewTransient(0, 0, fmt.Errorf("%s: %w", p.id, err))
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return Response{}, p.statusError(resp)
	}

	raw, err := io.ReadAll(io.LimitReader(resp.Body, maxSuccessBody))
	if err != nil {
		return Response{}, NewTransient(0, 0, fmt.Errorf("%s: read body: %w", p.id, err))
	}
	var parsed anthropicResponse
	if err := json.Unmarshal(raw, &parsed); err != nil {
		return Response{}, NewTransient(0, 0, fmt.Errorf("%s: decode response: %w", p.id, err))
	}

	var textParts []string
	for _, block := range parsed.Content {
		if block.Type == "text" && strings.TrimSpace(block.Text) != "" {
			textParts = append(textParts, block.Text)
		}
	}
	finishReason := parsed.StopReason
	if finishReason == "max_tokens" {
		finishReason = "length"
	}
	out := Response{
		Text:         strings.TrimSpace(strings.Join(textParts, "\n")),
		Model:        parsed.Model,
		PromptTokens: parsed.Usage.InputTokens,
		OutputTokens: parsed.Usage.OutputTokens,
		FinishReason: finishReason,
	}
	if out.Text == "" {
		return Response{}, NewTransient(resp.StatusCode, 0, fmt.Errorf("%s: %w (stop_reason=%q)", p.id, ErrEmptyCompletion, parsed.StopReason))
	}
	if out.FinishReason == "length" {
		return Response{}, NewTransient(resp.StatusCode, 0, fmt.Errorf("%s: %w (max_tokens=%d)", p.id, ErrTruncated, maxTokens))
	}
	return out, nil
}

// ChatStream sends one streaming Anthropic Messages completion and invokes
// onDelta for each text delta. It collects model and usage from the stream's
// message_start and message_delta events and validates the result exactly like
// Chat.
func (p *AnthropicProvider) ChatStream(ctx context.Context, req Request, onDelta func(string)) (Response, error) {
	body, maxTokens, err := p.buildRequest(req, true)
	if err != nil {
		return Response{}, err
	}
	payload, err := json.Marshal(body)
	if err != nil {
		return Response{}, NewPermanent(0, fmt.Errorf("marshal request: %w", err))
	}
	httpReq, err := p.newHTTPRequest(ctx, payload)
	if err != nil {
		return Response{}, NewPermanent(0, fmt.Errorf("build request: %w", err))
	}
	resp, err := p.client.Do(httpReq)
	if err != nil {
		if ctx.Err() != nil {
			return Response{}, &Error{Kind: ErrPermanent, Err: ctx.Err()}
		}
		return Response{}, NewTransient(0, 0, fmt.Errorf("%s: %w", p.id, err))
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return Response{}, p.statusError(resp)
	}

	lr := &io.LimitedReader{R: resp.Body, N: maxSuccessBody + 1}
	sse := newSSEReader(lr)
	out := Response{}
	var text strings.Builder
	for {
		eventName, data, err := sse.next()
		if err != nil {
			if err == io.EOF {
				break
			}
			if ctx.Err() != nil {
				return Response{}, &Error{Kind: ErrPermanent, Err: ctx.Err()}
			}
			return Response{}, NewTransient(0, 0, fmt.Errorf("%s: read stream: %w", p.id, err))
		}
		data = strings.TrimSpace(data)
		if data == "" {
			continue
		}
		var event anthropicStreamEvent
		if err := json.Unmarshal([]byte(data), &event); err != nil {
			return Response{}, NewTransient(resp.StatusCode, 0, fmt.Errorf("%s: decode stream event: %w", p.id, err))
		}
		eventType := event.Type
		if eventType == "" {
			eventType = eventName
		}
		switch eventType {
		case "message_start":
			if event.Message != nil {
				if event.Message.Model != "" {
					out.Model = event.Message.Model
				}
				out.PromptTokens = event.Message.Usage.InputTokens
				if event.Message.Usage.OutputTokens > 0 {
					out.OutputTokens = event.Message.Usage.OutputTokens
				}
			}
		case "content_block_delta":
			if event.Delta != nil && event.Delta.Type == "text_delta" && event.Delta.Text != "" {
				text.WriteString(event.Delta.Text)
				if onDelta != nil {
					onDelta(event.Delta.Text)
				}
			}
		case "message_delta":
			if event.Delta != nil && event.Delta.StopReason != "" {
				out.FinishReason = event.Delta.StopReason
			}
			if event.Usage != nil {
				if event.Usage.InputTokens > 0 {
					out.PromptTokens = event.Usage.InputTokens
				}
				out.OutputTokens = event.Usage.OutputTokens
			}
		case "message_stop":
			goto streamDone
		case "error":
			msg := "stream error"
			kind := "error"
			if event.Error != nil {
				if event.Error.Type != "" {
					kind = event.Error.Type
				}
				if summary := oneLogLine(event.Error.Message); summary != "" {
					msg = summary
				}
			}
			switch kind {
			case "invalid_request_error", "authentication_error", "permission_error", "not_found_error", "request_too_large":
				return Response{}, NewPermanent(0, fmt.Errorf("%s: stream error (%s): %s", p.id, kind, msg))
			default:
				return Response{}, NewTransient(0, 0, fmt.Errorf("%s: stream error (%s): %s", p.id, kind, msg))
			}
		}
	}
streamDone:
	if lr.N <= 0 {
		return Response{}, NewTransient(0, 0, fmt.Errorf("%s: stream response too large", p.id))
	}
	rawStopReason := out.FinishReason
	if out.FinishReason == "max_tokens" {
		out.FinishReason = "length"
	}
	out.Text = strings.TrimSpace(text.String())
	if out.Text == "" {
		return Response{}, NewTransient(resp.StatusCode, 0, fmt.Errorf("%s: %w (stop_reason=%q)", p.id, ErrEmptyCompletion, rawStopReason))
	}
	if out.FinishReason == "length" {
		return Response{}, NewTransient(resp.StatusCode, 0, fmt.Errorf("%s: %w (max_tokens=%d)", p.id, ErrTruncated, maxTokens))
	}
	return out, nil
}
