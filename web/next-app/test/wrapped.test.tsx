import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import WrappedDeck from '../components/wrapped/WrappedDeck'
import WrappedReadyNotice from '../components/wrapped/WrappedReadyNotice'
import AdminWrappedPage from '../app/admin/wrapped/page'
import { isWrappedNoticePending, markWrappedOpened } from '../lib/wrappedNotice'
import {
  STUDIO_PALETTES,
  availableCardLayouts,
  cardInputFromPayload,
  renderFriendCompareCardCanvas,
  renderWrappedCardCanvas,
  renderYearCompareCardCanvas,
  resolveStudioPalette,
  selectCarouselPackLayouts,
  wcagContrastRatio,
} from '../lib/wrappedCardCanvas'
import { buildDemoWrappedPayload } from '../lib/wrappedDemoData'
import {
  SOUNDTRACK_ACTS,
  SOUNDTRACK_BPM,
  soundtrackActForCardLayout,
} from '../lib/wrappedSoundtrack'
import {
  freezeAdminWrapped,
  getAdminWrapped,
  previewAdminWrapped,
  publishAdminWrapped,
  recordAdminLeaderboardCorrection,
  regenerateAdminWrapped,
  revokeAdminWrappedTitle,
  runAdminLeaderboardSnapshot,
  updateWrappedShare,
  type AdminWrappedOverview,
  type WrappedPayload,
  type WrappedShareState,
} from '../lib/wrappedApi'

vi.mock('../lib/wrappedApi', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/wrappedApi')>()),
  updateWrappedShare: vi.fn(),
  getAdminWrapped: vi.fn(),
  freezeAdminWrapped: vi.fn(),
  publishAdminWrapped: vi.fn(),
  previewAdminWrapped: vi.fn(),
  regenerateAdminWrapped: vi.fn(),
  revokeAdminWrappedTitle: vi.fn(),
  recordAdminLeaderboardCorrection: vi.fn(),
  runAdminLeaderboardSnapshot: vi.fn(),
}))

const adminPermissions = {
  list: ['admin.access', 'users.read', 'content.read', 'content.manage'] as string[],
}

vi.mock('../hooks/useAdminMe', () => ({
  useAdminMe: () => ({
    me: { id: 'admin-1', role: 'owner', permissions: adminPermissions.list, assignable_roles: ['admin'] },
    loading: false,
    can: (p: string) => adminPermissions.list.includes(p),
    isStaff: adminPermissions.list.includes('admin.access'),
  }),
}))

