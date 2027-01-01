package server

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/chuma-beep/mathua/internal/ai"
	"github.com/chuma-beep/mathua/internal/auth"
	"github.com/chuma-beep/mathua/internal/entitlements"
	"github.com/chuma-beep/mathua/internal/metering"
	"github.com/chuma-beep/mathua/internal/storage"
)

// requestMeta is filled by authMiddleware or optionalAuthMiddleware so the
// outer request logger can attribute a request without validating the token a
// second time. The pointer is request-scoped.
type requestMeta struct {
	studentID string
	guest     bool
}

type requestMetaKey struct{}

// WithMetering attaches the usage meter and quota service. A nil meter or
// quota leaves every route working and disables only metering or policy.
func WithMetering(meter *metering.Meter, quota *metering.Quota) Option {
	return func(s *Server) {
		s.meter = meter
		s.quota = quota
	}
}

// WithResourcePolicy overrides the plan resource limits. It exists so tests can
// pin small limits and so an operator can inject a policy without changing the
// default table in internal/entitlements.
func WithResourcePolicy(fn func(entitlements.Entitlement) entitlements.ResourceLimits) Option {
	return func(s *Server) {
		if fn != nil {
			s.resourceLimits = fn
		}
	}
}

func envInt64(name string, fallback int64) int64 {
	raw := strings.TrimSpace(os.Getenv(name))
	if raw == "" {
		return fallback
	}
	v, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || v < 0 {
		return fallback
	}
	return v
}

func applyResourceEnv(l entitlements.ResourceLimits, prefix string) entitlements.ResourceLimits {
	l.AIRequestsDaily = envInt64("MATHUA_QUOTA_"+prefix+"_AI_DAILY", l.AIRequestsDaily)
	l.AIRequestsMonthly = envInt64("MATHUA_QUOTA_"+prefix+"_AI_MONTHLY", l.AIRequestsMonthly)
	l.AITokensDaily = envInt64("MATHUA_QUOTA_"+prefix+"_AI_TOKENS_DAILY", l.AITokensDaily)
	l.CourseUploadsDaily = envInt64("MATHUA_QUOTA_"+prefix+"_COURSE_UPLOADS_DAILY", l.CourseUploadsDaily)
	l.CourseExtractionsMonthly = envInt64("MATHUA_QUOTA_"+prefix+"_COURSE_EXTRACTIONS_MONTHLY", l.CourseExtractionsMonthly)
	l.CourseAIMapsDaily = envInt64("MATHUA_QUOTA_"+prefix+"_COURSE_AI_MAPS_DAILY", l.CourseAIMapsDaily)
	l.CourseAIMapsMonthly = envInt64("MATHUA_QUOTA_"+prefix+"_COURSE_AI_MAPS_MONTHLY", l.CourseAIMapsMonthly)
	l.ExportsDaily = envInt64("MATHUA_QUOTA_"+prefix+"_EXPORTS_DAILY", l.ExportsDaily)
	return l
}

func defaultResourceLimits() func(entitlements.Entitlement) entitlements.ResourceLimits {
	free := applyResourceEnv(entitlements.DefaultResourceLimits(entitlements.PlanFree), "FREE")
	plus := applyResourceEnv(entitlements.DefaultResourceLimits(entitlements.PlanPremium), "PLUS")
	return func(ent entitlements.Entitlement) entitlements.ResourceLimits {
		if ent.Premium {
			return plus
		}
		return free
	}
}

func (s *Server) limitsFor(ent entitlements.Entitlement) entitlements.ResourceLimits {
	if s.resourceLimits != nil {
		return s.resourceLimits(ent)
	}
	return entitlements.ResourceLimitsFor(ent)
}

