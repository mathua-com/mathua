'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import LeagueAvatar from '../LeagueAvatar'
import ConsistencyCalendar from './ConsistencyCalendar'
import WrappedSkyline3D from './WrappedSkyline3D'
import {
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  CopyCheck,
  Layers,
  Lightbulb,
  RotateCcw,
  Shield,
  SunMoon,
  Trophy,
} from '../icons'
import { getSettings } from '../../lib/api'
import { getUserInfo } from '../../lib/auth'
import { dicebearUrl, isDicebearStyle, resolveAvatar } from '../../lib/dicebear'
import { domainColor, domainLabel } from '../../lib/graphDomains'
import { useTheme } from '../../hooks/useTheme'
import {
  updateWrappedShare,
  type LeaderboardHistoryResponse,
  type WrappedPayload,
  type WrappedShareState,
} from '../../lib/wrappedApi'
import {
  CARD_THEME_OPTIONS,
  availableCardLayouts,
  canNativeShareFiles,
  cardInputFromPayload,
  collectAchievementsList,
  downloadCarouselPackPngs,
  downloadWrappedCardPng,
  renderWrappedCardCanvas,
  resolveAvatarFrameTier,
  selectCarouselPackLayouts,
  shareWrappedCardNative,
  type CardArtTheme,
  type CardFormat,
  type CardLayout,
  type CardVisualMode,
} from '../../lib/wrappedCardCanvas'

const CHAPTER_LABELS: Record<string, string> = {
  headline: 'Overview',
  monthly: 'Evolution Timeline',
  domains: 'Domains',
  transformation: 'Transformation',
  achievements: 'Achievements',
  fsrs: 'Memory & Recovery',
  proofs: 'Proofs & Reasoning',
  assessments: 'Assessments',
  competitive: 'Competitive Legacy',
  frontier: 'Next Frontier',
  archetype: 'Identity',
}

const SHARE_SECTION_OPTIONS: { key: string; label: string }[] = [
  { key: 'headline', label: 'Headline XP, attempts and streak' },
  { key: 'consistency', label: '52-week consistency map and 3D skyline' },
  { key: 'archetype', label: 'Learner identity' },
  { key: 'domains', label: 'Top domains' },
  { key: 'transformation', label: 'Start-vs-end transformation' },
  { key: 'achievements', label: 'Greatest achievements' },
  { key: 'frontier', label: 'Next frontier' },
  { key: 'fsrs', label: 'FSRS memory and recovery' },
  { key: 'proofs', label: 'Proofs and Reasoning Lab' },
  { key: 'monthly', label: 'Monthly evolution chart' },
  { key: 'competitive', label: 'Rank, league peak and titles' },
]

interface WrappedDeckProps {
  payload: WrappedPayload
  share?: WrappedShareState
  history?: LeaderboardHistoryResponse | null
  readOnlyPreview?: boolean
}

