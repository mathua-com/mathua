'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import LeagueAvatar from '../LeagueAvatar'
import ConsistencyCalendar from './ConsistencyCalendar'
import WrappedCompareModal from './WrappedCompareModal'
import WrappedSkyline3D from './WrappedSkyline3D'
import WrappedStoryPlayer from './WrappedStoryPlayer'
import {
  ChartNoAxesColumn,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  CopyCheck,
  Layers,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  Users,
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
  canCopyCardImage,
  canNativeShareFiles,
  cardInputFromPayload,
  collectAchievementsList,
  copyWrappedCardImage,
  downloadWrappedCardPng,
  renderWrappedCardCanvas,
  resolveAvatarFrameTier,
  shareWrappedCardNative,
  type CardArtTheme,
  type CardFormat,
  type CardLayout,
  type CardVisualMode,
} from '../../lib/wrappedCardCanvas'
import {
  MathuaWrappedSoundtrack,
  SOUNDTRACK_ACTS,
  getSoundtrackAct,
  isWebAudioSupported,
  soundtrackActForCardLayout,
  type SoundtrackActId,
} from '../../lib/wrappedSoundtrack'
import { markWrappedOpened } from '../../lib/wrappedNotice'

const CHAPTER_TO_CARD: Record<string, CardLayout> = {
  headline: 'year',
  monthly: 'calendar',
  domains: 'poster',
  transformation: 'transformation',
  achievements: 'achievement',
  fsrs: 'studio',
  proofs: 'identity',
  assessments: 'receipt',
  competitive: 'legacy',
  frontier: 'frontier',
  archetype: 'identity',
}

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
  previousPayload?: WrappedPayload | null
  share?: WrappedShareState
  history?: LeaderboardHistoryResponse | null
  readOnlyPreview?: boolean
  isDemo?: boolean
  defaultView?: 'story' | 'cards' | 'report'
}

