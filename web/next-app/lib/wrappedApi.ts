import { API_BASE } from './apiBase'
import { authedFetch } from './auth'

export type WrappedEligibility = 'full' | 'light' | 'ineligible'

export interface WrappedAvatarDicebear {
  style: string
  seed: string
}

export interface WrappedIdentity {
  display_name: string
  username?: string
  level: string
  leaderboard_privacy: 'named' | 'anonymous' | 'hidden' | string
  avatar_url?: string
  avatar_dicebear?: WrappedAvatarDicebear
  avatar_preset?: number | null
  league_tier?: string
}

export interface WrappedHeadline {
  net_xp: number
  gross_xp: number
  total_attempts: number
  correct_attempts: number
  accuracy_pct: number
  concepts_mastered: number
  active_days: number
  consistency_pct?: number
  longest_streak_days: number
  longest_streak_start?: string
  longest_streak_end?: string
  active_answer_minutes: number
  days_met_daily_goal: number
  daily_xp_goal: number
}

export interface WrappedMonthlyPoint {
  month: number
  label: string
  attempts: number
  correct: number
  accuracy_pct?: number
  net_xp: number
  mastered: number
  active_days: number
  top_domain?: string
}

export interface WrappedDailyPoint {
  date: string
  attempts: number
  correct: number
}

export interface WrappedDomainStat {
  domain: string
  label: string
  attempts: number
  correct: number
  accuracy_pct: number
  mastered_in_year: number
  total_concepts: number
}

export interface WrappedDomainSummary {
  top_domain?: string
  top_domain_label?: string
  domains_explored: number
  breakdown: WrappedDomainStat[]
}

export interface WrappedComeback {
  concept_id: string
  label: string
  domain: string
  misses_before: number
  mastered_at_date: string
}

export interface WrappedStudyRhythm {
  peak_weekday: string
  peak_weekday_attempts: number
  weekday_counts: number[]
  peak_hour_utc: number
  chronotype: string
  chronotype_detail: string
}

export interface WrappedMasterySummary {
  mastered_in_year: number
  total_mastered_all_time: number
  first_try_masteries?: number
  comeback?: WrappedComeback
}

export interface WrappedTransformationMetric {
  key: string
  label: string
  start_val: number
  end_val: number
  delta: number
  unit: 'count' | 'pct' | string
}

export interface WrappedTransformationSummary {
  available: boolean
  unavailable_note?: string
  baseline_kind?: 'start_of_year' | 'early_vs_late_year' | string
  baseline_label?: string
  end_label?: string
  mastered_start: number
  mastered_end: number
  domains_start: number
  domains_end: number
  accuracy_start_pct?: number
  accuracy_end_pct?: number
  fsrs_start_pct?: number
  fsrs_end_pct?: number
  proofs_solved_year: number
  metrics?: WrappedTransformationMetric[]
}

export interface WrappedTimelineMilestone {
  date: string
  kind: string
  title: string
  detail: string
  domain?: string
}

export interface WrappedAchievementHighlight {
  key: string
  title: string
  value: string
  detail: string
  date?: string
  end_date?: string
  domain?: string
}

export interface WrappedAchievementsSummary {
  hardest_concept_mastered?: WrappedAchievementHighlight
  most_advanced_domain?: WrappedAchievementHighlight
  greatest_accuracy_gain?: WrappedAchievementHighlight
  longest_streak?: WrappedAchievementHighlight
  return_after_break?: WrappedAchievementHighlight
  most_active_month?: WrappedAchievementHighlight
  most_productive_week?: WrappedAchievementHighlight
  hardest_fsrs_recovery?: WrappedAchievementHighlight
  first_proof_completed?: WrappedAchievementHighlight
  first_new_domain_mastery?: WrappedAchievementHighlight
}

export interface WrappedFrontierConcept {
  concept_id: string
  label: string
  domain: string
  prereq_labels?: string[]
}

export interface WrappedFrontierRecommendation {
  domain: string
  domain_label: string
  explanation: string
  evidence: string
  ready_concepts: WrappedFrontierConcept[]
  mastered_prereq_count: number
  supporting_domains?: string[]
  weak_prereq_note?: string
}

export interface WrappedFSRSSummary {
  reviews_completed: number
  retention_pct: number
  lapses_recovered: number
  overdue_rescues: number
  avg_stability_gain: number
  completed_review_runs: number
}

