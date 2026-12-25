package wrapped

import "time"

const (
	// CalculationVersion increments when snapshot aggregation logic expands.
	// v4 adds verified study rhythm (peak weekday & UTC hour chronotype),
	// first-try mastery count and deterministic personal headlines while
	// remaining JSON-compatible with v1-v3 snapshots.
	CalculationVersion = 4

	EligibilityFull       = "full"
	EligibilityLight      = "light"
	EligibilityIneligible = "ineligible"

	CampaignStatusDraft     = "draft"
	CampaignStatusPublished = "published"
	CampaignStatusArchived  = "archived"

	// Sparse-user thresholds (locked Phase 1/2 policy).
	FullMinAttempts   = 10
	FullMinActiveDays = 3

	// Active answer-time cap per attempt (in seconds) so an abandoned browser
	// tab does not inflate active question-answering minutes.
	MaxAttemptElapsedSeconds = 600.0
)

// DefaultApprovedShareSections are the safe celebratory sections enabled by
// default when a learner opts into a public Wrapped share link.
var DefaultApprovedShareSections = []string{
	"headline",
	"consistency",
	"archetype",
	"domains",
	"streak",
	"achievements",
	"frontier",
	"competitive",
}

// AllowedShareSections enumerates every section a learner may approve for
// public sharing. Raw attempts, emails and account IDs can never be approved.
var AllowedShareSections = map[string]bool{
	"headline":       true,
	"consistency":    true,
	"archetype":      true,
	"domains":        true,
	"streak":         true,
	"fsrs":           true,
	"proofs":         true,
	"competitive":    true,
	"monthly":        true,
	"transformation": true,
	"achievements":   true,
	"frontier":       true,
}

// CohortStats holds frozen non-guest, non-staff benchmarks for one Wrapped year.
type CohortStats struct {
	Year                  int       `json:"year"`
	WindowStart           time.Time `json:"window_start"`
	WindowEnd             time.Time `json:"window_end"`
	FrozenAt              time.Time `json:"frozen_at"`
	EligibleLearners      int       `json:"eligible_learners"`
	ActiveLearners        int       `json:"active_learners"`
	RankedLearners        int       `json:"ranked_learners"`
	MedianXP              int       `json:"median_xp"`
	P75XP                 int       `json:"p75_xp"`
	P90XP                 int       `json:"p90_xp"`
	P95XP                 int       `json:"p95_xp"`
	P99XP                 int       `json:"p99_xp"`
	TotalPlatformAttempts int       `json:"total_platform_attempts"`
	TotalPlatformXP       int       `json:"total_platform_xp"`
	TotalPlatformMastered int       `json:"total_platform_mastered"`
	// SortedRankedXPs stores annual XP > 0 in descending order across registered,
	// non-staff learners so standard competition ranking (1, 1, 3) and exact
	// percentiles are O(log N) and deterministic without storing PII.
	SortedRankedXPs []int `json:"sorted_ranked_xps,omitempty"`
}

// AvatarDicebearPick mirrors the learner's DiceBear avatar selection stored in student settings.
type AvatarDicebearPick struct {
	Style string `json:"style"`
	Seed  string `json:"seed"`
}

// IdentitySummary holds display-only learner metadata for the recap.
type IdentitySummary struct {
	DisplayName        string              `json:"display_name"`
	Username           string              `json:"username,omitempty"`
	Level              string              `json:"level"`
	LeaderboardPrivacy string              `json:"leaderboard_privacy"`
	AvatarURL          string              `json:"avatar_url,omitempty"`
	AvatarDicebear     *AvatarDicebearPick `json:"avatar_dicebear,omitempty"`
	AvatarPreset       *int                `json:"avatar_preset,omitempty"`
	LeagueTier         string              `json:"league_tier,omitempty"`
}

// HeadlineStats are the primary verified activity figures for the year.
type HeadlineStats struct {
	NetXP               int     `json:"net_xp"`
	GrossXP             int     `json:"gross_xp"`
	TotalAttempts       int     `json:"total_attempts"`
	CorrectAttempts     int     `json:"correct_attempts"`
	AccuracyPct         float64 `json:"accuracy_pct"`
	ConceptsMastered    int     `json:"concepts_mastered"`
	ActiveDays          int     `json:"active_days"`
	ConsistencyPct      float64 `json:"consistency_pct,omitempty"`
	LongestStreakDays   int     `json:"longest_streak_days"`
	LongestStreakStart  string  `json:"longest_streak_start,omitempty"`
	LongestStreakEnd    string  `json:"longest_streak_end,omitempty"`
	ActiveAnswerMinutes int     `json:"active_answer_minutes"`
	DaysMetDailyGoal    int     `json:"days_met_daily_goal"`
	DailyXPGoal         int     `json:"daily_xp_goal"`
}

