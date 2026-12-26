import { buildYearCalendarGrid, type YearCalendarGrid } from '../components/wrapped/ConsistencyCalendar'
import { dicebearUrl, isDicebearStyle } from './dicebear'
import { domainColor, domainLabel } from './graphDomains'
import type {
  WrappedAchievementHighlight,
  WrappedAchievementsSummary,
  WrappedArchetype,
  WrappedCompetitiveSummary,
  WrappedDailyPoint,
  WrappedDomainSummary,
  WrappedFrontierRecommendation,
  WrappedFSRSSummary,
  WrappedHeadline,
  WrappedMasterySummary,
  WrappedMonthlyPoint,
  WrappedPayload,
  WrappedProofSummary,
  WrappedPublicShare,
  WrappedStudyRhythm,
  WrappedTransformationSummary,
} from './wrappedApi'
import {
  CARD_THEME_OPTIONS,
  LEAGUE_METALS,
  STUDIO_PALETTES,
  draw3DLeagueAvatar,
  drawFilmGrain,
  drawHairlineBox,
  drawHalftoneCircle,
  drawInkSlabHighlight,
  drawIsoMaquetteTower,
  drawRegistrationMarks,
  drawSegmentedMeter,
  hexToRgba,
  loadAvatarImage,
  plural,
  resolveArtTheme,
  resolveAvatarFrameTier,
  resolveStudioPalette,
  seededRand,
  shadeHex,
  wcagContrastRatio,
  wrapText,
  type AvatarFrameTier,
  type CardArtTheme,
  type CardTheme,
  type StudioPalette,
  type ThemeOption,
} from './wrappedCardThemes'

export { CARD_THEME_OPTIONS, STUDIO_PALETTES, resolveArtTheme, resolveAvatarFrameTier, resolveStudioPalette, wcagContrastRatio }
export type { AvatarFrameTier, CardArtTheme, CardTheme, ThemeOption }

export type CardFormat = 'story' | 'carousel' | 'landscape'
export type CardLayout =
  | 'year'
  | 'studio'
  | 'calendar'
  | 'receipt'
  | 'identity'
  | 'poster'
  | 'achievement'
  | 'transformation'
  | 'legacy'
  | 'frontier'
export type CardVisualMode = 'skyline' | 'calendar'

export interface CardLayoutOption {
  id: CardLayout
  label: string
  shortLabel: string
  styleTag: string
}

export const ALL_CARD_LAYOUTS: CardLayoutOption[] = [
  { id: 'year', label: '3D Learning City', shortLabel: 'Year in 3D', styleTag: 'Maquette' },
  { id: 'studio', label: 'Classic Bento Studio', shortLabel: 'Overview', styleTag: 'Monograph' },
  { id: 'calendar', label: 'Year in Pixels', shortLabel: 'Calendar', styleTag: 'Almanac' },
  { id: 'receipt', label: 'The Learning Receipt', shortLabel: 'Receipt', styleTag: 'Thermal' },
  { id: 'identity', label: 'Specimen Plate', shortLabel: 'Identity', styleTag: 'Collector' },
  { id: 'poster', label: 'Swiss Editorial Print', shortLabel: 'Swiss Poster', styleTag: 'Risograph' },
  { id: 'achievement', label: 'Hall of Milestones', shortLabel: 'Milestones', styleTag: 'Certificate' },
  { id: 'transformation', label: 'Evolution Arc', shortLabel: 'Growth', styleTag: 'Elevation' },
  { id: 'legacy', label: 'Championship Banner', shortLabel: 'Leaderboard', styleTag: 'Honor Roll' },
  { id: 'frontier', label: 'Next Frontier Atlas', shortLabel: 'Next Frontier', styleTag: 'Cartography' },
]

export interface CardRenderInput {
  year: number
  displayName: string
  username?: string
  level: string
  avatarUrl?: string
  avatarPreset?: number | null
  leagueTier?: string
  isPartialYear: boolean
  windowEnd: string
  personalHeadline?: string
  customCaption?: string
  headline?: WrappedHeadline
  studyRhythm?: WrappedStudyRhythm
  mastery?: WrappedMasterySummary
  activityHeatmap?: WrappedDailyPoint[]
  monthlySeries?: WrappedMonthlyPoint[]
  archetype?: WrappedArchetype
  domains?: WrappedDomainSummary
  transformation?: WrappedTransformationSummary
  achievements?: WrappedAchievementsSummary
  frontier?: WrappedFrontierRecommendation
  fsrs?: WrappedFSRSSummary
  proofs?: WrappedProofSummary
  competitive?: WrappedCompetitiveSummary
}

export interface CardRenderOptions {
  format: CardFormat
  theme: CardTheme
  layout?: CardLayout
  visualMode?: CardVisualMode
  includedSections?: string[]
  customCaption?: string
}

interface RenderContextData {
  avatarImg: HTMLImageElement | null
  frameTier: AvatarFrameTier
  mono: string
  sans: string
  serif: string
  format: CardFormat
}

const DIMENSIONS: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  carousel: { width: 1080, height: 1350 },
  landscape: { width: 1200, height: 630 },
}

const EDITORIAL_SERIF = 'Georgia, "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif'

function resolveIdentityAvatarUrl(
  avatarUrl?: string,
  dicebear?: { style: string; seed: string } | null,
): string | undefined {
  if (avatarUrl && avatarUrl.trim()) return avatarUrl.trim()
  if (dicebear && isDicebearStyle(dicebear.style) && dicebear.seed) {
    return dicebearUrl(dicebear.style, dicebear.seed)
  }
  return undefined
}

export function cardInputFromPayload(
  p: WrappedPayload,
  includedSections?: string[],
  liveAvatarOverride?: { url?: string; preset?: number | null; leagueTier?: string | null },
): CardRenderInput {
  const allow = sectionAllowSet(includedSections)
  const resolvedUrl =
    liveAvatarOverride?.url ||
    resolveIdentityAvatarUrl(p.identity.avatar_url, p.identity.avatar_dicebear)
  const resolvedTier = p.competitive.hidden_by_privacy
    ? undefined
    : liveAvatarOverride?.leagueTier || p.identity.league_tier || p.competitive.peak_league_tier
  return {
    year: p.year,
    displayName: p.identity.display_name,
    username: p.identity.username,
    level: p.identity.level,
    avatarUrl: resolvedUrl,
    avatarPreset: liveAvatarOverride?.preset ?? p.identity.avatar_preset ?? null,
    leagueTier: resolvedTier,
    isPartialYear: p.is_partial_year,
    windowEnd: p.window_end,
    personalHeadline: allow('headline') || allow('streak') ? p.personal_headline : undefined,
    headline: allow('headline') || allow('streak') ? p.headline : undefined,
    studyRhythm: allow('headline') || allow('consistency') || allow('streak') ? p.study_rhythm : undefined,
    mastery: allow('headline') || allow('achievements') ? p.mastery : undefined,
    activityHeatmap:
      allow('consistency') || allow('headline') || allow('streak') ? p.activity_heatmap : undefined,
    monthlySeries: allow('monthly') || allow('headline') || allow('consistency') ? p.monthly_series : undefined,
    archetype: allow('archetype') ? p.archetype : undefined,
    domains: allow('domains') ? p.domains : undefined,
    transformation: allow('transformation') && p.transformation?.available ? p.transformation : undefined,
    achievements: allow('achievements') ? p.achievements : undefined,
    frontier: allow('frontier') ? p.frontier : undefined,
    fsrs: allow('fsrs') ? p.fsrs : undefined,
    proofs: allow('proofs') ? p.proofs : undefined,
    competitive: allow('competitive') && !p.competitive.hidden_by_privacy ? p.competitive : undefined,
  }
}

export function cardInputFromPublicShare(pub: WrappedPublicShare): CardRenderInput {
  return {
    year: pub.year,
    displayName: pub.display_name,
    level: pub.level,
    avatarUrl: pub.anonymous ? undefined : resolveIdentityAvatarUrl(pub.avatar_url, pub.avatar_dicebear),
    avatarPreset: pub.anonymous ? null : (pub.avatar_preset ?? null),
    leagueTier: pub.competitive?.hidden_by_privacy ? undefined : (pub.league_tier || pub.competitive?.peak_league_tier),
    isPartialYear: pub.is_partial_year,
    windowEnd: pub.window_end,
    personalHeadline: pub.personal_headline,
    headline: pub.headline,
    studyRhythm: pub.study_rhythm,
    mastery: pub.mastery,
    activityHeatmap: pub.activity_heatmap,
    monthlySeries: pub.monthly_series,
    archetype: pub.archetype,
    domains: pub.domains,
    transformation: pub.transformation?.available ? pub.transformation : undefined,
    achievements: pub.achievements,
    frontier: pub.frontier,
    fsrs: pub.fsrs,
    proofs: pub.proofs,
    competitive: pub.competitive && !pub.competitive.hidden_by_privacy ? pub.competitive : undefined,
  }
}

function sectionAllowSet(includedSections?: string[]): (key: string) => boolean {
  if (!includedSections || includedSections.length === 0) return () => true
  const set = new Set(includedSections.map((s) => s.toLowerCase()))
  return (key: string) => set.has(key)
}

export function collectAchievementsList(a?: WrappedAchievementsSummary): WrappedAchievementHighlight[] {
  if (!a) return []
  const items: (WrappedAchievementHighlight | undefined)[] = [
    a.hardest_concept_mastered,
    a.most_advanced_domain,
    a.greatest_accuracy_gain,
    a.hardest_fsrs_recovery,
    a.first_proof_completed,
    a.longest_streak,
    a.return_after_break,
    a.first_new_domain_mastery,
    a.most_active_month,
    a.most_productive_week,
  ]
  return items.filter((item): item is WrappedAchievementHighlight => Boolean(item))
}

export function hasCompetitiveData(c?: WrappedCompetitiveSummary): boolean {
  if (!c || c.hidden_by_privacy) return false
  return Boolean(
    c.annual_rank > 0 ||
      c.league_weeks_competed > 0 ||
      c.days_in_top_10 > 0 ||
      (c.titles && c.titles.length > 0),
  )
}

export function availableCardLayouts(input: CardRenderInput): CardLayoutOption[] {
  const hasCore = Boolean(
    input.headline ||
      (input.domains && input.domains.breakdown.length > 0) ||
      (input.activityHeatmap && input.activityHeatmap.length > 0),
  )
  return ALL_CARD_LAYOUTS.filter((opt) => {
    switch (opt.id) {
      case 'year':
      case 'studio':
      case 'receipt':
      case 'poster':
        return hasCore
      case 'calendar':
        return Boolean(input.activityHeatmap && input.activityHeatmap.length > 0)
      case 'identity':
        return Boolean(input.archetype)
      case 'achievement':
        return collectAchievementsList(input.achievements).length > 0
      case 'transformation':
        return Boolean(
          input.transformation &&
            input.transformation.available &&
            (input.transformation.metrics?.length ?? 0) > 0,
        )
      case 'legacy':
        return hasCompetitiveData(input.competitive)
      case 'frontier':
        return Boolean(input.frontier)
    }
  })
}

function getFontFamily(kind: 'sans' | 'mono'): string {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const style = getComputedStyle(document.body)
    const prop = kind === 'mono' ? '--font-jetbrains-mono' : '--font-space-grotesk'
    const resolved = style.getPropertyValue(prop).trim()
    if (resolved) {
      return kind === 'mono'
        ? `${resolved}, "JetBrains Mono", monospace`
        : `${resolved}, "Space Grotesk", sans-serif`
    }
  }
  return kind === 'mono' ? '"JetBrains Mono", monospace' : '"Space Grotesk", sans-serif'
}

function layoutBannerTitle(layout: CardLayout): string {
  return ALL_CARD_LAYOUTS.find((l) => l.id === layout)?.label ?? 'My Year on Mathua'
}

function applyIncludedFilter(input: CardRenderInput, included?: string[]): CardRenderInput {
  if (!included || included.length === 0) return input
  const allow = sectionAllowSet(included)
  return {
    ...input,
    personalHeadline: allow('headline') || allow('streak') ? input.personalHeadline : undefined,
    headline: allow('headline') || allow('streak') ? input.headline : undefined,
    studyRhythm: allow('headline') || allow('consistency') || allow('streak') ? input.studyRhythm : undefined,
    mastery: allow('headline') || allow('achievements') ? input.mastery : undefined,
    activityHeatmap:
      allow('consistency') || allow('headline') || allow('streak') ? input.activityHeatmap : undefined,
    monthlySeries: allow('monthly') || allow('headline') || allow('consistency') ? input.monthlySeries : undefined,
    archetype: allow('archetype') ? input.archetype : undefined,
    domains: allow('domains') ? input.domains : undefined,
    transformation: allow('transformation') ? input.transformation : undefined,
    achievements: allow('achievements') ? input.achievements : undefined,
    frontier: allow('frontier') ? input.frontier : undefined,
    fsrs: allow('fsrs') ? input.fsrs : undefined,
    proofs: allow('proofs') ? input.proofs : undefined,
    competitive: allow('competitive') ? input.competitive : undefined,
  }
}

function prettyDomainName(raw: string): string {
  const mapped = domainLabel(raw.toLowerCase())
  return mapped !== raw.toLowerCase() ? mapped : raw
}

function seedFromInput(input: CardRenderInput): number {
  let h = input.year * 2654435761
  for (let i = 0; i < input.displayName.length; i++) {
    h = (h * 31 + input.displayName.charCodeAt(i)) >>> 0
  }
  h = (h ^ ((input.headline?.net_xp ?? 0) * 17)) >>> 0
  return h || 2026
}

function derivePersonalHeadline(input: CardRenderInput): string {
  if (input.customCaption && input.customCaption.trim()) {
    return input.customCaption.trim()
  }
  if (input.personalHeadline && input.personalHeadline.trim()) {
    return input.personalHeadline.trim()
  }
  const h = input.headline
  if (!h) return `A year of verified progress on Mathua.`
  if (h.longest_streak_days >= 7 && (input.proofs?.reasoning_solved ?? 0) >= 3) {
    return `${h.active_days} days you showed up, with a ${h.longest_streak_days}-day run and ${input.proofs!.reasoning_solved} proofs solved.`
  }
  if (input.mastery?.comeback && input.mastery.comeback.misses_before >= 2) {
    return `${input.mastery.comeback.label} took ${input.mastery.comeback.misses_before} tries before it clicked.`
  }
  if (input.domains?.top_domain) {
    return `${h.concepts_mastered} concepts mastered across ${h.active_days} active days, led by ${prettyDomainName(input.domains.top_domain)}.`
  }
  return `${h.total_attempts.toLocaleString()} verified attempts across ${h.active_days} active days.`
}

function fillFlatSurface(ctx: CanvasRenderingContext2D, w: number, h: number, pal: StudioPalette) {
  ctx.fillStyle = pal.bg
  ctx.fillRect(0, 0, w, h)
}

function drawDraftingGrid(ctx: CanvasRenderingContext2D, w: number, h: number, pal: StudioPalette, step = 48) {
  ctx.save()
  ctx.strokeStyle = pal.grid
  ctx.lineWidth = 1
  for (let gx = step; gx < w; gx += step) {
    ctx.beginPath()
    ctx.moveTo(gx + 0.5, 0)
    ctx.lineTo(gx + 0.5, h)
    ctx.stroke()
  }
  for (let gy = step; gy < h; gy += step) {
    ctx.beginPath()
    ctx.moveTo(0, gy + 0.5)
    ctx.lineTo(w, gy + 0.5)
    ctx.stroke()
  }
  ctx.restore()
}

// Quiet, high-contrast footer (no clutter; aligned cleanly within safe margins).
function drawCleanFooter(
  ctx: CanvasRenderingContext2D,
  leftX: number,
  rightX: number,
  y: number,
  year: number,
  isWide: boolean,
  pal: StudioPalette,
  mono: string,
  handle?: string,
) {
  ctx.save()
  ctx.fillStyle = pal.textMuted
  const sz = isWide ? 13 : 18
  ctx.font = `500 ${sz}px ${mono}`
  const leftText = handle ? `mathua.com/wrapped  @${handle}` : 'mathua.com/wrapped'
  ctx.fillText(leftText, leftX, y)
  const rightText = `λ Mathua ${year}`
  ctx.fillText(rightText, rightX - ctx.measureText(rightText).width, y)
  ctx.restore()
}

// Smooth Catmull-Rom -> cubic Bezier curve passing EXACTLY through every monthly point.
function traceSmoothCurve(ctx: CanvasRenderingContext2D, pts: [number, number][]) {
  if (pts.length === 0) return
  ctx.moveTo(pts[0][0], pts[0][1])
  if (pts.length === 1) return
  if (typeof ctx.bezierCurveTo !== 'function') {
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
    return
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[Math.min(pts.length - 1, i + 2)]
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6
    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2[0], p2[1])
  }
}

// ============================================================================
// MAIN RENDER ENTRYPOINT — ROUTES TO ALL 10 UNVIBE + FLYER CAROUSEL EDITIONS
// ============================================================================