vi.mock('../components/admin/AdminShell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('../components/app-shell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

function makeFullPayload(overrides: Partial<WrappedPayload> = {}): WrappedPayload {
  return {
    year: 2026,
    calculation_version: 1,
    eligibility: 'full',
    is_guest: false,
    is_partial_year: false,
    window_start: '2026-01-01T00:00:00Z',
    window_end: '2027-01-01T00:00:00Z',
    generated_at: '2026-12-25T12:00:00Z',
    identity: {
      display_name: 'Ada Lovelace',
      username: 'ada',
      level: 'Adept',
      leaderboard_privacy: 'named',
    },
    headline: {
      net_xp: 2450,
      gross_xp: 2600,
      total_attempts: 142,
      correct_attempts: 120,
      accuracy_pct: 84.5,
      concepts_mastered: 14,
      active_days: 38,
      longest_streak_days: 11,
      active_answer_minutes: 95,
      days_met_daily_goal: 20,
      daily_xp_goal: 50,
    },
    monthly_series: [
      { month: 1, label: 'Jan', attempts: 20, correct: 16, net_xp: 350, mastered: 2, active_days: 6 },
      { month: 2, label: 'Feb', attempts: 45, correct: 40, net_xp: 800, mastered: 5, active_days: 12 },
      { month: 3, label: 'Mar', attempts: 77, correct: 64, net_xp: 1300, mastered: 7, active_days: 20 },
    ],
    activity_heatmap: [
      { date: '2026-02-01', attempts: 10, correct: 9 },
      { date: '2026-02-02', attempts: 12, correct: 11 },
    ],
    domains: {
      top_domain: 'calculus',
      top_domain_label: 'Calculus',
      domains_explored: 3,
      breakdown: [
        { domain: 'calculus', label: 'Calculus', attempts: 80, correct: 70, accuracy_pct: 87.5, mastered_in_year: 8, total_concepts: 20 },
        { domain: 'algebra', label: 'Algebra', attempts: 42, correct: 34, accuracy_pct: 81.0, mastered_in_year: 4, total_concepts: 15 },
      ],
    },
    mastery: {
      mastered_in_year: 14,
      total_mastered_all_time: 26,
      comeback: {
        concept_id: 'calc.chain_rule',
        label: 'Chain Rule',
        domain: 'calculus',
        misses_before: 4,
        mastered_at_date: '2026-03-14',
      },
    },
    transformation: {
      available: true,
      baseline_kind: 'start_of_year',
      baseline_label: 'Start of year',
      end_label: 'End of period',
      mastered_start: 12,
      mastered_end: 26,
      domains_start: 1,
      domains_end: 3,
      accuracy_start_pct: 72.0,
      accuracy_end_pct: 84.5,
      proofs_solved_year: 7,
      metrics: [
        { key: 'mastered', label: 'Concepts mastered', start_val: 12, end_val: 26, delta: 14, unit: 'count' },
        { key: 'accuracy', label: 'Demonstrated accuracy', start_val: 72, end_val: 84.5, delta: 12.5, unit: 'pct' },
      ],
    },
    achievements: {
      hardest_concept_mastered: {
        key: 'hardest_concept_mastered',
        title: 'Hardest Concept Mastered',
        value: 'Chain Rule',
        detail: 'Prerequisite depth 4 · Mastered on 2026-03-14',
        date: '2026-03-14',
        domain: 'calculus',
      },
    },
    frontier: {
      domain: 'real_analysis',
      domain_label: 'Real Analysis',
      explanation: 'You built strong foundations in Calculus. Real Analysis is your next frontier.',
      evidence: '2 concepts in Real Analysis have all prerequisites satisfied.',
      ready_concepts: [
        { concept_id: 'real_analysis.sequences', label: 'Cauchy Sequences', domain: 'real_analysis', prereq_labels: ['Chain Rule'] },
      ],
      mastered_prereq_count: 8,
      supporting_domains: ['Calculus'],
    },
    fsrs: {
      reviews_completed: 28,
      retention_pct: 91.2,
      lapses_recovered: 3,
      overdue_rescues: 5,
      avg_stability_gain: 4.6,
      completed_review_runs: 6,
    },
    proofs: {
      reasoning_attempts: 9,
      reasoning_solved: 7,
      distinct_exercises_solved: 6,
      formal_proofs_solved: 3,
      proof_order_solved: 2,
      assumptions_solved: 1,
      counterexamples_solved: 1,
      curriculum_proof_attempts: 4,
      best_score: 98,
    },
    assessments: {
      diagnostics_completed: 1,
      diagnostic_questions: 15,
      timed_quizzes_completed: 4,
      mastery_checks_completed: 3,
      socratic_sessions: 2,
    },
    competitive: {
      hidden_by_privacy: false,
      annual_rank: 4,
      annual_tied_count: 1,
      cohort_size: 120,
      top_percentile: 3.3,
      league_weeks_competed: 8,
      peak_league_tier: 'gold',
      league_promotions: 2,
      league_relegations: 0,
      league_podiums: 3,
      best_week_xp: 610,
      best_week_key: '2026-W10',
      titles: [
        {
          title_key: 'weekly:2026-W10:rank1',
          label: 'Weekly #1 (2026-W10)',
          board_kind: 'weekly',
          period_key: '2026-W10',
          rank: 1,
          xp: 610,
          shared_tie: false,
          awarded_at: '2026-03-09T00:05:00Z',
        },
      ],
      days_at_rank_1: 2,
      days_in_top_10: 14,
      tracked_snapshot_days: 20,
      snapshot_instrumentation: '2026-12-01T00:00:00Z',
    },
    archetype: {
      id: 'proof_builder',
      title: 'The Proof Builder',
      tagline: 'You test assumptions, verify arguments and build proofs from first principles.',
      evidence: 'Solved 7 Reasoning Lab exercises including 3 formal proofs.',
      secondary_strengths: ['The Foundation Architect'],
      supporting_metrics: { proof_builder: 92, foundation_architect: 76, problem_solver: 70 },
    },
    available_chapters: ['headline', 'monthly', 'domains', 'transformation', 'achievements', 'fsrs', 'proofs', 'assessments', 'competitive', 'frontier', 'archetype'],
    unavailable_notes: ['Lesson read counts were not logged historically in 2026 and are omitted.'],
    ...overrides,
  }
}

const DEFAULT_SHARE: WrappedShareState = {
  enabled: false,
  token: '',
  approved_sections: ['headline', 'archetype', 'domains'],
  can_share_link: true,
}

beforeEach(() => {
  vi.clearAllMocks()
  adminPermissions.list = ['admin.access', 'users.read', 'content.read', 'content.manage']
})

describe('WrappedDeck learner experience', () => {
  it('renders Full tier chapters, archetype, comeback, transformation, frontier and methodology notes', () => {
    render(<WrappedDeck payload={makeFullPayload()} share={DEFAULT_SHARE} />)
    expect(screen.getAllByText(/Ada Lovelace/).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'View Cards' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Full Report' })).toBeTruthy()

    // Switch from the default Card Theater into the Full Report view.
    fireEvent.click(screen.getByRole('button', { name: 'Full Report' }))
    expect(screen.getByText('2,450')).toBeTruthy()
    expect(screen.getByText('The Proof Builder')).toBeTruthy()
    expect(screen.getByText(/Chain Rule/)).toBeTruthy()
    expect(screen.getByText(/Lesson read counts were not logged historically/)).toBeTruthy()

    // Navigate to Competitive Legacy chapter and verify earned title renders.
    fireEvent.click(screen.getByRole('tab', { name: 'Competitive Legacy' }))
    expect(screen.getByText(/Weekly #1/)).toBeTruthy()

    // Navigate to Transformation and Next Frontier chapters.
    fireEvent.click(screen.getByRole('tab', { name: 'Transformation' }))
    expect(screen.getByText(/Learning Transformation/)).toBeTruthy()
    fireEvent.click(screen.getByRole('tab', { name: 'Next Frontier' }))
    expect(screen.getByText(/Real Analysis is your next frontier/)).toBeTruthy()
  })

  it('opens on the Story welcome screen by default, then switches to Card Theater and Full Report', () => {
    render(<WrappedDeck payload={makeFullPayload()} share={DEFAULT_SHARE} />)
    // Story opens first with a warm welcome message and Start my story CTA
    expect(screen.getByText(/Welcome, Ada Lovelace/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Start my story/i }))
    expect(screen.getByText(/here is the year you built/i)).toBeTruthy()

    // Switch to Card Theater: progress segments, circular color swatches, size toggles and Save PNG
    fireEvent.click(screen.getByRole('button', { name: 'View Cards' }))
    expect(screen.getByRole('button', { name: /3D Learning City/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Classic Bento Studio/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /The Learning Receipt/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Specimen Plate/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Swiss Editorial Print/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Studio Chalk/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Poster Cobalt/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Personal Ink/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Feed 4:5/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Save PNG/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Next card design/ })).toBeTruthy()

    // Switch to Full Report to inspect interactive heatmap and 3D skyline
    fireEvent.click(screen.getByRole('button', { name: 'Full Report' }))
    expect(screen.getByText(/52-Week UTC Calendar/)).toBeTruthy()
    expect(screen.getByText(/3D Learning Skyline/)).toBeTruthy()
  })

  it('gracefully omits empty chapters for Light tier without zeroed-out screens', () => {
    const light = makeFullPayload({
      eligibility: 'light',
      headline: {
        net_xp: 90,
        gross_xp: 90,
        total_attempts: 4,
        correct_attempts: 3,
        accuracy_pct: 75,
        concepts_mastered: 0,
        active_days: 2,
        longest_streak_days: 2,
        active_answer_minutes: 3,
        days_met_daily_goal: 1,
        daily_xp_goal: 50,
      },
      fsrs: {
        reviews_completed: 0,
        retention_pct: 0,
        lapses_recovered: 0,
        overdue_rescues: 0,
        avg_stability_gain: 0,
        completed_review_runs: 0,
      },
      proofs: {
        reasoning_attempts: 0,
        reasoning_solved: 0,
        distinct_exercises_solved: 0,
        formal_proofs_solved: 0,
        proof_order_solved: 0,
        assumptions_solved: 0,
        counterexamples_solved: 0,
        curriculum_proof_attempts: 0,
        best_score: 0,
      },
      competitive: {
        hidden_by_privacy: false,
        annual_rank: 0,
        annual_tied_count: 0,
        cohort_size: 0,
        top_percentile: 0,
        league_weeks_competed: 0,
        league_promotions: 0,
        league_relegations: 0,
        league_podiums: 0,
        best_week_xp: 0,
        titles: [],
        days_at_rank_1: 0,
        days_in_top_10: 0,
        tracked_snapshot_days: 0,
      },
      available_chapters: ['headline', 'monthly', 'domains', 'archetype'],
    })
    render(<WrappedDeck payload={light} share={DEFAULT_SHARE} />)
    expect(screen.getByText(/Quick Recap/i)).toBeTruthy()
    expect(screen.queryByRole('tab', { name: 'Memory & Recovery' })).toBeNull()
    expect(screen.queryByRole('tab', { name: 'Proofs & Reasoning' })).toBeNull()
    expect(screen.queryByRole('tab', { name: 'Competitive Legacy' })).toBeNull()
    expect(screen.queryByText(/0 days in top 10/i)).toBeNull()
  })

  it('renders an honest encouraging empty state for Ineligible learners', () => {
    const empty = makeFullPayload({
      eligibility: 'ineligible',
      available_chapters: [],
    })
    render(<WrappedDeck payload={empty} share={DEFAULT_SHARE} />)
    expect(screen.getByText(/do not have any recorded practice/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Start learning/i })).toBeTruthy()
  })

  it('supports unclaimed guest recaps without forcing signup and disables public share links', () => {
    const guestPayload = makeFullPayload({
      is_guest: true,
      eligibility: 'light',
      available_chapters: ['headline', 'domains', 'archetype'],
    })
    render(
      <WrappedDeck
        payload={guestPayload}
        share={{ enabled: false, token: '', approved_sections: ['headline'], can_share_link: false }}
      />
    )
    expect(screen.getByText(/guest recap/i)).toBeTruthy()
    expect(screen.getByRole('link', { name: /Save progress/i })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Enable public share link/i })).toBeNull()
  })

  it('honors leaderboard_privacy hidden by omitting competitive cards and share options', () => {
    const hiddenPayload = makeFullPayload({
      identity: {
        display_name: 'Private Learner',
        username: 'priv',
        level: 'Adept',
        leaderboard_privacy: 'hidden',
      },
      competitive: {
        hidden_by_privacy: true,
        annual_rank: 0,
        annual_tied_count: 0,
        cohort_size: 0,
        top_percentile: 0,
        league_weeks_competed: 0,
        league_promotions: 0,
        league_relegations: 0,
        league_podiums: 0,
        best_week_xp: 0,
        titles: [],
        days_at_rank_1: 0,
        days_in_top_10: 0,
        tracked_snapshot_days: 0,
      },
      available_chapters: ['headline', 'monthly', 'domains', 'archetype'],
    })
    render(<WrappedDeck payload={hiddenPayload} share={DEFAULT_SHARE} defaultView="cards" />)
    fireEvent.click(screen.getByRole('button', { name: /Share link & options/i }))
    expect(screen.queryByLabelText(/Rank, league peak and titles/i)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Full Report' }))
    expect(screen.queryByRole('tab', { name: 'Competitive Legacy' })).toBeNull()
    expect(screen.queryByText(/Weekly #1/i)).toBeNull()
  })

  it('enables, rotates and revokes share links via updateWrappedShare', async () => {
    vi.mocked(updateWrappedShare)
      .mockResolvedValueOnce({ year: 2026, enabled: true, token: 'tok-abc-123', approved_sections: ['headline', 'archetype', 'domains'] })
      .mockResolvedValueOnce({ year: 2026, enabled: true, token: 'tok-xyz-789', approved_sections: ['headline', 'archetype', 'domains'] })
      .mockResolvedValueOnce({ year: 2026, enabled: false, token: '', approved_sections: ['headline', 'archetype', 'domains'] })

    render(<WrappedDeck payload={makeFullPayload()} share={DEFAULT_SHARE} defaultView="cards" />)
    fireEvent.click(screen.getByRole('button', { name: /Share link & options/i }))

    fireEvent.click(screen.getByRole('button', { name: /Enable public share link/i }))
    await waitFor(() => expect(updateWrappedShare).toHaveBeenCalledWith(expect.objectContaining({ year: 2026, enabled: true })))
    await screen.findByDisplayValue(/tok-abc-123/)

    fireEvent.click(screen.getByRole('button', { name: /Rotate link/i }))
    await waitFor(() => expect(updateWrappedShare).toHaveBeenCalledWith(expect.objectContaining({ year: 2026, enabled: true, rotate: true })))
    await screen.findByDisplayValue(/tok-xyz-789/)

    fireEvent.click(screen.getByRole('button', { name: /Revoke link/i }))
    await waitFor(() => expect(updateWrappedShare).toHaveBeenCalledWith(expect.objectContaining({ year: 2026, enabled: false })))
  })
})

describe('Canvas 2D share-card renderer', () => {
  function mockCanvas() {
    const drawnText: string[] = []
    const fontsUsed: string[] = []
    let currentFont = ''
    const ctx = {
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      textBaseline: 'alphabetic',
      textAlign: 'left',
      get font() {
        return currentFont
      },
      set font(val: string) {
        currentFont = val
        fontsUsed.push(val)
      },
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      clearRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      clip: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      setLineDash: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      scale: vi.fn(),
      drawImage: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      globalAlpha: 1,
      measureText: vi.fn((text: string) => ({ width: text.length * 14 })),
      fillText: vi.fn((text: string) => {
        drawnText.push(String(text))
      }),
      createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
      createPattern: vi.fn(() => null),
      createImageData: vi.fn((w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })),
      putImageData: vi.fn(),
    }
    const origCreate = document.createElement.bind(document)
    const spy = vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = origCreate(tag)
      if (tag === 'canvas') {
        Object.defineProperty(el, 'getContext', {
          value: () => ctx,
        })
      }
      return el
    })
    return { drawnText, fontsUsed, restore: () => spy.mockRestore() }
  }

  it('passes WCAG 2.2 AA contrast (>= 4.5:1) for every text/surface pair across all palettes', () => {
    for (const pal of Object.values(STUDIO_PALETTES)) {
      expect(wcagContrastRatio(pal.textPrimary, pal.bg), `${pal.id} primary/bg`).toBeGreaterThanOrEqual(4.5)
      expect(wcagContrastRatio(pal.textSecondary, pal.bg), `${pal.id} secondary/bg`).toBeGreaterThanOrEqual(4.5)
      expect(wcagContrastRatio(pal.textMuted, pal.bg), `${pal.id} muted/bg`).toBeGreaterThanOrEqual(4.5)
      expect(wcagContrastRatio(pal.textPrimary, pal.surface), `${pal.id} primary/surface`).toBeGreaterThanOrEqual(4.5)
      expect(wcagContrastRatio(pal.textMuted, pal.surface), `${pal.id} muted/surface`).toBeGreaterThanOrEqual(4.5)
      expect(wcagContrastRatio(pal.accentOnPrimary, pal.accentPrimary), `${pal.id} ink slab`).toBeGreaterThanOrEqual(4.5)
    }
    const personalCalc = resolveStudioPalette('personal', 'calc1')
    expect(wcagContrastRatio(personalCalc.accentPrimary, personalCalc.bg)).toBeGreaterThanOrEqual(4.5)
    expect(wcagContrastRatio(personalCalc.accentOnPrimary, personalCalc.accentPrimary)).toBeGreaterThanOrEqual(4.5)
  })

  it('renders all 10 collectible layouts across 6 color worlds and 3 formats without AI clichés', async () => {
    const { drawnText, fontsUsed, restore } = mockCanvas()
    try {
      const payload = makeFullPayload({
        personal_headline: '38 days you showed up, with 7 proofs solved.',
        study_rhythm: {
          peak_weekday: 'Wednesday',
          peak_weekday_attempts: 44,
          weekday_counts: [12, 18, 44, 20, 16, 18, 14],
          peak_hour_utc: 21,
          chronotype: 'Evening Builder',
          chronotype_detail: '64% of your attempts landed between 17:00 and 22:59 UTC, peaking on Wednesdays.',
        },
      })
      const input = cardInputFromPayload(payload)
      const layouts = availableCardLayouts(input)
      expect(layouts.map((l) => l.id)).toEqual([
        'year',
        'studio',
        'calendar',
        'receipt',
        'identity',
        'poster',
        'achievement',
        'transformation',
        'legacy',
        'frontier',
      ])
      expect(selectCarouselPackLayouts(input, 5)).toEqual([
        'year',
        'calendar',
        'identity',
        'achievement',
        'legacy',
      ])
      const privateInput = { ...input, competitive: { ...input.competitive!, hidden_by_privacy: true } }
      expect(selectCarouselPackLayouts(privateInput, 5)).toEqual([
        'year',
        'calendar',
        'identity',
        'achievement',
        'frontier',
      ])

      const themes = ['chalk', 'carbon', 'blueprint', 'cobalt', 'swiss', 'personal'] as const
      const tiers = ['bronze', 'silver', 'gold', 'platinum', 'diamond'] as const
      for (let i = 0; i < layouts.length; i++) {
        const layout = layouts[i]
        const theme = themes[i % themes.length]
        const themedInput = { ...input, leagueTier: tiers[i % tiers.length] }
        const story = await renderWrappedCardCanvas(themedInput, { format: 'story', theme, layout: layout.id })
        expect(story.width).toBe(1080)
        expect(story.height).toBe(1920)
        const carousel = await renderWrappedCardCanvas(themedInput, { format: 'carousel', theme, layout: layout.id })
        expect(carousel.width).toBe(1080)
        expect(carousel.height).toBe(1350)
        const landscape = await renderWrappedCardCanvas(themedInput, {
          format: 'landscape',
          theme,
          layout: layout.id,
          visualMode: 'skyline',
        })
        expect(landscape.width).toBe(1200)
        expect(landscape.height).toBe(630)
      }
      const calCard = await renderWrappedCardCanvas(input, {
        format: 'landscape',
        theme: 'chalk',
        layout: 'studio',
        visualMode: 'calendar',
      })
      expect(calCard.width).toBe(1200)
      expect(calCard.height).toBe(630)

      expect(fontsUsed.some((f) => f.includes('Space Grotesk'))).toBe(true)
      expect(fontsUsed.some((f) => f.includes('JetBrains Mono'))).toBe(true)
      expect(fontsUsed.some((f) => f.includes('Georgia'))).toBe(true)
      expect(drawnText.some((t) => t.includes('MATHUA RECEIPT'))).toBe(true)
      expect(drawnText.some((t) => t.includes('days you'))).toBe(true)
      expect(drawnText.some((t) => t.includes('The Proof Builder'))).toBe(true)
      expect(drawnText.some((t) => t.includes('Real Analysis'))).toBe(true)
      expect(drawnText.some((t) => t.includes('Top 3.3% of learners'))).toBe(true)
      expect(drawnText.some((t) => /Top [\d.]+% of \d+ learners/.test(t))).toBe(false)
      // Bottom-half percentiles (> 50%) show "Ranked #X overall" instead of "Top 88%".
      const lowerRankInput = cardInputFromPayload(
        makeFullPayload({ competitive: { ...payload.competitive, annual_rank: 88, cohort_size: 100, top_percentile: 88 } }),
      )
      await renderWrappedCardCanvas(lowerRankInput, { format: 'carousel', theme: 'cobalt', layout: 'legacy' })
      expect(drawnText.some((t) => t.includes('Ranked #88 overall'))).toBe(true)
      expect(drawnText.some((t) => t.includes('Top 88%'))).toBe(false)
      expect(drawnText.some((t) => t.includes('✦'))).toBe(false)
      expect(drawnText.some((t) => /^0[1-5]\s+/.test(t))).toBe(false)

      // Hidden privacy removes the Championship Banner (legacy) layout completely.
      const hiddenInput = cardInputFromPayload(
        makeFullPayload({ competitive: { ...payload.competitive, hidden_by_privacy: true } }),
      )
      expect(availableCardLayouts(hiddenInput).map((l) => l.id)).not.toContain('legacy')
    } finally {
      restore()
    }
  })

  it('omits competitive rank text from Canvas cards when hidden_by_privacy is true', async () => {
    const { drawnText, restore } = mockCanvas()
    try {
      const payload = makeFullPayload({
        competitive: {
          ...makeFullPayload().competitive,
          hidden_by_privacy: true,
        },
      })
      await renderWrappedCardCanvas(cardInputFromPayload(payload), { format: 'story', theme: 'dark' })
      expect(drawnText.some((t) => t.includes('Rank #4'))).toBe(false)
      expect(drawnText.some((t) => t.includes('Weekly #1'))).toBe(false)
    } finally {
      restore()
    }
  })

  it('renders VS a Friend and Year-over-Year comparison PNGs and validates soundtrack and demo payload', async () => {
    const { drawnText, restore } = mockCanvas()
    try {
      const demo = buildDemoWrappedPayload(2026)
      expect(demo.payload.identity.league_tier).toBe('platinum')
      expect(demo.payload.eligibility).toBe('full')

      // Original soundtrack spec: 100-115 BPM, 6 distinct emotional movements
      expect(SOUNDTRACK_BPM).toBeGreaterThanOrEqual(100)
      expect(SOUNDTRACK_BPM).toBeLessThanOrEqual(115)
      expect(SOUNDTRACK_ACTS.map((a) => a.id)).toEqual([
        'curiosity',
        'discovery',
        'achievement',
        'intensity',
        'reflection',
        'optimism',
      ])
      expect(soundtrackActForCardLayout('legacy')).toBe('intensity')
      expect(soundtrackActForCardLayout('frontier')).toBe('optimism')

      const cur = cardInputFromPayload(demo.payload)
      const friend = cardInputFromPayload(makeFullPayload())
      const vsCanvas = await renderFriendCompareCardCanvas(cur, friend, 'cobalt')
      expect(vsCanvas.width).toBe(1080)
      expect(vsCanvas.height).toBe(1350)
      expect(drawnText.some((t) => t.includes('Emmy Noether vs Ada Lovelace'))).toBe(true)

      const prev = cardInputFromPayload(makeFullPayload({ year: 2025 }))
      const yoyCanvas = await renderYearCompareCardCanvas(cur, prev, 'blueprint')
      expect(yoyCanvas.width).toBe(1080)
      expect(yoyCanvas.height).toBe(1350)
      expect(drawnText.some((t) => t.includes('2025 to 2026.'))).toBe(true)
    } finally {
      restore()
    }
  })

  it('opens in Play Story first, then opens VS a Friend and renders Year-over-Year button in View Cards', () => {
    const prev = makeFullPayload({ year: 2025 })
    render(<WrappedDeck payload={makeFullPayload()} previousPayload={prev} share={DEFAULT_SHARE} />)
    expect(screen.getByRole('button', { name: /Play Story/i })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Overtaken|sound/i }).length).toBeGreaterThan(0)
    expect(screen.getByText(/Welcome, Ada Lovelace/i)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Start my story/i }))
    expect(screen.getByText(/here is the year you built/i)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /Skip to cards/i }))
    expect(screen.getByRole('button', { name: /VS a friend/i })).toBeTruthy()
    expect(screen.getByRole('button', { name: /You vs 2025/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Post on X/i })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Share on LinkedIn/i })).toBeTruthy()
    expect(screen.getByText(/helps new learners discover Mathua/i)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /VS a friend/i }))
    expect(screen.getByRole('dialog', { name: /Compare with a friend/i })).toBeTruthy()
  })

  it('shows seasonal WrappedReadyNotice on /profile and app pages until opened or cleared', () => {
    window.localStorage.removeItem('mathua_wrapped_notice_v1_2026')
    expect(isWrappedNoticePending(2026)).toBe(true)

    const { unmount } = render(<WrappedReadyNotice year={2026} variant="card" />)
    expect(screen.getByText(/Your 2026 Mathua Wrapped is ready/i)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Clear notice/i }))
    expect(screen.queryByText(/Your 2026 Mathua Wrapped is ready/i)).toBeNull()
    expect(isWrappedNoticePending(2026)).toBe(false)
    unmount()

    window.localStorage.removeItem('mathua_wrapped_notice_v1_2026')
    render(<WrappedReadyNotice year={2026} variant="banner" />)
    expect(screen.getByText(/Your 2026 Mathua Wrapped is ready/i)).toBeTruthy()
    markWrappedOpened(2026)
    expect(isWrappedNoticePending(2026)).toBe(false)
  })
})