export interface WrappedProofSummary {
  reasoning_attempts: number
  reasoning_solved: number
  distinct_exercises_solved: number
  formal_proofs_solved: number
  proof_order_solved: number
  assumptions_solved: number
  counterexamples_solved: number
  curriculum_proof_attempts: number
  best_score: number
}

export interface WrappedAssessmentSummary {
  diagnostics_completed: number
  diagnostic_questions: number
  timed_quizzes_completed: number
  mastery_checks_completed: number
  socratic_sessions: number
}

export interface WrappedEarnedTitle {
  title_key: string
  label: string
  board_kind: string
  period_key: string
  rank: number
  xp: number
  shared_tie: boolean
  awarded_at: string
}

export interface WrappedLeadershipMilestone {
  date: string
  kind: string
  board_kind: string
  title: string
  detail: string
  rank?: number
}

export interface WrappedCompetitiveSummary {
  hidden_by_privacy: boolean
  annual_rank: number
  annual_tied_count: number
  cohort_size: number
  top_percentile: number
  league_weeks_competed: number
  peak_league_tier?: string
  league_promotions: number
  league_relegations: number
  league_podiums: number
  best_week_xp: number
  best_week_key?: string
  titles: WrappedEarnedTitle[]
  days_at_rank_1: number
  consecutive_days_at_rank_1?: number
  days_in_top_10: number
  consecutive_days_in_top_10?: number
  peak_all_time_rank?: number
  peak_monthly_rank?: number
  peak_weekly_rank?: number
  tracked_snapshot_days: number
  measurement_resolution?: string
  tracking_started_at?: string
  snapshot_instrumentation?: string
  leadership_timeline?: WrappedLeadershipMilestone[]
}

export interface WrappedArchetype {
  id: string
  title: string
  tagline: string
  evidence: string
  secondary_strengths?: string[]
  supporting_metrics?: Record<string, number>
  is_light_fallback?: boolean
}

export interface WrappedPayload {
  year: number
  calculation_version: number
  eligibility: WrappedEligibility
  is_guest: boolean
  is_partial_year: boolean
  window_start: string
  window_end: string
  generated_at: string
  identity: WrappedIdentity
  personal_headline?: string
  headline: WrappedHeadline
  study_rhythm?: WrappedStudyRhythm
  monthly_series: WrappedMonthlyPoint[]
  activity_heatmap: WrappedDailyPoint[]
  domains: WrappedDomainSummary
  mastery: WrappedMasterySummary
  transformation?: WrappedTransformationSummary
  timeline?: WrappedTimelineMilestone[]
  achievements?: WrappedAchievementsSummary
  frontier?: WrappedFrontierRecommendation
  fsrs: WrappedFSRSSummary
  proofs: WrappedProofSummary
  assessments: WrappedAssessmentSummary
  competitive: WrappedCompetitiveSummary
  archetype?: WrappedArchetype
  available_chapters: string[]
  unavailable_notes: string[]
}

export interface WrappedShareState {
  enabled: boolean
  token: string
  approved_sections: string[]
  can_share_link: boolean
}

export interface WrappedCampaignMeta {
  year: number
  status: string
  calculation_version: number
  window_start: string
  window_end: string
  frozen_at?: string
  frozen_by?: string
  published_at?: string
  published_by?: string
  featured_in_nav?: boolean
  updated_at?: string
}

export interface WrappedResponse {
  available: boolean
  year: number
  status?: string
  campaign?: WrappedCampaignMeta
  wrapped?: WrappedPayload
  share?: WrappedShareState
}

export interface WrappedPublicShare {
  year: number
  eligibility: WrappedEligibility
  is_partial_year: boolean
  window_start: string
  window_end: string
  display_name: string
  level: string
  avatar_url?: string
  avatar_dicebear?: WrappedAvatarDicebear
  avatar_preset?: number | null
  league_tier?: string
  anonymous: boolean
  approved_sections: string[]
  personal_headline?: string
  headline?: WrappedHeadline
  study_rhythm?: WrappedStudyRhythm
  mastery?: WrappedMasterySummary
  activity_heatmap?: WrappedDailyPoint[]
  archetype?: WrappedArchetype
  domains?: WrappedDomainSummary
  transformation?: WrappedTransformationSummary
  achievements?: WrappedAchievementsSummary
  frontier?: WrappedFrontierRecommendation
  fsrs?: WrappedFSRSSummary
  proofs?: WrappedProofSummary
  competitive?: WrappedCompetitiveSummary
  monthly_series?: WrappedMonthlyPoint[]
}