// MonthlyPoint aggregates verified activity for one UTC calendar month (1..12).
type MonthlyPoint struct {
	Month       int     `json:"month"`
	Label       string  `json:"label"`
	Attempts    int     `json:"attempts"`
	Correct     int     `json:"correct"`
	AccuracyPct float64 `json:"accuracy_pct,omitempty"`
	NetXP       int     `json:"net_xp"`
	Mastered    int     `json:"mastered"`
	ActiveDays  int     `json:"active_days"`
	TopDomain   string  `json:"top_domain,omitempty"`
}

// DailyPoint summarizes one active UTC calendar day for the year heatmap.
type DailyPoint struct {
	Date     string `json:"date"`
	Attempts int    `json:"attempts"`
	Correct  int    `json:"correct"`
}

// DomainStat captures one mathematics domain's activity and mastery in the year.
type DomainStat struct {
	Domain         string  `json:"domain"`
	Label          string  `json:"label"`
	Attempts       int     `json:"attempts"`
	Correct        int     `json:"correct"`
	AccuracyPct    float64 `json:"accuracy_pct"`
	MasteredInYear int     `json:"mastered_in_year"`
	TotalConcepts  int     `json:"total_concepts"`
}

// DomainSummary summarizes domain breadth and depth.
type DomainSummary struct {
	TopDomain       string       `json:"top_domain,omitempty"`
	TopDomainLabel  string       `json:"top_domain_label,omitempty"`
	DomainsExplored int          `json:"domains_explored"`
	Breakdown       []DomainStat `json:"breakdown"`
}

// ComebackConcept highlights a concept the learner struggled with before mastering.
type ComebackConcept struct {
	ConceptID      string `json:"concept_id"`
	Label          string `json:"label"`
	Domain         string `json:"domain"`
	MissesBefore   int    `json:"misses_before"`
	MasteredAtDate string `json:"mastered_at_date"`
}

// StudyRhythm captures verified weekday and UTC hour-of-day solving patterns.
type StudyRhythm struct {
	PeakWeekday         string `json:"peak_weekday"`
	PeakWeekdayAttempts int    `json:"peak_weekday_attempts"`
	WeekdayCounts       [7]int `json:"weekday_counts"` // Mon=0..Sun=6
	PeakHourUTC         int    `json:"peak_hour_utc"`
	Chronotype          string `json:"chronotype"`
	ChronotypeDetail    string `json:"chronotype_detail"`
}

// MasterySummary tracks verified mastery milestones in the year.
type MasterySummary struct {
	MasteredInYear       int              `json:"mastered_in_year"`
	TotalMasteredAllTime int              `json:"total_mastered_all_time"`
	FirstTryMasteries    int              `json:"first_try_masteries,omitempty"`
	Comeback             *ComebackConcept `json:"comeback,omitempty"`
}

// TransformationMetric compares one verifiable start vs. end learning dimension.
type TransformationMetric struct {
	Key      string  `json:"key"`
	Label    string  `json:"label"`
	StartVal float64 `json:"start_val"`
	EndVal   float64 `json:"end_val"`
	Delta    float64 `json:"delta"`
	Unit     string  `json:"unit"` // "count" | "pct"
}