export async function renderWrappedCardCanvas(
  rawInput: CardRenderInput,
  options: CardRenderOptions,
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready
    } catch {
      /* continue with fallback fonts */
    }
  }
  const filtered = applyIncludedFilter(rawInput, options.includedSections)
  const input: CardRenderInput = options.customCaption !== undefined
    ? { ...filtered, customCaption: options.customCaption }
    : filtered
  const layout: CardLayout = options.layout ?? 'year'
  const pal = resolveStudioPalette(options.theme, input.domains?.top_domain)
  const visualMode: CardVisualMode = options.visualMode ?? 'skyline'
  const { width, height } = DIMENSIONS[options.format]

  const avatarImg = await loadAvatarImage(input.avatarUrl)
  const frameTier = resolveAvatarFrameTier(input.leagueTier, input.level)
  const mono = getFontFamily('mono')
  const sans = getFontFamily('sans')
  const rctx: RenderContextData = {
    avatarImg,
    frameTier,
    mono,
    sans,
    serif: EDITORIAL_SERIF,
    format: options.format,
  }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable')
  }

  const seed = seedFromInput(input)

  if (layout === 'studio') {
    drawClassicMonographPoster(ctx, input, rctx, width, height, visualMode, pal)
  } else if (layout === 'receipt') {
    drawReceiptPoster(ctx, input, rctx, width, height, pal, seed)
  } else if (layout === 'poster') {
    drawSwissRisographPoster(ctx, input, rctx, width, height, pal)
  } else if (layout === 'identity' && input.archetype) {
    drawSpecimenPlateCard(ctx, input, rctx, width, height, pal, seed)
  } else if (layout === 'calendar' && input.activityHeatmap && input.activityHeatmap.length > 0) {
    drawCalendarAlmanacPoster(ctx, input, rctx, width, height, pal)
  } else if (layout === 'achievement' && collectAchievementsList(input.achievements).length > 0) {
    drawMilestoneCertificatePoster(ctx, input, rctx, width, height, pal)
  } else if (layout === 'transformation' && input.transformation?.available) {
    drawEvolutionElevationPoster(ctx, input, rctx, width, height, pal)
  } else if (layout === 'legacy' && hasCompetitiveData(input.competitive)) {
    drawChampionshipBroadsheetPoster(ctx, input, rctx, width, height, pal)
  } else if (layout === 'frontier' && input.frontier) {
    drawFrontierAtlasPoster(ctx, input, rctx, width, height, pal)
  } else {
    drawLearningCityMaquettePoster(ctx, input, rctx, width, height, visualMode, pal)
  }

  drawFilmGrain(ctx, width, height, pal.grainAlpha, seed)
  return canvas
}

// ============================================================================
// SHARED ARCHITECTURAL MAQUETTE, SHARP CALENDAR & 7-DAY RHYTHM PRIMITIVES
// ============================================================================

function drawArchitecturalMaquette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  grid: YearCalendarGrid,
  pal: StudioPalette,
  mono: string,
  compact: boolean,
) {
  const cols = grid.weeks.length
  const rows = 7
  const usableW = w - (compact ? 42 : 76)
  const spanX = cols * 0.88 + rows * 0.64
  const unit = Math.min(usableW / Math.max(1, spanX), compact ? 9.8 : 14.8)
  const dxCol = unit * 0.88
  const dyCol = -unit * 0.22
  const dxRow = unit * 0.64
  const dyRow = unit * 0.34
  const plinthH = compact ? 13 : 18

  const totalDx = (cols - 1) * dxCol + (rows - 1) * dxRow
  const startX = x + (w - totalDx) / 2
  const slopeRise = (cols - 1) * Math.abs(dyCol)
  const labelDrop = (rows - 1) * dyRow + plinthH + (compact ? 22 : 30)
  const baseStartY = y + h - labelDrop - 6
  const topBound = y + (compact ? 16 : 24)

  const pt = (c: number, r: number): [number, number] => [
    startX + c * dxCol + r * dxRow,
    baseStartY + c * dyCol + r * dyRow,
  ]

  const pPad = 0.85
  const p00 = pt(-pPad, -pPad)
  const p10 = pt(cols - 1 + pPad, -pPad)
  const p11 = pt(cols - 1 + pPad, rows - 1 + pPad)
  const p01 = pt(-pPad, rows - 1 + pPad)

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(p00[0] + 10, p00[1] + plinthH + 10)
  ctx.lineTo(p10[0] + 10, p10[1] + plinthH + 10)
  ctx.lineTo(p11[0] + 10, p11[1] + plinthH + 14)
  ctx.lineTo(p01[0] + 10, p01[1] + plinthH + 14)
  ctx.closePath()
  ctx.fillStyle = pal.isLight ? 'rgba(13, 17, 23, 0.12)' : 'rgba(0, 0, 0, 0.42)'
  ctx.fill()
  ctx.restore()

  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1])
  ctx.lineTo(p01[0], p01[1])
  ctx.lineTo(p01[0], p01[1] + plinthH)
  ctx.lineTo(p00[0], p00[1] + plinthH)
  ctx.closePath()
  ctx.fillStyle = pal.plinthLeft
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(p01[0], p01[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p11[0], p11[1] + plinthH)
  ctx.lineTo(p01[0], p01[1] + plinthH)
  ctx.closePath()
  ctx.fillStyle = pal.plinthRight
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1])
  ctx.lineTo(p10[0], p10[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p01[0], p01[1])
  ctx.closePath()
  ctx.fillStyle = pal.plinthTop
  ctx.fill()
  ctx.strokeStyle = pal.plinthEdge
  ctx.lineWidth = 1.4
  ctx.stroke()

  const maxAtt = Math.max(1, grid.maxAttempts)
  const rx = unit * 0.45
  const ry = unit * 0.24
  const headroom = Math.max(52, baseStartY - slopeRise - topBound - ry - 6)
  const maxTowerH = Math.min(compact ? 140 : 225, headroom)

  for (let r = 0; r < rows; r++) {
    for (let c = cols - 1; c >= 0; c--) {
      const cell = grid.weeks[c]?.[r]
      if (!cell || !cell.inYear) continue
      const [cx, cy] = pt(c, r)
      const norm = cell.attempts > 0 ? Math.pow(cell.attempts / maxAtt, 0.72) : 0
      const towerH = cell.attempts > 0 ? Math.max(7, norm * maxTowerH) : 2

      const baseHex = cell.inLongestStreak ? pal.accentSecondary : pal.heatStops[cell.level]
      const topCol = cell.attempts > 0 ? shadeHex(baseHex, pal.isLight ? 1.1 : 1.22) : baseHex
      const leftCol = shadeHex(baseHex, pal.isLight ? 0.94 : 0.88)
      const rightCol = shadeHex(baseHex, pal.isLight ? 0.78 : 0.64)
      const edgeCol = cell.attempts > 0 ? (pal.isLight ? 'rgba(13,17,23,0.24)' : 'rgba(255,255,255,0.20)') : undefined

      drawIsoMaquetteTower(ctx, cx, cy, rx, ry, towerH, topCol, leftCol, rightCol, edgeCol)
    }
  }

  ctx.fillStyle = pal.textMuted
  ctx.font = `600 ${compact ? 11 : 15}px ${mono}`
  for (const m of grid.monthLabels) {
    if (!['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'].includes(m.label)) continue
    const [mx, my] = pt(m.weekIndex, rows + 0.5)
    ctx.fillText(m.label, mx - 12, my + plinthH + (compact ? 12 : 16))
  }
}

function drawSharpCalendarStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  grid: YearCalendarGrid,
  pal: StudioPalette,
  mono: string,
  fontSize = 14,
) {
  const cols = Math.max(52, grid.weeks.length)
  const step = w / cols
  const gap = Math.max(1.5, step * 0.2)
  const labelOffset = fontSize + 10
  const cellSize = Math.max(4, Math.min(step - gap, (h - labelOffset) / 7 - gap))
  const topY = y + labelOffset

  ctx.fillStyle = pal.textMuted
  ctx.font = `600 ${fontSize}px ${mono}`
  for (const m of grid.monthLabels) {
    const mx = x + m.weekIndex * step
    if (mx < x + w - 34) ctx.fillText(m.label, mx, y + fontSize)
  }

  for (let wIdx = 0; wIdx < grid.weeks.length; wIdx++) {
    const wk = grid.weeks[wIdx]
    for (let dIdx = 0; dIdx < wk.length; dIdx++) {
      const cell = wk[dIdx]
      if (!cell.inYear) continue
      const cx = x + wIdx * step
      const cy = topY + dIdx * (cellSize + gap)
      ctx.fillStyle = pal.heatStops[cell.level]
      ctx.fillRect(cx, cy, cellSize, cellSize)
      if (cell.inLongestStreak) {
        ctx.strokeStyle = pal.accentSecondary
        ctx.lineWidth = 1.8
        ctx.strokeRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1)
      }
    }
  }
}

function drawWeekdayRhythmBars(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rhythm: WrappedStudyRhythm,
  pal: StudioPalette,
  mono: string,
) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  const maxC = Math.max(1, ...rhythm.weekday_counts)
  const slot = w / 7
  const barW = Math.max(18, slot - 16)
  const chartH = h - 34
  rhythm.weekday_counts.forEach((cnt, idx) => {
    const bx = x + idx * slot + (slot - barW) / 2
    const bh = cnt > 0 ? Math.max(8, Math.round((cnt / maxC) * chartH)) : 4
    const isPeak = cnt === maxC && cnt > 0
    ctx.fillStyle = isPeak ? pal.accentPrimary : pal.surfaceAlt
    ctx.fillRect(bx, y + chartH - bh, barW, bh)
    ctx.fillStyle = isPeak ? pal.textPrimary : pal.textMuted
    ctx.font = `${isPeak ? '700' : '500'} 16px ${mono}`
    const lbl = days[idx]
    ctx.fillText(lbl, bx + (barW - ctx.measureText(lbl).width) / 2, y + h - 6)
  })
}

// ============================================================================
// 1. 3D LEARNING CITY (Picture-First Maquette + Human Headline + Ink Slab)
// ============================================================================

function drawLearningCityMaquettePoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  visualMode: CardVisualMode,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  fillFlatSurface(ctx, w, h, pal)

  const padX = isLand ? 54 : 68
  const contentW = w - padX * 2
  const heatmap = input.activityHeatmap ?? []
  const grid =
    heatmap.length > 0
      ? buildYearCalendarGrid(
          input.year,
          heatmap,
          input.headline?.longest_streak_start,
          input.headline?.longest_streak_end,
        )
      : null

  // Flat architectural year watermark behind the skyline
  ctx.save()
  ctx.fillStyle = pal.watermark
  ctx.font = `700 ${isLand ? 200 : isCarousel ? 290 : 340}px ${sans}`
  const yrStr = String(input.year)
  const yrw = ctx.measureText(yrStr).width
  ctx.fillText(yrStr, isLand ? w - yrw - 36 : (w - yrw) / 2, isLand ? 265 : isCarousel ? 590 : 710)
  ctx.restore()

  if (!isLand) {
    // VERTICAL (Story 1080×1920 & Carousel 1080×1350): Zero eyebrows, zero 01/02/03, picture first!
    const avR = isCarousel ? 46 : 52
    const avCx = w - padX - avR - 18
    const avCy = isCarousel ? 124 : 138
    draw3DLeagueAvatar(ctx, avCx, avCy, avR, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    const nameMaxW = contentW - avR * 2 - 64
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isCarousel ? 58 : 66}px ${serif}`
    const titleStr = `${input.displayName}`
    if (ctx.measureText(titleStr).width > nameMaxW) {
      ctx.font = `700 ${isCarousel ? 44 : 50}px ${serif}`
    }
    const nameLines = wrapText(ctx, titleStr, nameMaxW, 2)
    const nameStartY = isCarousel ? 112 : 126
    nameLines.forEach((line, i) => ctx.fillText(line, padX, nameStartY + i * (isCarousel ? 54 : 62)))

    // Human personal headline directly under name (no uppercase eyebrow or middot pill chain!)
    const storyLine = derivePersonalHeadline(input)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 ${isCarousel ? 26 : 28}px ${sans}`
    const subY = nameStartY + nameLines.length * (isCarousel ? 54 : 62) + 8
    const subLines = wrapText(ctx, storyLine, contentW - (nameLines.length === 1 ? avR * 2 + 44 : 0), 2)
    subLines.forEach((line, i) => ctx.fillText(line, padX, subY + i * 36))

    let y = subY + subLines.length * 36 + (isCarousel ? 16 : 30)

    // VISUAL HERO (~55% of canvas): Full-bleed matte 3D architectural maquette
    if (grid) {
      const cityH = isCarousel ? 520 : 620
      drawArchitecturalMaquette(ctx, 24, y, w - 48, cityH, grid, pal, mono, false)
      y += cityH + (isCarousel ? 26 : 42)
    }

    // One creative Mathua ink-slab highlight + clean unboxed 3-column figures (no fake 01/02/03!)
    if (input.headline) {
      const colW = contentW / 3
      const xpStr = `${input.headline.net_xp.toLocaleString()} XP`
      drawInkSlabHighlight(
        ctx,
        padX,
        y + 52,
        xpStr,
        `700 ${xpStr.length > 9 ? 44 : 52}px ${sans}`,
        pal.accentPrimary,
        pal.accentOnPrimary,
        14,
        8,
      )
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 22px ${sans}`
      ctx.fillText(plural(input.headline.days_met_daily_goal, 'goal day'), padX, y + 100)

      const c2 = padX + colW + 18
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 54px ${sans}`
      ctx.fillText(input.headline.concepts_mastered.toLocaleString(), c2, y + 52)
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 22px ${sans}`
      ctx.fillText(`mastered (${input.headline.accuracy_pct}%)`, c2, y + 100)

      const c3 = padX + colW * 2 + 18
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 54px ${sans}`
      ctx.fillText(`${input.headline.longest_streak_days}d`, c3, y + 52)
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 22px ${sans}`
      ctx.fillText(`longest streak`, c3, y + 100)

      y += isCarousel ? 148 : 168
    }

    // Story-only lower band: 52-week consistency matrix + top domains + study rhythm / archetype quote
    if (!isCarousel && grid && y + 210 < h - 220) {
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 24px ${sans}`
      ctx.fillText(`Every week of ${input.year}`, padX, y)
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cs = `${input.headline!.active_days} active days (${input.headline!.consistency_pct}%)`
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 22px ${sans}`
        ctx.fillText(cs, padX + contentW - ctx.measureText(cs).width, y)
      }
      drawSharpCalendarStrip(ctx, padX, y + 24, contentW, 154, grid, pal, mono, 15)
      y += 216
    }

    if (input.domains && input.domains.breakdown.length > 0 && y + 96 < h - 120) {
      const top = input.domains.breakdown.slice(0, isCarousel ? 3 : 4)
      const totalWeight = Math.max(1, top.reduce((s, d) => s + d.attempts + d.mastered_in_year * 4, 0))
      let rx = padX
      top.forEach((d, idx) => {
        const segW =
          idx === top.length - 1
            ? padX + contentW - rx
            : Math.max(24, Math.round(((d.attempts + d.mastered_in_year * 4) / totalWeight) * contentW))
        ctx.fillStyle = idx === 0 ? pal.accentPrimary : idx === 1 ? pal.textPrimary : idx === 2 ? pal.accentTertiary : pal.surfaceAlt
        ctx.fillRect(rx, y, Math.max(4, segW - 6), 14)
        rx += segW
      })
      let lx = padX
      let ly = y + 48
      top.forEach((d, idx) => {
        const swatch = idx === 0 ? pal.accentPrimary : idx === 1 ? pal.textPrimary : idx === 2 ? pal.accentTertiary : pal.textMuted
        const txt = `${domainLabel(d.domain)} (${d.mastered_in_year})`
        ctx.font = `500 22px ${sans}`
        const tw = ctx.measureText(txt).width + 38
        if (lx + tw > padX + contentW) {
          lx = padX
          ly += 36
        }
        ctx.fillStyle = swatch
        ctx.fillRect(lx, ly - 15, 12, 12)
        ctx.fillStyle = pal.textPrimary
        ctx.fillText(txt, lx + 20, ly)
        lx += tw
      })
      y = ly + 44
    }

    // Bottom quiet personal note (Study Rhythm or Archetype sentence) — zero box clutter!
    const bottomNote =
      input.studyRhythm?.chronotype_detail ||
      (input.archetype ? `${input.archetype.title}. ${input.archetype.tagline}` : '')
    if (bottomNote && y + 72 < h - 86) {
      const noteH = Math.min(isCarousel ? 104 : 130, h - 98 - y)
      ctx.fillStyle = pal.surface
      ctx.fillRect(padX, y, contentW, noteH)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `italic 400 ${isCarousel ? 23 : 25}px ${serif}`
      const noteLines = wrapText(ctx, `“${bottomNote}”`, contentW - 56, 2)
      const noteLineH = isCarousel ? 32 : 36
      const startNoteY = y + (noteH - (noteLines.length - 1) * noteLineH) / 2 + 8
      noteLines.forEach((line, i) => {
        ctx.fillText(line, padX + 28, startNoteY + i * noteLineH)
      })
    }

    drawCleanFooter(ctx, padX, w - padX, h - 46, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE (1200×630) 3D Learning City
  const leftW = Math.floor(contentW * 0.43)
  const rightX = padX + leftW + 24
  const rightW = contentW - leftW - 24

  draw3DLeagueAvatar(ctx, padX + 36, 94, 30, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 36px ${serif}`
  ctx.fillText(wrapText(ctx, input.displayName, leftW - 86, 1)[0] ?? input.displayName, padX + 86, 94)
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 15px ${sans}`
  const roleLine = input.archetype ? `${input.archetype.title} in ${input.year}` : `Mathua ${input.year}`
  ctx.fillText(roleLine, padX + 86, 120)

  let ly = 186
  if (input.headline) {
    drawInkSlabHighlight(
      ctx,
      padX,
      ly + 52,
      `${input.headline.net_xp.toLocaleString()} XP`,
      `700 54px ${sans}`,
      pal.accentPrimary,
      pal.accentOnPrimary,
      12,
      6,
    )
    ly += 94

    const subStats = [
      { v: String(input.headline.concepts_mastered), l: 'mastered' },
      { v: `${input.headline.longest_streak_days}d`, l: 'best streak' },
      { v: `${input.headline.accuracy_pct}%`, l: 'accuracy' },
    ]
    const sw = leftW / 3
    subStats.forEach((st, i) => {
      const sx = padX + i * sw
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 32px ${sans}`
      ctx.fillText(st.v, sx, ly + 26)
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 14px ${sans}`
      ctx.fillText(st.l, sx, ly + 48)
    })
    ly += 86
  }

  if (input.domains && input.domains.breakdown.length > 0) {
    const top = input.domains.breakdown.slice(0, 3)
    const maxV = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
    let dy = ly + 10
    top.forEach((d, idx) => {
      const ratio = Math.max(0.08, (d.attempts + d.mastered_in_year * 5) / maxV)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 16px ${sans}`
      ctx.fillText(domainLabel(d.domain), padX, dy + 12)
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 13px ${mono}`
      const meta = `${d.mastered_in_year} mastered`
      ctx.fillText(meta, padX + leftW - ctx.measureText(meta).width, dy + 12)
      ctx.fillStyle = pal.surfaceAlt
      ctx.fillRect(padX, dy + 20, leftW, 7)
      ctx.fillStyle = idx === 0 ? pal.accentPrimary : pal.textPrimary
      ctx.fillRect(padX, dy + 20, Math.round(leftW * ratio), 7)
      dy += 44
    })
  }

  if (grid) {
    if (visualMode === 'calendar') {
      drawHairlineBox(ctx, rightX, 74, rightW, h - 144, pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 22px ${serif}`
      ctx.fillText(`${input.headline?.active_days ?? grid.activeDays} days you showed up`, rightX + 24, 118)
      drawSharpCalendarStrip(ctx, rightX + 24, 194, rightW - 48, 224, grid, pal, mono, 12)
    } else {
      drawArchitecturalMaquette(ctx, rightX - 10, 74, rightW + 22, h - 122, grid, pal, mono, true)
    }
  }
  drawCleanFooter(ctx, padX, w - padX, h - 26, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 2. CLASSIC BENTO STUDIO (Sharp Architectural Monograph — Zero Fake Numbers!)
// ============================================================================

function drawClassicMonographPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  visualMode: CardVisualMode,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 48)

  const padX = isLand ? 52 : 64
  const contentW = w - padX * 2
  const heatmap = input.activityHeatmap ?? []
  const grid =
    heatmap.length > 0
      ? buildYearCalendarGrid(
          input.year,
          heatmap,
          input.headline?.longest_streak_start,
          input.headline?.longest_streak_end,
        )
      : null

  // Header: Display Name + 3D Avatar (zero uppercase eyebrow, zero middot chain!)
  const avR = isLand ? 28 : 44
  const avCx = isLand ? padX + avR + 12 : w - padX - avR - 16
  const avCy = isLand ? 82 : 112
  draw3DLeagueAvatar(ctx, avCx, avCy, avR, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  const nameX = isLand ? avCx + avR + 26 : padX
  const nameMaxW = isLand ? contentW * 0.6 : contentW - 154
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isLand ? 36 : 54}px ${serif}`
  ctx.fillText(wrapText(ctx, input.displayName, nameMaxW, 1)[0] ?? input.displayName, nameX, isLand ? 82 : 110)

  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 ${isLand ? 16 : 22}px ${sans}`
  const sub =
    input.customCaption?.trim() ||
    (input.archetype && input.studyRhythm
      ? `${input.archetype.title} · ${input.studyRhythm.chronotype}`
      : input.archetype
        ? `${input.archetype.title} in ${input.year}`
        : `Verified ${input.year} record`)
  ctx.fillText(wrapText(ctx, sub, nameMaxW, 1)[0] ?? sub, nameX, isLand ? 110 : 148)

  if (!isLand) {
    let y = 194
    if (grid) {
      const skyH = isCarousel ? 344 : 400
      drawHairlineBox(ctx, padX, y, contentW, skyH, pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 22px ${sans}`
      ctx.fillText(`${input.year} learning skyline`, padX + 24, y + 40)
      const statR = `${input.headline?.active_days ?? grid.activeDays} active days`
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 20px ${mono}`
      ctx.fillText(statR, padX + contentW - 24 - ctx.measureText(statR).width, y + 40)
      drawArchitecturalMaquette(ctx, padX + 10, y + 48, contentW - 20, skyH - 56, grid, pal, mono, true)
      y += skyH + 22

      if (!isCarousel) {
        drawHairlineBox(ctx, padX, y, contentW, 214, pal)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 22px ${sans}`
        ctx.fillText('52-week consistency calendar', padX + 24, y + 38)
        if ((input.headline?.consistency_pct ?? 0) > 0) {
          const cs = `${input.headline!.consistency_pct}%`
          drawInkSlabHighlight(ctx, padX + contentW - 24 - 102, y + 38, cs, `700 22px ${mono}`, pal.accentPrimary, pal.accentOnPrimary, 10, 4)
        }
        drawSharpCalendarStrip(ctx, padX + 24, y + 58, contentW - 48, 138, grid, pal, mono, 14)
        y += 236
      }
    }

    if (input.headline) {
      const gap = 18
      const tw = Math.floor((contentW - gap) / 2)
      const th = isCarousel ? 136 : 150
      const cells = [
        { k: 'Net XP earned', v: input.headline.net_xp.toLocaleString(), s: plural(input.headline.days_met_daily_goal, 'goal day'), accent: true },
        { k: 'Concepts mastered', v: input.headline.concepts_mastered.toLocaleString(), s: `${input.headline.accuracy_pct}% accuracy`, accent: false },
        { k: 'Longest streak', v: `${input.headline.longest_streak_days} days`, s: plural(input.headline.active_days, 'active day'), accent: false },
        {
          k: input.fsrs && input.fsrs.reviews_completed > 0 ? 'Memory retention' : 'Active solving',
          v: input.fsrs && input.fsrs.reviews_completed > 0 ? `${input.fsrs.retention_pct}%` : `${input.headline.active_answer_minutes}m`,
          s: input.studyRhythm ? input.studyRhythm.chronotype : `${input.headline.total_attempts} attempts`,
          accent: false,
        },
      ]
      cells.forEach((c, idx) => {
        const cx = padX + (idx % 2) * (tw + gap)
        const cy = y + Math.floor(idx / 2) * (th + gap)
        drawHairlineBox(ctx, cx, cy, tw, th, pal, { fill: c.accent ? pal.accentPrimary : pal.surface, border: c.accent ? pal.accentPrimary : pal.rule })
        ctx.fillStyle = c.accent ? pal.accentOnPrimary : pal.textMuted
        ctx.font = `500 20px ${sans}`
        ctx.fillText(c.k, cx + 22, cy + 36)
        ctx.fillStyle = c.accent ? pal.accentOnPrimary : pal.textPrimary
        ctx.font = `700 46px ${sans}`
        ctx.fillText(c.v, cx + 22, cy + 92)
        ctx.fillStyle = c.accent ? pal.accentOnPrimary : pal.textMuted
        ctx.font = `500 18px ${mono}`
        ctx.fillText(c.s, cx + 22, cy + th - 18)
      })
      y += (th + gap) * 2 + 12
    }

    if (input.domains && input.domains.breakdown.length > 0 && y + 170 < h - 86) {
      const top = input.domains.breakdown.slice(0, isCarousel ? 3 : 4)
      const panelH = 68 + top.length * 64
      drawHairlineBox(ctx, padX, y, contentW, Math.min(panelH, h - 94 - y), pal)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 22px ${sans}`
      ctx.fillText('Top subjects', padX + 24, y + 38)
      let dy = y + 72
      const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
      top.forEach((dom, idx) => {
        if (dy + 40 > h - 96) return
        const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 22px ${sans}`
        ctx.fillText(domainLabel(dom.domain), padX + 24, dy + 14)
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 18px ${mono}`
        const meta = `${dom.mastered_in_year} mastered  ${dom.accuracy_pct}%`
        ctx.fillText(meta, padX + contentW - 24 - ctx.measureText(meta).width, dy + 14)
        drawSegmentedMeter(ctx, padX + 24, dy + 26, contentW - 48, 12, ratio, idx === 0 ? pal.accentPrimary : pal.textPrimary, pal.surfaceAlt, 26)
        dy += 62
      })
    }

    drawCleanFooter(ctx, padX, w - padX, h - 42, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Classic Studio Monograph
  const startY = 148
  const bodyBottom = h - 62
  const bodyH = bodyBottom - startY
  const leftW = Math.floor(contentW * 0.46)
  const rightX = padX + leftW + 18
  const rightW = contentW - leftW - 18

  if (input.headline) {
    const gap = 12
    const tw = Math.floor((leftW - gap) / 2)
    const th = 112
    const cells = [
      { k: 'Net XP', v: input.headline.net_xp.toLocaleString(), s: plural(input.headline.active_days, 'active day'), hi: true },
      { k: 'Mastered', v: input.headline.concepts_mastered.toLocaleString(), s: `${input.headline.accuracy_pct}% accuracy`, hi: false },
      { k: 'Best streak', v: `${input.headline.longest_streak_days}d`, s: plural(input.headline.days_met_daily_goal, 'goal day'), hi: false },
      { k: 'Attempts', v: input.headline.total_attempts.toLocaleString(), s: `${input.headline.active_answer_minutes}m active`, hi: false },
    ]
    cells.forEach((c, idx) => {
      const cx = padX + (idx % 2) * (tw + gap)
      const cy = startY + Math.floor(idx / 2) * (th + gap)
      drawHairlineBox(ctx, cx, cy, tw, th, pal, { fill: c.hi ? pal.accentPrimary : pal.surface, border: c.hi ? pal.accentPrimary : pal.rule })
      ctx.fillStyle = c.hi ? pal.accentOnPrimary : pal.textMuted
      ctx.font = `500 13px ${sans}`
      ctx.fillText(c.k, cx + 16, cy + 26)
      ctx.fillStyle = c.hi ? pal.accentOnPrimary : pal.textPrimary
      ctx.font = `700 32px ${sans}`
      ctx.fillText(c.v, cx + 16, cy + 68)
      ctx.fillStyle = c.hi ? pal.accentOnPrimary : pal.textMuted
      ctx.font = `500 12px ${mono}`
      ctx.fillText(c.s, cx + 16, cy + th - 14)
    })
  }
  const domY = startY + 244
  if (input.domains && input.domains.breakdown.length > 0 && domY + 70 <= bodyBottom) {
    drawHairlineBox(ctx, padX, domY, leftW, bodyBottom - domY, pal)
    const top = input.domains.breakdown.slice(0, 3)
    const maxV = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
    let dy = domY + 28
    top.forEach((d, idx) => {
      const ratio = Math.max(0.08, (d.attempts + d.mastered_in_year * 5) / maxV)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 14px ${sans}`
      ctx.fillText(domainLabel(d.domain), padX + 16, dy)
      drawSegmentedMeter(ctx, padX + 16, dy + 8, leftW - 32, 7, ratio, idx === 0 ? pal.accentPrimary : pal.textPrimary, pal.surfaceAlt, 20)
      dy += 36
    })
  }
  if (grid) {
    drawHairlineBox(ctx, rightX, startY, rightW, bodyH, pal, { border: pal.ruleStrong })
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 16px ${sans}`
    ctx.fillText(visualMode === 'calendar' ? `${input.year} consistency calendar` : `${input.year} learning skyline`, rightX + 20, startY + 30)
    if (visualMode === 'calendar') {
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cs = `${input.headline!.consistency_pct}% consistency`
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 13px ${mono}`
        ctx.fillText(cs, rightX + rightW - 20 - ctx.measureText(cs).width, startY + 30)
      }
      drawSharpCalendarStrip(ctx, rightX + 20, startY + 114, rightW - 40, 204, grid, pal, mono, 11)
      if (input.headline?.longest_streak_start) {
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 12px ${mono}`
        ctx.fillText(
          `Peak streak: ${input.headline.longest_streak_start} to ${input.headline.longest_streak_end} (${input.headline.longest_streak_days} days)`,
          rightX + 20,
          startY + bodyH - 22,
        )
      }
    } else {
      drawArchitecturalMaquette(ctx, rightX + 6, startY + 36, rightW - 12, bodyH - 44, grid, pal, mono, true)
    }
  }
  drawCleanFooter(ctx, padX, w - padX, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 3. YEAR IN PIXELS (Human Almanac + Monthly Curve + 7-Day Study Rhythm)
// ============================================================================

function drawCalendarAlmanacPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  fillFlatSurface(ctx, w, h, pal)

  const grid = buildYearCalendarGrid(
    input.year,
    input.activityHeatmap ?? [],
    input.headline?.longest_streak_start,
    input.headline?.longest_streak_end,
  )
  const padX = isLand ? 52 : 64
  const contentW = w - padX * 2
  const activeDays = input.headline?.active_days ?? grid.activeDays
  const consistency = input.headline?.consistency_pct ?? Math.round((activeDays / 365) * 1000) / 10
  const streak = input.headline?.longest_streak_days ?? 0

  if (!isLand) {
    draw3DLeagueAvatar(ctx, w - padX - 62, 138, 48, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    // Human scroll-stopping headline — ZERO uppercase eyebrow!
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isCarousel ? 136 : 156}px ${sans}`
    const bigNum = String(activeDays)
    ctx.fillText(bigNum, padX - 6, isCarousel ? 176 : 196)
    const numW = ctx.measureText(bigNum).width

    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 400 ${isCarousel ? 34 : 38}px ${serif}`
    ctx.fillText('days you', padX + numW + 20, isCarousel ? 124 : 138)
    ctx.fillText('showed up.', padX + numW + 20, isCarousel ? 168 : 186)

    // Ink slab highlight on the peak streak!
    const streakCallout = `${streak}-day longest run`
    const slabW = drawInkSlabHighlight(
      ctx,
      padX,
      isCarousel ? 236 : 264,
      streakCallout,
      `700 24px ${sans}`,
      pal.accentPrimary,
      pal.accentOnPrimary,
      12,
      6,
    )
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 24px ${sans}`
    ctx.fillText(`${consistency}% of ${input.year}, ${input.displayName}`, padX + slabW + 18, isCarousel ? 236 : 264)

    // 52-week consistency tapestry (flat surface block — no cramped double border!)
    const calY = isCarousel ? 286 : 326
    const calH = isCarousel ? 380 : 410
    ctx.fillStyle = pal.surface
    ctx.fillRect(padX, calY, contentW, calH)
    if (input.headline?.longest_streak_start) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 18px ${mono}`
      ctx.fillText(
        `Peak run: ${input.headline.longest_streak_start} to ${input.headline.longest_streak_end}`,
        padX + 26,
        calY + 38,
      )
    }

    const cols = Math.max(52, grid.weeks.length)
    const innerPadL = 62
    const innerPadR = 26
    const step = (contentW - innerPadL - innerPadR) / cols
    const gap = Math.max(2, step * 0.2)
    const cellSz = Math.max(6, step - gap)
    const gridTop = calY + 94
    const rowStep = isCarousel ? 33 : 36

    ctx.fillStyle = pal.textMuted
    ctx.font = `600 14px ${mono}`
    for (const m of grid.monthLabels) {
      const mx = padX + innerPadL + m.weekIndex * step
      if (mx < padX + contentW - 38) ctx.fillText(m.label, mx, gridTop - 16)
    }
    for (const d of [
      { row: 1, label: 'Mon' },
      { row: 3, label: 'Wed' },
      { row: 5, label: 'Fri' },
    ]) {
      ctx.fillText(d.label, padX + 20, gridTop + d.row * rowStep + cellSz * 0.9)
    }

    for (let wi = 0; wi < grid.weeks.length; wi++) {
      const wk = grid.weeks[wi]
      for (let di = 0; di < wk.length; di++) {
        const c = wk[di]
        if (!c.inYear) continue
        const cx = padX + innerPadL + wi * step
        const cy = gridTop + di * rowStep
        const ch = Math.min(24, cellSz * 1.6)
        ctx.fillStyle = pal.heatStops[c.level]
        ctx.fillRect(cx, cy, cellSz, ch)
        if (c.inLongestStreak) {
          ctx.strokeStyle = pal.accentSecondary
          ctx.lineWidth = 2.2
          ctx.strokeRect(cx - 1, cy - 1, cellSz + 2, ch + 2)
        }
      }
    }

    // Monthly momentum curve
    const waveY = calY + calH + 26
    const waveH = isCarousel ? 380 : 440
    ctx.fillStyle = pal.surface
    ctx.fillRect(padX, waveY, contentW, waveH)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 24px ${sans}`
    ctx.fillText('Monthly pace', padX + 26, waveY + 42)

    const series =
      input.monthlySeries && input.monthlySeries.length > 0
        ? input.monthlySeries
        : Array.from({ length: 12 }, (_, i) => ({
            month: i + 1,
            label: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i],
            attempts: 0,
            correct: 0,
            net_xp: 0,
            mastered: 0,
            active_days: 0,
          }))

    const maxAtt = Math.max(1, ...series.map((m) => m.attempts))
    const chartL = padX + 44
    const chartR = padX + contentW - 44
    const chartTop = waveY + 112
    const chartBot = waveY + waveH - 64
    const curvePts: [number, number][] = series.map((m, idx) => [
      chartL + (idx / Math.max(1, series.length - 1)) * (chartR - chartL),
      chartBot - (m.attempts / maxAtt) * (chartBot - chartTop),
    ])

    ctx.save()
    ctx.beginPath()
    ctx.moveTo(chartL, chartBot)
    ctx.lineTo(curvePts[0][0], curvePts[0][1])
    traceSmoothCurve(ctx, curvePts)
    ctx.lineTo(chartR, chartBot)
    ctx.closePath()
    ctx.fillStyle = hexToRgba(pal.accentPrimary, pal.isLight ? 0.14 : 0.24)
    ctx.fill()

    ctx.beginPath()
    traceSmoothCurve(ctx, curvePts)
    ctx.strokeStyle = pal.accentPrimary
    ctx.lineWidth = 4
    ctx.stroke()

    let peakIdx = 0
    for (let i = 0; i < series.length; i++) {
      if (series[i].attempts > series[peakIdx].attempts) peakIdx = i
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 15px ${mono}`
      const lbl = series[i].label
      ctx.fillText(lbl, curvePts[i][0] - ctx.measureText(lbl).width / 2, chartBot + 32)
    }
    if (series[peakIdx].attempts > 0) {
      const [px, py] = curvePts[peakIdx]
      ctx.strokeStyle = pal.accentPrimary
      ctx.lineWidth = 1.6
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px, chartBot)
      ctx.stroke()
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])

      ctx.beginPath()
      ctx.arc(px, py, 8, 0, Math.PI * 2)
      ctx.fillStyle = pal.accentPrimary
      ctx.fill()
      ctx.strokeStyle = pal.surface
      ctx.lineWidth = 3
      ctx.stroke()

      const pkTxt = `${series[peakIdx].label}: ${series[peakIdx].attempts} attempts`
      ctx.font = `700 19px ${sans}`
      const pkw = ctx.measureText(pkTxt).width
      drawInkSlabHighlight(
        ctx,
        Math.min(chartR - pkw - 24, Math.max(chartL, px - pkw / 2 - 12)),
        py - 26,
        pkTxt,
        `700 19px ${sans}`,
        pal.accentPrimary,
        pal.accentOnPrimary,
        12,
        5,
      )
    }
    ctx.restore()

    // Story-only lower personalization block: Personal Study Rhythm (Weekday bars + Chronotype)!
    let botY = waveY + waveH + 34
    if (!isCarousel && input.studyRhythm && botY + 260 < h - 88) {
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 34px ${serif}`
      ctx.fillText(`${input.studyRhythm.chronotype}.`, padX, botY + 34)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 24px ${sans}`
      wrapText(ctx, input.studyRhythm.chronotype_detail, contentW, 2).forEach((line, i) => {
        ctx.fillText(line, padX, botY + 76 + i * 32)
      })
      drawWeekdayRhythmBars(ctx, padX, botY + 148, contentW, 146, input.studyRhythm, pal, mono)
      botY += 326
    }

    if (input.headline && botY + 96 < h - 74) {
      const stats = [
        { v: input.headline.total_attempts.toLocaleString(), l: 'attempts' },
        { v: String(input.headline.days_met_daily_goal), l: 'goal days met' },
        { v: `${input.headline.active_answer_minutes}m`, l: 'active solving' },
      ]
      const cw = contentW / 3
      stats.forEach((st, idx) => {
        const ix = padX + idx * cw
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 48px ${sans}`
        ctx.fillText(st.v, ix, botY + 52)
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 22px ${sans}`
        ctx.fillText(st.l, ix, botY + 88)
      })
    }

    drawCleanFooter(ctx, padX, w - padX, h - 42, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Year in Pixels
  draw3DLeagueAvatar(ctx, w - padX - 46, 94, 34, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 94px ${sans}`
  ctx.fillText(String(activeDays), padX, 134)
  const nw = ctx.measureText(String(activeDays)).width
  ctx.fillStyle = pal.textPrimary
  ctx.font = `italic 400 32px ${serif}`
  ctx.fillText('days you showed up.', padX + nw + 20, 96)
  drawInkSlabHighlight(
    ctx,
    padX + nw + 20,
    134,
    `${streak}-day peak run`,
    `700 18px ${sans}`,
    pal.accentPrimary,
    pal.accentOnPrimary,
    10,
    4,
  )
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 17px ${sans}`
  ctx.fillText(`${consistency}% of ${input.year} — ${input.displayName}`, padX + nw + 216, 134)

  ctx.fillStyle = pal.surface
  ctx.fillRect(padX, 174, contentW, 386)
  drawSharpCalendarStrip(ctx, padX + 30, 212, contentW - 60, 286, grid, pal, mono, 13)
  if (input.studyRhythm) {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 15px ${sans}`
    ctx.fillText(`${input.studyRhythm.chronotype}: ${input.studyRhythm.chronotype_detail}`, padX + 30, 536)
  } else if (input.headline?.longest_streak_start) {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 15px ${mono}`
    ctx.fillText(`Peak streak: ${input.headline.longest_streak_start} to ${input.headline.longest_streak_end}`, padX + 30, 536)
  }
  drawCleanFooter(ctx, padX, w - padX, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 4. THE LEARNING RECEIPT (Real-World Thermal Slip — Flyer Carousel Format!)
// ============================================================================

function drawSerratedReceiptPaper(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  toothW = 20,
  toothH = 11,
) {
  const teeth = Math.max(8, Math.floor(w / toothW))
  const step = w / teeth

  ctx.save()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
  ctx.fillRect(x + 12, y + 14, w, h - 10)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y + toothH)
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(x + i * step + step / 2, y)
    ctx.lineTo(x + (i + 1) * step, y + toothH)
  }
  ctx.lineTo(x + w, y + h - toothH)
  for (let i = teeth; i > 0; i--) {
    ctx.lineTo(x + i * step - step / 2, y + h)
    ctx.lineTo(x + (i - 1) * step, y + h - toothH)
  }
  ctx.closePath()
  ctx.fillStyle = '#fbfcfd'
  ctx.fill()
  ctx.strokeStyle = 'rgba(13, 17, 23, 0.22)'
  ctx.lineWidth = 1.25
  ctx.stroke()
  ctx.restore()
}

function drawReceiptBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  caption: string,
  mono: string,
) {
  const rand = seededRand(seed)
  ctx.save()
  ctx.fillStyle = '#0d1117'
  let cx = x
  while (cx < x + w - 4) {
    const barW = rand() > 0.62 ? 5 : rand() > 0.3 ? 3 : 1.5
    const gap = rand() > 0.55 ? 4 : 2
    if (cx + barW <= x + w) ctx.fillRect(cx, y, barW, h)
    cx += barW + gap
  }
  ctx.font = `500 16px ${mono}`
  const tw = ctx.measureText(caption).width
  ctx.fillText(caption, x + (w - tw) / 2, y + h + 24)
  ctx.restore()
}

function drawReceiptPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
  seed: number,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 56)

  const ink = '#0d1117'
  const inkMuted = '#4c5564'
  const dashLine = (rx: number, ry: number, rw: number) => {
    ctx.save()
    ctx.strokeStyle = '#6b7280'
    ctx.lineWidth = 1.5
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([6, 6])
    ctx.beginPath()
    ctx.moveTo(rx, ry)
    ctx.lineTo(rx + rw, ry)
    ctx.stroke()
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
    ctx.restore()
  }

  const drawRow = (rx: number, rw: number, y: number, left: string, right: string, size: number, bold = false) => {
    ctx.fillStyle = ink
    ctx.font = `${bold ? '700' : '500'} ${size}px ${mono}`
    const rwText = ctx.measureText(right).width
    const fittedLeft = wrapText(ctx, left, rw - rwText - 18, 1)[0] ?? left
    ctx.fillText(fittedLeft, rx, y)
    ctx.fillText(right, rx + rw - rwText, y)
  }

  if (!isLand) {
    const recW = 860
    const recH = isCarousel ? 1170 : 1720
    const recX = (w - recW) / 2
    const recY = isCarousel ? 58 : 78
    drawSerratedReceiptPaper(ctx, recX, recY, recW, recH, 24, 14)

    const px = recX + 58
    const pw = recW - 116

    draw3DLeagueAvatar(ctx, recX + recW / 2, recY + (isCarousel ? 84 : 104), isCarousel ? 40 : 48, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    let y = recY + (isCarousel ? 174 : 210)
    ctx.fillStyle = ink
    ctx.font = `700 ${isCarousel ? 36 : 42}px ${sans}`
    const title = 'λ MATHUA RECEIPT'
    ctx.fillText(title, recX + (recW - ctx.measureText(title).width) / 2, y)
    y += 34

    ctx.fillStyle = inkMuted
    ctx.font = `500 20px ${mono}`
    const sub = `${input.year} ANNUAL STATEMENT`
    ctx.fillText(sub, recX + (recW - ctx.measureText(sub).width) / 2, y)
    y += 30
    dashLine(px, y, pw)
    y += 36

    drawRow(px, pw, y, `LEARNER: ${input.displayName.toUpperCase()}`, input.windowEnd ? input.windowEnd.slice(0, 10) : `${input.year}-12-31`, 20, true)
    if (input.archetype) {
      y += 32
      drawRow(px, pw, y, `IDENTITY: ${input.archetype.title.toUpperCase()}`, rctx.frameTier.toUpperCase(), 19)
    }
    y += 28
    dashLine(px, y, pw)
    y += 34

    drawRow(px, pw, y, 'SUBJECT', 'MAST / ATT', 18, true)
    y += 36
    const doms = input.domains?.breakdown.slice(0, isCarousel ? 4 : 6) ?? []
    doms.forEach((d) => {
      drawRow(px, pw, y, domainLabel(d.domain).toUpperCase(), `${d.mastered_in_year}M / ${d.attempts}A`, 21)
      y += isCarousel ? 36 : 42
    })

    y += 6
    dashLine(px, y, pw)
    y += 38

    if (input.headline) {
      drawRow(px, pw, y, 'ACTIVE DAYS', `${input.headline.active_days} DAYS`, 21)
      y += isCarousel ? 34 : 40
      drawRow(px, pw, y, 'LONGEST STREAK', `${input.headline.longest_streak_days} DAYS`, 21)
      y += isCarousel ? 34 : 40
      drawRow(px, pw, y, 'ACCURACY', `${input.headline.accuracy_pct}%`, 21)
      y += isCarousel ? 34 : 40
      if (!isCarousel) {
        drawRow(px, pw, y, 'ACTIVE SOLVING', `${input.headline.active_answer_minutes} MIN`, 21)
        y += 40
      }
    }
    if (!isCarousel && input.studyRhythm) {
      drawRow(px, pw, y, 'STUDY RHYTHM', `${input.studyRhythm.chronotype.toUpperCase()} (${input.studyRhythm.peak_weekday.slice(0, 3).toUpperCase()})`, 20)
      y += 40
    }
    if (!isCarousel && input.fsrs && input.fsrs.reviews_completed > 0) {
      drawRow(px, pw, y, 'FSRS RETENTION', `${input.fsrs.retention_pct}% (${input.fsrs.reviews_completed} REV)`, 21)
      y += 40
    }
    if (!isCarousel && input.proofs && input.proofs.reasoning_solved > 0) {
      drawRow(px, pw, y, 'PROOFS SOLVED', `${input.proofs.reasoning_solved}`, 21)
      y += 40
    }
    if (input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0) {
      drawRow(px, pw, y, 'COHORT RANK', `#${input.competitive.annual_rank}`, 21)
      y += isCarousel ? 34 : 40
    }

    y += 8
    dashLine(px, y, pw)
    y += 46

    drawRow(px, pw, y, 'CONCEPTS MASTERED', String(input.headline?.concepts_mastered ?? 0), 25, true)
    y += 48
    drawRow(px, pw, y, 'TOTAL NET XP', (input.headline?.net_xp ?? 0).toLocaleString(), 34, true)
    y += 40
    dashLine(px, y, pw)

    if (!isCarousel) {
      const stampY = Math.min(y + 30, recY + recH - 290)
      ctx.save()
      ctx.strokeStyle = ink
      ctx.lineWidth = 2.2
      ctx.strokeRect(px, stampY, pw, 92)
      ctx.fillStyle = ink
      ctx.font = `700 20px ${mono}`
      const stampH = `VERIFIED ${input.year} LEARNING RECORD`
      ctx.fillText(stampH, recX + (recW - ctx.measureText(stampH).width) / 2, stampY + 38)
      ctx.fillStyle = inkMuted
      ctx.font = `500 17px ${mono}`
      const stampSub = `RETAIN FOR YOUR ARCHIVE`
      ctx.fillText(stampSub, recX + (recW - ctx.measureText(stampSub).width) / 2, stampY + 68)
      ctx.restore()
    }

    const bcY = recY + recH - (isCarousel ? 142 : 164)
    drawReceiptBarcode(
      ctx,
      px + 48,
      bcY,
      pw - 96,
      isCarousel ? 76 : 90,
      seed,
      `MTH-${input.year}-${String(input.headline?.net_xp ?? 0).padStart(6, '0')}-${String(input.headline?.active_days ?? 0).padStart(3, '0')}`,
      mono,
    )

    drawCleanFooter(ctx, 64, w - 64, h - 40, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Receipt
  const recW = 540
  const recH = 540
  const recX = 60
  const recY = 44
  drawSerratedReceiptPaper(ctx, recX, recY, recW, recH, 18, 10)
  const px = recX + 36
  const pw = recW - 72
  let y = recY + 56
  ctx.fillStyle = ink
  ctx.font = `700 28px ${sans}`
  ctx.fillText('λ MATHUA RECEIPT', px, y)
  ctx.fillStyle = inkMuted
  ctx.font = `500 14px ${mono}`
  ctx.fillText(`${input.year} STATEMENT — ${input.displayName.toUpperCase()}`, px, y + 24)
  y += 42
  dashLine(px, y, pw)
  y += 28
  for (const d of (input.domains?.breakdown ?? []).slice(0, 4)) {
    drawRow(px, pw, y, domainLabel(d.domain).toUpperCase(), `${d.mastered_in_year}M / ${d.attempts}A`, 15)
    y += 28
  }
  y += 6
  dashLine(px, y, pw)
  y += 30
  if (input.headline) {
    drawRow(px, pw, y, 'ACTIVE DAYS / STREAK', `${input.headline.active_days}D / ${input.headline.longest_streak_days}D`, 15)
    y += 26
    drawRow(px, pw, y, 'ACCURACY', `${input.headline.accuracy_pct}%`, 15)
    y += 26
    drawRow(px, pw, y, 'TOTAL NET XP', input.headline.net_xp.toLocaleString(), 22, true)
  }
  drawReceiptBarcode(ctx, px + 24, recY + recH - 114, pw - 48, 56, seed, `MTH-${input.year}-VERIFIED`, mono)

  const rx = recX + recW + 52
  const rw = w - rx - 48
  draw3DLeagueAvatar(ctx, rx + 54, 124, 40, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 48px ${serif}`
  wrapText(ctx, input.displayName, rw, 2).forEach((line, i) => ctx.fillText(line, rx, 244 + i * 52))
  if (input.archetype) {
    drawInkSlabHighlight(ctx, rx, 344, input.archetype.title, `700 22px ${sans}`, pal.accentPrimary, pal.accentOnPrimary, 10, 5)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `italic 400 22px ${serif}`
    wrapText(ctx, input.archetype.tagline, rw, 3).forEach((line, i) => ctx.fillText(line, rx, 396 + i * 28))
  }
  drawCleanFooter(ctx, rx, rx + rw, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 5. SPECIMEN PLATE (Collector Portrait Card — Picture-First, Zero Clutter!)
// ============================================================================

function drawDraftedRadar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  metrics: Record<string, number>,
  pal: StudioPalette,
  mono: string,
) {
  const shortLabels: Record<string, string> = {
    proof_builder: 'Proof',
    problem_solver: 'Solver',
    foundation_architect: 'Found.',
    explorer: 'Explore',
    consistent_learner: 'Streak',
    deep_thinker: 'Depth',
    mathematical_generalist: 'Breadth',
  }
  const axes = Object.entries(metrics).slice(0, 7)
  if (axes.length < 3) return
  const n = axes.length

  ctx.save()
  for (const frac of [0.33, 0.66, 1]) {
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const ang = -Math.PI / 2 + (i / n) * Math.PI * 2
      const px = cx + Math.cos(ang) * radius * frac
      const py = cy + Math.sin(ang) * radius * frac
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  ctx.font = `600 ${radius > 100 ? 15 : 12}px ${mono}`
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2
    const [k, score] = axes[i]
    const val = Math.max(0.15, Math.min(1, score / 100))
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius)
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 0.85
    ctx.stroke()

    pts.push([cx + Math.cos(ang) * radius * val, cy + Math.sin(ang) * radius * val])
    const lx = cx + Math.cos(ang) * (radius + 22)
    const ly = cy + Math.sin(ang) * (radius + 18)
    const lbl = shortLabels[k] ?? k.slice(0, 6)
    const tw = ctx.measureText(lbl).width
    ctx.fillStyle = pal.textSecondary
    ctx.fillText(lbl, Math.cos(ang) < -0.2 ? lx - tw : Math.cos(ang) > 0.2 ? lx : lx - tw / 2, ly + 5)
  }

  ctx.beginPath()
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
  ctx.closePath()
  ctx.fillStyle = hexToRgba(pal.accentPrimary, pal.isLight ? 0.18 : 0.28)
  ctx.fill()
  ctx.strokeStyle = pal.accentPrimary
  ctx.lineWidth = 2.6
  ctx.stroke()

  for (const [px, py] of pts) {
    ctx.fillStyle = pal.accentPrimary
    ctx.fillRect(px - 3.5, py - 3.5, 7, 7)
  }
  ctx.restore()
}

function drawSpecimenPlateCard(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
  seed: number,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  const arch = input.archetype!
  fillFlatSurface(ctx, w, h, pal)

  const m = isLand ? 24 : 38
  const cw = w - m * 2
  const ch = h - m * 2
  drawRegistrationMarks(ctx, m - 14, m - 14, cw + 28, ch + 28, pal.rule, 10)
  ctx.strokeStyle = pal.ruleStrong
  ctx.lineWidth = 2.5
  ctx.strokeRect(m + 0.5, m + 0.5, cw - 1, ch - 1)

  const px = m + (isLand ? 30 : 46)
  const pw = cw - (isLand ? 60 : 92)

  if (!isLand) {
    // Human headline + one signature ink slab (ZERO uppercase eyebrow!)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 700 ${isCarousel ? 68 : 74}px ${serif}`
    const titleLines = wrapText(ctx, `${arch.title}.`, pw, 2)
    titleLines.forEach((line, i) => ctx.fillText(line, px, m + 104 + i * 74))
    const afterTitleY = m + 104 + (titleLines.length - 1) * 74

    const slabW = drawInkSlabHighlight(
      ctx,
      px,
      afterTitleY + 52,
      input.displayName,
      `700 26px ${sans}`,
      pal.accentPrimary,
      pal.accentOnPrimary,
      14,
      6,
    )
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 22px ${mono}`
    ctx.fillText(`Plate ${String(seed % 999).padStart(3, '0')}, ${input.year}`, px + slabW + 18, afterTitleY + 52)

    // VISUAL ANCHOR: Centerpiece 3D-framed portrait inside drafted compass reticle
    const winY = afterTitleY + 84
    const winH = isCarousel ? 460 : 540
    ctx.fillStyle = pal.surface
    ctx.fillRect(px, winY, pw, winH)

    const winCx = px + pw / 2
    const winCy = winY + (isCarousel ? 204 : 232)
    const ringOuter = isCarousel ? 176 : 202
    const ringInner = isCarousel ? 160 : 184

    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1.25
    ctx.beginPath()
    ctx.arc(winCx, winCy, ringOuter, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(winCx, winCy, ringInner, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 36; i++) {
      const a = (i * 10 * Math.PI) / 180
      const major = i % 3 === 0
      const rIn = major ? ringInner : (ringInner + ringOuter) / 2
      ctx.beginPath()
      ctx.moveTo(winCx + Math.cos(a) * rIn, winCy + Math.sin(a) * rIn)
      ctx.lineTo(winCx + Math.cos(a) * ringOuter, winCy + Math.sin(a) * ringOuter)
      ctx.strokeStyle = major ? pal.ruleStrong : pal.rule
      ctx.lineWidth = major ? 1.5 : 0.85
      ctx.stroke()
    }
    ctx.restore()

    draw3DLeagueAvatar(ctx, winCx, winCy, isCarousel ? 98 : 114, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: `${rctx.frameTier}`,
    })

    ctx.fillStyle = pal.textSecondary
    ctx.font = `italic 400 24px ${serif}`
    const portraitQuote = input.customCaption?.trim() || arch.tagline
    const tagLines = wrapText(ctx, `“${portraitQuote}”`, pw - 68, 2)
    tagLines.forEach((line, i) => {
      const tw = ctx.measureText(line).width
      ctx.fillText(line, px + (pw - tw) / 2, winY + winH - 54 + i * 32)
    })

    // Data Section (clean surface blocks — no heavy nested borders!)
    const statsY = winY + winH + 26
    const statsH = isCarousel ? 340 : 420
    const leftW = Math.floor(pw * 0.48)
    const rightX = px + leftW + 20
    const rightW = pw - leftW - 20

    ctx.fillStyle = pal.surface
    ctx.fillRect(px, statsY, leftW, statsH)
    if (arch.supporting_metrics) {
      drawDraftedRadar(ctx, px + leftW / 2, statsY + statsH / 2 + 4, isCarousel ? 104 : 122, arch.supporting_metrics, pal, mono)
    }

    ctx.fillStyle = pal.surface
    ctx.fillRect(rightX, statsY, rightW, statsH)
    const powers = [
      { lbl: 'Net XP', val: (input.headline?.net_xp ?? 0).toLocaleString(), pct: Math.min(1, (input.headline?.net_xp ?? 0) / 10000) },
      { lbl: 'Accuracy', val: `${input.headline?.accuracy_pct ?? 0}%`, pct: (input.headline?.accuracy_pct ?? 0) / 100 },
      { lbl: 'Active days', val: `${input.headline?.active_days ?? 0}d`, pct: Math.min(1, (input.headline?.active_days ?? 0) / 180) },
      { lbl: 'Memory recall', val: `${input.fsrs?.retention_pct ?? 0}%`, pct: (input.fsrs?.retention_pct ?? 0) / 100 },
      { lbl: 'Mastered', val: String(input.headline?.concepts_mastered ?? 0), pct: Math.min(1, (input.headline?.concepts_mastered ?? 0) / 25) },
    ]
    const shownPowers = isCarousel ? powers.slice(0, 4) : powers
    const stepP = isCarousel ? 76 : 74
    let py = statsY + 46
    shownPowers.forEach((p, idx) => {
      ctx.fillStyle = pal.textSecondary
      ctx.font = `500 18px ${sans}`
      ctx.fillText(p.lbl, rightX + 22, py)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 22px ${mono}`
      ctx.fillText(p.val, rightX + rightW - 22 - ctx.measureText(p.val).width, py)
      drawSegmentedMeter(
        ctx,
        rightX + 22,
        py + 12,
        rightW - 44,
        12,
        Math.max(0.06, p.pct),
        idx === 0 ? pal.accentPrimary : pal.textPrimary,
        pal.surfaceAlt,
        18,
      )
      py += stepP
    })

    // Story-only lower human evidence & comeback / study-rhythm summary
    if (!isCarousel) {
      const traitY = statsY + statsH + 28
      const maxTraitH = Math.max(200, m + ch - 84 - traitY)

      ctx.font = `400 26px ${serif}`
      const evLines = wrapText(ctx, arch.evidence, pw - 56, 2)
      const secText =
        arch.secondary_strengths && arch.secondary_strengths.length > 0
          ? `Also strong as ${arch.secondary_strengths.slice(0, 2).join(' and ')}.`
          : ''
      const personalDetail =
        input.mastery?.comeback
          ? `Hardest comeback: ${input.mastery.comeback.label} (${input.mastery.comeback.misses_before} misses before mastery).`
          : input.studyRhythm
            ? `${input.studyRhythm.chronotype}: ${input.studyRhythm.chronotype_detail}`
            : ''
      ctx.font = `500 20px ${mono}`
      const pdLines = personalDetail ? wrapText(ctx, personalDetail, pw - 56, 2) : []

      const neededH =
        44 +
        evLines.length * 38 +
        (secText ? 54 : 0) +
        (pdLines.length > 0 ? 36 + pdLines.length * 30 : 0) +
        36
      const traitH = Math.min(maxTraitH, Math.max(220, neededH))
      ctx.fillStyle = pal.surface
      ctx.fillRect(px, traitY, pw, traitH)

      let ty = traitY + 56
      ctx.fillStyle = pal.textPrimary
      ctx.font = `400 26px ${serif}`
      evLines.forEach((line, i) => {
        ctx.fillText(line, px + 28, ty + i * 38)
      })
      ty += evLines.length * 38 + 20

      if (secText) {
        ctx.fillStyle = pal.textSecondary
        ctx.font = `500 22px ${sans}`
        ctx.fillText(secText, px + 28, ty)
        ty += 48
      }

      if (pdLines.length > 0) {
        ctx.fillStyle = pal.rule
        ctx.fillRect(px + 28, ty - 18, pw - 56, 1)
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 20px ${mono}`
        pdLines.forEach((line, i) => {
          ctx.fillText(line, px + 28, ty + 16 + i * 30)
        })
      }
    }

    drawCleanFooter(ctx, px, px + pw, m + ch - 28, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Specimen Plate
  const winW = 356
  ctx.fillStyle = pal.surface
  ctx.fillRect(px, m + 28, winW, ch - 56)
  ctx.save()
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(px + winW / 2, m + ch / 2 - 14, 134, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  draw3DLeagueAvatar(ctx, px + winW / 2, m + ch / 2 - 14, 88, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
    badgeText: rctx.frameTier,
  })

  const rx = px + winW + 34
  const rw = m + cw - 30 - rx
  ctx.fillStyle = pal.textPrimary
  ctx.font = `italic 700 48px ${serif}`
  ctx.fillText(wrapText(ctx, `${arch.title}.`, rw, 1)[0] ?? arch.title, rx, m + 88)
  drawInkSlabHighlight(ctx, rx, m + 132, input.displayName, `700 18px ${sans}`, pal.accentPrimary, pal.accentOnPrimary, 10, 4)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `italic 400 20px ${serif}`
  wrapText(ctx, arch.tagline, rw, 2).forEach((line, i) => ctx.fillText(line, rx, m + 186 + i * 28))

  if (arch.supporting_metrics) {
    drawDraftedRadar(ctx, rx + rw - 134, m + ch - 178, 90, arch.supporting_metrics, pal, mono)
  }
  const miniStats = [
    `${(input.headline?.net_xp ?? 0).toLocaleString()} XP`,
    `${input.headline?.concepts_mastered ?? 0} concepts mastered`,
    `${input.headline?.accuracy_pct ?? 0}% accuracy`,
    `${input.headline?.longest_streak_days ?? 0}-day best streak`,
  ]
  ctx.font = `600 17px ${sans}`
  miniStats.forEach((s, i) => {
    ctx.fillStyle = i === 0 ? pal.accentPrimary : pal.textPrimary
    ctx.fillText(s, rx, m + 284 + i * 36)
  })
  drawCleanFooter(ctx, rx, rx + rw, m + ch - 26, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 6. SWISS EDITORIAL PRINT (Risograph Overprint — Zero Fake Eyebrows/Numbers)
// ============================================================================

function drawSwissRisographPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  fillFlatSurface(ctx, w, h, pal)
  drawRegistrationMarks(ctx, 28, 28, w - 56, h - 56, pal.ruleStrong, 12)

  const padX = isLand ? 50 : 64
  const contentW = w - padX * 2
  const inkA = pal.textPrimary
  const inkB = pal.accentPrimary
  const inkC = pal.accentTertiary
  const inkD = pal.accentSecondary

  const yrStr = String(input.year)
  const yrFont = isLand ? 204 : isCarousel ? 270 : 330
  ctx.save()
  ctx.font = `700 ${yrFont}px ${sans}`
  ctx.fillStyle = hexToRgba(inkB, pal.isLight ? 0.32 : 0.40)
  ctx.fillText(yrStr, padX - 8 + 8, isLand ? 182 + 4 : isCarousel ? 236 + 5 : 286 + 6)
  ctx.fillStyle = inkA
  ctx.fillText(yrStr, padX - 8, isLand ? 182 : isCarousel ? 236 : 286)
  ctx.restore()

  const ruleY = isLand ? 208 : isCarousel ? 264 : 320
  ctx.fillStyle = pal.ruleStrong
  ctx.fillRect(padX, ruleY, contentW, 5)

  ctx.fillStyle = pal.textPrimary
  ctx.font = `600 ${isLand ? 18 : 24}px ${sans}`
  ctx.fillText(input.displayName, padX, ruleY + (isLand ? 32 : 42))
  const rightMeta = input.archetype?.title ?? input.level
  ctx.fillStyle = pal.textMuted
  ctx.fillText(rightMeta, padX + contentW - ctx.measureText(rightMeta).width, ruleY + (isLand ? 32 : 42))

  const doms = (input.domains?.breakdown ?? []).slice(0, 4)
  const circleColors = [inkB, inkA, inkC, inkD]

  if (!isLand) {
    const artTop = ruleY + 72
    const artH = isCarousel ? 460 : 630
    const cx0 = w * 0.54
    const cy0 = artTop + artH * 0.5
    const maxW = Math.max(1, ...doms.map((d) => d.attempts + d.mastered_in_year * 5))
    const offsets: [number, number][] = isCarousel
      ? [[-95, -24], [95, -10], [-45, 92], [105, 86]]
      : [[-115, -36], [115, -16], [-50, 128], [130, 120]]

    doms.forEach((d, idx) => {
      const ratio = Math.max(0.38, Math.sqrt((d.attempts + d.mastered_in_year * 5) / maxW))
      const r = Math.round(ratio * (isCarousel ? 164 : 210))
      const [ox, oy] = offsets[idx] ?? [0, 0]
      const col = circleColors[idx % circleColors.length]
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx0 + ox, cy0 + oy, r, 0, Math.PI * 2)
      ctx.fillStyle = hexToRgba(col, pal.isLight ? 0.18 : 0.24)
      ctx.fill()
      drawHalftoneCircle(ctx, cx0 + ox, cy0 + oy, r * 0.92, hexToRgba(col, pal.isLight ? 0.52 : 0.5), 11)
      ctx.strokeStyle = col
      ctx.lineWidth = 2.2
      ctx.stroke()
      ctx.restore()
    })

    let ly = artTop + 28
    doms.forEach((d, idx) => {
      ctx.fillStyle = circleColors[idx % circleColors.length]
      ctx.fillRect(padX, ly - 15, 12, 12)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 21px ${sans}`
      ctx.fillText(`${domainLabel(d.domain)} (${d.mastered_in_year})`, padX + 22, ly)
      ly += 34
    })

    const gridY = artTop + artH + 22
    ctx.fillStyle = pal.ruleStrong
    ctx.fillRect(padX, gridY, contentW, 4)

    const figs = [
      { lbl: 'Net XP earned', val: (input.headline?.net_xp ?? 0).toLocaleString(), hi: true },
      { lbl: 'Concepts mastered', val: String(input.headline?.concepts_mastered ?? 0), hi: false },
      { lbl: 'Active days', val: `${input.headline?.active_days ?? 0}d`, hi: false },
      { lbl: 'Peak streak', val: `${input.headline?.longest_streak_days ?? 0}d`, hi: false },
    ]
    const colW = contentW / 2
    const rowStep = isCarousel ? 148 : 206
    figs.forEach((f, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const fx = padX + col * colW
      const fy = gridY + 42 + row * rowStep
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 22px ${sans}`
      ctx.fillText(f.lbl, fx, fy)
      if (f.hi) {
        drawInkSlabHighlight(ctx, fx, fy + (isCarousel ? 72 : 94), f.val, `700 ${isCarousel ? 62 : 78}px ${sans}`, pal.accentPrimary, pal.accentOnPrimary, 14, 6)
      } else {
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 ${isCarousel ? 64 : 84}px ${sans}`
        ctx.fillText(f.val, fx, fy + (isCarousel ? 72 : 94))
      }
    })

    const archY = gridY + rowStep * 2 + (isCarousel ? 14 : 44)
    draw3DLeagueAvatar(ctx, padX + contentW - 64, archY + (isCarousel ? 66 : 92), isCarousel ? 42 : 48, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 700 ${isCarousel ? 42 : 52}px ${serif}`
    ctx.fillText(input.archetype?.title ?? input.displayName, padX, archY + (isCarousel ? 64 : 84))
    if (input.archetype) {
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 22px ${sans}`
      wrapText(ctx, input.archetype.tagline, contentW - 170, 2).forEach((line, i) => {
        ctx.fillText(line, padX, archY + (isCarousel ? 102 : 128) + i * 30)
      })
    }

    drawCleanFooter(ctx, padX, w - padX, h - 42, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Swiss Editorial Print
  const leftW = Math.floor(contentW * 0.5)
  const rightX = padX + leftW + 30
  const rightW = contentW - leftW - 30
  const maxW = Math.max(1, ...doms.map((d) => d.attempts + d.mastered_in_year * 5))
  const cOffsets: [number, number][] = [[-70, -25], [65, -10], [-20, 68], [76, 62]]
  const cx0 = rightX + rightW / 2
  const cy0 = 420
  doms.forEach((d, idx) => {
    const ratio = Math.max(0.4, Math.sqrt((d.attempts + d.mastered_in_year * 5) / maxW))
    const r = Math.round(ratio * 106)
    const [ox, oy] = cOffsets[idx] ?? [0, 0]
    const col = circleColors[idx % circleColors.length]
    ctx.beginPath()
    ctx.arc(cx0 + ox, cy0 + oy, r, 0, Math.PI * 2)
    ctx.fillStyle = hexToRgba(col, 0.22)
    ctx.fill()
    drawHalftoneCircle(ctx, cx0 + ox, cy0 + oy, r * 0.9, hexToRgba(col, 0.5), 9)
  })
  draw3DLeagueAvatar(ctx, w - padX - 52, 106, 38, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  const figsL = [
    { lbl: 'Net XP', val: (input.headline?.net_xp ?? 0).toLocaleString(), hi: true },
    { lbl: 'Mastered', val: String(input.headline?.concepts_mastered ?? 0), hi: false },
    { lbl: 'Active days', val: `${input.headline?.active_days ?? 0}d`, hi: false },
    { lbl: 'Peak streak', val: `${input.headline?.longest_streak_days ?? 0}d`, hi: false },
  ]
  const cw2 = leftW / 2
  figsL.forEach((f, idx) => {
    const fx = padX + (idx % 2) * cw2
    const fy = 294 + Math.floor(idx / 2) * 134
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 16px ${sans}`
    ctx.fillText(f.lbl, fx, fy)
    if (f.hi) {
      drawInkSlabHighlight(ctx, fx, fy + 62, f.val, `700 50px ${sans}`, pal.accentPrimary, pal.accentOnPrimary, 10, 4)
    } else {
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 56px ${sans}`
      ctx.fillText(f.val, fx, fy + 62)
    }
  })
  drawCleanFooter(ctx, padX, w - padX, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 7. HALL OF MILESTONES (Engraved Certificate — Zero Eyebrows/Fake Numbers!)
// ============================================================================

function drawCornerBrackets(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, len = 24) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  const pts: [number, number, number, number][] = [
    [x, y, 1, 1],
    [x + w, y, -1, 1],
    [x, y + h, 1, -1],
    [x + w, y + h, -1, -1],
  ]
  for (const [cx, cy, dx, dy] of pts) {
    ctx.beginPath()
    ctx.moveTo(cx, cy + dy * len)
    ctx.lineTo(cx, cy)
    ctx.lineTo(cx + dx * len, cy)
    ctx.stroke()
  }
  ctx.restore()
}

function drawMilestoneCertificatePoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  fillFlatSurface(ctx, w, h, pal)
  const items = collectAchievementsList(input.achievements)
  const hero = items[0]
  const padX = isLand ? 54 : 74
  const contentW = w - padX * 2

  const inset = isLand ? 20 : 30
  ctx.strokeStyle = pal.ruleStrong
  ctx.lineWidth = 2
  ctx.strokeRect(inset + 0.5, inset + 0.5, w - inset * 2 - 1, h - inset * 2 - 1)
  drawCornerBrackets(ctx, inset + 14, inset + 14, w - (inset + 14) * 2, h - (inset + 14) * 2, pal.accentPrimary, isLand ? 18 : 26)

  if (!isLand) {
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 44px ${serif}`
    const nameStr = `${input.displayName}, ${input.year}`
    ctx.fillText(nameStr, (w - ctx.measureText(nameStr).width) / 2, isCarousel ? 104 : 124)

    const avY = isCarousel ? 250 : 304
    draw3DLeagueAvatar(ctx, w / 2, avY, isCarousel ? 78 : 96, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: rctx.frameTier,
    })

    let y = isCarousel ? 482 : 548
    if (hero) {
      // Human breakthrough headline with ink-slab highlight (ZERO "CITATION 01" eyebrow!)
      const valLines = wrapText(ctx, hero.value, contentW - 40, 2)
      ctx.font = `italic 700 ${isCarousel ? 54 : 62}px ${serif}`
      valLines.forEach((line, i) => {
        const lw = ctx.measureText(line).width
        if (i === 0) {
          drawInkSlabHighlight(
            ctx,
            (w - lw) / 2 - 14,
            y + i * 68,
            line,
            `italic 700 ${isCarousel ? 54 : 62}px ${serif}`,
            pal.accentPrimary,
            pal.accentOnPrimary,
            14,
            8,
          )
        } else {
          ctx.fillStyle = pal.textPrimary
          ctx.fillText(line, (w - lw) / 2, y + i * 68)
        }
      })
      y += valLines.length * 68 + 18

      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 24px ${sans}`
      const subStr = `${hero.title}. ${hero.detail}`
      wrapText(ctx, subStr, contentW - 40, 2).forEach((line, i) => {
        ctx.fillText(line, (w - ctx.measureText(line).width) / 2, y + i * 32)
      })
      y += 96
    }

    const rest = items.slice(1, isCarousel ? 5 : 7)
    rest.forEach((item) => {
      if (y > h - inset - 110) return
      const valDisplay =
        item.domain && item.value.toLowerCase() === item.domain.toLowerCase()
          ? prettyDomainName(item.domain)
          : item.value
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 32px ${serif}`
      ctx.fillText(wrapText(ctx, valDisplay, contentW - 150, 1)[0] ?? valDisplay, padX, y)
      if (item.date) {
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 18px ${mono}`
        ctx.fillText(item.date, padX + contentW - ctx.measureText(item.date).width, y - 2)
      }
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 21px ${sans}`
      const detailLine = `${item.title} — ${item.detail}`
      ctx.fillText(wrapText(ctx, detailLine, contentW, 1)[0] ?? detailLine, padX, y + 34)
      y += isCarousel ? 96 : 118
    })

    drawCleanFooter(ctx, padX, padX + contentW, h - inset - 40, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Hall of Milestones Certificate
  draw3DLeagueAvatar(ctx, 168, h / 2 - 14, 78, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
    badgeText: rctx.frameTier,
  })
  const rx = 314
  const rw = w - rx - 54
  ctx.fillStyle = pal.textMuted
  ctx.font = `600 15px ${sans}`
  ctx.fillText(`${input.displayName} — ${input.year} milestones`, rx, 82)
  if (hero) {
    drawInkSlabHighlight(
      ctx,
      rx,
      146,
      wrapText(ctx, hero.value, rw - 24, 1)[0] ?? hero.value,
      `italic 700 42px ${serif}`,
      pal.accentPrimary,
      pal.accentOnPrimary,
      12,
      6,
    )
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 18px ${sans}`
    ctx.fillText(wrapText(ctx, `${hero.title}. ${hero.detail}`, rw, 1)[0] ?? hero.detail, rx, 198)
  }

  const restL = items.slice(1, 5)
  const colW = rw / 2
  restL.forEach((item, idx) => {
    const cx = rx + (idx % 2) * colW
    const cy = 266 + Math.floor(idx / 2) * 130
    const valDisplay =
      item.domain && item.value.toLowerCase() === item.domain.toLowerCase()
        ? prettyDomainName(item.domain)
        : item.value
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 28px ${serif}`
    ctx.fillText(wrapText(ctx, valDisplay, colW - 22, 1)[0] ?? valDisplay, cx, cy)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 15px ${sans}`
    ctx.fillText(wrapText(ctx, item.title, colW - 22, 1)[0] ?? '', cx, cy + 28)
    if (item.date) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 13px ${mono}`
      ctx.fillText(item.date, cx, cy + 52)
    }
  })
  drawCleanFooter(ctx, rx, rx + rw, h - inset - 22, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 8. EVOLUTION ARC (Technical Elevation Study — Clean, Unboxed, Readable)
// ============================================================================

function drawEvolutionElevationPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  const tr = input.transformation!
  const metrics = (tr.metrics ?? []).slice(0, 4)
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 48)

  const padX = isLand ? 52 : 66
  const contentW = w - padX * 2

  draw3DLeagueAvatar(ctx, w - padX - (isLand ? 44 : 62), isLand ? 84 : 118, isLand ? 28 : 44, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  // Direct human headline — no eyebrow!
  const headlineStr =
    tr.mastered_end > tr.mastered_start
      ? `From ${tr.mastered_start} to ${tr.mastered_end} concepts mastered.`
      : `${input.displayName}'s ${input.year} trajectory.`
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isLand ? 38 : isCarousel ? 48 : 54}px ${serif}`
  const hLines = wrapText(ctx, headlineStr, contentW - (isLand ? 120 : 154), 2)
  hLines.forEach((line, i) => ctx.fillText(line, padX, (isLand ? 82 : 112) + i * (isLand ? 42 : 58)))
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 ${isLand ? 16 : 22}px ${sans}`
  ctx.fillText(
    `${input.displayName}, ${(tr.baseline_label ?? 'start').toLowerCase()} to ${(tr.end_label ?? 'end').toLowerCase()}`,
    padX,
    (isLand ? 82 : 112) + hLines.length * (isLand ? 42 : 58) - 10,
  )

  const drawElevationBlocks = (sx: number, sy: number, sw: number, sh: number) => {
    const count = Math.max(1, metrics.length)
    const slotW = sw / count
    const baseY = sy + sh - (isLand ? 44 : 60)
    const maxBarH = sh - (isLand ? 98 : 142)
    const rx = Math.min(36, slotW * 0.18)
    const ry = rx * 0.42

    ctx.save()
    ctx.strokeStyle = pal.ruleStrong
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(sx, baseY + ry + 6)
    ctx.lineTo(sx + sw, baseY + ry + 6)
    ctx.stroke()
    ctx.restore()

    metrics.forEach((m, i) => {
      const center = sx + slotW * i + slotW / 2
      const peak = Math.max(1, m.start_val, m.end_val, m.unit === 'pct' ? 100 : 1)
      const hStart = Math.max(14, (m.start_val / peak) * maxBarH)
      const hEnd = Math.max(18, (m.end_val / peak) * maxBarH)

      const startHex = pal.isLight ? '#9aa3b2' : '#3a424e'
      drawIsoMaquetteTower(ctx, center - rx * 1.15, baseY, rx, ry, hStart, shadeHex(startHex, 1.15), startHex, shadeHex(startHex, 0.72), pal.ruleStrong)

      const endHex = m.delta >= 0 ? pal.accentPrimary : pal.accentSecondary
      drawIsoMaquetteTower(ctx, center + rx * 1.15, baseY, rx, ry, hEnd, shadeHex(endHex, 1.18), endHex, shadeHex(endHex, 0.7), pal.ruleStrong)

      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const dStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      ctx.font = `700 ${isLand ? 18 : 26}px ${mono}`
      ctx.fillStyle = pal.textPrimary
      ctx.fillText(dStr, center + rx * 1.15 - ctx.measureText(dStr).width / 2, baseY - hEnd - ry - 14)

      ctx.fillStyle = pal.textSecondary
      ctx.font = `600 ${isLand ? 12 : 18}px ${sans}`
      const shortLbl = m.label.split(' ').slice(0, 2).join(' ')
      ctx.fillText(shortLbl, center - ctx.measureText(shortLbl).width / 2, baseY + ry + (isLand ? 24 : 34))
    })
  }

  if (!isLand) {
    const blocksTop = isCarousel ? 228 : 254
    const blocksH = isCarousel ? 460 : 560
    drawElevationBlocks(padX, blocksTop, contentW, blocksH)
    let y = blocksTop + blocksH + (isCarousel ? 34 : 52)
    metrics.forEach((m, idx) => {
      if (y + 110 > h - 100) return
      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 22px ${sans}`
      ctx.fillText(m.label, padX, y + 24)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 ${isCarousel ? 50 : 60}px ${sans}`
      ctx.fillText(`${fmt(m.start_val)} → ${fmt(m.end_val)}`, padX, y + (isCarousel ? 84 : 96))

      if (idx === 0) {
        const dFont = `700 ${isCarousel ? 30 : 34}px ${mono}`
        ctx.font = dFont
        const dtw = Math.round(ctx.measureText(deltaStr).width + 28)
        drawInkSlabHighlight(ctx, padX + contentW - dtw, y + (isCarousel ? 80 : 92), deltaStr, dFont, pal.accentPrimary, pal.accentOnPrimary, 14, 6)
      } else {
        ctx.fillStyle = m.delta >= 0 ? pal.accentTertiary : pal.accentSecondary
        ctx.font = `700 ${isCarousel ? 30 : 36}px ${mono}`
        ctx.fillText(deltaStr, padX + contentW - ctx.measureText(deltaStr).width, y + (isCarousel ? 80 : 92))
      }
      y += isCarousel ? 132 : 176
    })

    if (!isCarousel && y + 120 <= h - 90) {
      const note =
        tr.proofs_solved_year > 0
          ? `Expanded across ${tr.domains_end} domains, backed by ${tr.proofs_solved_year} solved Reasoning Lab proofs.`
          : `Expanded across ${tr.domains_end} domains through verified mastery checks.`
      ctx.fillStyle = pal.surface
      ctx.fillRect(padX, y + 10, contentW, Math.min(148, h - 104 - y))
      ctx.fillStyle = pal.textPrimary
      ctx.font = `italic 400 26px ${serif}`
      wrapText(ctx, note, contentW - 56, 2).forEach((line, i) => ctx.fillText(line, padX + 28, y + 66 + i * 36))
    }

    drawCleanFooter(ctx, padX, w - padX, h - 42, input.year, false, pal, mono, input.username)
    return
  }

  const leftW = Math.floor(contentW * 0.5)
  drawElevationBlocks(padX, 152, leftW, h - 200)
  const rx = padX + leftW + 34
  const rw = contentW - leftW - 34
  let ry = 186
  metrics.forEach((m, idx) => {
    const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
    const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 15px ${sans}`
    ctx.fillText(m.label, rx, ry)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 34px ${sans}`
    ctx.fillText(`${fmt(m.start_val)} → ${fmt(m.end_val)}`, rx, ry + 40)
    if (idx === 0) {
      ctx.font = `700 22px ${mono}`
      const dtw = Math.round(ctx.measureText(deltaStr).width + 20)
      drawInkSlabHighlight(ctx, rx + rw - dtw, ry + 38, deltaStr, `700 22px ${mono}`, pal.accentPrimary, pal.accentOnPrimary, 10, 4)
    } else {
      ctx.fillStyle = m.delta >= 0 ? pal.accentTertiary : pal.accentSecondary
      ctx.font = `700 24px ${mono}`
      ctx.fillText(deltaStr, rx + rw - ctx.measureText(deltaStr).width, ry + 38)
    }
    ry += 104
  })
  drawCleanFooter(ctx, padX, w - padX, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 9. CHAMPIONSHIP BANNER (Broadsheet Honor Roll — Zero Fake Numbers/Eyebrows)
// ============================================================================

function drawChampionshipBroadsheetPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  const c = input.competitive!
  const tier = resolveAvatarFrameTier(c.peak_league_tier || input.leagueTier, input.level)
  const tierCap = tier.charAt(0).toUpperCase() + tier.slice(1)

  fillFlatSurface(ctx, w, h, pal)

  ctx.save()
  ctx.fillStyle = pal.watermark
  ctx.font = `700 ${isLand ? 290 : isCarousel ? 360 : 440}px ${sans}`
  const wm = c.annual_rank > 0 ? `#${c.annual_rank}` : tier.slice(0, 3).toUpperCase()
  ctx.fillText(wm, w - ctx.measureText(wm).width - 28, isLand ? 344 : isCarousel ? 460 : 540)
  ctx.restore()

  const padX = isLand ? 52 : 66
  const contentW = w - padX * 2

  const headline = c.annual_rank > 0 ? `Finished #${c.annual_rank} in ${input.year}.` : `${tierCap} League competitor.`
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isLand ? 44 : isCarousel ? 58 : 66}px ${serif}`
  ctx.fillText(headline, padX, isLand ? 96 : 124)

  drawInkSlabHighlight(
    ctx,
    padX,
    isLand ? 142 : 182,
    `${input.displayName} — ${tierCap} League`,
    `700 ${isLand ? 18 : 24}px ${sans}`,
    pal.accentPrimary,
    pal.accentOnPrimary,
    12,
    5,
  )

  if (!isLand) {
    draw3DLeagueAvatar(ctx, padX + 132, isCarousel ? 334 : 360, isCarousel ? 88 : 98, {
      displayName: input.displayName,
      tier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: `${tier} league`,
    })

    const tx = padX + 292
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isCarousel ? 84 : 96}px ${sans}`
    ctx.fillText(c.annual_rank > 0 ? `#${c.annual_rank}` : tierCap, tx, isCarousel ? 356 : 384)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 24px ${sans}`
    ctx.fillText(
      c.annual_rank > 0
        ? c.top_percentile > 0 && c.top_percentile <= 50
          ? `Top ${c.top_percentile}% of learners`
          : `Ranked #${c.annual_rank} overall`
        : `${c.league_weeks_competed} weeks competed`,
      tx,
      isCarousel ? 400 : 430,
    )

    // Stepped tier ruler
    let y = isCarousel ? 492 : 532
    const tiers: AvatarFrameTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond']
    const reachedIdx = tiers.indexOf(tier)
    const trackY = y + 24
    const stepW = (contentW - 44) / 4
    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(padX + 22, trackY)
    ctx.lineTo(padX + contentW - 22, trackY)
    ctx.stroke()
    if (reachedIdx > 0) {
      ctx.strokeStyle = pal.accentPrimary
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(padX + 22, trackY)
      ctx.lineTo(padX + 22 + reachedIdx * stepW, trackY)
      ctx.stroke()
    }
    tiers.forEach((t, idx) => {
      const nx = padX + 22 + idx * stepW
      const reached = idx <= reachedIdx
      const tMetal = LEAGUE_METALS[t]
      const sz = idx === reachedIdx ? 18 : 12
      ctx.fillStyle = reached ? (pal.isLight ? tMetal.mid : tMetal.hi) : pal.surfaceAlt
      ctx.fillRect(nx - sz / 2, trackY - sz / 2, sz, sz)
      ctx.strokeStyle = pal.ruleStrong
      ctx.lineWidth = 1.5
      ctx.strokeRect(nx - sz / 2, trackY - sz / 2, sz, sz)
      ctx.fillStyle = reached ? pal.textPrimary : pal.textMuted
      ctx.font = `${idx === reachedIdx ? '700' : '500'} 16px ${mono}`
      const tl = t.charAt(0).toUpperCase() + t.slice(1)
      const txPos = Math.min(padX + contentW - ctx.measureText(tl).width, Math.max(padX, nx - ctx.measureText(tl).width / 2))
      ctx.fillText(tl, txPos, trackY + 34)
    })
    ctx.restore()
    y += 102

    const metrics = [
      { l: 'League weeks', v: `${c.league_weeks_competed}w`, s: `${c.league_podiums} podiums` },
      { l: 'Best week', v: `${c.best_week_xp.toLocaleString()} XP`, s: c.best_week_key || 'peak week' },
      { l: 'Days at #1', v: `${c.days_at_rank_1}d`, s: `${c.consecutive_days_at_rank_1 ?? 0}d streak` },
      { l: 'Top-10 days', v: `${c.days_in_top_10}d`, s: `${c.tracked_snapshot_days}d tracked` },
    ]
    const cw2 = contentW / 2
    const rowH = isCarousel ? 132 : 148
    metrics.forEach((m, i) => {
      const mx = padX + (i % 2) * cw2
      const my = y + Math.floor(i / 2) * rowH
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 20px ${sans}`
      ctx.fillText(m.l, mx, my + 20)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 ${isCarousel ? 50 : 58}px ${sans}`
      ctx.fillText(m.v, mx, my + 78)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `500 18px ${mono}`
      ctx.fillText(m.s, mx, my + 108)
    })
    y += rowH * 2 + 24

    if (c.titles && c.titles.length > 0 && y + 120 < h - 84) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 20px ${sans}`
      ctx.fillText('Earned titles', padX, y)
      y += 22
      c.titles.slice(0, isCarousel ? 3 : 4).forEach((t) => {
        if (y + 68 > h - 84) return
        ctx.fillStyle = pal.surface
        ctx.fillRect(padX, y, contentW, 68)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 26px ${serif}`
        ctx.fillText(t.label, padX + 24, y + 43)
        ctx.fillStyle = pal.textMuted
        ctx.font = `600 18px ${mono}`
        const pk = `${t.period_key}${t.shared_tie ? ' (shared #1)' : ''}`
        ctx.fillText(pk, padX + contentW - 24 - ctx.measureText(pk).width, y + 42)
        y += 80
      })
      y += 22
    }

    if (!isCarousel && c.leadership_timeline && c.leadership_timeline.length > 0 && y + 140 < h - 84) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 20px ${sans}`
      ctx.fillText('Leadership timeline', padX, y)
      y += 34
      const lineX = padX + 8
      const events = c.leadership_timeline.slice(0, 5)
      ctx.strokeStyle = pal.ruleStrong
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(lineX, y + 8)
      ctx.lineTo(lineX, y + (events.length - 1) * 58 + 8)
      ctx.stroke()

      events.forEach((ev, idx) => {
        const ey = y + idx * 58
        if (ey > h - 94) return
        ctx.fillStyle = pal.accentPrimary
        ctx.fillRect(lineX - 5, ey + 3, 10, 10)
        ctx.fillStyle = pal.textMuted
        ctx.font = `600 16px ${mono}`
        ctx.fillText(ev.date, padX + 28, ey + 14)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `500 20px ${sans}`
        ctx.fillText(wrapText(ctx, `${ev.title} — ${ev.detail}`, contentW - 180, 1)[0] ?? ev.title, padX + 168, ey + 14)
      })
    }

    drawCleanFooter(ctx, padX, w - padX, h - 42, input.year, false, pal, mono, input.username)
    return
  }

  // LANDSCAPE Championship Broadsheet
  draw3DLeagueAvatar(ctx, 162, 326, 78, {
    displayName: input.displayName,
    tier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
    badgeText: `${tier} league`,
  })

  const rightStartX = 316
  const rightAreaW = w - padX - rightStartX
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 78px ${sans}`
  ctx.fillText(c.annual_rank > 0 ? `#${c.annual_rank}` : tierCap, rightStartX, 286)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 18px ${sans}`
  ctx.fillText(
    `${c.days_at_rank_1} days at #1, ${c.days_in_top_10} days in top 10, ${c.league_weeks_competed} league weeks`,
    rightStartX,
    324,
  )

  const tiersL: AvatarFrameTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond']
  const reachedL = tiersL.indexOf(tier)
  const rTrackY = 368
  const rStepW = (rightAreaW - 24) / 4
  ctx.save()
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(rightStartX + 12, rTrackY)
  ctx.lineTo(rightStartX + rightAreaW - 12, rTrackY)
  ctx.stroke()
  if (reachedL > 0) {
    ctx.strokeStyle = pal.accentPrimary
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(rightStartX + 12, rTrackY)
    ctx.lineTo(rightStartX + 12 + reachedL * rStepW, rTrackY)
    ctx.stroke()
  }
  tiersL.forEach((t, idx) => {
    const nx = rightStartX + 12 + idx * rStepW
    const reached = idx <= reachedL
    const tMetal = LEAGUE_METALS[t]
    const sz = idx === reachedL ? 14 : 10
    ctx.fillStyle = reached ? (pal.isLight ? tMetal.mid : tMetal.hi) : pal.surfaceAlt
    ctx.fillRect(nx - sz / 2, rTrackY - sz / 2, sz, sz)
    ctx.strokeStyle = pal.ruleStrong
    ctx.lineWidth = 1.25
    ctx.strokeRect(nx - sz / 2, rTrackY - sz / 2, sz, sz)
    ctx.fillStyle = reached ? pal.textPrimary : pal.textMuted
    ctx.font = `${idx === reachedL ? '700' : '500'} 12px ${mono}`
    const tl = t.charAt(0).toUpperCase() + t.slice(1)
    const txPos = Math.min(rightStartX + rightAreaW - ctx.measureText(tl).width, Math.max(rightStartX, nx - ctx.measureText(tl).width / 2))
    ctx.fillText(tl, txPos, rTrackY + 26)
  })
  ctx.restore()

  if (c.titles.length > 0) {
    let txCursor = rightStartX
    let tyRow = 434
    c.titles.slice(0, 3).forEach((t) => {
      const lbl = `${t.label} (${t.period_key})`
      ctx.font = `600 15px ${sans}`
      const estW = ctx.measureText(lbl).width + 28
      if (txCursor + estW > rightStartX + rightAreaW && txCursor > rightStartX) {
        txCursor = rightStartX
        tyRow += 42
      }
      ctx.fillStyle = pal.surface
      ctx.fillRect(txCursor, tyRow, estW, 34)
      ctx.fillStyle = pal.textPrimary
      ctx.fillText(lbl, txCursor + 14, tyRow + 23)
      txCursor += estW + 12
    })
  }
  drawCleanFooter(ctx, padX, w - padX, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// 10. NEXT FRONTIER ATLAS (Scientific Cartography + Human Headline)
// ============================================================================

function drawFrontierAtlasPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  pal: StudioPalette,
) {
  const { mono, sans, serif, format } = rctx
  const isLand = format === 'landscape'
  const isCarousel = format === 'carousel'
  const fr = input.frontier!
  const frTitle = fr.domain ? prettyDomainName(fr.domain) : fr.domain_label
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 56)

  const padX = isLand ? 52 : 66
  const contentW = w - padX * 2
  const fx = isLand ? w * 0.68 : w * 0.54
  const fy = isLand ? h * 0.48 : isCarousel ? 498 : 600

  ctx.save()
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1.25
  const rings = isLand ? [62, 120, 178] : isCarousel ? [72, 144, 216, 286] : [108, 208, 316, 418]
  for (const r of rings) {
    ctx.beginPath()
    ctx.arc(fx, fy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  const outerR = rings[rings.length - 1]
  ctx.fillStyle = pal.textMuted
  ctx.font = `600 ${isLand ? 12 : 14}px ${mono}`
  ctx.fillText('000° N', fx - 24, fy - outerR - 12)
  ctx.fillText('180° S', fx - 24, fy + outerR + 20)
  ctx.fillText('090° E', fx + outerR + 10, fy - 12)
  ctx.fillText('270° W', fx - outerR - 58, fy - 12)

  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 7])
  ctx.beginPath()
  ctx.moveTo(fx, isLand ? 64 : fy - outerR - 26)
  ctx.lineTo(fx, isLand ? h - 64 : fy + outerR + 30)
  ctx.moveTo(isLand ? w * 0.36 : 64, fy)
  ctx.lineTo(w - 44, fy)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  draw3DLeagueAvatar(ctx, w - padX - (isLand ? 44 : 62), isLand ? 86 : 112, isLand ? 28 : 44, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  if (!isLand) {
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isCarousel ? 46 : 52}px ${serif}`
    ctx.fillText(`${input.displayName}'s next map.`, padX, 118)
  } else {
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 16px ${sans}`
    ctx.fillText(`${input.displayName}, ${input.year}`, padX, 78)
  }

  const prereqs = (fr.supporting_domains?.length ? fr.supporting_domains : ['Core Foundations'])
    .slice(0, 3)
    .map(prettyDomainName)
  const sats = fr.ready_concepts.slice(0, 3)

  const prereqPts: [number, number, string][] = prereqs.map((lbl, idx) => {
    const spread = prereqs.length === 1 ? 0 : (idx / (prereqs.length - 1) - 0.5) * (isLand ? 210 : isCarousel ? 210 : 340)
    return [isLand ? w * 0.48 : 204, fy + spread, lbl]
  })
  const satPts: [number, number, string][] = sats.map((rc, idx) => {
    const spread = sats.length === 1 ? 0 : (idx / (sats.length - 1) - 0.5) * (isLand ? 200 : isCarousel ? 200 : 310)
    return [isLand ? w * 0.88 : 872, fy + spread, rc.label]
  })

  ctx.save()
  for (const [px, py] of prereqPts) {
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.quadraticCurveTo((px + fx) / 2, py * 0.6 + fy * 0.4, fx, fy)
    ctx.strokeStyle = pal.accentPrimary
    ctx.lineWidth = 2.6
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([7, 6])
  for (const [sx, sy] of satPts) {
    ctx.beginPath()
    ctx.moveTo(fx, fy)
    ctx.quadraticCurveTo((fx + sx) / 2, fy * 0.5 + sy * 0.5, sx, sy)
    ctx.strokeStyle = pal.textPrimary
    ctx.lineWidth = 2
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  const drawSurveyNode = (cx: number, cy: number, r: number, color: string, isTarget = false) => {
    ctx.save()
    if (isTarget) {
      ctx.beginPath()
      ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2)
      ctx.strokeStyle = color
      ctx.lineWidth = 2.2
      ctx.stroke()
      ctx.strokeStyle = pal.ruleStrong
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(cx - r * 2.1, cy)
      ctx.lineTo(cx - r * 1.2, cy)
      ctx.moveTo(cx + r * 1.2, cy)
      ctx.lineTo(cx + r * 2.1, cy)
      ctx.moveTo(cx, cy - r * 2.1)
      ctx.lineTo(cx, cy - r * 1.2)
      ctx.moveTo(cx, cy + r * 1.2)
      ctx.lineTo(cx, cy + r * 2.1)
      ctx.stroke()
    }
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = pal.bg
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.restore()
  }

  const drawAtlasLabel = (text: string, lx: number, ly: number, font: string, color: string) => {
    ctx.save()
    ctx.font = font
    const tw = ctx.measureText(text).width
    const padH = 7
    const fontPx = parseInt(font.match(/(\d+)px/)?.[1] ?? '16', 10)
    ctx.fillStyle = pal.bg
    ctx.fillRect(lx - padH, ly - fontPx, tw + padH * 2, fontPx + 6)
    ctx.fillStyle = color
    ctx.fillText(text, lx, ly)
    ctx.restore()
  }

  for (const [px, py, lbl] of prereqPts) {
    drawSurveyNode(px, py, isLand ? 10 : 15, pal.accentPrimary)
    const fnt = `600 ${isLand ? 13 : 19}px ${sans}`
    ctx.font = fnt
    drawAtlasLabel(lbl, px - ctx.measureText(lbl).width / 2, py + (isLand ? 28 : 44), fnt, pal.textPrimary)
  }

  drawSurveyNode(fx, fy, isLand ? 18 : 26, pal.accentPrimary, true)
  const frFnt = `700 ${isLand ? 22 : 30}px ${serif}`
  ctx.font = frFnt
  drawAtlasLabel(frTitle, fx - ctx.measureText(frTitle).width / 2, fy + (isLand ? 54 : 78), frFnt, pal.textPrimary)

  const satFnt = `500 ${isLand ? 12 : 16}px ${sans}`
  ctx.font = satFnt
  for (const [sx, sy, lbl] of satPts) {
    drawSurveyNode(sx, sy, isLand ? 7 : 10, pal.textPrimary)
    const short = wrapText(ctx, lbl, isLand ? 156 : 220, 1)[0] ?? lbl
    const lx = Math.min(w - 38 - ctx.measureText(short).width, sx - ctx.measureText(short).width / 2)
    drawAtlasLabel(short, lx, sy + (isLand ? 24 : 36), satFnt, pal.textSecondary)
  }

  const cleanExpl = fr.domain ? fr.explanation.replace(new RegExp(`\\b${fr.domain}\\b`, 'gi'), frTitle) : fr.explanation

  if (!isLand) {
    let y = isCarousel ? 892 : 1094
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isCarousel ? 54 : 68}px ${serif}`
    const nextPrefix = 'Next up: '
    ctx.fillText(nextPrefix, padX, y)
    const prefW = ctx.measureText(nextPrefix).width
    drawInkSlabHighlight(
      ctx,
      padX + prefW,
      y,
      wrapText(ctx, frTitle, contentW - prefW - 24, 1)[0] ?? frTitle,
      `italic 700 ${isCarousel ? 54 : 68}px ${serif}`,
      pal.accentPrimary,
      pal.accentOnPrimary,
      14,
      8,
    )

    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 ${isCarousel ? 24 : 26}px ${sans}`
    const eLines = wrapText(ctx, cleanExpl, contentW, isCarousel ? 2 : 3)
    eLines.forEach((line, i) => ctx.fillText(line, padX, y + 66 + i * 36))

    y += 66 + eLines.length * 36 + (isCarousel ? 28 : 48)
    sats.forEach((rc) => {
      if (y + 52 > h - 84) return
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 ${isCarousel ? 26 : 30}px ${serif}`
      ctx.fillText(wrapText(ctx, rc.label, contentW, 1)[0] ?? rc.label, padX, y)
      if (!isCarousel && rc.prereq_labels?.length) {
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 18px ${mono}`
        ctx.fillText(`Built on ${rc.prereq_labels.join(', ')}`, padX, y + 30)
      }
      y += isCarousel ? 54 : 84
    })
    drawCleanFooter(ctx, padX, w - padX, h - 42, input.year, false, pal, mono, input.username)
    return
  }

  const lw = w * 0.4
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 22px ${sans}`
  ctx.fillText('Next up', padX, 166)
  drawInkSlabHighlight(
    ctx,
    padX,
    226,
    wrapText(ctx, frTitle, lw - 20, 1)[0] ?? frTitle,
    `italic 700 48px ${serif}`,
    pal.accentPrimary,
    pal.accentOnPrimary,
    12,
    6,
  )
  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 18px ${sans}`
  wrapText(ctx, cleanExpl, lw, 3).forEach((line, i) => ctx.fillText(line, padX, 278 + i * 26))
  let cy = 388
  sats.forEach((rc) => {
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 18px ${serif}`
    ctx.fillText(wrapText(ctx, rc.label, lw, 1)[0] ?? rc.label, padX, cy)
    cy += 34
  })
  drawCleanFooter(ctx, padX, w - padX, h - 24, input.year, true, pal, mono, input.username)
}