export default function WrappedDeck({
  payload,
  share: initialShare,
  history,
  readOnlyPreview = false,
}: WrappedDeckProps) {
  const { theme } = useTheme()
  const chapters = useMemo(
    () => (payload.available_chapters.length > 0 ? payload.available_chapters : ['headline']),
    [payload.available_chapters],
  )
  const [chapterIdx, setChapterIdx] = useState(0)
  const [cardFormat, setCardFormat] = useState<CardFormat>('story')
  const [cardTheme, setCardTheme] = useState<CardArtTheme>(theme === 'light' ? 'chalk' : 'carbon')
  const [visualMode, setVisualMode] = useState<CardVisualMode>('skyline')
  const [customCaption, setCustomCaption] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [exporting, setExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState('')
  const [exportError, setExportError] = useState('')

  const [shareState, setShareState] = useState<WrappedShareState>(
    initialShare ?? {
      enabled: false,
      token: '',
      approved_sections: ['headline', 'consistency', 'archetype', 'domains', 'achievements', 'frontier'],
      can_share_link: false,
    },
  )
  const [shareBusy, setShareBusy] = useState(false)
  const [shareError, setShareError] = useState('')
  const [copied, setCopied] = useState(false)
  const [liveAvatar, setLiveAvatar] = useState<{ url?: string; preset?: number | null; leagueTier?: string | null }>({})

  useEffect(() => {
    if (readOnlyPreview) return
    let active = true
    const user = typeof getUserInfo === 'function' ? getUserInfo() : null
    if (user) {
      setLiveAvatar((prev) => ({
        ...prev,
        url: prev.url || user.avatar_url || undefined,
        leagueTier: prev.leagueTier || user.league_tier || null,
      }))
    }
    if (typeof getSettings === 'function') {
      getSettings()
        .then((settings) => {
          if (!active || !settings) return
          const res = resolveAvatar(user, settings)
          setLiveAvatar((prev) => ({
            url: res.url || prev.url,
            preset: res.preset ?? prev.preset,
            leagueTier: prev.leagueTier,
          }))
        })
        .catch(() => {})
    }
    return () => {
      active = false
    }
  }, [readOnlyPreview])

  const payloadAvatarUrl = useMemo(() => {
    if (liveAvatar.url) return liveAvatar.url
    if (payload.identity.avatar_url) return payload.identity.avatar_url
    const db = payload.identity.avatar_dicebear
    if (db && isDicebearStyle(db.style) && db.seed) return dicebearUrl(db.style, db.seed)
    return undefined
  }, [liveAvatar.url, payload.identity.avatar_url, payload.identity.avatar_dicebear])

  const effectiveFrameTier = useMemo(
    () =>
      resolveAvatarFrameTier(
        payload.competitive.hidden_by_privacy
          ? undefined
          : liveAvatar.leagueTier || payload.identity.league_tier || payload.competitive.peak_league_tier,
        payload.identity.level,
      ),
    [
      payload.competitive.hidden_by_privacy,
      payload.competitive.peak_league_tier,
      payload.identity.league_tier,
      payload.identity.level,
      liveAvatar.leagueTier,
    ],
  )

  const filteredCardInput = useMemo(
    () => cardInputFromPayload(payload, shareState.approved_sections, liveAvatar),
    [payload, shareState.approved_sections, liveAvatar],
  )
  const layoutOptions = useMemo(() => availableCardLayouts(filteredCardInput), [filteredCardInput])
  const carouselPackCount = useMemo(
    () => selectCarouselPackLayouts(filteredCardInput, 5).length,
    [filteredCardInput],
  )
  const [cardLayout, setCardLayout] = useState<CardLayout>('year')

  useEffect(() => {
    setCardTheme(theme === 'light' ? 'chalk' : 'carbon')
  }, [theme])

  useEffect(() => {
    setChapterIdx(0)
  }, [payload.year, payload.identity.display_name])

  useEffect(() => {
    if (layoutOptions.length > 0 && !layoutOptions.some((opt) => opt.id === cardLayout)) {
      setCardLayout(layoutOptions[0].id)
    }
  }, [layoutOptions, cardLayout])

  useEffect(() => {
    if (payload.eligibility === 'ineligible' || layoutOptions.length === 0) return
    let cancelled = false
    renderWrappedCardCanvas(filteredCardInput, {
      format: cardFormat,
      theme: cardTheme,
      layout: cardLayout,
      visualMode,
      includedSections: shareState.approved_sections,
      customCaption: customCaption.trim() || undefined,
    })
      .then((canvas) => {
        if (cancelled) return
        try {
          const url = typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : ''
          if (url && url.startsWith('data:image/png')) {
            setPreviewUrl(url)
          }
        } catch {
          /* ignore non-canvas environments */
        }
      })
      .catch(() => {
        /* ignore preview errors in headless environments */
      })
    return () => {
      cancelled = true
    }
  }, [
    payload.eligibility,
    layoutOptions.length,
    filteredCardInput,
    cardFormat,
    cardTheme,
    cardLayout,
    visualMode,
    shareState.approved_sections,
    customCaption,
  ])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') {
        setChapterIdx((i) => Math.min(chapters.length - 1, i + 1))
      } else if (e.key === 'ArrowLeft') {
        setChapterIdx((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [chapters.length])

  if (payload.eligibility === 'ineligible') {
    return (
      <div className="mx-auto max-w-[720px] border border-mathua-border bg-mathua-surface p-6 sm:p-10 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
          Mathua Wrapped · {payload.year}
        </p>
        <h1 className="mt-3 font-serif text-2xl sm:text-3xl text-mathua-primary">
          Your next chapter starts here
        </h1>
        <p className="mt-3 text-sm text-mathua-secondary leading-relaxed">
          We found no graded activity for this account inside the {payload.year} UTC reporting window.
          Solve a diagnostic or practice your first concept to unlock your personalized recap next season.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/diagnose"
            className="border border-mathua-blue bg-mathua-blue px-5 py-2.5 font-mono text-xs text-white hover:bg-mathua-blue-hover"
          >
            Take diagnostic
          </Link>
          <Link
            href="/learn"
            className="border border-mathua-border px-5 py-2.5 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue"
          >
            Start learning
          </Link>
        </div>
      </div>
    )
  }

  const activeChapter = chapters[Math.min(chapterIdx, chapters.length - 1)] ?? 'headline'
  const shareUrl =
    shareState.enabled && shareState.token && typeof window !== 'undefined'
      ? `${window.location.origin}/wrapped/share?token=${encodeURIComponent(shareState.token)}`
      : ''

  const handleDownloadCarouselPack = async () => {
    setExporting(true)
    setExportError('')
    setExportStatus('')
    try {
      const count = await downloadCarouselPackPngs(
        filteredCardInput,
        {
          format: 'carousel',
          theme: cardTheme,
          visualMode,
          includedSections: shareState.approved_sections,
          customCaption: customCaption.trim() || undefined,
        },
        (done, total) => setExportStatus(`Exporting carousel slide ${done}/${total}…`),
      )
      setExportStatus(`Downloaded ${count} ready-to-post 4:5 carousel PNG slides.`)
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Could not export carousel pack')
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadCard = async () => {
    setExporting(true)
    setExportError('')
    setExportStatus('')
    try {
      await downloadWrappedCardPng(filteredCardInput, {
        format: cardFormat,
        theme: cardTheme,
        layout: cardLayout,
        visualMode,
        includedSections: shareState.approved_sections,
        customCaption: customCaption.trim() || undefined,
      })
      setExportStatus('PNG card downloaded.')
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Could not export PNG card')
    } finally {
      setExporting(false)
    }
  }

  const handleNativeShare = async () => {
    setExporting(true)
    setExportError('')
    setExportStatus('')
    try {
      const outcome = await shareWrappedCardNative(filteredCardInput, {
        format: cardFormat,
        theme: cardTheme,
        layout: cardLayout,
        visualMode,
        includedSections: shareState.approved_sections,
        customCaption: customCaption.trim() || undefined,
      })
      setExportStatus(
        outcome === 'shared'
          ? 'Shared card via device share sheet.'
          : 'Native file sharing unavailable on this browser; downloaded PNG instead.',
      )
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') {
        return
      }
      setExportError(e instanceof Error ? e.message : 'Could not share PNG card')
    } finally {
      setExporting(false)
    }
  }

  const handleShareSave = async (next: { enabled: boolean; rotate?: boolean; approved_sections?: string[] }) => {
    setShareBusy(true)
    setShareError('')
    try {
      const updated = await updateWrappedShare({
        year: payload.year,
        enabled: next.enabled,
        rotate: next.rotate,
        approved_sections: next.approved_sections ?? shareState.approved_sections,
      })
      setShareState((prev) => ({
        ...prev,
        enabled: updated.enabled,
        token: updated.token,
        approved_sections: updated.approved_sections,
      }))
    } catch (e) {
      setShareError(e instanceof Error ? e.message : 'Could not update share settings')
    } finally {
      setShareBusy(false)
    }
  }

  const toggleApprovedSection = (key: string) => {
    const exists = shareState.approved_sections.includes(key)
    const nextSections = exists
      ? shareState.approved_sections.filter((s) => s !== key)
      : [...shareState.approved_sections, key]
    if (nextSections.length === 0) return
    setShareState((prev) => ({ ...prev, approved_sections: nextSections }))
    if (shareState.enabled && !readOnlyPreview) {
      void handleShareSave({ enabled: true, approved_sections: nextSections })
    }
  }

  const maxMonthAttempts = Math.max(1, ...payload.monthly_series.map((m) => m.attempts))
  const achievementsList = collectAchievementsList(payload.achievements)
  const earnedTitles = payload.competitive.titles.length > 0 ? payload.competitive.titles : history?.titles ?? []

  return (
    <div className="mx-auto w-full max-w-[960px] space-y-6">
      {/* Header banner */}
      <div className="border border-mathua-border bg-mathua-surface p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <LeagueAvatar
              tier={effectiveFrameTier}
              weeklyXp={Math.max(1, payload.headline.net_xp)}
              seed={payload.identity.username || payload.identity.display_name}
              name={payload.identity.display_name}
              size={62}
              url={payloadAvatarUrl}
              preset={liveAvatar.preset ?? payload.identity.avatar_preset ?? undefined}
            />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                λ Mathua Wrapped · {payload.year} · {payload.eligibility === 'light' ? 'Quick Recap' : 'Full Edition'}
              </p>
              <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl text-mathua-primary">
                {payload.identity.display_name}
              </h1>
              <p className="mt-1 font-mono text-xs text-mathua-muted">
                {payload.identity.level} · UTC window {payload.window_start.slice(0, 10)} to {payload.window_end.slice(0, 10)}
                {payload.is_partial_year ? ' (partial year snapshot)' : ''}
              </p>
              {payload.personal_headline && (
                <p className="mt-2 text-sm text-mathua-secondary max-w-[58ch]">
                  {payload.personal_headline}
                </p>
              )}
            </div>
          </div>
          {payload.archetype && (
            <div className="border border-mathua-blue bg-mathua-blue-faint px-3.5 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-blue">
                {payload.archetype.is_light_fallback ? 'Early Identity' : 'Identity'}
              </p>
              <p className="font-serif text-base text-mathua-primary">{payload.archetype.title}</p>
            </div>
          )}
        </div>

        {payload.is_guest && (
          <div className="mt-4 border border-mathua-border bg-mathua-bg p-3.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-mathua-secondary">
              You are viewing your guest recap. You can download a PNG share card right now, or sign up with a
              username and password to keep this progress on a permanent account and publish a share link.
            </p>
            <Link
              href="/login?tab=signup"
              className="shrink-0 border border-mathua-blue px-3 py-1.5 font-mono text-xs text-mathua-blue hover:bg-mathua-blue-faint"
            >
              Save progress
            </Link>
          </div>
        )}
      </div>

      {/* Chapter selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Wrapped chapters">
          {chapters.map((ch, idx) => {
            const active = idx === chapterIdx
            return (
              <button
                key={ch}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setChapterIdx(idx)}
                className={`border px-3 py-1.5 font-mono text-xs transition-colors ${
                  active
                    ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                    : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary'
                }`}
              >
                {CHAPTER_LABELS[ch] ?? ch}
              </button>
            )
          })}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
            disabled={chapterIdx <= 0}
            aria-label="Previous chapter"
            className="flex h-8 w-8 items-center justify-center border border-mathua-border text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-40"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="font-mono text-[11px] text-mathua-muted px-1">
            {chapterIdx + 1} / {chapters.length}
          </span>
          <button
            type="button"
            onClick={() => setChapterIdx((i) => Math.min(chapters.length - 1, i + 1))}
            disabled={chapterIdx >= chapters.length - 1}
            aria-label="Next chapter"
            className="flex h-8 w-8 items-center justify-center border border-mathua-border text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-40"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {/* Active chapter card */}
      <section className="border border-mathua-border bg-mathua-surface p-6 sm:p-8">
        {activeChapter === 'headline' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <ChartNoAxesColumn size={15} />
              <span>{payload.year} Verified Totals</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Net XP" value={payload.headline.net_xp.toLocaleString()} sub={`${payload.headline.days_met_daily_goal} goal ${payload.headline.days_met_daily_goal === 1 ? 'day' : 'days'}`} />
              <StatCard label="Mastered" value={payload.headline.concepts_mastered.toLocaleString()} sub={`${payload.mastery.total_mastered_all_time} all-time`} />
              <StatCard label="Attempts" value={payload.headline.total_attempts.toLocaleString()} sub={`${payload.headline.accuracy_pct}% accuracy`} />
              <StatCard label="Best Streak" value={`${payload.headline.longest_streak_days}d`} sub={`${payload.headline.active_days} active UTC ${payload.headline.active_days === 1 ? 'day' : 'days'}`} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="border border-mathua-border bg-mathua-bg p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Active question time</p>
                <p className="mt-1 font-serif text-xl text-mathua-primary">
                  {payload.headline.active_answer_minutes.toLocaleString()} {payload.headline.active_answer_minutes === 1 ? 'minute' : 'minutes'}
                </p>
                <p className="mt-1 text-xs text-mathua-muted">
                  Sum of capped per-question solving times (not wall-clock session length).
                </p>
              </div>
              {payload.mastery.comeback && (
                <div className="border border-mathua-border bg-mathua-bg p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-green">Biggest comeback</p>
                  <p className="mt-1 font-serif text-xl text-mathua-primary">{payload.mastery.comeback.label}</p>
                  <p className="mt-1 text-xs text-mathua-muted">
                    Mastered on {payload.mastery.comeback.mastered_at_date} after {payload.mastery.comeback.misses_before} earlier misses.
                  </p>
                </div>
              )}
              {payload.study_rhythm && (
                <div className="border border-mathua-border bg-mathua-bg p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-blue">Study rhythm</p>
                  <p className="mt-1 font-serif text-xl text-mathua-primary">{payload.study_rhythm.chronotype}</p>
                  <p className="mt-1 text-xs text-mathua-muted">{payload.study_rhythm.chronotype_detail}</p>
                </div>
              )}
            </div>
            {payload.activity_heatmap.length > 0 && (
              <div className="space-y-4">
                <ConsistencyCalendar
                  year={payload.year}
                  heatmap={payload.activity_heatmap}
                  theme={theme === 'light' ? 'light' : 'dark'}
                  activeDays={payload.headline.active_days}
                  consistencyPct={payload.headline.consistency_pct}
                  longestStreakDays={payload.headline.longest_streak_days}
                  longestStreakStart={payload.headline.longest_streak_start}
                  longestStreakEnd={payload.headline.longest_streak_end}
                />
                <WrappedSkyline3D
                  year={payload.year}
                  heatmap={payload.activity_heatmap}
                  theme={theme === 'light' ? 'light' : 'dark'}
                  longestStreakStart={payload.headline.longest_streak_start}
                  longestStreakEnd={payload.headline.longest_streak_end}
                />
              </div>
            )}
          </div>
        )}

        {activeChapter === 'monthly' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <ChartNoAxesColumn size={15} />
              <span>Learning Evolution Timeline (UTC)</span>
            </div>
            <div className="grid grid-cols-12 gap-1.5 sm:gap-2 items-end h-44 pt-4 border-b border-mathua-border pb-2">
              {payload.monthly_series.map((m) => {
                const hPct = m.attempts > 0 ? Math.max(8, Math.round((m.attempts / maxMonthAttempts) * 100)) : 2
                return (
                  <div key={m.month} className="flex flex-col items-center gap-1 h-full justify-end">
                    <span className="font-mono text-[10px] text-mathua-muted">
                      {m.attempts > 0 ? m.attempts : ''}
                    </span>
                    <div
                      className={`w-full transition-all ${m.attempts > 0 ? 'bg-mathua-blue' : 'bg-mathua-surface-elevated'}`}
                      style={{ height: `${hPct}%` }}
                      title={`${m.label}: ${m.attempts} attempts${m.accuracy_pct ? ` (${m.accuracy_pct}% acc)` : ''}, ${m.net_xp} XP, ${m.mastered} mastered`}
                    />
                    <span className="font-mono text-[10px] text-mathua-secondary">{m.label}</span>
                  </div>
                )
              })}
            </div>
            <p className="font-mono text-xs text-mathua-muted">
              Attempts, accuracy trends and domain shifts are bucketed strictly by UTC calendar month.
            </p>

            {payload.timeline && payload.timeline.length > 0 && (
              <div className="space-y-2 border-t border-mathua-border pt-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                  Verified Chronological Milestones
                </p>
                <ol className="space-y-2.5">
                  {payload.timeline.map((ms, idx) => (
                    <li key={`${ms.date}-${ms.kind}-${idx}`} className="border border-mathua-border bg-mathua-bg p-3 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="font-serif text-sm text-mathua-primary">{ms.title}</p>
                        <p className="text-xs text-mathua-secondary">{ms.detail}</p>
                      </div>
                      <span className="font-mono text-[11px] text-mathua-muted">{ms.date}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {activeChapter === 'domains' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <Layers size={15} />
              <span>Domains Explored ({payload.domains.domains_explored})</span>
            </div>
            <div className="space-y-3">
              {payload.domains.breakdown.slice(0, 8).map((dom) => {
                const maxAtt = Math.max(1, payload.domains.breakdown[0]?.attempts ?? 1)
                const widthPct = Math.max(6, Math.round((dom.attempts / maxAtt) * 100))
                return (
                  <div key={dom.domain} className="space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                      <span className="font-serif text-sm text-mathua-primary">{domainLabel(dom.domain)}</span>
                      <span className="font-mono text-mathua-muted">
                        {dom.mastered_in_year} mastered · {dom.attempts} attempts · {dom.accuracy_pct}% acc
                      </span>
                    </div>
                    <div className="h-2 w-full bg-mathua-surface-elevated">
                      <div
                        className="h-2"
                        style={{ width: `${widthPct}%`, backgroundColor: domainColor(dom.domain, theme === 'light' ? 'light' : 'dark') }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {activeChapter === 'transformation' && payload.transformation?.available && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <ChartNoAxesColumn size={15} />
              <span>Learning Transformation</span>
            </div>
            <p className="text-xs text-mathua-secondary">
              Comparing verifiable demonstrated understanding from{' '}
              <span className="font-mono text-mathua-primary">{payload.transformation.baseline_label}</span> to{' '}
              <span className="font-mono text-mathua-primary">{payload.transformation.end_label}</span>.
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              {(payload.transformation.metrics ?? []).map((m) => {
                const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
                const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
                return (
                  <div key={m.key} className="border border-mathua-border bg-mathua-bg p-4">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">{m.label}</p>
                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <p className="font-serif text-xl text-mathua-primary">
                        {fmt(m.start_val)} → {fmt(m.end_val)}
                      </p>
                      <span className={`font-mono text-xs ${m.delta >= 0 ? 'text-mathua-green' : 'text-mathua-yellow'}`}>
                        {deltaStr}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
            {payload.transformation.proofs_solved_year > 0 && (
              <p className="font-mono text-xs text-mathua-muted">
                Reasoning Lab proofs solved in period: {payload.transformation.proofs_solved_year}.
              </p>
            )}
          </div>
        )}

        {activeChapter === 'achievements' && achievementsList.length > 0 && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <Trophy size={15} />
              <span>Verified Standout Achievements</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {achievementsList.map((item) => (
                <div key={item.key} className="border border-mathua-border bg-mathua-bg p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">{item.title}</p>
                    {item.date && <span className="font-mono text-[10px] text-mathua-muted">{item.date}</span>}
                  </div>
                  <p className="mt-1.5 font-serif text-xl text-mathua-primary">{item.value}</p>
                  <p className="mt-1 text-xs text-mathua-secondary">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeChapter === 'fsrs' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <RotateCcw size={15} />
              <span>FSRS-6 Memory &amp; Recovery</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Reviews" value={payload.fsrs.reviews_completed.toLocaleString()} sub={`${payload.fsrs.completed_review_runs} runs finished`} />
              <StatCard label="Retention" value={`${payload.fsrs.retention_pct}%`} sub="Good vs Again recall" />
              <StatCard label="Lapses Recovered" value={payload.fsrs.lapses_recovered.toLocaleString()} sub="Again → Good" />
              <StatCard label="Overdue Rescues" value={payload.fsrs.overdue_rescues.toLocaleString()} sub={`avg ΔS ${payload.fsrs.avg_stability_gain >= 0 ? '+' : ''}${payload.fsrs.avg_stability_gain}d`} />
            </div>
          </div>
        )}

        {activeChapter === 'proofs' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <Lightbulb size={15} />
              <span>Proofs &amp; Reasoning Lab</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Lab Solved" value={payload.proofs.reasoning_solved.toLocaleString()} sub={`${payload.proofs.distinct_exercises_solved} distinct exercises`} />
              <StatCard label="Formal Proofs" value={payload.proofs.formal_proofs_solved.toLocaleString()} sub="Lean 4 verified" />
              <StatCard label="Proof Ordering" value={payload.proofs.proof_order_solved.toLocaleString()} sub={`${payload.proofs.assumptions_solved} assumptions`} />
              <StatCard label="Curriculum Proofs" value={payload.proofs.curriculum_proof_attempts.toLocaleString()} sub={`Best lab score ${payload.proofs.best_score}/100`} />
            </div>
          </div>
        )}

        {activeChapter === 'assessments' && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <Shield size={15} />
              <span>Diagnostics, Quizzes &amp; Tutoring</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Diagnostics" value={payload.assessments.diagnostics_completed.toLocaleString()} sub={`${payload.assessments.diagnostic_questions} questions`} />
              <StatCard label="Mastery Checks" value={payload.assessments.mastery_checks_completed.toLocaleString()} sub="completed mastery checks" />
              <StatCard label="Timed Quizzes" value={payload.assessments.timed_quizzes_completed.toLocaleString()} sub="completed runs" />
              <StatCard label="Socratic Tutor" value={payload.assessments.socratic_sessions.toLocaleString()} sub="coaching sessions" />
            </div>
          </div>
        )}

        {activeChapter === 'competitive' && !payload.competitive.hidden_by_privacy && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-blue">
              <Trophy size={15} />
              <span>Competitive Legacy &amp; Leadership Timeline</span>
            </div>

            {/* Section A: Verified Weekly Leagues & Annual Standing */}
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Verified Weekly Leagues &amp; Annual Cohort Standing
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {payload.competitive.annual_rank > 0 && (
                  <StatCard
                    label={`${payload.year} Standing`}
                    value={`#${payload.competitive.annual_rank}`}
                    sub={`Top ${payload.competitive.top_percentile}% of ${payload.competitive.cohort_size}${payload.competitive.annual_tied_count > 1 ? ` · tied with ${payload.competitive.annual_tied_count}` : ''}`}
                  />
                )}
                {payload.competitive.league_weeks_competed > 0 && (
                  <StatCard
                    label="Peak League"
                    value={(payload.competitive.peak_league_tier ?? 'bronze').toUpperCase()}
                    sub={`${payload.competitive.league_weeks_competed} ${payload.competitive.league_weeks_competed === 1 ? 'week' : 'weeks'} · ${payload.competitive.league_promotions} ${payload.competitive.league_promotions === 1 ? 'promotion' : 'promotions'} · ${payload.competitive.league_podiums} ${payload.competitive.league_podiums === 1 ? 'podium' : 'podiums'}`}
                  />
                )}
                {payload.competitive.best_week_xp > 0 && (
                  <StatCard
                    label="Best Week"
                    value={`${payload.competitive.best_week_xp.toLocaleString()} XP`}
                    sub={payload.competitive.best_week_key ? `Week of ${payload.competitive.best_week_key}` : ''}
                  />
                )}
              </div>
            </div>

            {/* Section B: Forward-Looking Daily UTC Snapshots */}
            {payload.competitive.tracked_snapshot_days > 0 && (
              <div className="space-y-2 border-t border-mathua-border pt-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                  Tracked Daily UTC Snapshots ({payload.competitive.measurement_resolution === 'daily_utc' ? 'Daily UTC resolution' : 'Daily UTC'}
                  {payload.competitive.tracking_started_at ? ` · tracking started ${payload.competitive.tracking_started_at.slice(0, 10)} UTC` : ''})
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <StatCard
                    label="Cumulative #1 Days"
                    value={payload.competitive.days_at_rank_1.toLocaleString()}
                    sub={`${payload.competitive.consecutive_days_at_rank_1 ?? 0}d longest consecutive reign`}
                  />
                  <StatCard
                    label="Cumulative Top-10"
                    value={payload.competitive.days_in_top_10.toLocaleString()}
                    sub={`${payload.competitive.consecutive_days_in_top_10 ?? 0}d consecutive (${payload.competitive.tracked_snapshot_days}d tracked)`}
                  />
                  {(payload.competitive.peak_all_time_rank ?? 0) > 0 && (
                    <StatCard
                      label="Peak All-Time Rank"
                      value={`#${payload.competitive.peak_all_time_rank}`}
                      sub="tracked daily snapshots"
                    />
                  )}
                  {(payload.competitive.peak_monthly_rank ?? 0) > 0 && (
                    <StatCard
                      label="Peak Monthly Rank"
                      value={`#${payload.competitive.peak_monthly_rank}`}
                      sub="tracked daily snapshots"
                    />
                  )}
                </div>
              </div>
            )}

            {/* Section C: Permanent Historical Titles */}
            {earnedTitles.length > 0 && (
              <div className="border border-mathua-border bg-mathua-bg p-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted mb-2">
                  Permanent Earned Titles
                </p>
                <div className="flex flex-wrap gap-2">
                  {earnedTitles.map((t) => (
                    <span
                      key={`${t.title_key}-${t.period_key}`}
                      className="border border-mathua-blue bg-mathua-blue-faint px-2.5 py-1 font-mono text-xs text-mathua-blue"
                    >
                      {t.label} · {t.period_key}{t.shared_tie ? ' (shared #1)' : ''}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Section D: Leadership Timeline */}
            {payload.competitive.leadership_timeline && payload.competitive.leadership_timeline.length > 0 && (
              <div className="space-y-2 border-t border-mathua-border pt-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                  Leadership Timeline
                </p>
                <ol className="space-y-2">
                  {payload.competitive.leadership_timeline.map((ev, idx) => (
                    <li key={`${ev.date}-${ev.kind}-${idx}`} className="border border-mathua-border bg-mathua-bg px-3 py-2.5 flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs text-mathua-primary">{ev.title}</span>
                        <span className="ml-2 text-xs text-mathua-secondary">{ev.detail}</span>
                      </div>
                      <span className="font-mono text-[11px] text-mathua-muted">{ev.date}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {payload.competitive.snapshot_instrumentation && (
              <p className="font-mono text-[11px] text-mathua-muted">
                {payload.competitive.snapshot_instrumentation}
              </p>
            )}
          </div>
        )}

        {activeChapter === 'frontier' && payload.frontier && (
          <div className="space-y-5">
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-mathua-green">
              <Compass size={15} />
              <span>Next Frontier</span>
            </div>
            <div className="border border-mathua-green bg-mathua-bg p-5 space-y-2">
              <h2 className="font-serif text-2xl sm:text-3xl text-mathua-primary">{payload.frontier.domain_label}</h2>
              <p className="text-sm text-mathua-secondary leading-relaxed">{payload.frontier.explanation}</p>
              <p className="font-mono text-xs text-mathua-muted">{payload.frontier.evidence}</p>
              {payload.frontier.weak_prereq_note && (
                <p className="font-mono text-xs text-mathua-yellow pt-1">{payload.frontier.weak_prereq_note}</p>
              )}
            </div>
            {payload.frontier.ready_concepts.length > 0 && (
              <div className="space-y-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                  Unlocked Concepts Ready From Your Demonstrated Prerequisites
                </p>
                <div className="grid sm:grid-cols-3 gap-3">
                  {payload.frontier.ready_concepts.map((rc) => (
                    <div key={rc.concept_id} className="border border-mathua-border bg-mathua-bg p-3.5">
                      <p className="font-serif text-sm text-mathua-primary">{rc.label}</p>
                      {rc.prereq_labels && rc.prereq_labels.length > 0 && (
                        <p className="mt-1 font-mono text-[10px] text-mathua-muted">
                          Built on: {rc.prereq_labels.join(', ')}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeChapter === 'archetype' && payload.archetype && (
          <div className="space-y-4">
            <p className="font-mono text-xs uppercase tracking-wider text-mathua-blue">
              {payload.archetype.is_light_fallback ? `${payload.year} Early Learner Identity` : `${payload.year} Learner Identity`}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-mathua-primary">{payload.archetype.title}</h2>
            <p className="text-base text-mathua-secondary max-w-[60ch] leading-relaxed">
              {payload.archetype.tagline}
            </p>
            {payload.archetype.secondary_strengths && payload.archetype.secondary_strengths.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Secondary strengths:</span>
                {payload.archetype.secondary_strengths.map((s) => (
                  <span key={s} className="border border-mathua-green bg-mathua-bg px-2.5 py-0.5 font-mono text-xs text-mathua-green">
                    {s}
                  </span>
                ))}
              </div>
            )}
            <p className="font-mono text-xs text-mathua-muted border-t border-mathua-border pt-3">
              Basis: {payload.archetype.evidence}
            </p>
          </div>
        )}
      </section>

      {/* Customizable 6-Layout PNG Card Export & Public Share Controls */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="border border-mathua-border bg-mathua-surface p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-sm text-mathua-primary">Export PNG Share Card</h2>
              <p className="text-xs text-mathua-muted mt-0.5">
                Choose from your available layouts and customize visible metrics. Rendered locally on HTML5 Canvas.
              </p>
            </div>
            <SunMoon size={16} />
          </div>

          {layoutOptions.length > 0 && (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Card edition ({layoutOptions.length} designs)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {layoutOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCardLayout(opt.id)}
                    className={`border px-2.5 py-1.5 font-mono text-[11px] flex items-center gap-1.5 ${
                      cardLayout === opt.id
                        ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                        : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="text-[9px] uppercase text-mathua-muted">{opt.styleTag}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Color world</p>
            <div className="flex flex-wrap gap-1.5">
              {CARD_THEME_OPTIONS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setCardTheme(t.id)}
                  className={`inline-flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[11px] ${
                    cardTheme === t.id
                      ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                      : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue'
                  }`}
                >
                  <span className="inline-flex items-center -space-x-1" aria-hidden="true">
                    {t.swatch.map((col, idx) => (
                      <span
                        key={idx}
                        className="inline-block h-2.5 w-2.5 rounded-full border border-mathua-border"
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </span>
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['story', 'carousel', 'landscape'] as CardFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setCardFormat(fmt)}
                className={`border px-3 py-1.5 font-mono text-xs ${
                  cardFormat === fmt
                    ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                    : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue'
                }`}
              >
                {fmt === 'story' ? 'Story 1080×1920' : fmt === 'carousel' ? '4:5 Feed 1080×1350' : 'Landscape 1200×630'}
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label htmlFor="wrapped-custom-caption" className="block font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
              Personal card line (optional)
            </label>
            <input
              id="wrapped-custom-caption"
              type="text"
              maxLength={90}
              value={customCaption}
              onChange={(e) => setCustomCaption(e.target.value)}
              placeholder={payload.personal_headline || 'Add a short line for your exported card'}
              className="w-full border border-mathua-border bg-mathua-bg px-3 py-1.5 font-mono text-xs text-mathua-primary placeholder:text-mathua-muted"
            />
          </div>

          {(cardLayout === 'year' || cardLayout === 'studio') && cardFormat === 'landscape' && (filteredCardInput.activityHeatmap?.length ?? 0) > 0 && (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Landscape visual</p>
              <div className="flex flex-wrap gap-2">
                {(['skyline', 'calendar'] as CardVisualMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setVisualMode(mode)}
                    className={`border px-3 py-1.5 font-mono text-xs ${
                      visualMode === mode
                        ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                        : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue'
                    }`}
                  >
                    {mode === 'skyline' ? '3D Skyline' : 'Yearly Calendar'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {previewUrl && (
            <div className="border border-mathua-border bg-mathua-bg p-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted mb-2">
                Live Card Preview
              </p>
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewUrl}
                  alt={`Live preview of ${layoutOptions.find((l) => l.id === cardLayout)?.label ?? 'Wrapped'} card`}
                  className={
                    cardFormat === 'story' || cardFormat === 'carousel'
                      ? 'max-h-[420px] w-auto border border-mathua-border'
                      : 'w-full h-auto border border-mathua-border'
                  }
                />
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadCard()}
              disabled={exporting}
              className="border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover disabled:opacity-50"
            >
              {exporting ? 'Rendering PNG…' : 'Download PNG card'}
            </button>
            {carouselPackCount >= 2 && (
              <button
                type="button"
                onClick={() => void handleDownloadCarouselPack()}
                disabled={exporting}
                className="border border-mathua-border px-4 py-2 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
              >
                Download 4:5 Carousel Pack ({carouselPackCount} slides)
              </button>
            )}
            {canNativeShareFiles() && (
              <button
                type="button"
                onClick={() => void handleNativeShare()}
                disabled={exporting}
                className="border border-mathua-border px-4 py-2 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
              >
                Share image
              </button>
            )}
          </div>
          {exportStatus && <p className="font-mono text-xs text-mathua-green">{exportStatus}</p>}
          {exportError && <p className="font-mono text-xs text-mathua-red">{exportError}</p>}
        </section>

        {!readOnlyPreview && (
          <section className="border border-mathua-border bg-mathua-surface p-5 space-y-4">
            <div>
              <h2 className="font-mono text-sm text-mathua-primary">Customize Metrics &amp; Share Link</h2>
              <p className="text-xs text-mathua-muted mt-0.5">
                Toggles apply to both your exported PNG card and your revocable public link.
              </p>
            </div>

            <div className="space-y-1.5">
              {SHARE_SECTION_OPTIONS.filter(
                (opt) => !(opt.key === 'competitive' && payload.competitive.hidden_by_privacy),
              ).map((opt) => {
                const checked = shareState.approved_sections.includes(opt.key)
                return (
                  <label key={opt.key} className="flex items-center gap-2 text-xs text-mathua-secondary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleApprovedSection(opt.key)}
                      className="accent-mathua-blue"
                    />
                    <span>{opt.label}</span>
                  </label>
                )
              })}
            </div>

            {!shareState.can_share_link ? (
              <p className="text-xs text-mathua-secondary">
                {payload.is_guest
                  ? 'Sign up with a password account to publish a permanent share link while preserving your guest progress.'
                  : 'Complete at least one activity in the reporting window to enable public sharing.'}
              </p>
            ) : shareState.enabled && shareUrl ? (
              <div className="space-y-2.5">
                <input
                  readOnly
                  value={shareUrl}
                  aria-label="Wrapped share link"
                  onFocus={(e) => e.currentTarget.select()}
                  className="w-full border border-mathua-border bg-mathua-code px-3 py-2 font-mono text-xs text-mathua-primary"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (navigator.clipboard?.writeText) {
                        void navigator.clipboard.writeText(shareUrl).catch(() => {})
                      }
                      setCopied(true)
                      setTimeout(() => setCopied(false), 2000)
                    }}
                    className="inline-flex items-center gap-1.5 border border-mathua-border px-3 py-1.5 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue"
                  >
                    {copied ? <CopyCheck size={14} /> : <Copy size={14} />}
                    <span>{copied ? 'Copied' : 'Copy link'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={shareBusy}
                    onClick={() => void handleShareSave({ enabled: true, rotate: true })}
                    className="border border-mathua-border px-3 py-1.5 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
                  >
                    Rotate link
                  </button>
                  <button
                    type="button"
                    disabled={shareBusy}
                    onClick={() => void handleShareSave({ enabled: false })}
                    className="border border-mathua-red px-3 py-1.5 font-mono text-xs text-mathua-red hover:bg-mathua-red hover:text-white disabled:opacity-50"
                  >
                    Revoke link
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={shareBusy}
                onClick={() => void handleShareSave({ enabled: true })}
                className="border border-mathua-blue px-4 py-2 font-mono text-xs text-mathua-blue hover:bg-mathua-blue-faint disabled:opacity-50"
              >
                {shareBusy ? 'Creating link…' : 'Enable public share link'}
              </button>
            )}
            {shareError && <p className="font-mono text-xs text-mathua-red">{shareError}</p>}
          </section>
        )}
      </div>

      {/* Data honesty disclosures */}
      {payload.unavailable_notes.length > 0 && (
        <details className="border border-mathua-border bg-mathua-surface p-4 text-xs text-mathua-muted">
          <summary className="cursor-pointer font-mono uppercase tracking-wider text-mathua-secondary">
            Data scope and methodology
          </summary>
          <ul className="mt-3 list-disc pl-5 space-y-1">
            {payload.unavailable_notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function StatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="border border-mathua-border bg-mathua-bg p-4">
      <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">{label}</p>
      <p className="mt-1.5 font-serif text-2xl text-mathua-primary">{value}</p>
      {sub && <p className="mt-1 font-mono text-[11px] text-mathua-secondary">{sub}</p>}
    </div>
  )
}