// TransformationSummary compares beginning-of-period vs. end-of-period demonstrated
// understanding. When no reliable early baseline exists, Available is false and no
// delta chart is rendered.
type TransformationSummary struct {
	Available        bool                   `json:"available"`
	UnavailableNote  string                 `json:"unavailable_note,omitempty"`
	BaselineKind     string                 `json:"baseline_kind,omitempty"` // "start_of_year" | "early_vs_late_year"
	BaselineLabel    string                 `json:"baseline_label,omitempty"`
	EndLabel         string                 `json:"end_label,omitempty"`
	MasteredStart    int                    `json:"mastered_start"`
	MasteredEnd      int                    `json:"mastered_end"`
	DomainsStart     int                    `json:"domains_start"`
	DomainsEnd       int                    `json:"domains_end"`
	AccuracyStartPct *float64               `json:"accuracy_start_pct,omitempty"`
	AccuracyEndPct   *float64               `json:"accuracy_end_pct,omitempty"`
	FSRSStartPct     *float64               `json:"fsrs_start_pct,omitempty"`
	FSRSEndPct       *float64               `json:"fsrs_end_pct,omitempty"`
	ProofsSolvedYear int                    `json:"proofs_solved_year"`
	Metrics          []TransformationMetric `json:"metrics,omitempty"`
}

// TimelineMilestone is one verifiable chronological learning milestone in the year.
type TimelineMilestone struct {
	Date   string `json:"date"`
	Kind   string `json:"kind"` // "first_domain_mastery" | "domain_transition" | "first_proof" | "fsrs_recovery" | "accuracy_milestone"
	Title  string `json:"title"`
	Detail string `json:"detail"`
	Domain string `json:"domain,omitempty"`
}

// AchievementHighlight is one verified standout achievement with date and evidence.
type AchievementHighlight struct {
	Key     string `json:"key"`
	Title   string `json:"title"`
	Value   string `json:"value"`
	Detail  string `json:"detail"`
	Date    string `json:"date,omitempty"`
	EndDate string `json:"end_date,omitempty"`
	Domain  string `json:"domain,omitempty"`
}

// AchievementsSummary groups verifiable standout achievements. Any field lacking
// real data is omitted cleanly under the Sparse-User Contract.
type AchievementsSummary struct {
	HardestConceptMastered *AchievementHighlight `json:"hardest_concept_mastered,omitempty"`
	MostAdvancedDomain     *AchievementHighlight `json:"most_advanced_domain,omitempty"`
	GreatestAccuracyGain   *AchievementHighlight `json:"greatest_accuracy_gain,omitempty"`
	LongestStreak          *AchievementHighlight `json:"longest_streak,omitempty"`
	ReturnAfterBreak       *AchievementHighlight `json:"return_after_break,omitempty"`
	MostActiveMonth        *AchievementHighlight `json:"most_active_month,omitempty"`
	MostProductiveWeek     *AchievementHighlight `json:"most_productive_week,omitempty"`
	HardestFSRSRecovery    *AchievementHighlight `json:"hardest_fsrs_recovery,omitempty"`
	FirstProofCompleted    *AchievementHighlight `json:"first_proof_completed,omitempty"`
	FirstNewDomainMastery  *AchievementHighlight `json:"first_new_domain_mastery,omitempty"`
}

// FrontierConcept is one unlocked unmastered concept reachable from the learner's
// demonstrated prerequisite mastery in the DAG.
type FrontierConcept struct {
	ConceptID    string   `json:"concept_id"`
	Label        string   `json:"label"`
	Domain       string   `json:"domain"`
	PrereqLabels []string `json:"prereq_labels,omitempty"`
}

// FrontierRecommendation is a deterministic, DAG-reachable next mathematical
// frontier backed by prerequisite mastery and FSRS stability evidence.
type FrontierRecommendation struct {
	Domain              string            `json:"domain"`
	DomainLabel         string            `json:"domain_label"`
	Explanation         string            `json:"explanation"`
	Evidence            string            `json:"evidence"`
	ReadyConcepts       []FrontierConcept `json:"ready_concepts"`
	MasteredPrereqCount int               `json:"mastered_prereq_count"`
	SupportingDomains   []string          `json:"supporting_domains,omitempty"`
	WeakPrereqNote      string            `json:"weak_prereq_note,omitempty"`
}

// FSRSSummary aggregates verified spaced-repetition review and recovery metrics.
type FSRSSummary struct {
	ReviewsCompleted    int     `json:"reviews_completed"`
	RetentionPct        float64 `json:"retention_pct"`
	LapsesRecovered     int     `json:"lapses_recovered"`
	OverdueRescues      int     `json:"overdue_rescues"`
	AvgStabilityGain    float64 `json:"avg_stability_gain"`
	CompletedReviewRuns int     `json:"completed_review_runs"`
}