describe('AdminWrappedPage monitoring and controls', () => {
  function makeOverview(status: 'frozen' | 'published' | null = 'frozen'): AdminWrappedOverview {
    return {
      year: 2026,
      campaign: status
        ? {
            year: 2026,
            status,
            calculation_version: 1,
            window_start: '2026-01-01T00:00:00Z',
            window_end: '2026-12-25T12:00:00Z',
            frozen_at: '2026-12-25T12:00:00Z',
            frozen_by: 'admin-1',
            published_at: status === 'published' ? '2026-12-25T12:30:00Z' : '',
            published_by: status === 'published' ? 'admin-1' : '',
          }
        : null,
      campaigns: status
        ? [{ year: 2026, status, calculation_version: 1, window_start: '2026-01-01T00:00:00Z', window_end: '2026-12-25T12:00:00Z' }]
        : [],
      coverage: {
        year: 2026,
        total_snapshots: 42,
        full_count: 25,
        light_count: 12,
        ineligible_count: 5,
        guest_count: 4,
        shared_count: 9,
        current_version: 1,
        stale_version_rows: 0,
      },
      cohort: status
        ? {
            eligible_learners: 37,
            active_learners: 37,
            ranked_learners: 33,
            median_xp: 450,
            p75_xp: 1200,
            p90_xp: 2100,
            p95_xp: 3400,
            p99_xp: 5800,
            total_platform_attempts: 14200,
            total_platform_xp: 98000,
            total_platform_mastered: 640,
            frozen_at: '2026-12-25T12:00:00Z',
          }
        : null,
      leaderboard_history: {
        started_at: '2026-12-20T00:00:00Z',
        records: [
          {
            record_key: 'global:best_weekly_xp',
            scope: 'global',
            board_kind: 'weekly',
            period_key: '2026-W51',
            metric_value: 4200,
            detail_json: '{}',
            recorded_at: '2026-12-20T00:00:00Z',
            updated_at: '2026-12-25T00:00:00Z',
          },
        ],
      },
    }
  }

  it('displays campaign status, snapshot coverage, cohort stats and leaderboard records', async () => {
    vi.mocked(getAdminWrapped).mockResolvedValue(makeOverview('frozen'))
    render(<AdminWrappedPage />)
    await screen.findByText(/FROZEN · v1/)
    expect(screen.getByText('42')).toBeTruthy()
    expect(screen.getByText(/global:best_weekly_xp/)).toBeTruthy()
    expect(screen.getByText(/P90 2,100/)).toBeTruthy()
  })

  it('hides mutation actions for read-only staff lacking content.manage', async () => {
    adminPermissions.list = ['admin.access', 'users.read']
    vi.mocked(getAdminWrapped).mockResolvedValue(makeOverview('frozen'))
    render(<AdminWrappedPage />)
    await screen.findByText(/FROZEN · v1/)
    expect(screen.getByText(/Read-only access/i)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Publish to learners/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /Run daily snapshot now/i })).toBeNull()
  })

  it('freezes, publishes, re-freezes with confirmation, snapshots and previews learners', async () => {
    vi.mocked(getAdminWrapped)
      .mockResolvedValueOnce(makeOverview(null))
      .mockResolvedValueOnce(makeOverview('frozen'))
      .mockResolvedValueOnce(makeOverview('published'))
      .mockResolvedValueOnce(makeOverview('published'))
      .mockResolvedValueOnce(makeOverview('published'))

    vi.mocked(freezeAdminWrapped)
      .mockResolvedValueOnce({
        campaign: { year: 2026, status: 'frozen', calculation_version: 1, window_start: '2026-01-01T00:00:00Z', window_end: '2026-12-25T12:00:00Z' },
        ranked_learners: 33,
        eligible_learners: 37,
        annual_titles_awarded: 1,
      })
      .mockResolvedValueOnce({
        campaign: { year: 2026, status: 'published', calculation_version: 2, window_start: '2026-01-01T00:00:00Z', window_end: '2026-12-25T12:00:00Z' },
        ranked_learners: 34,
        eligible_learners: 38,
        annual_titles_awarded: 1,
      })
    vi.mocked(publishAdminWrapped).mockResolvedValue({
      campaign: { year: 2026, status: 'published', calculation_version: 1, window_start: '2026-01-01T00:00:00Z', window_end: '2026-12-25T12:00:00Z' },
    })
    vi.mocked(runAdminLeaderboardSnapshot).mockResolvedValue({
      snapshot_date: '2026-12-25',
      captured_at: '2026-12-25T14:00:00Z',
      snapshots_inserted: 15,
      titles_awarded: 2,
      instrumentation_set: true,
    })
    vi.mocked(previewAdminWrapped).mockResolvedValue({
      year: 2026,
      student_id: 'stu-ada',
      wrapped: makeFullPayload(),
    })

    render(<AdminWrappedPage />)
    await screen.findByText(/UNINITIALIZED/)

    fireEvent.click(screen.getByRole('button', { name: /Freeze 2026/i }))
    await waitFor(() => expect(freezeAdminWrapped).toHaveBeenCalledWith(2026, false))
    await screen.findByText(/FROZEN · v1/)

    fireEvent.click(screen.getByRole('button', { name: /Publish to learners/i }))
    await waitFor(() => expect(publishAdminWrapped).toHaveBeenCalledWith(2026, true))
    await screen.findByText(/PUBLISHED · v1/)

    // Re-freeze requires confirmation
    fireEvent.click(screen.getByRole('button', { name: /Re-freeze/i }))
    expect(freezeAdminWrapped).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByRole('button', { name: /Confirm re-freeze/i }))
    await waitFor(() => expect(freezeAdminWrapped).toHaveBeenCalledWith(2026, true))

    // Run manual leaderboard snapshot
    fireEvent.click(screen.getByRole('button', { name: /Run daily snapshot now/i }))
    await waitFor(() => expect(runAdminLeaderboardSnapshot).toHaveBeenCalledTimes(1))
    await screen.findByText(/15 snapshot rows inserted/)

    // Preview learner opens full-screen edge-to-edge modal WITH soundtrack controls and in-DOM audio
    fireEvent.change(screen.getByLabelText(/Learner ID, username or email/i), { target: { value: 'ada' } })
    fireEvent.click(screen.getByRole('button', { name: /Preview learner/i }))
    await waitFor(() => expect(previewAdminWrapped).toHaveBeenCalledWith(2026, 'ada'))
    const dialog = await screen.findByRole('dialog', { name: /Full-screen learner Wrapped preview/i })
    expect(dialog.textContent).toMatch(/Previewing student stu-ada/)
    expect(dialog.textContent).toMatch(/The Proof Builder/)
    expect(dialog.querySelector('audio[src="/audio/overtaken.mp3"]')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: /Overtaken|Play sound/i }).length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Exit preview/i }))
    expect(screen.queryByRole('dialog', { name: /Full-screen learner Wrapped preview/i })).toBeNull()
    expect(screen.getByRole('button', { name: /Re-open full screen/i })).toBeTruthy()
  })

  it('supports per-learner regeneration, title revocation, leaderboard corrections and health warnings', async () => {
    const ov = makeOverview('published')
    ov.health = {
      stale_version_rows: 2,
      corrupt_payload_rows: 0,
      missing_instrumentation: false,
      revoked_titles_count: 1,
      corrections_count: 1,
      active_share_links: 9,
      integrity_warnings: ['2 learner snapshot(s) are behind campaign version v2'],
    }
    vi.mocked(getAdminWrapped).mockResolvedValue(ov)
    vi.mocked(regenerateAdminWrapped).mockResolvedValue({
      year: 2026,
      student_id: 'stu-ada',
      calculation_version: 2,
      eligibility: 'full',
      annual_xp: 2450,
      annual_rank: 4,
      computed_at: '2026-12-25T14:00:00Z',
      wrapped: makeFullPayload(),
    })
    vi.mocked(revokeAdminWrappedTitle).mockResolvedValue({
      title: {
        id: 'weekly_champion:2026-12-14:stu-bad',
        student_id: 'stu-bad',
        title_key: 'weekly_champion',
        label: 'Weekly Champion',
        board_kind: 'weekly',
        period_key: '2026-12-14',
        rank: 1,
        xp: 900,
        shared_tie: false,
        awarded_at: '2026-12-21T00:00:00Z',
        revoked_at: '2026-12-25T14:05:00Z',
        revoked_by: 'admin-1',
        revoke_reason: 'Bot abuse',
      },
    })
    vi.mocked(recordAdminLeaderboardCorrection).mockResolvedValue({
      correction: {
        id: 'lbc_1',
        correction_type: 'disqualify_account',
        board_kind: 'weekly',
        student_id: 'stu-bad',
        original_json: '{}',
        corrected_json: '{"excluded_from_standings":true}',
        reason: 'Confirmed abuse',
        created_by: 'admin-1',
        created_at: '2026-12-25T14:06:00Z',
        active: true,
      },
    })

    render(<AdminWrappedPage />)
    await screen.findByText(/2 learner snapshot\(s\) are behind campaign version v2/)

    // Per-learner regeneration
    fireEvent.change(screen.getByLabelText('Learner to regenerate'), { target: { value: 'ada' } })
    fireEvent.change(screen.getByLabelText('Regeneration reason'), { target: { value: 'Recompute v2' } })
    fireEvent.click(screen.getByRole('button', { name: /Regenerate snapshot/i }))
    await waitFor(() => expect(regenerateAdminWrapped).toHaveBeenCalledWith({ year: 2026, q: 'ada', reason: 'Recompute v2' }))

    // Revoke title
    fireEvent.change(screen.getByLabelText('Title ID to revoke'), { target: { value: 'weekly_champion:2026-12-14:stu-bad' } })
    fireEvent.change(screen.getByLabelText('Title revocation reason'), { target: { value: 'Bot abuse' } })
    fireEvent.click(screen.getByRole('button', { name: /Revoke title/i }))
    await waitFor(() => expect(revokeAdminWrappedTitle).toHaveBeenCalledWith('weekly_champion:2026-12-14:stu-bad', 'Bot abuse'))

    // Record correction
    fireEvent.change(screen.getByLabelText('Correction target student'), { target: { value: 'stu-bad' } })
    fireEvent.change(screen.getByLabelText('Correction reason'), { target: { value: 'Confirmed abuse' } })
    fireEvent.click(screen.getByRole('button', { name: /Apply correction/i }))
    await waitFor(() =>
      expect(recordAdminLeaderboardCorrection).toHaveBeenCalledWith(
        expect.objectContaining({ correction_type: 'disqualify_account', q: 'stu-bad', reason: 'Confirmed abuse' }),
      ),
    )
  })
})
