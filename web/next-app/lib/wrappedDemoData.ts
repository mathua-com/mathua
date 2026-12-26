import type { WrappedDailyPoint, WrappedPayload, WrappedShareState } from './wrappedApi'

/**
 * Generates a clearly labeled fictional sample Wrapped payload for `/wrapped?demo=1`
 * so prospective or logged-out visitors can explore Play Story, the original
 * soundtrack, Card Theater and Full Report before signing up.
 */
function buildDemoHeatmap(year: number): WrappedDailyPoint[] {
  const pts: WrappedDailyPoint[] = []
  const start = Date.UTC(year, 0, 3)
  const end = Date.UTC(year, 11, 24)
  const streakStart = Date.UTC(year, 9, 5)
  const streakEnd = Date.UTC(year, 9, 20)
  for (let t = start; t <= end; t += 86400000) {
    const dt = new Date(t)
    const m = dt.getUTCMonth() + 1
    const day = dt.getUTCDate()
    const wd = dt.getUTCDay()
    const inStreak = t >= streakStart && t <= streakEnd
    const active =
      inStreak ||
      ((wd === 1 || wd === 3 || wd === 5) && (day + m * 3) % 3 !== 0) ||
      ((wd === 2 || wd === 4) && (day + m * 5) % 4 === 0) ||
      ((wd === 0 || wd === 6) && (day + m * 7) % 5 === 0)
    if (!active) continue
    const attempts = inStreak
      ? 8 + ((day * 3) % 6)
      : m === 3 || m === 6 || m === 10 || m === 12
        ? 4 + ((day * 5) % 6)
        : 2 + ((day * 7 + m) % 4)
    const correct = Math.max(1, Math.round(attempts * 0.84))
    const iso = dt.toISOString().slice(0, 10)
    pts.push({ date: iso, attempts, correct })
  }
  return pts
}