// ============================================================================
// EXPORT & NATIVE SHARE HELPERS
// ============================================================================

function buildCardFilename(input: CardRenderInput, options: CardRenderOptions): string {
  const layout = options.layout ?? 'year'
  const themeKey = resolveArtTheme(options.theme)
  const modeSuffix =
    (layout === 'year' || layout === 'studio') && options.format === 'landscape'
      ? `-${options.visualMode ?? 'skyline'}`
      : ''
  return `mathua-wrapped-${input.year}-${layout}-${options.format}${modeSuffix}-${themeKey}.png`
}

export async function exportWrappedCardBlob(
  input: CardRenderInput,
  options: CardRenderOptions,
): Promise<Blob> {
  const canvas = await renderWrappedCardCanvas(input, options)
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not encode PNG image'))
        return
      }
      resolve(blob)
    }, 'image/png')
  })
}

export async function downloadWrappedCardPng(
  input: CardRenderInput,
  options: CardRenderOptions,
  filenameOverride?: string,
): Promise<void> {
  const blob = await exportWrappedCardBlob(input, options)
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = filenameOverride || buildCardFilename(input, options)
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

const CAROUSEL_PACK_PRIORITY: CardLayout[] = ['year', 'calendar', 'identity', 'achievement', 'legacy', 'frontier']

/**
 * Selects up to 5 curated layouts for a ready-to-post 4:5 carousel pack,
 * strictly honoring sparse availability and leaderboard privacy.
 */
export function selectCarouselPackLayouts(input: CardRenderInput, maxSlides = 5): CardLayout[] {
  const available = new Set(availableCardLayouts(input).map((opt) => opt.id))
  const chosen: CardLayout[] = []
  for (const id of CAROUSEL_PACK_PRIORITY) {
    if (available.has(id)) {
      chosen.push(id)
      if (chosen.length >= maxSlides) break
    }
  }
  return chosen
}

/**
 * Exports a numbered sequence of 4:5 Feed (1080x1350) PNG slides so learners
 * can upload a complete social carousel in narrative order.
 */
export async function downloadCarouselPackPngs(
  input: CardRenderInput,
  options: Omit<CardRenderOptions, 'format' | 'layout'> & { format?: CardFormat },
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const filtered = applyIncludedFilter(input, options.includedSections)
  const slides = selectCarouselPackLayouts(filtered, 5)
  const fmt: CardFormat = options.format ?? 'carousel'
  const themeKey = resolveArtTheme(options.theme)
  for (let i = 0; i < slides.length; i++) {
    const layout = slides[i]
    const slideNum = String(i + 1).padStart(2, '0')
    const filename = `mathua-wrapped-${input.year}-slide-${slideNum}-${layout}-${fmt}-${themeKey}.png`
    await downloadWrappedCardPng(input, { ...options, format: fmt, layout }, filename)
    onProgress?.(i + 1, slides.length)
    if (i < slides.length - 1) {
      await new Promise((r) => setTimeout(r, 140))
    }
  }
  return slides.length
}

export function canNativeShareFiles(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined'
}

export function canCopyCardImage(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.clipboard) &&
    typeof navigator.clipboard.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  )
}

