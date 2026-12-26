'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import LeagueAvatar from '../LeagueAvatar'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from '../icons'
import { domainLabel } from '../../lib/graphDomains'
import type { WrappedPayload } from '../../lib/wrappedApi'
import type { AvatarFrameTier } from '../../lib/wrappedCardCanvas'
import type { SoundtrackActId } from '../../lib/wrappedSoundtrack'

interface StorySlide {
  id: string
  act: SoundtrackActId
  kicker: string
  hook: string
  heroValue: string
  heroUnit?: string
  detail: string
  subDetail?: string
  showAvatar?: boolean
  isWelcome?: boolean
  bars?: { label: string; value: string; pct: number }[]
}

interface WrappedStoryPlayerProps {
  payload: WrappedPayload
  avatarUrl?: string
  avatarPreset?: number | null
  frameTier: AvatarFrameTier
  onActChange?: (act: SoundtrackActId) => void
  onStartAudio?: () => void
  onFinishToCards: () => void
}

const SLIDE_DURATION_MS = 5200

export default function WrappedStoryPlayer({
  payload,
  avatarUrl,
  avatarPreset,
  frameTier,
  onActChange,
  onStartAudio,
  onFinishToCards,
}: WrappedStoryPlayerProps) {
  const slides = useMemo<StorySlide[]>(() => {
    const list: StorySlide[] = []
    const h = payload.headline

    // Slide 0: Warm personal welcome
    list.push({
      id: 'welcome',
      act: 'curiosity',
      kicker: `Mathua Wrapped · ${payload.year}`,
      hook: `Welcome, ${payload.identity.display_name}.`,
      heroValue: `Your ${payload.year}`,
      heroUnit: 'in review',
      detail: `Take a moment to look back at everything you worked through in ${payload.year}. Turn sound on if you want the soundtrack, then step through your highlights.`,
      subDetail: 'Swipe or tap Next to move at your own pace.',
      showAvatar: true,
      isWelcome: true,
    })

    // Act 1: Curiosity & anticipation
    list.push({
      id: 'curiosity',
      act: 'curiosity',
      kicker: 'Showing up',
      hook: `${payload.identity.display_name}, here is the year you built.`,
      heroValue: `${h.active_days}`,
      heroUnit: h.active_days === 1 ? 'active day' : 'active days',
      detail:
        payload.personal_headline ||
        `${h.total_attempts.toLocaleString()} problems worked through in ${payload.year}.`,
      subDetail: payload.study_rhythm
        ? `${payload.study_rhythm.chronotype} · ${payload.study_rhythm.chronotype_detail}`
        : `${h.active_answer_minutes.toLocaleString()} minutes spent solving.`,
      showAvatar: true,
    })

    // Act 2: Discovery & exploration (domains + consistency)
    if (payload.domains.breakdown.length > 0) {
      const top = payload.domains.breakdown.slice(0, 4)
      const maxAtt = Math.max(1, top[0]?.attempts ?? 1)
      list.push({
        id: 'discovery',
        act: 'discovery',
        kicker: 'Where you spent your time',
        hook: 'These topics pulled you back most.',
        heroValue: domainLabel(payload.domains.top_domain || top[0].domain),
        detail: `Practiced across ${payload.domains.domains_explored} ${payload.domains.domains_explored === 1 ? 'subject' : 'subjects'} with a ${h.longest_streak_days}-day best streak.`,
        bars: top.map((d) => ({
          label: domainLabel(d.domain),
          value: `${d.mastered_in_year} mastered`,
          pct: Math.max(12, Math.round((d.attempts / maxAtt) * 100)),
        })),
      })
    }

    // Act 3: Personal achievement
    const heroAch =
      payload.achievements?.hardest_concept_mastered ||
      payload.achievements?.greatest_accuracy_gain ||
      payload.achievements?.first_proof_completed
    list.push({
      id: 'achievement',
      act: 'achievement',
      kicker: 'Standout moment',
      hook: heroAch ? heroAch.title : 'Steady progress, earned one step at a time.',
      heroValue: heroAch ? heroAch.value : `${h.concepts_mastered}`,
      heroUnit: heroAch ? undefined : h.concepts_mastered === 1 ? 'concept mastered' : 'concepts mastered',
      detail: heroAch
        ? heroAch.detail
        : `${h.net_xp.toLocaleString()} Net XP earned at ${h.accuracy_pct}% accuracy.`,
      subDetail:
        payload.proofs.reasoning_solved > 0
          ? `${payload.proofs.reasoning_solved} Reasoning Lab ${payload.proofs.reasoning_solved === 1 ? 'proof' : 'proofs'} solved · ${payload.fsrs.reviews_completed} reviews completed.`
          : payload.mastery.comeback
            ? `Hardest comeback: ${payload.mastery.comeback.label} (${payload.mastery.comeback.misses_before} tries before it clicked).`
            : undefined,
    })

    // Act 4: Competitive intensity (omitted when private or absent)
    if (
      !payload.competitive.hidden_by_privacy &&
      (payload.competitive.annual_rank > 0 || payload.competitive.league_weeks_competed > 0)
    ) {
      const tierCap = (payload.competitive.peak_league_tier || frameTier).toUpperCase()
      list.push({
        id: 'intensity',
        act: 'intensity',
        kicker: 'On the leaderboard',
        hook:
          payload.competitive.annual_rank > 0 &&
          payload.competitive.top_percentile > 0 &&
          payload.competitive.top_percentile <= 50
            ? `Finished in the top ${payload.competitive.top_percentile}% of learners.`
            : payload.competitive.annual_rank > 0
              ? `Ranked #${payload.competitive.annual_rank} across ${payload.year}.`
              : `Competed across ${payload.competitive.league_weeks_competed} league weeks.`,
        heroValue:
          payload.competitive.annual_rank > 0
            ? `#${payload.competitive.annual_rank}`
            : tierCap,
        heroUnit:
          payload.competitive.annual_rank > 0 ? `${tierCap} LEAGUE` : 'PEAK LEAGUE',
        detail:
          payload.competitive.best_week_xp > 0
            ? `Best week: ${payload.competitive.best_week_xp.toLocaleString()} XP · ${payload.competitive.league_podiums} league ${payload.competitive.league_podiums === 1 ? 'podium' : 'podiums'}.`
            : `${payload.competitive.league_weeks_competed} weeks competed.`,
        subDetail:
          payload.competitive.titles.length > 0
            ? `Titles earned: ${payload.competitive.titles.slice(0, 3).map((t) => t.label).join(' · ')}`
            : undefined,
      })
    }

    // Act 5: Reflection & resolution (Mathematical Identity)
    if (payload.archetype) {
      list.push({
        id: 'reflection',
        act: 'reflection',
        kicker: `Your ${payload.year} style`,
        hook: 'How your work came together.',
        heroValue: payload.archetype.title,
        detail: payload.archetype.tagline,
        subDetail: payload.archetype.evidence,
        showAvatar: true,
      })
    }

    // Act 6: Optimism about future possibilities (Next Frontier)
    if (payload.frontier) {
      list.push({
        id: 'optimism',
        act: 'optimism',
        kicker: 'Up next',
        hook: 'Your foundation opened a new frontier.',
        heroValue: payload.frontier.domain_label,
        detail: payload.frontier.explanation,
        subDetail:
          payload.frontier.ready_concepts.length > 0
            ? `Ready next: ${payload.frontier.ready_concepts.slice(0, 3).map((c) => c.label).join(' · ')}`
            : undefined,
      })
    }

    return list
  }, [payload, frameTier])

  const [idx, setIdx] = useState(0)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const [beatTwo, setBeatTwo] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const touchStartX = useRef<number | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReducedMotion(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches)
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [])

  const active = slides[Math.min(idx, slides.length - 1)] ?? slides[0]

  useEffect(() => {
    if (active && onActChange) {
      onActChange(active.act)
    }
  }, [active, onActChange])

  // Two-beat reveal: hook lands first, hero stat snaps in cleanly 260ms later
  useEffect(() => {
    if (reducedMotion) {
      setBeatTwo(true)
      return
    }
    setBeatTwo(false)
    const t = setTimeout(() => setBeatTwo(true), 240)
    return () => clearTimeout(t)
  }, [idx, reducedMotion])

  // Auto-advance progress timer (hold calmly on the welcome slide until the user starts)
  useEffect(() => {
    if (paused || active?.isWelcome) {
      setProgress(active?.isWelcome ? 100 : 0)
      return
    }
    setProgress(0)
    const start = Date.now()
    const tick = setInterval(() => {
      const pct = Math.min(100, ((Date.now() - start) / SLIDE_DURATION_MS) * 100)
      setProgress(pct)
      if (pct >= 100) {
        clearInterval(tick)
        if (idx < slides.length - 1) {
          setIdx((i) => Math.min(slides.length - 1, i + 1))
        } else {
          onFinishToCards()
        }
      }
    }, 50)
    return () => clearInterval(tick)
  }, [idx, paused, active?.isWelcome, slides.length, onFinishToCards])

  // Keyboard navigation inside Play Story
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'ArrowRight') {
        if (idx < slides.length - 1) setIdx((i) => i + 1)
        else onFinishToCards()
      } else if (e.key === 'ArrowLeft') {
        setIdx((i) => Math.max(0, i - 1))
      } else if (e.key === ' ') {
        e.preventDefault()
        setPaused((p) => !p)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [idx, slides.length, onFinishToCards])

  if (!active) return null

  return (
    <section
      aria-label="Mathua Wrapped story player"
      className="border border-mathua-border bg-mathua-surface px-5 py-6 sm:px-10 sm:py-8 space-y-6"
    >
      {/* Top story progress bar */}
      <div
        className="mx-auto max-w-[520px] grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))` }}
      >
        {slides.map((s, i) => {
          const fill = i < idx ? 100 : i === idx ? progress : 0
          return (
            <button
              key={s.id}
              type="button"
              aria-label={`Story slide ${i + 1}: ${s.kicker}`}
              onClick={() => setIdx(i)}
              className="h-1.5 bg-mathua-border overflow-hidden text-left"
            >
              <span
                className="block h-full bg-mathua-blue transition-[width] duration-75"
                style={{ width: `${fill}%` }}
              />
            </button>
          )
        })}
      </div>

      {/* Centered 9:16-proportioned story theater (full-width & swipeable on mobile) */}
      <div
        className="flex items-center justify-center gap-3 sm:gap-6"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null
        }}
        onTouchEnd={(e) => {
          const startX = touchStartX.current
          touchStartX.current = null
          if (startX === null) return
          const endX = e.changedTouches[0]?.clientX ?? startX
          const dx = endX - startX
          if (Math.abs(dx) >= 44) {
            if (dx < 0) {
              if (idx < slides.length - 1) setIdx((i) => i + 1)
              else onFinishToCards()
            } else {
              setIdx((i) => Math.max(0, i - 1))
            }
          }
        }}
      >
        <button
          type="button"
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          disabled={idx <= 0}
          aria-label="Previous story slide"
          className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-mathua-border bg-mathua-bg text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary disabled:opacity-30"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="w-full max-w-[460px] min-h-[410px] sm:min-h-[480px] border border-mathua-border bg-mathua-bg p-5 sm:p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                {active.kicker}
              </p>
              <span className="font-mono text-[11px] text-mathua-muted">
                {idx + 1} / {slides.length}
              </span>
            </div>

            <p className="font-serif text-xl sm:text-2xl text-mathua-primary leading-snug">
              {active.hook}
            </p>
          </div>

          <div
            className={`my-6 space-y-4 transition-all duration-300 ${
              beatTwo ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            {active.showAvatar && (
              <div className="flex justify-center pb-1">
                <LeagueAvatar
                  tier={frameTier}
                  weeklyXp={Math.max(1, payload.headline.net_xp)}
                  seed={payload.identity.username || payload.identity.display_name}
                  name={payload.identity.display_name}
                  size={74}
                  url={avatarUrl}
                  preset={avatarPreset ?? undefined}
                />
              </div>
            )}

            <div className={active.showAvatar ? 'text-center' : ''}>
              <p className="font-serif text-4xl sm:text-5xl text-mathua-primary leading-tight">
                {active.heroValue}
              </p>
              {active.heroUnit && (
                <p className="mt-1 font-mono text-xs uppercase tracking-wider text-mathua-blue">
                  {active.heroUnit}
                </p>
              )}
            </div>

            {active.bars && active.bars.length > 0 && (
              <div className="space-y-2.5 pt-2">
                {active.bars.map((b) => (
                  <div key={b.label} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="text-mathua-primary font-medium">{b.label}</span>
                      <span className="font-mono text-[11px] text-mathua-muted">{b.value}</span>
                    </div>
                    <div className="h-2 bg-mathua-surface-elevated">
                      <div className="h-2 bg-mathua-blue" style={{ width: `${b.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className={`text-sm text-mathua-secondary leading-relaxed ${active.showAvatar ? 'text-center' : ''}`}>
              {active.detail}
            </p>
            {active.subDetail && (
              <p className={`font-mono text-xs text-mathua-muted ${active.showAvatar ? 'text-center' : ''}`}>
                {active.subDetail}
              </p>
            )}
            {active.isWelcome && slides.length > 1 && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    onStartAudio?.()
                    setIdx(1)
                  }}
                  className="border border-mathua-blue bg-mathua-blue px-6 py-2.5 font-mono text-xs text-white hover:bg-mathua-blue-hover"
                >
                  Start my story →
                </button>
              </div>
            )}
            {idx === slides.length - 1 && (
              <p className="border-t border-mathua-border pt-3 text-xs text-mathua-secondary">
                Help more learners find Mathua. Pick a card and share your {payload.year} on the next screen.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-mathua-border pt-3 font-mono text-[11px] text-mathua-muted">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="inline-flex items-center gap-1.5 hover:text-mathua-primary"
              >
                {paused ? <Play size={13} /> : <Pause size={13} />}
                <span>{paused ? 'Resume' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIdx(0)}
                className="inline-flex items-center gap-1 hover:text-mathua-primary"
              >
                <RotateCcw size={12} />
                <span>Restart</span>
              </button>
            </div>
            <div className="flex sm:hidden items-center gap-1.5">
              <button
                type="button"
                onClick={() => setIdx((i) => Math.max(0, i - 1))}
                disabled={idx <= 0}
                aria-label="Previous slide"
                className="flex h-7 w-7 items-center justify-center border border-mathua-border disabled:opacity-30"
              >
                <ChevronLeft size={13} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (idx < slides.length - 1) setIdx((i) => i + 1)
                  else onFinishToCards()
                }}
                aria-label="Next slide"
                className="flex h-7 w-7 items-center justify-center border border-mathua-border"
              >
                <ChevronRight size={13} />
              </button>
            </div>
            <button
              type="button"
              onClick={onFinishToCards}
              className="text-mathua-blue hover:underline"
            >
              {idx >= slides.length - 1 ? 'Explore & share cards →' : 'Skip to cards →'}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (idx < slides.length - 1) setIdx((i) => i + 1)
            else onFinishToCards()
          }}
          aria-label="Next story slide"
          className="hidden sm:flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-mathua-border bg-mathua-bg text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary"
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </section>
  )
}