export default function WrappedDeck({
  payload,
  previousPayload = null,
  share: initialShare,
  history,
  readOnlyPreview = false,
  isDemo = false,
  defaultView = 'cards',
}: WrappedDeckProps) {
  const { theme } = useTheme()
  const chapters = useMemo(
    () => (payload.available_chapters.length > 0 ? payload.available_chapters : ['headline']),
    [payload.available_chapters],
  )
  const [viewMode, setViewMode] = useState<'story' | 'cards' | 'report'>(defaultView)
  const [showOptions, setShowOptions] = useState(false)
  const [compareModal, setCompareModal] = useState<'friend' | 'year' | null>(null)
  const [chapterIdx, setChapterIdx] = useState(0)
  const [cardFormat, setCardFormat] = useState<CardFormat>('carousel')
  const [cardTheme, setCardTheme] = useState<CardArtTheme>(theme === 'light' ? 'chalk' : 'carbon')
  const [visualMode, setVisualMode] = useState<CardVisualMode>('skyline')
  const [customCaption, setCustomCaption] = useState('')
  const [previewUrl, setPreviewUrl] = useState<string>('')
  const [peekPrevUrl, setPeekPrevUrl] = useState<string>('')
  const [peekNextUrl, setPeekNextUrl] = useState<string>('')
  const [exporting, setExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState('')
  const [exportError, setExportError] = useState('')
  const [imageCopied, setImageCopied] = useState(false)

  // Dual-track autoplay soundtrack:
  //   1. 'overtaken' — Overtaken MP3 (/audio/overtaken.mp3), default & autoplayed on visit
  //   2. 'mathua'    — Original 108 BPM 6-movement Mathua hybrid Web Audio score
  //   3. 'off'       — Muted by user (explicit choice respected across interactions)
  const audioElRef = useRef<HTMLAudioElement | null>(null)
  const soundBtnRef = useRef<HTMLButtonElement | null>(null)
  const soundtrackRef = useRef<MathuaWrappedSoundtrack | null>(null)
  const [soundTrack, setSoundTrack] = useState<'overtaken' | 'mathua' | 'off'>('overtaken')
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [musicAct, setMusicAct] = useState<SoundtrackActId>('curiosity')
  const [musicAutoFollow, setMusicAutoFollow] = useState(true)
  const soundTrackRef = useRef<'overtaken' | 'mathua' | 'off'>('overtaken')
  const touchStartX = useRef<number | null>(null)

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
    const renderOne = async (layout: CardLayout): Promise<string> => {
      const canvas = await renderWrappedCardCanvas(filteredCardInput, {
        format: cardFormat,
        theme: cardTheme,
        layout,
        visualMode,
        includedSections: shareState.approved_sections,
        customCaption: customCaption.trim() || undefined,
      })
      try {
        const url = typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/png') : ''
        return url && url.startsWith('data:image/png') ? url : ''
      } catch {
        return ''
      }
    }

    const idx = Math.max(0, layoutOptions.findIndex((o) => o.id === cardLayout))
    const prevLayout = layoutOptions.length > 1 ? layoutOptions[(idx - 1 + layoutOptions.length) % layoutOptions.length].id : null
    const nextLayout = layoutOptions.length > 1 ? layoutOptions[(idx + 1) % layoutOptions.length].id : null

    renderOne(cardLayout)
      .then((url) => {
        if (!cancelled && url) setPreviewUrl(url)
        if (!cancelled && viewMode === 'cards' && prevLayout && nextLayout && cardFormat !== 'landscape') {
          void Promise.all([renderOne(prevLayout), renderOne(nextLayout)]).then(([pUrl, nUrl]) => {
            if (cancelled) return
            setPeekPrevUrl(pUrl)
            setPeekNextUrl(nUrl)
          })
        } else if (!cancelled) {
          setPeekPrevUrl('')
          setPeekNextUrl('')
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
    layoutOptions,
    filteredCardInput,
    cardFormat,
    cardTheme,
    cardLayout,
    visualMode,
    shareState.approved_sections,
    customCaption,
    viewMode,
  ])

  // Clear seasonal "Wrapped is ready" notice across the app once the learner opens their recap.
  useEffect(() => {
    if (!readOnlyPreview && !isDemo && payload.year > 0) {
      markWrappedOpened(payload.year)
    }
  }, [readOnlyPreview, isDemo, payload.year])

  // Keep ref synced for gesture-unlock listener without re-binding Audio element
  useEffect(() => {
    soundTrackRef.current = soundTrack
  }, [soundTrack])

  // Autoplay Track 1 (/audio/overtaken.mp3) on visit, unlocking on first user gesture
  // if browser autoplay policy blocks initial playback. Works in both learner view
  // and Admin QA preview so staff experience the exact same audio flow.
  useEffect(() => {
    if (payload.eligibility === 'ineligible') {
      return
    }
    const audio = audioElRef.current
    if (!audio) return
    audio.loop = true
    audio.volume = 0.45

    const tryAutoplay = async () => {
      if (soundTrackRef.current !== 'overtaken') return
      if (!audio.paused) return
      try {
        await audio.play()
        setAudioPlaying(true)
      } catch {
        // Browser gated autoplay until first user gesture
      }
    }

    const onGestureUnlock = (e: Event) => {
      if (soundTrackRef.current !== 'overtaken') return
      if (e.target instanceof Element && e.target.closest('[data-wrapped-sound-btn]')) return
      void tryAutoplay()
    }

    const detachUnlock = () => {
      window.removeEventListener('pointerup', onGestureUnlock)
      window.removeEventListener('touchend', onGestureUnlock)
      window.removeEventListener('click', onGestureUnlock)
      window.removeEventListener('keydown', onGestureUnlock)
    }

    const onPlay = () => {
      setAudioPlaying(true)
      detachUnlock()
    }
    const onPause = () => {
      if (soundTrackRef.current === 'overtaken') setAudioPlaying(false)
    }

    audio.addEventListener('play', onPlay)
    audio.addEventListener('pause', onPause)

    const rafId =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame(() => void tryAutoplay())
        : -1

    window.addEventListener('pointerup', onGestureUnlock, { passive: true })
    window.addEventListener('touchend', onGestureUnlock, { passive: true })
    window.addEventListener('click', onGestureUnlock, { passive: true })
    window.addEventListener('keydown', onGestureUnlock, { passive: true })

    return () => {
      if (rafId !== -1 && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId)
      }
      detachUnlock()
      audio.removeEventListener('play', onPlay)
      audio.removeEventListener('pause', onPause)
      try {
        audio.pause()
      } catch {
        /* jsdom may not implement pause */
      }
      soundtrackRef.current?.dispose()
      soundtrackRef.current = null
    }
  }, [payload.eligibility])

  // Follow card layout mood when Track 2 (Mathua Score) is playing in auto-follow mode
  useEffect(() => {
    if (soundTrack !== 'mathua' || !musicAutoFollow || viewMode !== 'cards') return
    const nextAct = soundtrackActForCardLayout(cardLayout)
    setMusicAct(nextAct)
    soundtrackRef.current?.setAct(nextAct, true)
  }, [cardLayout, soundTrack, musicAutoFollow, viewMode])

  const handleStoryActChange = useCallback(
    (act: SoundtrackActId) => {
      if (!musicAutoFollow) return
      setMusicAct(act)
      if (soundTrack === 'mathua') {
        soundtrackRef.current?.setAct(act, true)
      }
    },
    [soundTrack, musicAutoFollow],
  )

  // 3-state sound button cycle:
  //   1. Overtaken (Track 1) -> 2. Mathua Score (Track 2) -> 3. Off -> back to Overtaken
  const cycleSoundTrack = async () => {
    // If Track 1 is selected but browser gated autoplay prior to this tap, start Track 1 first
    if (soundTrack === 'overtaken' && !audioPlaying && audioElRef.current) {
      try {
        await audioElRef.current.play()
        setAudioPlaying(true)
        return
      } catch {
        /* continue to Track 2 */
      }
    }

    if (soundTrack === 'overtaken') {
      // Switch to Track 2: Original 108 BPM Mathua hybrid score
      if (audioElRef.current) {
        audioElRef.current.pause()
      }
      if (!isWebAudioSupported()) {
        setSoundTrack('off')
        setAudioPlaying(false)
        return
      }
      if (!soundtrackRef.current) {
        soundtrackRef.current = new MathuaWrappedSoundtrack()
      }
      const targetAct = viewMode === 'cards' ? soundtrackActForCardLayout(cardLayout) : musicAct
      setMusicAct(targetAct)
      const started = await soundtrackRef.current.start(targetAct)
      setSoundTrack(started ? 'mathua' : 'off')
      setAudioPlaying(started)
      return
    }

    if (soundTrack === 'mathua') {
      // Third click: turn music off cleanly
      soundtrackRef.current?.stop()
      if (audioElRef.current) {
        audioElRef.current.pause()
      }
      setSoundTrack('off')
      setAudioPlaying(false)
      return
    }

    // From Off -> restart Track 1 (Overtaken), falling back to Mathua Score if MP3 cannot start
    soundtrackRef.current?.stop()
    setSoundTrack('overtaken')
    if (audioElRef.current) {
      try {
        audioElRef.current.volume = 0.45
        await audioElRef.current.play()
        setAudioPlaying(true)
        return
      } catch {
        /* fallback below */
      }
    }
    if (isWebAudioSupported()) {
      if (!soundtrackRef.current) {
        soundtrackRef.current = new MathuaWrappedSoundtrack()
      }
      const targetAct = viewMode === 'cards' ? soundtrackActForCardLayout(cardLayout) : musicAct
      setMusicAct(targetAct)
      const started = await soundtrackRef.current.start(targetAct)
      setSoundTrack(started ? 'mathua' : 'off')
      setAudioPlaying(started)
    } else {
      setAudioPlaying(false)
    }
  }

  const ensureAudioStartedOnGesture = () => {
    if (soundTrackRef.current === 'overtaken' && !audioPlaying && audioElRef.current) {
      audioElRef.current.volume = 0.45
      const playRes = audioElRef.current.play()
      if (playRes && typeof playRes.then === 'function') {
        void playRes.then(() => setAudioPlaying(true)).catch(() => {})
      }
    }
  }

  const selectMusicAct = (act: SoundtrackActId) => {
    setMusicAutoFollow(false)
    setMusicAct(act)
    if (soundTrack === 'mathua') {
      soundtrackRef.current?.setAct(act, true)
    }
  }

  const previousCardInput = useMemo(
    () => (previousPayload ? cardInputFromPayload(previousPayload, shareState.approved_sections, liveAvatar) : null),
    [previousPayload, shareState.approved_sections, liveAvatar],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (compareModal) {
        if (e.key === 'Escape') setCompareModal(null)
        return
      }
      if (viewMode === 'story') return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (viewMode === 'cards') {
        if (layoutOptions.length <= 1) return
        if (e.key === 'ArrowRight') {
          setCardLayout((cur) => {
            const idx = Math.max(0, layoutOptions.findIndex((o) => o.id === cur))
            return layoutOptions[(idx + 1) % layoutOptions.length].id
          })
        } else if (e.key === 'ArrowLeft') {
          setCardLayout((cur) => {
            const idx = Math.max(0, layoutOptions.findIndex((o) => o.id === cur))
            return layoutOptions[(idx - 1 + layoutOptions.length) % layoutOptions.length].id
          })
        }
        return
      }
      if (e.key === 'ArrowRight') {
        setChapterIdx((i) => Math.min(chapters.length - 1, i + 1))
      } else if (e.key === 'ArrowLeft') {
        setChapterIdx((i) => Math.max(0, i - 1))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [chapters.length, layoutOptions, viewMode, compareModal])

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
          <Link
            href={`/wrapped?demo=1&year=${payload.year}`}
            className="border border-mathua-border px-5 py-2.5 font-mono text-xs text-mathua-blue hover:border-mathua-blue"
          >
            Watch a demo →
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

  const openCardViewForChapter = (chapterKey?: string) => {
    if (chapterKey) {
      const target = CHAPTER_TO_CARD[chapterKey]
      if (target && layoutOptions.some((opt) => opt.id === target)) {
        setCardLayout(target)
      }
    }
    setViewMode('cards')
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const activeLayoutIdx = Math.max(
    0,
    layoutOptions.findIndex((opt) => opt.id === cardLayout),
  )
  const activeLayoutOption = layoutOptions[activeLayoutIdx]

  const stepCardLayout = (delta: number) => {
    if (layoutOptions.length <= 1) return
    const nextIdx = (activeLayoutIdx + delta + layoutOptions.length) % layoutOptions.length
    setCardLayout(layoutOptions[nextIdx].id)
  }

  const handleCopyCardImage = async () => {
    setExporting(true)
    setExportError('')
    setExportStatus('')
    try {
      const outcome = await copyWrappedCardImage(filteredCardInput, {
        format: cardFormat,
        theme: cardTheme,
        layout: cardLayout,
        visualMode,
        includedSections: shareState.approved_sections,
        customCaption: customCaption.trim() || undefined,
      })
      if (outcome === 'copied') {
        setImageCopied(true)
        setTimeout(() => setImageCopied(false), 2200)
        setExportStatus('Card copied — paste it into any post or chat and tag #MathuaWrapped so we can celebrate with you.')
      } else {
        setExportStatus('Saved PNG card — share it with #MathuaWrapped to help new learners discover Mathua.')
      }
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Could not copy PNG card')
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
      setExportStatus('PNG card saved — post it with #MathuaWrapped to help others discover Mathua.')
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
    <div className="mx-auto w-full max-w-[960px] space-y-5">
      {/* In-DOM playsInline audio element for reliable iOS Safari / Android Chrome playback */}
      <audio
        ref={audioElRef}
        src="/audio/overtaken.mp3"
        loop
        preload="auto"
        playsInline
        aria-hidden="true"
        className="hidden"
      />
      {/* Compact responsive top bar with 2-track Soundtrack cycler + 3-way View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
              λ Mathua Wrapped · {payload.year} · {isDemo ? 'Sample Preview' : payload.eligibility === 'light' ? 'Quick Recap' : 'Full Edition'}
            </p>
            <p className="font-serif text-lg text-mathua-primary truncate">
              {payload.identity.display_name}
              {viewMode !== 'report' && payload.archetype ? (
                <>
                  <span className="text-mathua-muted font-sans text-xs mx-1.5" aria-hidden="true">·</span>
                  <span className="text-mathua-muted font-sans text-xs">{payload.archetype.title}</span>
                </>
              ) : null}
            </p>
          </div>
          <button
            ref={soundBtnRef}
            type="button"
            data-wrapped-sound-btn="true"
            onClick={() => void cycleSoundTrack()}
            aria-pressed={soundTrack !== 'off'}
            title="Click to switch tracks: Overtaken → Mathua Score → Off"
            className={`sm:hidden shrink-0 inline-flex min-h-[36px] items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
              soundTrack !== 'off'
                ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                : 'border-mathua-border bg-mathua-surface text-mathua-secondary'
            }`}
          >
            {soundTrack !== 'off' && audioPlaying ? <Pause size={12} /> : <Play size={12} />}
            <span>
              {soundTrack === 'overtaken'
                ? audioPlaying
                  ? '1/2 Overtaken'
                  : 'Play sound'
                : soundTrack === 'mathua'
                  ? '2/2 Mathua'
                  : 'Sound: Off'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-wrapped-sound-btn="true"
            onClick={() => void cycleSoundTrack()}
            aria-pressed={soundTrack !== 'off'}
            title="Click to switch tracks: Overtaken (1/2) → Mathua Score (2/2) → Off"
            className={`hidden sm:inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs transition-colors ${
              soundTrack !== 'off'
                ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                : 'border-mathua-border bg-mathua-surface text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary'
            }`}
          >
            {soundTrack !== 'off' && audioPlaying ? <Pause size={13} /> : <Play size={13} />}
            <span>
              {soundTrack === 'overtaken'
                ? audioPlaying
                  ? 'Sound: Overtaken (1/2)'
                  : 'Tap for sound · Overtaken'
                : soundTrack === 'mathua'
                  ? `Sound: Mathua Score · ${getSoundtrackAct(musicAct).title} (2/2)`
                  : 'Sound: Off'}
            </span>
          </button>

          <div className="grid grid-cols-3 w-full sm:w-auto sm:inline-flex border border-mathua-border bg-mathua-surface p-0.5" role="group" aria-label="Wrapped view mode">
            <button
              type="button"
              aria-pressed={viewMode === 'story'}
              onClick={() => {
                ensureAudioStartedOnGesture()
                setViewMode('story')
              }}
              className={`px-2.5 sm:px-3 py-1.5 font-mono text-xs transition-colors text-center ${
                viewMode === 'story'
                  ? 'bg-mathua-blue text-white'
                  : 'text-mathua-secondary hover:text-mathua-primary'
              }`}
            >
              Play Story
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'cards'}
              onClick={() => setViewMode('cards')}
              className={`px-2.5 sm:px-3 py-1.5 font-mono text-xs transition-colors text-center ${
                viewMode === 'cards'
                  ? 'bg-mathua-blue text-white'
                  : 'text-mathua-secondary hover:text-mathua-primary'
              }`}
            >
              View Cards
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'report'}
              onClick={() => setViewMode('report')}
              className={`px-2.5 sm:px-3 py-1.5 font-mono text-xs transition-colors text-center ${
                viewMode === 'report'
                  ? 'bg-mathua-blue text-white'
                  : 'text-mathua-secondary hover:text-mathua-primary'
              }`}
            >
              Full Report
            </button>
          </div>
        </div>
      </div>

      {isDemo && (
        <div className="border border-mathua-blue bg-mathua-blue-faint p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-mathua-primary">
            You are exploring an interactive Platinum sample preview. Sign in or start practicing to build your own verified {payload.year} recap.
          </p>
          <Link
            href="/login?tab=signup"
            className="shrink-0 border border-mathua-blue bg-mathua-blue px-3.5 py-1.5 font-mono text-xs text-white hover:bg-mathua-blue-hover"
          >
            Start learning →
          </Link>
        </div>
      )}

      {payload.is_guest && !isDemo && (
        <div className="border border-mathua-border bg-mathua-surface p-3.5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-mathua-secondary">
            You are viewing your guest recap. You can save or copy a PNG share card right now, or sign up with a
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

      {/* =====================================================================
          VIEW 0: ANIMATED PLAY STORY (6-act reveal synced to soundtrack)
         ===================================================================== */}
      {viewMode === 'story' && (
        <WrappedStoryPlayer
          payload={payload}
          avatarUrl={payloadAvatarUrl}
          avatarPreset={liveAvatar.preset ?? payload.identity.avatar_preset ?? null}
          frameTier={effectiveFrameTier}
          onActChange={handleStoryActChange}
          onFinishToCards={() => setViewMode('cards')}
        />
      )}

      {/* =====================================================================
          VIEW 1: CARD THEATER (Default — clutter-free story-style card deck)
         ===================================================================== */}
      {viewMode === 'cards' && (
        <div className="space-y-4">
          <section
            aria-label="Wrapped card theater"
            className="border border-mathua-border bg-mathua-surface px-4 py-4 sm:px-7 sm:py-5 space-y-4"
          >
            {/* Segmented story progress bar across all available cards */}
            {layoutOptions.length > 1 && (
              <div
                className="mx-auto max-w-[540px] grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${layoutOptions.length}, minmax(0, 1fr))` }}
              >
                {layoutOptions.map((opt, idx) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={`${opt.shortLabel} (${opt.label})`}
                    onClick={() => setCardLayout(opt.id)}
                    className={`h-1.5 transition-colors ${
                      idx <= activeLayoutIdx
                        ? 'bg-mathua-blue'
                        : 'bg-mathua-border hover:bg-mathua-muted'
                    }`}
                  />
                ))}
              </div>
            )}

            {/* Focused Card Stage with touch-swipe, backdrop peeking cards & floating arrows */}
            <div
              className="relative flex items-center justify-center gap-3 sm:gap-6 py-1 overflow-hidden"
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
                  stepCardLayout(dx < 0 ? 1 : -1)
                }
              }}
            >
              {peekPrevUrl && cardFormat !== 'landscape' && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => stepCardLayout(-1)}
                  className="hidden md:block absolute left-2 lg:left-6 top-1/2 -translate-y-1/2 z-0 opacity-25 hover:opacity-45 transition-opacity"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={peekPrevUrl}
                    alt=""
                    className="max-h-[42vh] w-auto border border-mathua-border"
                  />
                </button>
              )}

              {peekNextUrl && cardFormat !== 'landscape' && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => stepCardLayout(1)}
                  className="hidden md:block absolute right-2 lg:right-6 top-1/2 -translate-y-1/2 z-0 opacity-25 hover:opacity-45 transition-opacity"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={peekNextUrl}
                    alt=""
                    className="max-h-[42vh] w-auto border border-mathua-border"
                  />
                </button>
              )}

              {layoutOptions.length > 1 && (
                <button
                  type="button"
                  onClick={() => stepCardLayout(-1)}
                  aria-label="Previous card design"
                  className="hidden sm:flex relative z-20 h-10 w-10 shrink-0 items-center justify-center rounded-full border border-mathua-border bg-mathua-bg text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
              )}

              <div className="relative z-10 flex shrink-0 items-center justify-center min-h-[300px] sm:min-h-[400px] max-w-full sm:max-w-[560px]">
                {previewUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={previewUrl}
                    alt={`Live preview of ${activeLayoutOption?.label ?? 'Wrapped'} card`}
                    className={
                      cardFormat === 'story' || cardFormat === 'carousel'
                        ? 'max-h-[54vh] w-auto max-w-full border border-mathua-border shadow-2xl'
                        : 'w-full h-auto border border-mathua-border shadow-2xl'
                    }
                  />
                ) : (
                  <p className="font-mono text-xs text-mathua-muted">Rendering card preview…</p>
                )}
              </div>

              {layoutOptions.length > 1 && (
                <button
                  type="button"
                  onClick={() => stepCardLayout(1)}
                  aria-label="Next card design"
                  className="hidden sm:flex relative z-20 h-10 w-10 shrink-0 items-center justify-center rounded-full border border-mathua-border bg-mathua-bg text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              )}
            </div>

            {/* Minimal Centered Dock directly under the card */}
            <div className="mx-auto max-w-[560px] space-y-3.5 text-center">
              {/* Mobile swipe/arrow controls + Card label + 6 circular color swatches */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2.5">
                {layoutOptions.length > 1 && (
                  <div className="flex sm:hidden items-center gap-2">
                    <button
                      type="button"
                      onClick={() => stepCardLayout(-1)}
                      aria-label="Previous card"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-mathua-border bg-mathua-bg text-mathua-secondary"
                    >
                      <ChevronLeft size={15} />
                    </button>
                    {activeLayoutOption && (
                      <span className="font-mono text-xs uppercase tracking-wider text-mathua-primary">
                        {activeLayoutOption.shortLabel}
                        <span className="text-mathua-muted ml-1.5">
                          {activeLayoutIdx + 1}/{layoutOptions.length}
                        </span>
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => stepCardLayout(1)}
                      aria-label="Next card"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-mathua-border bg-mathua-bg text-mathua-secondary"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                )}

                {activeLayoutOption && (
                  <span className="hidden sm:inline font-mono text-xs uppercase tracking-wider text-mathua-primary">
                    {activeLayoutOption.shortLabel}
                    <span className="text-mathua-muted ml-2">
                      {activeLayoutIdx + 1} / {layoutOptions.length}
                    </span>
                  </span>
                )}

                <div className="flex items-center gap-2" role="group" aria-label="Card color theme">
                  {CARD_THEME_OPTIONS.map((t) => {
                    const active = cardTheme === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        title={t.label}
                        aria-label={t.label}
                        aria-pressed={active}
                        onClick={() => setCardTheme(t.id)}
                        className={`relative flex h-6 w-6 items-center justify-center rounded-full border transition-transform ${
                          active
                            ? 'border-mathua-blue scale-110 ring-2 ring-mathua-blue ring-offset-2 ring-offset-mathua-surface'
                            : 'border-mathua-border hover:scale-105'
                        }`}
                        style={{
                          background: `linear-gradient(135deg, ${t.swatch[0]} 50%, ${t.swatch[1]} 50%)`,
                        }}
                      />
                    )
                  })}
                </div>
              </div>

              {/* Warm sharing invitation + Primary 1-tap Share Buttons */}
              <p className="text-xs text-mathua-secondary">
                Proud of what you built? Sharing a card helps new learners discover Mathua.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {canNativeShareFiles() && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    disabled={exporting}
                    className="border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover disabled:opacity-50"
                  >
                    {exporting ? 'Preparing…' : 'Share card'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDownloadCard()}
                  disabled={exporting}
                  className={
                    canNativeShareFiles()
                      ? 'border border-mathua-border px-4 py-2 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50'
                      : 'border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover disabled:opacity-50'
                  }
                >
                  {exporting ? 'Saving PNG…' : 'Save PNG'}
                </button>
                {canCopyCardImage() && (
                  <button
                    type="button"
                    onClick={() => void handleCopyCardImage()}
                    disabled={exporting}
                    className="inline-flex items-center gap-1.5 border border-mathua-border px-3.5 py-2 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
                  >
                    {imageCopied ? <CopyCheck size={14} /> : <Copy size={14} />}
                    <span>{imageCopied ? 'Image copied' : 'Copy image'}</span>
                  </button>
                )}
                <a
                  href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                    `${payload.personal_headline || `${payload.headline.active_days} active days and ${payload.headline.concepts_mastered} concepts mastered on Mathua in ${payload.year}.`}${payload.archetype ? ` (${payload.archetype.title})` : ''} #MathuaWrapped`,
                  )}&url=${encodeURIComponent(shareUrl || 'https://mathua.com/wrapped')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-mathua-border px-3 py-2 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary"
                >
                  Post on X
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                    shareUrl || 'https://mathua.com/wrapped',
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="border border-mathua-border px-3 py-2 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary"
                >
                  Share on LinkedIn
                </a>
              </div>

              {exportStatus && <p className="font-mono text-xs text-mathua-green">{exportStatus}</p>}
              {exportError && <p className="font-mono text-xs text-mathua-red">{exportError}</p>}

              {/* Quiet utility micro-bar (Replay · Size · Share link & options · Full Report) */}
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-mathua-border pt-3.5 font-mono text-[11px] text-mathua-muted">
                {layoutOptions.length > 1 && activeLayoutIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setCardLayout(layoutOptions[0].id)}
                    className="inline-flex items-center gap-1 hover:text-mathua-primary"
                  >
                    <RotateCcw size={12} />
                    <span>Replay</span>
                  </button>
                )}

                <div className="inline-flex items-center gap-1" role="group" aria-label="Card size">
                  {(
                    [
                      { id: 'carousel', label: 'Feed 4:5' },
                      { id: 'story', label: 'Story 9:16' },
                      { id: 'landscape', label: 'Wide 16:9' },
                    ] as const
                  ).map((fmt) => (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setCardFormat(fmt.id)}
                      className={`px-2 py-0.5 border ${
                        cardFormat === fmt.id
                          ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                          : 'border-transparent hover:text-mathua-primary'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setCompareModal('friend')}
                  className="inline-flex items-center gap-1 hover:text-mathua-primary"
                >
                  <Users size={12} />
                  <span>VS a friend</span>
                </button>

                {previousPayload && (
                  <button
                    type="button"
                    onClick={() => setCompareModal('year')}
                    className="hover:text-mathua-primary"
                  >
                    You vs {previousPayload.year} ↑
                  </button>
                )}

                <button
                  type="button"
                  aria-expanded={showOptions}
                  onClick={() => setShowOptions((v) => !v)}
                  className="hover:text-mathua-primary underline-offset-4 hover:underline"
                >
                  {showOptions ? 'Hide link & options ▲' : 'Share link & options ▾'}
                </button>
              </div>
            </div>
          </section>

          {/* Expandable Share Link, Soundtrack Movements, Custom Caption & Privacy Controls */}
          {showOptions && (
            <section className="border border-mathua-border bg-mathua-surface p-5 space-y-5">
              {/* Soundtrack movement selector (6 emotional acts) */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                    Annual soundtrack movements (108 BPM original hybrid score)
                  </p>
                  <button
                    type="button"
                    onClick={() => setMusicAutoFollow((v) => !v)}
                    className="font-mono text-[10px] text-mathua-blue hover:underline"
                  >
                    {musicAutoFollow ? 'Auto-follow cards: On' : 'Auto-follow cards: Off'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SOUNDTRACK_ACTS.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => selectMusicAct(act.id)}
                      className={`border px-2.5 py-1 font-mono text-[11px] ${
                        musicAct === act.id
                          ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                          : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue'
                      }`}
                    >
                      {act.number}. {act.title}
                    </button>
                  ))}
                </div>
              </div>
              {layoutOptions.length > 1 && (
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Jump to card</p>
                  <div className="flex flex-wrap gap-1.5">
                    {layoutOptions.map((opt) => (
                      <button
                        key={`jump-${opt.id}`}
                        type="button"
                        onClick={() => setCardLayout(opt.id)}
                        className={`border px-2.5 py-1 font-mono text-[11px] ${
                          cardLayout === opt.id
                            ? 'border-mathua-blue bg-mathua-blue-faint text-mathua-blue'
                            : 'border-mathua-border text-mathua-secondary hover:border-mathua-blue'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(cardLayout === 'year' || cardLayout === 'studio') && cardFormat === 'landscape' && (filteredCardInput.activityHeatmap?.length ?? 0) > 0 && (
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Wide visual</p>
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

              <div className="grid gap-5 md:grid-cols-2">
                {!readOnlyPreview && (
                  <div className="border border-mathua-border bg-mathua-bg p-4 space-y-3">
                    <div>
                      <p className="font-mono text-xs text-mathua-primary">Public share link</p>
                      <p className="text-[11px] text-mathua-muted">
                        Share an interactive page without uploading an image.
                      </p>
                    </div>

                    {!shareState.can_share_link ? (
                      <p className="text-xs text-mathua-secondary">
                        {payload.is_guest
                          ? 'Sign up with a password account to publish a permanent share link while keeping your guest progress.'
                          : 'Complete at least one activity in the reporting window to enable public sharing.'}
                      </p>
                    ) : shareState.enabled && shareUrl ? (
                      <div className="space-y-2">
                        <input
                          readOnly
                          value={shareUrl}
                          aria-label="Wrapped share link"
                          onFocus={(e) => e.currentTarget.select()}
                          className="w-full border border-mathua-border bg-mathua-code px-3 py-1.5 font-mono text-xs text-mathua-primary"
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
                            className="inline-flex items-center gap-1.5 border border-mathua-blue bg-mathua-blue-faint px-3 py-1.5 font-mono text-xs text-mathua-blue hover:bg-mathua-blue hover:text-white"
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
                        className="border border-mathua-blue px-3.5 py-1.5 font-mono text-xs text-mathua-blue hover:bg-mathua-blue-faint disabled:opacity-50"
                      >
                        {shareBusy ? 'Creating link…' : 'Enable public share link'}
                      </button>
                    )}
                    {shareError && <p className="font-mono text-xs text-mathua-red">{shareError}</p>}
                  </div>
                )}

                <div className="space-y-4">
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

                  {!readOnlyPreview && (
                    <div className="space-y-1.5">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                        Included on exported cards and public link
                      </p>
                      <div className="grid sm:grid-cols-2 gap-1.5">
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
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* =====================================================================
          VIEW 2: FULL REPORT (Interactive 3D Skyline, Heatmap & 10 Chapters)
         ===================================================================== */}
      {viewMode === 'report' && (
        <div className="space-y-6">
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
                  <h1 className="font-serif text-2xl sm:text-3xl text-mathua-primary">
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
          </div>

      {/* Story progress bar + clean scrollable chapter selector */}
      <div className="space-y-3">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${chapters.length}, minmax(0, 1fr))` }} aria-hidden="true">
          {chapters.map((ch, idx) => (
            <button
              key={`seg-${ch}`}
              type="button"
              tabIndex={-1}
              onClick={() => setChapterIdx(idx)}
              className={`h-1.5 transition-colors ${
                idx <= chapterIdx ? 'bg-mathua-blue' : 'bg-mathua-border hover:bg-mathua-muted'
              }`}
            />
          ))}
        </div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Wrapped chapters">
            {chapters.map((ch, idx) => {
              const active = idx === chapterIdx
              return (
                <button
                  key={ch}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setChapterIdx(idx)}
                  className={`shrink-0 whitespace-nowrap border px-3 py-1.5 font-mono text-xs transition-colors ${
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
          <div className="flex shrink-0 items-center gap-1.5">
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
                    sub={`${
                      payload.competitive.top_percentile > 0 && payload.competitive.top_percentile <= 50
                        ? `Top ${payload.competitive.top_percentile}% of learners`
                        : 'Annual XP standing'
                    }${payload.competitive.annual_tied_count > 1 ? ` · tied with ${payload.competitive.annual_tied_count}` : ''}`}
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

        {/* Story footer: easy next/back stepping + 1-tap share for this chapter */}
        <div className="mt-6 border-t border-mathua-border pt-4 flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setChapterIdx((i) => Math.max(0, i - 1))}
            disabled={chapterIdx <= 0}
            className="inline-flex items-center gap-1.5 border border-mathua-border px-3 py-1.5 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary disabled:opacity-40"
          >
            <ChevronLeft size={14} />
            <span>Back</span>
          </button>
          {layoutOptions.length > 0 && (
            <button
              type="button"
              onClick={() => openCardViewForChapter(activeChapter)}
              className="font-mono text-xs text-mathua-blue hover:underline"
            >
              View this chapter as a card →
            </button>
          )}
          <button
            type="button"
            onClick={() => setChapterIdx((i) => Math.min(chapters.length - 1, i + 1))}
            disabled={chapterIdx >= chapters.length - 1}
            className="inline-flex items-center gap-1.5 border border-mathua-blue bg-mathua-blue-faint px-3 py-1.5 font-mono text-xs text-mathua-blue hover:bg-mathua-blue hover:text-white disabled:opacity-40"
          >
            <span>
              {chapterIdx < chapters.length - 1
                ? `Next: ${CHAPTER_LABELS[chapters[chapterIdx + 1]] ?? chapters[chapterIdx + 1]}`
                : 'End of recap'}
            </span>
            <ChevronRight size={14} />
          </button>
        </div>
      </section>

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
      )}

      {compareModal && (
        <WrappedCompareModal
          mode={compareModal}
          currentInput={filteredCardInput}
          previousInput={previousCardInput}
          initialTheme={cardTheme}
          onClose={() => setCompareModal(null)}
        />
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