/**
 * Copies the rendered PNG card directly to the clipboard so learners can paste
 * straight into WhatsApp, Discord, Slack, X or LinkedIn without saving a file.
 */
export async function copyWrappedCardImage(
  input: CardRenderInput,
  options: CardRenderOptions,
): Promise<'copied' | 'downloaded'> {
  const blob = await exportWrappedCardBlob(input, options)
  if (canCopyCardImage()) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      return 'copied'
    } catch {
      /* Fall back to PNG download if clipboard permissions block image writes */
    }
  }
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = buildCardFilename(input, options)
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return 'downloaded'
}

export async function shareWrappedCardNative(
  input: CardRenderInput,
  options: CardRenderOptions,
): Promise<'shared' | 'downloaded'> {
  const blob = await exportWrappedCardBlob(input, options)
  const layout = options.layout ?? 'year'
  const filename = buildCardFilename(input, options)
  if (canNativeShareFiles()) {
    const file = new File([blob], filename, { type: 'image/png' })
    const shareData: ShareData = {
      title: `Mathua Wrapped ${input.year}`,
      text: `${layoutBannerTitle(layout)} — Mathua Wrapped ${input.year}`,
      files: [file],
    }
    if (!navigator.canShare || navigator.canShare({ files: [file] })) {
      await navigator.share(shareData)
      return 'shared'
    }
  }
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return 'downloaded'
}