// meteringIdentity resolves the subject and entitlement for the current
// request. Registered accounts use their account id; anonymous and guest
// callers use a keyed digest of the client address. Using the address for
// guests prevents minting a fresh guest row to reset a quota, and no raw IP
// address is persisted.
func (s *Server) meteringIdentity(r *http.Request) (metering.Subject, entitlements.Entitlement) {
	secret := auth.DeriveSubkey("metering")
	var (
		studentID string
		guest     bool
	)
	if meta, _ := r.Context().Value(requestMetaKey{}).(*requestMeta); meta != nil {
		studentID, guest = meta.studentID, meta.guest
	}
	if studentID == "" {
		studentID, _ = r.Context().Value(authStudentKey{}).(string)
		if g, _ := r.Context().Value(authGuestKey{}).(bool); g {
			guest = true
		}
	}
	if studentID != "" && !guest {
		ent := s.entitlementForStudent(studentID)
		plan := metering.PlanFree
		if ent.Premium {
			plan = metering.PlanPlus
		}
		return metering.Subject{
			Kind: metering.SubjectUser,
			Hash: metering.HashID(secret, metering.SubjectUser, studentID),
			Plan: plan,
		}, ent
	}
	ip := clientIP(r, s.ipHeader)
	ent := entitlements.NewResolver().Resolve(nil)
	return metering.Subject{
		Kind: metering.SubjectAnonymous,
		Hash: metering.HashID(secret, metering.SubjectAnonymous, ip),
		Plan: metering.PlanAnonymous,
	}, ent
}

func (s *Server) meteringSubject(r *http.Request, meta *requestMeta) metering.Subject {
	if meta != nil {
		r = r.WithContext(context.WithValue(r.Context(), requestMetaKey{}, meta))
	}
	subject, _ := s.meteringIdentity(r)
	return subject
}

func (s *Server) quotaLimits(ent entitlements.Entitlement, metric string) (daily, monthly int64) {
	lim := s.limitsFor(ent)
	switch metric {
	case metering.MetricAIRequests:
		return lim.AIRequestsDaily, lim.AIRequestsMonthly
	case metering.MetricCourseUploads:
		return lim.CourseUploadsDaily, 0
	case metering.MetricCourseExtractions:
		return 0, lim.CourseExtractionsMonthly
	case metering.MetricCourseAIMaps:
		return lim.CourseAIMapsDaily, lim.CourseAIMapsMonthly
	case metering.MetricExports:
		return lim.ExportsDaily, 0
	default:
		return 0, 0
	}
}

// reserveQuota enforces a policy limit for an expensive operation. A nil quota
// service allows the request so existing tests and deployments without the
// metering tables keep working. A store failure fails closed for expensive
// work, matching the existing AI quota contract.
func (s *Server) reserveQuota(w http.ResponseWriter, r *http.Request, metric string) bool {
	if s.quota == nil {
		return true
	}
	subject, ent := s.meteringIdentity(r)
	if metric == metering.MetricCourseUploads &&
		(ent.Status == entitlements.StatusOwner || ent.Status == entitlements.StatusAdmin) {
		return true
	}
	daily, monthly := s.quotaLimits(ent, metric)
	global := int64(0)
	if metric == metering.MetricAIRequests && s.aiQuota != nil {
		global = int64(s.aiQuota.GlobalCap())
	}
	ok, err := s.quota.Reserve(r.Context(), subject, metric, daily, monthly, global)
	if err != nil {
		log.Printf("usage quota: %s: %v", metric, err)
		writeError(w, "usage quota unavailable", http.StatusServiceUnavailable)
		return false
	}
	if !ok {
		if s.meter != nil {
			s.meter.Record(subject, metering.MetricQuotaDenials, 1)
		}
		w.Header().Set("Retry-After", "60")
		writeError(w, "usage limit reached for this plan; try again later", http.StatusTooManyRequests)
		return false
	}
	return true
}

func (s *Server) recordAIUsage(r *http.Request, promptTokens, outputTokens, reasoningTokens int) {
	s.recordAIUsageForSubject(s.meteringSubject(r, nil), promptTokens, outputTokens, reasoningTokens)
}

func (s *Server) recordAIUsageForSubject(subject metering.Subject, promptTokens, outputTokens, reasoningTokens int) {
	if s.meter == nil {
		return
	}
	if promptTokens == 0 && outputTokens == 0 && reasoningTokens == 0 {
		return
	}
	if promptTokens > 0 {
		s.meter.Record(subject, metering.MetricAIPromptTokens, int64(promptTokens))
	}
	if outputTokens > 0 {
		s.meter.Record(subject, metering.MetricAIOutputTokens, int64(outputTokens))
	}
	if reasoningTokens > 0 {
		s.meter.Record(subject, metering.MetricAIReasoningTokens, int64(reasoningTokens))
	}
}