export function buildDemoWrappedPayload(year = 2026): {
  payload: WrappedPayload
  share: WrappedShareState
} {
  const heatmap = buildDemoHeatmap(year)
  const payload: WrappedPayload = {
    year,
    calculation_version: 4,
    eligibility: 'full',
    is_guest: false,
    is_partial_year: false,
    window_start: `${year}-01-01T00:00:00Z`,
    window_end: `${year}-12-31T23:59:59Z`,
    generated_at: `${year}-12-26T00:00:00Z`,
    personal_headline: '157 days you showed up, with a 16-day run and 8 proofs solved.',
    identity: {
      display_name: 'Emmy Noether',
      username: 'emmy',
      level: 'Scholar',
      leaderboard_privacy: 'named',
      avatar_dicebear: { style: 'lorelei', seed: 'emmy-noether-platinum-2026' },
      league_tier: 'platinum',
    },
    study_rhythm: {
      peak_weekday: 'Monday',
      peak_weekday_attempts: 182,
      weekday_counts: [182, 92, 148, 86, 124, 56, 48],
      peak_hour_utc: 20,
      chronotype: 'Evening Builder',
      chronotype_detail: '78% of your attempts landed between 17:00 and 22:59 UTC, peaking on Mondays.',
    },
    headline: {
      net_xp: 16020,
      gross_xp: 16020,
      total_attempts: 736,
      correct_attempts: 617,
      accuracy_pct: 83.8,
      concepts_mastered: 23,
      active_days: 157,
      consistency_pct: 43.7,
      longest_streak_days: 16,
      longest_streak_start: `${year}-10-05`,
      longest_streak_end: `${year}-10-20`,
      active_answer_minutes: 393,
      days_met_daily_goal: 138,
      daily_xp_goal: 50,
    },
    mastery: {
      total_mastered_all_time: 107,
      mastered_in_year: 23,
      first_try_masteries: 9,
      comeback: {
        concept_id: 'prob.cond.multiplication',
        label: 'The multiplication rule',
        domain: 'probability',
        misses_before: 14,
        mastered_at_date: `${year}-08-19`,
      },
    },
    domains: {
      top_domain: 'linear_algebra',
      top_domain_label: 'Linear Algebra',
      domains_explored: 4,
      breakdown: [
        { domain: 'linear_algebra', label: 'Linear Algebra', attempts: 312, correct: 268, accuracy_pct: 85.9, mastered_in_year: 14, total_concepts: 64 },
        { domain: 'calculus_1', label: 'Calculus I', attempts: 244, correct: 206, accuracy_pct: 84.4, mastered_in_year: 5, total_concepts: 72 },
        { domain: 'probability', label: 'Probability Theory', attempts: 108, correct: 84, accuracy_pct: 77.8, mastered_in_year: 2, total_concepts: 48 },
        { domain: 'algebra', label: 'Algebra', attempts: 72, correct: 59, accuracy_pct: 81.9, mastered_in_year: 2, total_concepts: 90 },
      ],
    },
    monthly_series: [
      { month: 1, label: 'Jan', attempts: 42, correct: 32, accuracy_pct: 76.2, net_xp: 880, mastered: 1, active_days: 10 },
      { month: 2, label: 'Feb', attempts: 48, correct: 38, accuracy_pct: 79.2, net_xp: 1020, mastered: 2, active_days: 11 },
      { month: 3, label: 'Mar', attempts: 78, correct: 64, accuracy_pct: 82.1, net_xp: 1690, mastered: 3, active_days: 15 },
      { month: 4, label: 'Apr', attempts: 38, correct: 31, accuracy_pct: 81.6, net_xp: 840, mastered: 1, active_days: 9 },
      { month: 5, label: 'May', attempts: 44, correct: 37, accuracy_pct: 84.1, net_xp: 960, mastered: 2, active_days: 11 },
      { month: 6, label: 'Jun', attempts: 84, correct: 71, accuracy_pct: 84.5, net_xp: 1840, mastered: 3, active_days: 17 },
      { month: 7, label: 'Jul', attempts: 42, correct: 35, accuracy_pct: 83.3, net_xp: 920, mastered: 1, active_days: 10 },
      { month: 8, label: 'Aug', attempts: 40, correct: 34, accuracy_pct: 85.0, net_xp: 890, mastered: 2, active_days: 10 },
      { month: 9, label: 'Sep', attempts: 36, correct: 31, accuracy_pct: 86.1, net_xp: 820, mastered: 1, active_days: 9 },
      { month: 10, label: 'Oct', attempts: 186, correct: 161, accuracy_pct: 86.6, net_xp: 4040, mastered: 5, active_days: 26 },
      { month: 11, label: 'Nov', attempts: 44, correct: 38, accuracy_pct: 86.4, net_xp: 960, mastered: 1, active_days: 14 },
      { month: 12, label: 'Dec', attempts: 54, correct: 45, accuracy_pct: 83.3, net_xp: 1160, mastered: 1, active_days: 15 },
    ],
    activity_heatmap: heatmap,
    timeline: [
      {
        date: `${year}-03-12`,
        kind: 'first_proof',
        title: 'First Reasoning Lab proof',
        detail: 'Solved a formal proof with a score of 96/100.',
        domain: 'calculus_1',
      },
      {
        date: `${year}-06-18`,
        kind: 'domain_shift',
        title: 'Expanded into Linear Algebra',
        detail: 'Mastered vector spaces, matrix transformations and determinants.',
        domain: 'linear_algebra',
      },
      {
        date: `${year}-10-20`,
        kind: 'streak',
        title: '16-day peak streak',
        detail: 'Showed up every UTC day from October 5 through October 20.',
      },
    ],
    transformation: {
      available: true,
      baseline_kind: 'start_of_year',
      baseline_label: 'Start of year',
      end_label: 'End of period',
      mastered_start: 84,
      mastered_end: 107,
      domains_start: 5,
      domains_end: 8,
      accuracy_start_pct: 77.4,
      accuracy_end_pct: 85.8,
      proofs_solved_year: 8,
      metrics: [
        { key: 'mastered', label: 'Concepts mastered', start_val: 84, end_val: 107, delta: 23, unit: 'count' },
        { key: 'domains', label: 'Mastered domains', start_val: 5, end_val: 8, delta: 3, unit: 'count' },
        { key: 'accuracy', label: 'Practice accuracy', start_val: 77.4, end_val: 85.8, delta: 8.4, unit: 'pct' },
      ],
    },
    achievements: {
      hardest_concept_mastered: {
        key: 'hardest_concept',
        title: 'Hardest Concept Mastered',
        value: 'Eigenvalues and eigenvectors',
        detail: 'Prerequisite depth 34 · Mastered on 2026-10-14',
        date: `${year}-10-14`,
        domain: 'linear_algebra',
      },
      most_advanced_domain: {
        key: 'most_advanced_domain',
        title: 'Most Advanced Domain Reached',
        value: 'Linear Algebra',
        detail: '14 concepts mastered in 2026 at 85.9% accuracy.',
        date: `${year}-10-14`,
        domain: 'linear_algebra',
      },
      greatest_accuracy_gain: {
        key: 'accuracy_gain',
        title: 'Greatest Accuracy Improvement',
        value: '+8.4%',
        detail: 'Rose from 77.4% in your first half to 85.8% in your second half.',
        date: `${year}-12-24`,
      },
      hardest_fsrs_recovery: {
        key: 'fsrs_recovery',
        title: 'Hardest Memory Recovery',
        value: 'Continuity of composite functions',
        detail: 'Recovered under FSRS spaced review after a lapse.',
        date: `${year}-05-10`,
        domain: 'calculus_1',
      },
      first_proof_completed: {
        key: 'first_proof',
        title: 'First Reasoning Lab Proof',
        value: 'Formal Proof',
        detail: 'Solved on 2026-03-12 with a score of 96/100.',
        date: `${year}-03-12`,
      },
    },
    frontier: {
      domain: 'differential_equations',
      domain_label: 'Differential Equations',
      explanation: 'You built strong foundations in Linear Algebra and Calculus I. Differential Equations is your next frontier.',
      evidence: '12 concept(s) in Differential Equations have all prerequisites satisfied.',
      mastered_prereq_count: 14,
      supporting_domains: ['Linear Algebra', 'Calculus I'],
      ready_concepts: [
        { concept_id: 'de.first_order', label: 'Separable differential equations', domain: 'differential_equations' },
        { concept_id: 'de.linear_systems', label: 'Eigenvalue solutions of linear systems', domain: 'differential_equations' },
        { concept_id: 'de.phase_planes', label: 'Phase portraits and stability', domain: 'differential_equations' },
      ],
    },
    fsrs: {
      reviews_completed: 24,
      retention_pct: 83.3,
      lapses_recovered: 4,
      overdue_rescues: 3,
      avg_stability_gain: 8.2,
      completed_review_runs: 6,
    },
    proofs: {
      reasoning_attempts: 8,
      reasoning_solved: 8,
      distinct_exercises_solved: 8,
      formal_proofs_solved: 4,
      proof_order_solved: 2,
      assumptions_solved: 1,
      counterexamples_solved: 1,
      curriculum_proof_attempts: 3,
      best_score: 96,
    },
    assessments: {
      diagnostics_completed: 1,
      diagnostic_questions: 14,
      timed_quizzes_completed: 3,
      mastery_checks_completed: 9,
      socratic_sessions: 2,
    },
    competitive: {
      hidden_by_privacy: false,
      annual_rank: 1,
      annual_tied_count: 1,
      cohort_size: 420,
      top_percentile: 1,
      peak_league_tier: 'platinum',
      league_weeks_competed: 5,
      league_promotions: 3,
      league_relegations: 0,
      league_podiums: 5,
      best_week_xp: 1180,
      best_week_key: `${year}-10-12`,
      days_at_rank_1: 9,
      consecutive_days_at_rank_1: 9,
      days_in_top_10: 18,
      consecutive_days_in_top_10: 18,
      tracked_snapshot_days: 18,
      peak_all_time_rank: 1,
      peak_monthly_rank: 1,
      measurement_resolution: 'daily_utc',
      tracking_started_at: `${year}-12-01T00:00:00Z`,
      titles: [
        {
          title_key: 'weekly_champion',
          label: 'Weekly Champion',
          board_kind: 'weekly',
          period_key: `${year}-10-12`,
          rank: 1,
          xp: 1180,
          shared_tie: false,
          awarded_at: `${year}-12-20T00:00:00Z`,
        },
        {
          title_key: 'monthly_champion',
          label: 'Monthly Champion',
          board_kind: 'monthly',
          period_key: `${year}-10`,
          rank: 1,
          xp: 4040,
          shared_tie: false,
          awarded_at: `${year}-12-20T00:00:00Z`,
        },
        {
          title_key: 'consistent_contender',
          label: 'Consistent Contender',
          board_kind: 'all_time',
          period_key: `${year}`,
          rank: 1,
          xp: 16020,
          shared_tie: false,
          awarded_at: `${year}-12-20T00:00:00Z`,
        },
      ],
      leadership_timeline: [
        { date: `${year}-05-04`, kind: 'league_podium', board_kind: 'weekly', title: 'League Podium (#1)', detail: 'Silver League · 680 XP' },
        { date: `${year}-10-12`, kind: 'league_podium', board_kind: 'weekly', title: 'League Podium (#1)', detail: 'Platinum League · 1,180 XP' },
        { date: `${year}-12-10`, kind: 'rank_1', board_kind: 'all_time', title: 'Reached #1 (All Time)', detail: 'Held top spot for 9 tracked days' },
      ],
    },
    archetype: {
      id: 'proof_builder',
      title: 'The Proof Builder',
      tagline: 'You test assumptions, verify arguments and build proofs from first principles.',
      evidence: 'Solved 8 Reasoning Lab exercises (4 formal proofs) with 83.8% practice accuracy.',
      secondary_strengths: ['The Foundation Architect', 'The Consistent Learner'],
      supporting_metrics: {
        proof_builder: 94,
        foundation_architect: 82,
        consistent_learner: 88,
        problem_solver: 79,
        deep_thinker: 85,
        explorer: 74,
        mathematical_generalist: 76,
      },
    },
    available_chapters: [
      'headline',
      'monthly',
      'domains',
      'transformation',
      'achievements',
      'fsrs',
      'proofs',
      'competitive',
      'frontier',
      'archetype',
    ],
    unavailable_notes: [
      'Sample preview using illustrative Platinum-tier data. Sign in to generate your own verified Mathua Wrapped.',
    ],
  }

  const share: WrappedShareState = {
    enabled: false,
    token: '',
    approved_sections: [
      'headline',
      'consistency',
      'archetype',
      'domains',
      'transformation',
      'achievements',
      'frontier',
      'competitive',
    ],
    can_share_link: false,
  }

  return { payload, share }
}