// ============================================================================
// COMPARISON CARDS — VS A FRIEND (DUAL AVATAR) & YEAR-OVER-YEAR DIFF
// ============================================================================

export async function renderFriendCompareCardCanvas(
  left: CardRenderInput,
  right: CardRenderInput,
  theme: CardTheme = 'carbon',
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready
    } catch {
      /* continue with fallback fonts */
    }
  }
  const w = 1080
  const h = 1350
  const pal = resolveStudioPalette(theme, left.domains?.top_domain)
  const mono = getFontFamily('mono')
  const sans = getFontFamily('sans')
  const serif = EDITORIAL_SERIF
  const [imgA, imgB] = await Promise.all([loadAvatarImage(left.avatarUrl), loadAvatarImage(right.avatarUrl)])
  const tierA = resolveAvatarFrameTier(left.leagueTier, left.level)
  const tierB = resolveAvatarFrameTier(right.leagueTier, right.level)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 54)

  const padX = 66
  const contentW = w - padX * 2

  // Headline
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 54px ${serif}`
  const title = `${left.year} side by side.`
  ctx.fillText(title, padX, 114)
  drawInkSlabHighlight(
    ctx,
    padX,
    166,
    `${left.displayName} vs ${right.displayName}`,
    `700 24px ${sans}`,
    pal.accentPrimary,
    pal.accentOnPrimary,
    14,
    6,
  )

  // Dual 3D Avatar Portraits
  const cardTop = 212
  const halfW = Math.floor((contentW - 22) / 2)
  const drawPortraitBox = (
    bx: number,
    inp: CardRenderInput,
    img: HTMLImageElement | null,
    tier: AvatarFrameTier,
  ) => {
    ctx.fillStyle = pal.surface
    ctx.fillRect(bx, cardTop, halfW, 310)
    draw3DLeagueAvatar(ctx, bx + halfW / 2, cardTop + 120, 74, {
      displayName: inp.displayName,
      tier,
      image: img,
      preset: inp.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: tier,
    })
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 28px ${serif}`
    const nLine = wrapText(ctx, inp.displayName, halfW - 36, 1)[0] ?? inp.displayName
    ctx.fillText(nLine, bx + (halfW - ctx.measureText(nLine).width) / 2, cardTop + 258)
    const role = inp.archetype?.title || inp.level
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 18px ${sans}`
    const rLine = wrapText(ctx, role, halfW - 36, 1)[0] ?? role
    ctx.fillText(rLine, bx + (halfW - ctx.measureText(rLine).width) / 2, cardTop + 290)
  }

  drawPortraitBox(padX, left, imgA, tierA)
  drawPortraitBox(padX + halfW + 22, right, imgB, tierB)

  // Head-to-head bar rows (only verified shared metrics)
  type CompareRow = { label: string; aNum: number; bNum: number; aText: string; bText: string }
  const rows: CompareRow[] = []
  if (left.headline && right.headline) {
    rows.push(
      {
        label: 'Net XP earned',
        aNum: left.headline.net_xp,
        bNum: right.headline.net_xp,
        aText: left.headline.net_xp.toLocaleString(),
        bText: right.headline.net_xp.toLocaleString(),
      },
      {
        label: 'Active UTC days',
        aNum: left.headline.active_days,
        bNum: right.headline.active_days,
        aText: `${left.headline.active_days}d`,
        bText: `${right.headline.active_days}d`,
      },
      {
        label: 'Longest streak',
        aNum: left.headline.longest_streak_days,
        bNum: right.headline.longest_streak_days,
        aText: `${left.headline.longest_streak_days}d`,
        bText: `${right.headline.longest_streak_days}d`,
      },
      {
        label: 'Concepts mastered',
        aNum: left.headline.concepts_mastered,
        bNum: right.headline.concepts_mastered,
        aText: left.headline.concepts_mastered.toLocaleString(),
        bText: right.headline.concepts_mastered.toLocaleString(),
      },
      {
        label: 'Practice accuracy',
        aNum: left.headline.accuracy_pct,
        bNum: right.headline.accuracy_pct,
        aText: `${left.headline.accuracy_pct}%`,
        bText: `${right.headline.accuracy_pct}%`,
      },
    )
  }

  let ry = 574
  const midX = padX + contentW / 2
  const barHalf = contentW / 2 - 20
  for (const row of rows) {
    const maxV = Math.max(1, row.aNum, row.bNum)
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 18px ${sans}`
    const lw = ctx.measureText(row.label).width
    ctx.fillText(row.label, midX - lw / 2, ry)

    ctx.fillStyle = row.aNum >= row.bNum ? pal.accentPrimary : pal.textPrimary
    ctx.font = `700 28px ${mono}`
    ctx.fillText(row.aText, padX, ry + 4)

    ctx.fillStyle = row.bNum >= row.aNum ? pal.accentTertiary : pal.textPrimary
    const bwText = ctx.measureText(row.bText).width
    ctx.fillText(row.bText, padX + contentW - bwText, ry + 4)

    const barY = ry + 22
    const aW = Math.max(12, Math.round((row.aNum / maxV) * barHalf))
    const bW = Math.max(12, Math.round((row.bNum / maxV) * barHalf))
    ctx.fillStyle = pal.surfaceAlt
    ctx.fillRect(padX, barY, barHalf, 12)
    ctx.fillRect(midX + 20, barY, barHalf, 12)
    ctx.fillStyle = pal.accentPrimary
    ctx.fillRect(padX + barHalf - aW, barY, aW, 12)
    ctx.fillStyle = pal.accentTertiary
    ctx.fillRect(midX + 20, barY, bW, 12)

    ry += 108
  }

  // Top domains footer strip
  const topA = left.domains?.top_domain ? prettyDomainName(left.domains.top_domain) : ''
  const topB = right.domains?.top_domain ? prettyDomainName(right.domains.top_domain) : ''
  if (topA || topB) {
    ctx.fillStyle = pal.surface
    ctx.fillRect(padX, h - 188, contentW, 88)
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 16px ${mono}`
    ctx.fillText('Top subject', padX + 24, h - 154)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 24px ${serif}`
    ctx.fillText(topA || '—', padX + 24, h - 118)
    const rTop = topB || '—'
    ctx.fillText(rTop, padX + contentW - 24 - ctx.measureText(rTop).width, h - 118)
  }

  drawCleanFooter(ctx, padX, w - padX, h - 42, left.year, false, pal, mono, left.username)
  drawFilmGrain(ctx, w, h, pal.grainAlpha, seedFromInput(left) ^ seedFromInput(right))
  return canvas
}