type aiCompleter interface {
	Complete(context.Context, ai.DataClass, ai.Request) (ai.Result, error)
}

type aiStreamCompleter interface {
	CompleteStream(context.Context, ai.DataClass, ai.Request, func(string)) (ai.Result, error)
}

// chainStreamCompleter adapts ai.Chain.Stream to aiStreamCompleter so shared
// fallback chains share the metering and routing path of routedStudentCompleter.
type chainStreamCompleter struct {
	chain *ai.Chain
}

func (c chainStreamCompleter) CompleteStream(ctx context.Context, class ai.DataClass, req ai.Request, onDelta func(string)) (ai.Result, error) {
	if c.chain == nil {
		return ai.Result{}, ai.ErrNoProvider
	}
	return c.chain.Stream(ctx, class, req, onDelta)
}

// estimateAITokenBudget bounds one provider call before it happens. Prompt
// tokens are not known until the provider responds, so the estimate uses a
// conservative character-to-token ratio plus the requested output budget.
func estimateAITokenBudget(req ai.Request) int64 {
	chars := 0
	for _, m := range req.Messages {
		chars += len([]rune(m.Content))
	}
	prompt := int64(chars/3 + 200)
	budget := prompt + int64(req.MaxTokens)
	if budget < 400 {
		budget = 400
	}
	return budget
}

// completionTokenCounts returns provider-reported usage, substituting a
// conservative estimate for any zero count. Some streaming providers omit
// usage, and metering must not be bypassed by a successful call reporting 0.
func completionTokenCounts(req ai.Request, resp ai.Response) (int, int) {
	prompt, output := resp.PromptTokens, resp.OutputTokens
	if prompt == 0 {
		chars := 0
		for _, m := range req.Messages {
			chars += len([]rune(m.Content))
		}
		if chars > 0 {
			prompt = chars / 4
			if prompt == 0 {
				prompt = 1
			}
		}
	}
	if output == 0 {
		chars := len([]rune(resp.Text))
		if chars > 0 {
			output = chars / 4
			if output == 0 {
				output = 1
			}
		}
		output += resp.ReasoningTokens
	}
	return prompt, output
}

func (s *Server) reconcileAITokensForSubject(ctx context.Context, subject metering.Subject, delta int64) {
	if delta == 0 {
		return
	}
	store, ok := s.repo.(storage.UsageStore)
	if !ok {
		return
	}
	now := time.Now().UTC()
	day := now.Format("2006-01-02")
	month := now.Format("2006-01")
	deltas := []storage.UsageDelta{
		{Day: day, Month: month, SubjectKind: subject.Kind, SubjectHash: subject.Hash, Plan: subject.Plan, Metric: metering.MetricAITokens, Value: delta},
		{Day: day, Month: month, SubjectKind: storage.UsageSubjectSystem, SubjectHash: "", Plan: metering.PlanSystem, Metric: metering.MetricAITokens, Value: delta},
	}
	rctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	if err := store.AddUsage(rctx, deltas); err != nil {
		log.Printf("usage: reconcile ai tokens: %v", err)
	}
}

var (
	errAITokenQuotaExceeded    = errors.New("usage: ai token quota exceeded")
	errAITokenQuotaUnavailable = errors.New("usage: ai token quota unavailable")
)

func (s *Server) meteringSubjectForStudent(studentID string) (metering.Subject, entitlements.Entitlement) {
	secret := auth.DeriveSubkey("metering")
	ent := s.entitlementForStudent(studentID)
	plan := metering.PlanFree
	if ent.Premium {
		plan = metering.PlanPlus
	}
	return metering.Subject{
		Kind: metering.SubjectUser,
		Hash: metering.HashID(secret, metering.SubjectUser, studentID),
		Plan: plan,
	}, ent
}

func (s *Server) reserveAITokenEstimate(ctx context.Context, subject metering.Subject, ent entitlements.Entitlement, req ai.Request) (int64, error) {
	if s.quota == nil {
		return 0, nil
	}
	lim := s.limitsFor(ent)
	if lim.AITokensDaily <= 0 {
		return 0, nil
	}
	budget := estimateAITokenBudget(req)
	ok, err := s.quota.ReserveDelta(ctx, subject, metering.MetricAITokens, lim.AITokensDaily, 0, 0, budget)
	if err != nil {
		return 0, fmt.Errorf("%w: %w", errAITokenQuotaUnavailable, err)
	}
	if !ok {
		return 0, errAITokenQuotaExceeded
	}
	return budget, nil
}