export interface LeaderboardHistorySnapshot {
  board_kind: string
  period_key: string
  snapshot_date: string
  rank: number
  xp: number
  tied_count: number
  captured_at: string
}

export interface LeaderboardHistoryResponse {
  hidden_by_privacy: boolean
  started_at: string
  titles: WrappedEarnedTitle[]
  snapshots: LeaderboardHistorySnapshot[]
}

export interface AdminWrappedCoverage {
  year: number
  total_snapshots: number
  full_count: number
  light_count: number
  ineligible_count: number
  guest_count: number
  shared_count: number
  current_version: number
  stale_version_rows: number
}

export interface AdminWrappedCohortSummary {
  eligible_learners: number
  active_learners: number
  ranked_learners: number
  median_xp: number
  p75_xp: number
  p90_xp: number
  p95_xp: number
  p99_xp: number
  total_platform_attempts: number
  total_platform_xp: number
  total_platform_mastered: number
  frozen_at: string
}

export interface AdminLeaderboardRecord {
  record_key: string
  scope: string
  student_id?: string
  board_kind?: string
  period_key?: string
  metric_value: number
  detail_json: string
  recorded_at: string
  updated_at: string
}

export interface AdminLeaderboardTitle {
  id: string
  student_id: string
  title_key: string
  label: string
  board_kind: string
  period_key: string
  rank: number
  xp: number
  shared_tie: boolean
  awarded_at: string
  revoked_at?: string
  revoked_by?: string
  revoke_reason?: string
}

export interface AdminLeaderboardCorrection {
  id: string
  correction_type: 'disqualify_account' | 'record_correction' | 'ranking_note' | string
  board_kind?: string
  period_key?: string
  student_id?: string
  record_key?: string
  original_json: string
  corrected_json: string
  reason: string
  created_by: string
  created_at: string
  active: boolean
}

export interface AdminWrappedHealth {
  stale_version_rows: number
  corrupt_payload_rows: number
  missing_instrumentation: boolean
  revoked_titles_count: number
  corrections_count: number
  active_share_links: number
  integrity_warnings: string[]
}

export interface AdminWrappedOverview {
  year: number
  campaign: WrappedCampaignMeta | null
  campaigns: WrappedCampaignMeta[]
  coverage: AdminWrappedCoverage
  cohort: AdminWrappedCohortSummary | null
  leaderboard_history: {
    started_at: string
    records: AdminLeaderboardRecord[]
    titles?: AdminLeaderboardTitle[]
    corrections?: AdminLeaderboardCorrection[]
  }
  health?: AdminWrappedHealth
}

export interface AdminLeaderboardSnapshotResult {
  snapshot_date: string
  captured_at: string
  snapshots_inserted: number
  titles_awarded: number
  instrumentation_set: boolean
}

async function readAPIError(res: Response, fallback: string): Promise<Error> {
  try {
    const body = (await res.json()) as { error?: string }
    if (body && typeof body.error === 'string' && body.error.trim()) {
      return new Error(body.error)
    }
  } catch {
    /* ignore */
  }
  return new Error(`${fallback} (${res.status})`)
}

export async function getWrapped(year = 2026): Promise<WrappedResponse> {
  const res = await authedFetch(`${API_BASE}/api/wrapped?year=${encodeURIComponent(String(year))}`, {
    cache: 'no-store',
  })
  if (!res.ok) throw await readAPIError(res, 'Could not load Mathua Wrapped')
  return (await res.json()) as WrappedResponse
}