export async function renderYearCompareCardCanvas(
  current: CardRenderInput,
  previous: CardRenderInput,
  theme: CardTheme = 'blueprint',
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready
    } catch {
      /* continue with fallback fonts */
    }
  }
  const w = 1080
  const h = 1350
  const pal = resolveStudioPalette(theme, current.domains?.top_domain)
  const mono = getFontFamily('mono')
  const sans = getFontFamily('sans')
  const serif = EDITORIAL_SERIF
  const avatarImg = await loadAvatarImage(current.avatarUrl)
  const tier = resolveAvatarFrameTier(current.leagueTier, current.level)

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D context unavailable')

  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 54)

  const padX = 68
  const contentW = w - padX * 2

  draw3DLeagueAvatar(ctx, w - padX - 58, 124, 48, {
    displayName: current.displayName,
    tier,
    image: avatarImg,
    preset: current.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 58px ${serif}`
  ctx.fillText(`${previous.year} to ${current.year}.`, padX, 118)
  drawInkSlabHighlight(
    ctx,
    padX,
    172,
    `${current.displayName} · Year over year`,
    `700 22px ${sans}`,
    pal.accentPrimary,
    pal.accentOnPrimary,
    14,
    6,
  )

  const curH = current.headline
  const prevH = previous.headline
  const metrics = [
    {
      label: 'Net XP earned',
      prev: prevH?.net_xp ?? 0,
      cur: curH?.net_xp ?? 0,
      fmt: (v: number) => v.toLocaleString(),
      deltaFmt: (d: number) => `${d >= 0 ? '+' : ''}${d.toLocaleString()}`,
    },
    {
      label: 'Concepts mastered',
      prev: prevH?.concepts_mastered ?? 0,
      cur: curH?.concepts_mastered ?? 0,
      fmt: (v: number) => v.toLocaleString(),
      deltaFmt: (d: number) => `${d >= 0 ? '+' : ''}${d.toLocaleString()}`,
    },
    {
      label: 'Active UTC days',
      prev: prevH?.active_days ?? 0,
      cur: curH?.active_days ?? 0,
      fmt: (v: number) => `${v}d`,
      deltaFmt: (d: number) => `${d >= 0 ? '+' : ''}${d}d`,
    },
    {
      label: 'Longest streak',
      prev: prevH?.longest_streak_days ?? 0,
      cur: curH?.longest_streak_days ?? 0,
      fmt: (v: number) => `${v}d`,
      deltaFmt: (d: number) => `${d >= 0 ? '+' : ''}${d}d`,
    },
    {
      label: 'Practice accuracy',
      prev: prevH?.accuracy_pct ?? 0,
      cur: curH?.accuracy_pct ?? 0,
      fmt: (v: number) => `${v.toFixed(1)}%`,
      deltaFmt: (d: number) => `${d >= 0 ? '+' : ''}${d.toFixed(1)}%`,
    },
  ]

  let y = 264
  for (const m of metrics) {
    const delta = m.cur - m.prev
    ctx.fillStyle = pal.surface
    ctx.fillRect(padX, y, contentW, 152)

    ctx.fillStyle = pal.textMuted
    ctx.font = `600 20px ${sans}`
    ctx.fillText(m.label, padX + 28, y + 42)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 44px ${sans}`
    ctx.fillText(`${m.fmt(m.prev)}  →  ${m.fmt(m.cur)}`, padX + 28, y + 108)

    const dText = m.deltaFmt(delta)
    ctx.font = `700 28px ${mono}`
    const dw = ctx.measureText(dText).width
    if (delta > 0) {
      drawInkSlabHighlight(
        ctx,
        padX + contentW - 28 - dw - 24,
        y + 98,
        dText,
        `700 28px ${mono}`,
        pal.accentPrimary,
        pal.accentOnPrimary,
        12,
        6,
      )
    } else {
      ctx.fillStyle = pal.textSecondary
      ctx.fillText(dText, padX + contentW - 28 - dw, y + 98)
    }
    y += 174
  }

  drawCleanFooter(ctx, padX, w - padX, h - 42, current.year, false, pal, mono, current.username)
  drawFilmGrain(ctx, w, h, pal.grainAlpha, seedFromInput(current))
  return canvas
}

export async function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode PNG'))), 'image/png')
  })
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}

export async function copyCanvasPng(
  canvas: HTMLCanvasElement,
  fallbackFilename: string,
): Promise<'copied' | 'downloaded'> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not encode PNG'))), 'image/png')
  })
  if (canCopyCardImage()) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
      return 'copied'
    } catch {
      /* fallback to download */
    }
  }
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = fallbackFilename
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return 'downloaded'
}