func (s *Server) callSharedAI(ctx context.Context, subject metering.Subject, ent entitlements.Entitlement, completer aiCompleter, req ai.Request) (ai.Result, error) {
	reserved, err := s.reserveAITokenEstimate(ctx, subject, ent, req)
	if err != nil {
		return ai.Result{}, err
	}
	res, err := completer.Complete(ctx, ai.DataPseudonymous, req)
	if reserved > 0 {
		actual := int64(0)
		if err == nil {
			actual = int64(res.Response.PromptTokens + res.Response.OutputTokens)
		}
		s.reconcileAITokensForSubject(ctx, subject, actual-reserved)
	}
	if err == nil {
		s.recordAIUsageForSubject(subject, res.Response.PromptTokens, res.Response.OutputTokens, res.Response.ReasoningTokens)
	}
	return res, err
}

func (s *Server) callSharedAIForStudent(ctx context.Context, studentID string, completer aiCompleter, req ai.Request) (ai.Result, error) {
	subject, ent := s.meteringSubjectForStudent(studentID)
	return s.callSharedAI(ctx, subject, ent, completer, req)
}

func (s *Server) callSharedAIStream(ctx context.Context, subject metering.Subject, ent entitlements.Entitlement, completer aiStreamCompleter, req ai.Request, onDelta func(string)) (ai.Result, error) {
	reserved, err := s.reserveAITokenEstimate(ctx, subject, ent, req)
	if err != nil {
		return ai.Result{}, err
	}
	res, err := completer.CompleteStream(ctx, ai.DataPseudonymous, req, onDelta)
	prompt, output := completionTokenCounts(req, res.Response)
	if reserved > 0 {
		actual := int64(0)
		if err == nil {
			actual = int64(prompt + output)
		}
		s.reconcileAITokensForSubject(ctx, subject, actual-reserved)
	}
	if err == nil {
		s.recordAIUsageForSubject(subject, prompt, output, res.Response.ReasoningTokens)
	}
	return res, err
}

func (s *Server) callSharedAIForStudentStream(ctx context.Context, studentID string, completer aiStreamCompleter, req ai.Request, onDelta func(string)) (ai.Result, error) {
	subject, ent := s.meteringSubjectForStudent(studentID)
	return s.callSharedAIStream(ctx, subject, ent, completer, req, onDelta)
}

func (s *Server) reserveQuotaForStudent(ctx context.Context, studentID, metric string) (bool, error) {
	if s.quota == nil {
		return true, nil
	}
	subject, ent := s.meteringSubjectForStudent(studentID)
	daily, monthly := s.quotaLimits(ent, metric)
	return s.quota.Reserve(ctx, subject, metric, daily, monthly, 0)
}

// allowCourseAIMap charges one Course Mapper AI mapping against the durable
// daily and monthly policy. Without a quota service it keeps the old in-process
// budget as a compatibility fallback for tests and local development.
func (s *Server) allowCourseAIMap(ctx context.Context, studentID string) bool {
	if s.quota != nil {
		ok, err := s.reserveQuotaForStudent(ctx, studentID, metering.MetricCourseAIMaps)
		if err != nil {
			log.Printf("usage quota: course ai maps: %v", err)
			return false
		}
		return ok
	}
	return s.courseMapperAIBudget.take(studentID, time.Now())
}

// sharedAIQuotaCompleter applies the shared token ceiling around a completer
// that has no HTTP handler of its own, such as the document agent runner.
type sharedAIQuotaCompleter struct {
	s         *Server
	inner     aiCompleter
	studentID string
}

func (c *sharedAIQuotaCompleter) Complete(ctx context.Context, class ai.DataClass, req ai.Request) (ai.Result, error) {
	if c == nil || c.s == nil || c.inner == nil {
		return ai.Result{}, errors.New("ai: disabled")
	}
	return c.s.callSharedAIForStudent(ctx, c.studentID, c.inner, req)
}