// ProofSummary captures verified Reasoning Lab and curriculum proof work.
type ProofSummary struct {
	ReasoningAttempts       int `json:"reasoning_attempts"`
	ReasoningSolved         int `json:"reasoning_solved"`
	DistinctExercisesSolved int `json:"distinct_exercises_solved"`
	FormalProofsSolved      int `json:"formal_proofs_solved"`
	ProofOrderSolved        int `json:"proof_order_solved"`
	AssumptionsSolved       int `json:"assumptions_solved"`
	CounterexamplesSolved   int `json:"counterexamples_solved"`
	CurriculumProofAttempts int `json:"curriculum_proof_attempts"`
	BestScore               int `json:"best_score"`
}

// AssessmentSummary counts verified quizzes, diagnostics and Socratic sessions.
type AssessmentSummary struct {
	DiagnosticsCompleted   int `json:"diagnostics_completed"`
	DiagnosticQuestions    int `json:"diagnostic_questions"`
	TimedQuizzesCompleted  int `json:"timed_quizzes_completed"`
	MasteryChecksCompleted int `json:"mastery_checks_completed"`
	SocraticSessions       int `json:"socratic_sessions"`
}

// EarnedTitle is one permanent competitive title earned by the learner.
type EarnedTitle struct {
	TitleKey  string `json:"title_key"`
	Label     string `json:"label"`
	BoardKind string `json:"board_kind"`
	PeriodKey string `json:"period_key"`
	Rank      int    `json:"rank"`
	XP        int    `json:"xp"`
	SharedTie bool   `json:"shared_tie"`
	AwardedAt string `json:"awarded_at"`
}

// LeadershipMilestone records one verified competitive event on the leadership timeline.
type LeadershipMilestone struct {
	Date      string `json:"date"`
	Kind      string `json:"kind"` // "top10_entry" | "top3_entry" | "rank1_reached" | "title_earned" | "league_podium" | "league_promotion"
	BoardKind string `json:"board_kind"`
	Title     string `json:"title"`
	Detail    string `json:"detail"`
	Rank      int    `json:"rank,omitempty"`
}

// CompetitiveSummary holds verified annual rank, weekly league journey and
// forward-looking periodic leaderboard history.
type CompetitiveSummary struct {
	HiddenByPrivacy         bool                  `json:"hidden_by_privacy"`
	AnnualRank              int                   `json:"annual_rank"`
	AnnualTiedCount         int                   `json:"annual_tied_count"`
	CohortSize              int                   `json:"cohort_size"`
	TopPercentile           float64               `json:"top_percentile"` // e.g. 5.0 means Top 5%
	LeagueWeeksCompeted     int                   `json:"league_weeks_competed"`
	PeakLeagueTier          string                `json:"peak_league_tier,omitempty"`
	LeaguePromotions        int                   `json:"league_promotions"`
	LeagueRelegations       int                   `json:"league_relegations"`
	LeaguePodiums           int                   `json:"league_podiums"`
	BestWeekXP              int                   `json:"best_week_xp"`
	BestWeekKey             string                `json:"best_week_key,omitempty"`
	Titles                  []EarnedTitle         `json:"titles"`
	DaysAtRank1             int                   `json:"days_at_rank_1"`
	ConsecutiveDaysAtRank1  int                   `json:"consecutive_days_at_rank_1,omitempty"`
	DaysInTop10             int                   `json:"days_in_top_10"`
	ConsecutiveDaysInTop10  int                   `json:"consecutive_days_in_top_10,omitempty"`
	PeakAllTimeRank         int                   `json:"peak_all_time_rank,omitempty"`
	PeakMonthlyRank         int                   `json:"peak_monthly_rank,omitempty"`
	PeakWeeklyRank          int                   `json:"peak_weekly_rank,omitempty"`
	TrackedSnapshotDays     int                   `json:"tracked_snapshot_days"`
	MeasurementResolution   string                `json:"measurement_resolution,omitempty"`
	TrackingStartedAt       string                `json:"tracking_started_at,omitempty"`
	SnapshotInstrumentation string                `json:"snapshot_instrumentation,omitempty"`
	LeadershipTimeline      []LeadershipMilestone `json:"leadership_timeline,omitempty"`
}