export async function updateWrappedShare(params: {
  year: number
  enabled: boolean
  rotate?: boolean
  approved_sections?: string[]
}): Promise<{ year: number; enabled: boolean; token: string; approved_sections: string[] }> {
  const res = await authedFetch(`${API_BASE}/api/wrapped/share`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  if (!res.ok) throw await readAPIError(res, 'Could not update share settings')
  return (await res.json()) as { year: number; enabled: boolean; token: string; approved_sections: string[] }
}

export async function getPublicWrappedShare(token: string): Promise<WrappedPublicShare | null> {
  const res = await fetch(`${API_BASE}/api/wrapped/share/${encodeURIComponent(token)}`, {
    cache: 'no-store',
  })
  if (res.status === 404) return null
  if (!res.ok) throw await readAPIError(res, 'Could not load shared Wrapped card')
  return (await res.json()) as WrappedPublicShare
}

export async function getLeaderboardHistory(board?: string): Promise<LeaderboardHistoryResponse> {
  const qs = board ? `?board=${encodeURIComponent(board)}` : ''
  const res = await authedFetch(`${API_BASE}/api/leaderboard/history${qs}`, { cache: 'no-store' })
  if (!res.ok) throw await readAPIError(res, 'Could not load leaderboard history')
  return (await res.json()) as LeaderboardHistoryResponse
}

export async function getAdminWrapped(year = 2026): Promise<AdminWrappedOverview> {
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped?year=${encodeURIComponent(String(year))}`, {
    cache: 'no-store',
  })
  if (!res.ok) throw await readAPIError(res, 'Could not load admin Wrapped status')
  return (await res.json()) as AdminWrappedOverview
}

export async function freezeAdminWrapped(year: number, refreeze = false): Promise<{
  campaign: WrappedCampaignMeta
  ranked_learners: number
  eligible_learners: number
  annual_titles_awarded: number
}> {
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped/freeze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ year, refreeze }),
  })
  if (!res.ok) throw await readAPIError(res, 'Could not freeze Wrapped campaign')
  return (await res.json()) as {
    campaign: WrappedCampaignMeta
    ranked_learners: number
    eligible_learners: number
    annual_titles_awarded: number
  }
}

export async function publishAdminWrapped(
  year: number,
  published?: boolean,
  featuredInNav?: boolean,
): Promise<{ campaign: WrappedCampaignMeta }> {
  const body: { year: number; published?: boolean; featured_in_nav?: boolean } = { year }
  if (published !== undefined) body.published = published
  if (featuredInNav !== undefined) body.featured_in_nav = featuredInNav
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!res.ok) throw await readAPIError(res, 'Could not update publication status')
  return (await res.json()) as { campaign: WrappedCampaignMeta }
}

export async function previewAdminWrapped(year: number, query: string): Promise<{
  year: number
  student_id: string
  wrapped: WrappedPayload
}> {
  const res = await authedFetch(
    `${API_BASE}/api/admin/wrapped/preview?year=${encodeURIComponent(String(year))}&q=${encodeURIComponent(query)}`,
    { cache: 'no-store' },
  )
  if (!res.ok) throw await readAPIError(res, 'Could not load learner preview')
  return (await res.json()) as { year: number; student_id: string; wrapped: WrappedPayload }
}

export async function runAdminLeaderboardSnapshot(): Promise<AdminLeaderboardSnapshotResult> {
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped/leaderboard-snapshot`, {
    method: 'POST',
  })
  if (!res.ok) throw await readAPIError(res, 'Could not run leaderboard snapshot')
  return (await res.json()) as AdminLeaderboardSnapshotResult
}

export async function regenerateAdminWrapped(params: {
  year: number
  q: string
  reason?: string
}): Promise<{
  year: number
  student_id: string
  calculation_version: number
  eligibility: string
  annual_xp: number
  annual_rank: number
  computed_at: string
  wrapped: WrappedPayload
}> {
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped/regenerate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  if (!res.ok) throw await readAPIError(res, 'Could not regenerate learner snapshot')
  return (await res.json()) as {
    year: number
    student_id: string
    calculation_version: number
    eligibility: string
    annual_xp: number
    annual_rank: number
    computed_at: string
    wrapped: WrappedPayload
  }
}

export async function revokeAdminWrappedTitle(titleId: string, reason: string): Promise<{ title: AdminLeaderboardTitle }> {
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped/titles/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title_id: titleId, reason }),
  })
  if (!res.ok) throw await readAPIError(res, 'Could not revoke leaderboard title')
  return (await res.json()) as { title: AdminLeaderboardTitle }
}

export async function recordAdminLeaderboardCorrection(params: {
  correction_type: 'disqualify_account' | 'record_correction' | 'ranking_note'
  board_kind?: string
  period_key?: string
  q?: string
  record_key?: string
  corrected_value?: number
  reason: string
}): Promise<{ correction: AdminLeaderboardCorrection }> {
  const res = await authedFetch(`${API_BASE}/api/admin/wrapped/leaderboard-corrections`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  })
  if (!res.ok) throw await readAPIError(res, 'Could not record leaderboard correction')
  return (await res.json()) as { correction: AdminLeaderboardCorrection }
}