// completeAI wraps one shared or BYOK completion. Shared calls reserve an
// estimated token budget atomically before the provider call and reconcile the
// actual provider-reported tokens afterwards. A failed provider call releases
// the reservation. BYOK calls bypass the shared cap and still record tokens.
// The bool return reports whether the wrapper already wrote a quota error.
func (s *Server) writeAIQuotaError(w http.ResponseWriter, subject metering.Subject, err error) bool {
	if errors.Is(err, errAITokenQuotaExceeded) {
		if s.meter != nil {
			s.meter.Record(subject, metering.MetricQuotaDenials, 1)
		}
		w.Header().Set("Retry-After", "60")
		writeError(w, "usage limit reached for this plan; try again later", http.StatusTooManyRequests)
		return true
	}
	if errors.Is(err, errAITokenQuotaUnavailable) {
		log.Printf("usage quota: ai tokens: %v", err)
		writeError(w, "usage quota unavailable", http.StatusServiceUnavailable)
		return true
	}
	return false
}

func (s *Server) completeAI(w http.ResponseWriter, r *http.Request, completer aiCompleter, isBYOK bool, req ai.Request) (ai.Result, error, bool) {
	if isBYOK {
		res, err := completer.Complete(r.Context(), ai.DataPseudonymous, req)
		if err == nil {
			s.recordAIUsage(r, res.Response.PromptTokens, res.Response.OutputTokens, res.Response.ReasoningTokens)
		}
		return res, err, false
	}
	subject, ent := s.meteringIdentity(r)
	res, err := s.callSharedAI(r.Context(), subject, ent, completer, req)
	if s.writeAIQuotaError(w, subject, err) {
		return ai.Result{}, nil, true
	}
	return res, err, false
}

// aiStreamBudget carries the result of the pre-stream quota checks so they can
// complete before any SSE headers are written.
type aiStreamBudget struct {
	subject  metering.Subject
	reserved int64
	isBYOK   bool
	req      ai.Request
}

// beginAIStream enforces request and token quotas before a streaming response
// starts. It writes the same JSON error responses as the non-streaming path and
// returns false when the request must stop. On success it returns the budget
// to settle with completeAIStream after the provider finishes.
func (s *Server) beginAIStream(w http.ResponseWriter, r *http.Request, isBYOK bool, req ai.Request) (aiStreamBudget, bool) {
	budget := aiStreamBudget{isBYOK: isBYOK, req: req}
	if isBYOK {
		return budget, true
	}
	if !s.reserveAIUsage(w, r) {
		return aiStreamBudget{}, false
	}
	subject, ent := s.meteringIdentity(r)
	reserved, err := s.reserveAITokenEstimate(r.Context(), subject, ent, req)
	if err != nil {
		if s.writeAIQuotaError(w, subject, err) {
			return aiStreamBudget{}, false
		}
		log.Printf("usage quota: ai tokens: %v", err)
		writeError(w, "usage quota unavailable", http.StatusServiceUnavailable)
		return aiStreamBudget{}, false
	}
	budget.subject = subject
	budget.reserved = reserved
	return budget, true
}

// completeAIStream runs a provider stream and settles the budget reserved by
// beginAIStream. Shared calls reconcile the provider-reported (or estimated)
// tokens against the reservation and record usage; BYOK calls bypass the shared
// cap and still record tokens.
func (s *Server) completeAIStream(r *http.Request, budget aiStreamBudget, completer aiStreamCompleter, onDelta func(string)) (ai.Result, error) {
	res, err := completer.CompleteStream(r.Context(), ai.DataPseudonymous, budget.req, onDelta)
	if budget.isBYOK {
		if err == nil {
			prompt, output := completionTokenCounts(budget.req, res.Response)
			s.recordAIUsage(r, prompt, output, res.Response.ReasoningTokens)
		}
		return res, err
	}
	actual := int64(0)
	if err == nil {
		prompt, output := completionTokenCounts(budget.req, res.Response)
		actual = int64(prompt + output)
		s.recordAIUsageForSubject(budget.subject, prompt, output, res.Response.ReasoningTokens)
	}
	if budget.reserved > 0 {
		s.reconcileAITokensForSubject(r.Context(), budget.subject, actual-budget.reserved)
	}
	return res, err
}