// Archetype is a deterministic, rule-based summary of the learner's 2026 style.
type Archetype struct {
	ID                 string             `json:"id"`
	Title              string             `json:"title"`
	Tagline            string             `json:"tagline"`
	Evidence           string             `json:"evidence"`
	SecondaryStrengths []string           `json:"secondary_strengths,omitempty"`
	SupportingMetrics  map[string]float64 `json:"supporting_metrics,omitempty"`
	IsLightFallback    bool               `json:"is_light_fallback,omitempty"`
}

// Payload is the complete frozen Wrapped document for one learner and year.
type Payload struct {
	Year               int                     `json:"year"`
	CalculationVersion int                     `json:"calculation_version"`
	Eligibility        string                  `json:"eligibility"`
	IsGuest            bool                    `json:"is_guest"`
	IsPartialYear      bool                    `json:"is_partial_year"`
	WindowStart        string                  `json:"window_start"`
	WindowEnd          string                  `json:"window_end"`
	GeneratedAt        string                  `json:"generated_at"`
	Identity           IdentitySummary         `json:"identity"`
	PersonalHeadline   string                  `json:"personal_headline,omitempty"`
	Headline           HeadlineStats           `json:"headline"`
	StudyRhythm        *StudyRhythm            `json:"study_rhythm,omitempty"`
	MonthlySeries      []MonthlyPoint          `json:"monthly_series"`
	ActivityHeatmap    []DailyPoint            `json:"activity_heatmap"`
	Domains            DomainSummary           `json:"domains"`
	Mastery            MasterySummary          `json:"mastery"`
	Transformation     *TransformationSummary  `json:"transformation,omitempty"`
	Timeline           []TimelineMilestone     `json:"timeline,omitempty"`
	Achievements       *AchievementsSummary    `json:"achievements,omitempty"`
	Frontier           *FrontierRecommendation `json:"frontier,omitempty"`
	FSRS               FSRSSummary             `json:"fsrs"`
	Proofs             ProofSummary            `json:"proofs"`
	Assessments        AssessmentSummary       `json:"assessments"`
	Competitive        CompetitiveSummary      `json:"competitive"`
	Archetype          *Archetype              `json:"archetype,omitempty"`
	AvailableChapters  []string                `json:"available_chapters"`
	UnavailableNotes   []string                `json:"unavailable_notes"`
}

// PublicSharePayload is the privacy-scrubbed projection served by
// GET /api/wrapped/share/{token}. It contains only user-approved celebratory
// aggregates and never exposes account IDs, emails, raw attempts or weaknesses.
type PublicSharePayload struct {
	Year             int                     `json:"year"`
	Eligibility      string                  `json:"eligibility"`
	IsPartialYear    bool                    `json:"is_partial_year"`
	WindowStart      string                  `json:"window_start"`
	WindowEnd        string                  `json:"window_end"`
	DisplayName      string                  `json:"display_name"`
	Level            string                  `json:"level"`
	AvatarURL        string                  `json:"avatar_url,omitempty"`
	AvatarDicebear   *AvatarDicebearPick     `json:"avatar_dicebear,omitempty"`
	AvatarPreset     *int                    `json:"avatar_preset,omitempty"`
	LeagueTier       string                  `json:"league_tier,omitempty"`
	Anonymous        bool                    `json:"anonymous"`
	ApprovedSections []string                `json:"approved_sections"`
	PersonalHeadline string                  `json:"personal_headline,omitempty"`
	Headline         *HeadlineStats          `json:"headline,omitempty"`
	StudyRhythm      *StudyRhythm            `json:"study_rhythm,omitempty"`
	Mastery          *MasterySummary         `json:"mastery,omitempty"`
	ActivityHeatmap  []DailyPoint            `json:"activity_heatmap,omitempty"`
	Archetype        *Archetype              `json:"archetype,omitempty"`
	Domains          *DomainSummary          `json:"domains,omitempty"`
	Transformation   *TransformationSummary  `json:"transformation,omitempty"`
	Achievements     *AchievementsSummary    `json:"achievements,omitempty"`
	Frontier         *FrontierRecommendation `json:"frontier,omitempty"`
	FSRS             *FSRSSummary            `json:"fsrs,omitempty"`
	Proofs           *ProofSummary           `json:"proofs,omitempty"`
	Competitive      *CompetitiveSummary     `json:"competitive,omitempty"`
	MonthlySeries    []MonthlyPoint          `json:"monthly_series,omitempty"`
}
