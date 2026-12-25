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
  WrappedMonthlyPoint,
  WrappedPayload,
  WrappedProofSummary,
  WrappedPublicShare,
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
  drawIsoMaquetteTower,
  drawRegistrationMarks,
  drawSegmentedMeter,
  drawStampTag,
  hexToRgba,
  loadAvatarImage,
  plural,
  resolveArtTheme,
  resolveAvatarFrameTier,
  seededRand,
  shadeHex,
  wrapText,
  type AvatarFrameTier,
  type CardArtTheme,
  type CardTheme,
  type StudioPalette,
  type ThemeOption,
} from './wrappedCardThemes'

export { CARD_THEME_OPTIONS, resolveArtTheme, resolveAvatarFrameTier }
export type { AvatarFrameTier, CardArtTheme, CardTheme, ThemeOption }

export type CardFormat = 'story' | 'landscape'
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
  { id: 'year', label: '3D Learning City', shortLabel: '3D City', styleTag: 'Maquette' },
  { id: 'studio', label: 'Classic Bento Studio', shortLabel: 'Studio', styleTag: 'Monograph' },
  { id: 'calendar', label: 'Year in Pixels', shortLabel: 'Calendar', styleTag: 'Almanac' },
  { id: 'receipt', label: 'The Learning Receipt', shortLabel: 'Receipt', styleTag: 'Thermal' },
  { id: 'identity', label: 'Specimen Plate', shortLabel: 'Specimen', styleTag: 'Collector' },
  { id: 'poster', label: 'Swiss Editorial Print', shortLabel: 'Swiss Print', styleTag: 'Risograph' },
  { id: 'achievement', label: 'Hall of Milestones', shortLabel: 'Milestones', styleTag: 'Certificate' },
  { id: 'transformation', label: 'Evolution Arc', shortLabel: 'Evolution', styleTag: 'Elevation' },
  { id: 'legacy', label: 'Championship Banner', shortLabel: 'Legacy', styleTag: 'Honor Roll' },
  { id: 'frontier', label: 'Next Frontier Atlas', shortLabel: 'Atlas', styleTag: 'Cartography' },
]

export interface CardRenderInput {
  year: number
  displayName: string
  level: string
  avatarUrl?: string
  avatarPreset?: number | null
  leagueTier?: string
  isPartialYear: boolean
  windowEnd: string
  headline?: WrappedHeadline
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
}

interface RenderContextData {
  avatarImg: HTMLImageElement | null
  frameTier: AvatarFrameTier
  mono: string
  sans: string
  serif: string
}

const DIMENSIONS: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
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
    level: p.identity.level,
    avatarUrl: resolvedUrl,
    avatarPreset: liveAvatarOverride?.preset ?? p.identity.avatar_preset ?? null,
    leagueTier: resolvedTier,
    isPartialYear: p.is_partial_year,
    windowEnd: p.window_end,
    headline: allow('headline') || allow('streak') ? p.headline : undefined,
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
    headline: pub.headline,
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
    headline: allow('headline') || allow('streak') ? input.headline : undefined,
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

function drawFooterBar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  padX: number,
  year: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  overrideColor?: string,
) {
  const ruleY = h - (isStory ? 68 : 42)
  ctx.fillStyle = pal.rule
  ctx.fillRect(padX, ruleY, w - padX * 2, 1)
  const y = h - (isStory ? 38 : 20)
  ctx.fillStyle = overrideColor ?? pal.textMuted
  ctx.font = `500 ${isStory ? 14 : 11}px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', padX, y)
  const right = `λ MATHUA · ${year}`
  ctx.fillText(right, w - padX - ctx.measureText(right).width, y)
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

function drawInvertedTextBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  leftText: string,
  rightText: string,
  bg: string,
  fg: string,
  mono: string,
  fontSize: number,
) {
  ctx.save()
  ctx.fillStyle = bg
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = fg
  ctx.font = `600 ${fontSize}px ${mono}`
  const baseline = y + Math.round(h * 0.68)
  ctx.fillText(leftText, x + 16, baseline)
  if (rightText) {
    ctx.fillText(rightText, x + w - 16 - ctx.measureText(rightText).width, baseline)
  }
  ctx.restore()
}

// ============================================================================
// MAIN RENDER ENTRYPOINT — ROUTES TO ALL 10 PRINT-CRAFT COLLECTIBLE EDITIONS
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
  const input = applyIncludedFilter(rawInput, options.includedSections)
  const layout: CardLayout = options.layout ?? 'year'
  const artTheme: CardArtTheme = resolveArtTheme(options.theme)
  const pal = STUDIO_PALETTES[artTheme]
  const visualMode: CardVisualMode = options.visualMode ?? 'skyline'
  const { width, height } = DIMENSIONS[options.format]
  const isStory = options.format === 'story'

  const avatarImg = await loadAvatarImage(input.avatarUrl)
  const frameTier = resolveAvatarFrameTier(input.leagueTier, input.level)
  const mono = getFontFamily('mono')
  const sans = getFontFamily('sans')
  const rctx: RenderContextData = { avatarImg, frameTier, mono, sans, serif: EDITORIAL_SERIF }

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable')
  }

  const seed = seedFromInput(input)

  if (layout === 'studio') {
    drawClassicMonographPoster(ctx, input, rctx, width, height, isStory, visualMode, pal)
  } else if (layout === 'receipt') {
    drawReceiptPoster(ctx, input, rctx, width, height, isStory, pal, seed)
  } else if (layout === 'poster') {
    drawSwissRisographPoster(ctx, input, rctx, width, height, isStory, pal)
  } else if (layout === 'identity' && input.archetype) {
    drawSpecimenPlateCard(ctx, input, rctx, width, height, isStory, pal, seed)
  } else if (layout === 'calendar' && input.activityHeatmap && input.activityHeatmap.length > 0) {
    drawCalendarAlmanacPoster(ctx, input, rctx, width, height, isStory, pal)
  } else if (layout === 'achievement' && collectAchievementsList(input.achievements).length > 0) {
    drawMilestoneCertificatePoster(ctx, input, rctx, width, height, isStory, pal)
  } else if (layout === 'transformation' && input.transformation?.available) {
    drawEvolutionElevationPoster(ctx, input, rctx, width, height, isStory, pal)
  } else if (layout === 'legacy' && hasCompetitiveData(input.competitive)) {
    drawChampionshipBroadsheetPoster(ctx, input, rctx, width, height, isStory, pal)
  } else if (layout === 'frontier' && input.frontier) {
    drawFrontierAtlasPoster(ctx, input, rctx, width, height, isStory, pal)
  } else {
    drawLearningCityMaquettePoster(ctx, input, rctx, width, height, isStory, visualMode, pal)
  }

  drawFilmGrain(ctx, width, height, pal.grainAlpha, seed)
  return canvas
}

// ============================================================================
// SHARED ARCHITECTURAL MAQUETTE & SHARP INK CALENDAR PRIMITIVES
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
  const usableW = w - (compact ? 42 : 74)
  const spanX = cols * 0.88 + rows * 0.64
  const unit = Math.min(usableW / Math.max(1, spanX), compact ? 9.8 : 14.5)
  const dxCol = unit * 0.88
  const dyCol = -unit * 0.22
  const dxRow = unit * 0.64
  const dyRow = unit * 0.34
  const plinthH = compact ? 13 : 18

  const totalDx = (cols - 1) * dxCol + (rows - 1) * dxRow
  const startX = x + (w - totalDx) / 2
  const slopeRise = (cols - 1) * Math.abs(dyCol)
  const labelDrop = (rows - 1) * dyRow + plinthH + (compact ? 22 : 28)
  const baseStartY = y + h - labelDrop - 6
  const topBound = y + (compact ? 18 : 26)

  const pt = (c: number, r: number): [number, number] => [
    startX + c * dxCol + r * dxRow,
    baseStartY + c * dyCol + r * dyRow,
  ]

  // Crisp drafting elevation ruler along left margin (non-compact)
  const pPad = 0.85
  const p00 = pt(-pPad, -pPad)
  const p10 = pt(cols - 1 + pPad, -pPad)
  const p11 = pt(cols - 1 + pPad, rows - 1 + pPad)
  const p01 = pt(-pPad, rows - 1 + pPad)

  // Flat architectural shadow beneath plinth (zero neon fog!)
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(p00[0] + 10, p00[1] + plinthH + 10)
  ctx.lineTo(p10[0] + 10, p10[1] + plinthH + 10)
  ctx.lineTo(p11[0] + 10, p11[1] + plinthH + 14)
  ctx.lineTo(p01[0] + 10, p01[1] + plinthH + 14)
  ctx.closePath()
  ctx.fillStyle = pal.isLight ? 'rgba(20, 21, 24, 0.13)' : 'rgba(0, 0, 0, 0.45)'
  ctx.fill()
  ctx.restore()

  // Plinth sides & top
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
  const maxTowerH = Math.min(compact ? 136 : 206, headroom)

  // Subtle architectural height ticks on the left
  if (!compact) {
    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 11px ${mono}`
    const rulerX = x + 16
    const rulerBot = baseStartY - 8
    const rulerTop = rulerBot - maxTowerH
    ctx.beginPath()
    ctx.moveTo(rulerX, rulerTop)
    ctx.lineTo(rulerX, rulerBot)
    ctx.moveTo(rulerX - 5, rulerTop)
    ctx.lineTo(rulerX + 5, rulerTop)
    ctx.moveTo(rulerX - 5, (rulerTop + rulerBot) / 2)
    ctx.lineTo(rulerX + 5, (rulerTop + rulerBot) / 2)
    ctx.moveTo(rulerX - 5, rulerBot)
    ctx.lineTo(rulerX + 5, rulerBot)
    ctx.stroke()
    ctx.fillText(`${maxAtt}A`, rulerX + 9, rulerTop + 4)
    ctx.fillText('0', rulerX + 9, rulerBot + 4)
    ctx.restore()
  }

  // Painter's algorithm back-to-front matte scale-model columns
  for (let r = 0; r < rows; r++) {
    for (let c = cols - 1; c >= 0; c--) {
      const cell = grid.weeks[c]?.[r]
      if (!cell || !cell.inYear) continue
      const [cx, cy] = pt(c, r)
      const norm = cell.attempts > 0 ? Math.pow(cell.attempts / maxAtt, 0.72) : 0
      const towerH = cell.attempts > 0 ? Math.max(7, norm * maxTowerH) : 2

      const baseHex = cell.inLongestStreak ? pal.accentSecondary : pal.heatStops[cell.level]
      const topCol = cell.attempts > 0 ? shadeHex(baseHex, pal.isLight ? 1.12 : 1.24) : baseHex
      const leftCol = shadeHex(baseHex, pal.isLight ? 0.94 : 0.88)
      const rightCol = shadeHex(baseHex, pal.isLight ? 0.78 : 0.64)
      const edgeCol = cell.attempts > 0 ? (pal.isLight ? 'rgba(20,21,24,0.28)' : 'rgba(255,255,255,0.22)') : undefined

      drawIsoMaquetteTower(ctx, cx, cy, rx, ry, towerH, topCol, leftCol, rightCol, edgeCol)
    }
  }

  ctx.fillStyle = pal.textMuted
  ctx.font = `600 ${compact ? 10 : 12}px ${mono}`
  for (const m of grid.monthLabels) {
    if (!['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'].includes(m.label)) continue
    const [mx, my] = pt(m.weekIndex, rows + 0.48)
    ctx.fillText(m.label.toUpperCase(), mx - 12, my + plinthH + 12)
  }
}

// Sharp 0px ink-printed 52-week UTC consistency matrix
function drawSharpCalendarStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  grid: YearCalendarGrid,
  pal: StudioPalette,
  mono: string,
) {
  const cols = Math.max(52, grid.weeks.length)
  const step = w / cols
  const gap = Math.max(1.5, step * 0.2)
  const cellSize = Math.max(4, Math.min(step - gap, (h - 24) / 7 - gap))
  const topY = y + 20

  ctx.fillStyle = pal.textMuted
  ctx.font = `600 11px ${mono}`
  for (const m of grid.monthLabels) {
    const mx = x + m.weekIndex * step
    if (mx < x + w - 28) ctx.fillText(m.label.toUpperCase(), mx, y + 11)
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
        ctx.lineWidth = 1.6
        ctx.strokeRect(cx + 0.5, cy + 0.5, cellSize - 1, cellSize - 1)
      }
    }
  }
}

function drawMonographStatCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  indexLabel: string,
  label: string,
  value: string,
  sub: string,
  accent: string,
  pal: StudioPalette,
  mono: string,
  sans: string,
) {
  drawHairlineBox(ctx, x, y, w, h, pal)
  const compact = h <= 118
  ctx.fillStyle = accent
  ctx.font = `600 ${compact ? 10 : 12}px ${mono}`
  ctx.fillText(`${indexLabel}  ${label.toUpperCase()}`, x + 16, y + (compact ? 24 : 30))

  ctx.fillStyle = pal.textPrimary
  const valSize = compact ? (value.length > 9 ? 24 : 32) : value.length > 10 ? 32 : 44
  ctx.font = `700 ${valSize}px ${sans}`
  ctx.fillText(wrapText(ctx, value, w - 32, 1)[0] ?? value, x + 16, y + (compact ? 64 : 82))

  if (sub) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `400 ${compact ? 11 : 13}px ${mono}`
    ctx.fillText(wrapText(ctx, sub, w - 32, 1)[0] ?? sub, x + 16, y + h - (compact ? 14 : 18))
  }
}

// ============================================================================
// 1. 3D LEARNING CITY (Architectural Scale-Model Maquette + Editorial Ledger)
// ============================================================================

function drawLearningCityMaquettePoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  visualMode: CardVisualMode,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  fillFlatSurface(ctx, w, h, pal)
  const padX = isStory ? 62 : 48
  const contentW = w - padX * 2
  drawRegistrationMarks(ctx, 26, 26, w - 52, h - 52, pal.rule, 10)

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

  // Flat architectural watermark numeral behind the maquette
  ctx.save()
  ctx.fillStyle = pal.watermark
  ctx.font = `700 ${isStory ? 330 : 196}px ${sans}`
  const yrStr = String(input.year)
  const yrw = ctx.measureText(yrStr).width
  ctx.fillText(yrStr, isStory ? (w - yrw) / 2 : w - yrw - 36, isStory ? 570 : 265)
  ctx.restore()

  // Crisp top masthead rule & sharp stamp tag (no rounded pill)
  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 ${isStory ? 16 : 12}px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ARCHIVE ${input.year}`, padX, isStory ? 72 : 44)

  const editionTag =
    input.isPartialYear && input.windowEnd
      ? `MY YEAR ON MATHUA · ${input.windowEnd.slice(0, 10)}`
      : 'MY YEAR ON MATHUA'
  ctx.font = `600 ${isStory ? 12 : 10}px ${mono}`
  const etw = Math.round(ctx.measureText(editionTag).width + (isStory ? 18 : 14))
  drawStampTag(
    ctx,
    w - padX - etw,
    isStory ? 52 : 29,
    editionTag,
    pal.bg,
    pal.textPrimary,
    pal.textPrimary,
    mono,
    isStory ? 12 : 10,
  )

  ctx.fillStyle = pal.ruleStrong
  ctx.fillRect(padX, isStory ? 92 : 58, contentW, 2)

  // Sculpted 3D-framed Profile Picture + Editorial Serif Identity Masthead
  const avR = isStory ? 44 : 30
  const avCx = padX + avR + (isStory ? 22 : 14)
  const avCy = isStory ? 176 : 116
  draw3DLeagueAvatar(ctx, avCx, avCy, avR, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  const nameX = avCx + avR + (isStory ? 42 : 28)
  const nameMaxW = isStory ? padX + contentW - nameX : contentW * 0.44 - (nameX - padX)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 54 : 34}px ${serif}`
  if (ctx.measureText(input.displayName).width > nameMaxW) {
    ctx.font = `700 ${isStory ? 40 : 26}px ${serif}`
  }
  const nameLines = wrapText(ctx, input.displayName, nameMaxW, isStory ? 2 : 1)
  const nameStartY = isStory ? (nameLines.length > 1 ? 156 : 180) : 116
  nameLines.forEach((line, i) => ctx.fillText(line, nameX, nameStartY + i * (isStory ? 48 : 32)))

  const subMeta = [input.archetype?.title, input.level, `${rctx.frameTier} Tier`].filter(Boolean).join('  ·  ').toUpperCase()
  ctx.fillStyle = pal.accentSecondary
  ctx.font = `600 ${isStory ? 14 : 11}px ${mono}`
  ctx.fillText(
    wrapText(ctx, subMeta, nameMaxW, 1)[0] ?? subMeta,
    nameX,
    nameStartY + (nameLines.length - 1) * (isStory ? 48 : 32) + (isStory ? 30 : 22),
  )

  if (isStory) {
    let y = 258
    if (grid) {
      const cityH = 576
      drawArchitecturalMaquette(ctx, 22, y, w - 44, cityH, grid, pal, mono, false)
      y += cityH + 14
      ctx.fillStyle = pal.ruleStrong
      ctx.fillRect(padX, y, contentW, 2)
      y += 28
    }

    if (input.headline) {
      const cols3 = [
        { idx: '01', val: input.headline.net_xp.toLocaleString(), lbl: 'NET XP EARNED', sub: plural(input.headline.days_met_daily_goal, 'goal day'), col: pal.accentPrimary },
        { idx: '02', val: input.headline.concepts_mastered.toLocaleString(), lbl: 'MASTERED', sub: `${input.headline.accuracy_pct}% accuracy`, col: pal.accentTertiary },
        { idx: '03', val: `${input.headline.longest_streak_days}d`, lbl: 'BEST STREAK', sub: `${input.headline.active_days} active UTC days`, col: pal.accentSecondary },
      ]
      const colW = contentW / 3
      cols3.forEach((item, idx) => {
        const cx = padX + idx * colW
        if (idx > 0) {
          ctx.fillStyle = pal.rule
          ctx.fillRect(cx - 14, y + 4, 1.5, 126)
        }
        ctx.fillStyle = item.col
        ctx.font = `600 13px ${mono}`
        ctx.fillText(`${item.idx}  ${item.lbl}`, cx, y + 18)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 ${item.val.length > 6 ? 52 : 64}px ${sans}`
        ctx.fillText(item.val, cx, y + 88)
        ctx.fillStyle = pal.textMuted
        ctx.font = `italic 400 15px ${mono}`
        ctx.fillText(wrapText(ctx, item.sub, colW - 22, 1)[0] ?? item.sub, cx, y + 120)
      })
      y += 162
    }

    if (grid) {
      drawHairlineBox(ctx, padX, y, contentW, 204, pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`FIG. A  —  ${input.year} CONSISTENCY MATRIX (52 WEEKS UTC)`, padX + 22, y + 30)
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cStr = `${input.headline!.consistency_pct}% CONSISTENCY`
        ctx.fillStyle = pal.accentTertiary
        ctx.fillText(cStr, padX + contentW - 22 - ctx.measureText(cStr).width, y + 30)
      }
      drawSharpCalendarStrip(ctx, padX + 22, y + 48, contentW - 44, 138, grid, pal, mono)
      y += 230
    }

    if (input.domains && input.domains.breakdown.length > 0 && y + 110 < h - 180) {
      const top = input.domains.breakdown.slice(0, 4)
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 13px ${mono}`
      ctx.fillText('FIG. B  —  SUBJECT DISTRIBUTION', padX, y + 14)
      const totalWeight = Math.max(1, top.reduce((s, d) => s + d.attempts + d.mastered_in_year * 4, 0))
      let rx = padX
      top.forEach((d, idx) => {
        const segW =
          idx === top.length - 1
            ? padX + contentW - rx
            : Math.max(20, Math.round(((d.attempts + d.mastered_in_year * 4) / totalWeight) * contentW))
        ctx.fillStyle = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
        ctx.fillRect(rx, y + 28, Math.max(4, segW - 4), 14)
        rx += segW
      })

      let lx = padX
      let ly = y + 72
      for (const d of top) {
        const col = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
        const txt = `${domainLabel(d.domain)} (${d.mastered_in_year}m)`
        ctx.font = `600 16px ${sans}`
        const tw = ctx.measureText(txt).width + 34
        if (lx + tw > padX + contentW) {
          lx = padX
          ly += 30
        }
        ctx.fillStyle = col
        ctx.fillRect(lx, ly - 11, 10, 10)
        ctx.fillStyle = pal.textPrimary
        ctx.fillText(txt, lx + 16, ly)
        lx += tw
      }
      y = ly + 42
    }

    // Editorial bottom ledger (FSRS / Proofs / Standing + Italic Serif Archetype Note)
    const remaining = h - 90 - y
    if (remaining >= 145) {
      const cardH = Math.min(204, remaining)
      drawHairlineBox(ctx, padX, y, contentW, cardH, pal, { border: pal.ruleStrong })
      const highlights: { k: string; v: string; c: string }[] = []
      if (input.fsrs && input.fsrs.reviews_completed > 0) {
        highlights.push({ k: 'FSRS RETENTION', v: `${input.fsrs.retention_pct}%`, c: pal.accentSecondary })
      }
      if (input.proofs && input.proofs.reasoning_solved > 0) {
        highlights.push({ k: 'PROOFS SOLVED', v: String(input.proofs.reasoning_solved), c: pal.accentPrimary })
      }
      if (input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0) {
        highlights.push({
          k: 'COHORT STANDING',
          v: `#${input.competitive.annual_rank} · ${(input.competitive.peak_league_tier ?? rctx.frameTier).toUpperCase()}`,
          c: pal.accentWarm,
        })
      } else if (input.headline) {
        highlights.push({ k: 'ACTIVE SOLVING', v: `${input.headline.active_answer_minutes} min`, c: pal.accentTertiary })
      }

      const hCols = Math.max(1, highlights.length)
      const hw = (contentW - 44) / hCols
      highlights.forEach((hi, i) => {
        const hx = padX + 22 + i * hw
        if (i > 0) {
          ctx.fillStyle = pal.rule
          ctx.fillRect(hx - 12, y + 20, 1, 76)
        }
        ctx.fillStyle = hi.c
        ctx.font = `600 12px ${mono}`
        ctx.fillText(hi.k, hx, y + 38)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 32px ${sans}`
        ctx.fillText(wrapText(ctx, hi.v, hw - 18, 1)[0] ?? hi.v, hx, y + 84)
      })
      if (input.archetype && cardH >= 156) {
        ctx.fillStyle = pal.rule
        ctx.fillRect(padX + 22, y + cardH - 58, contentW - 44, 1)
        ctx.fillStyle = pal.textSecondary
        ctx.font = `italic 400 20px ${serif}`
        ctx.fillText(
          wrapText(ctx, `“${input.archetype.tagline}”`, contentW - 44, 1)[0] ?? input.archetype.tagline,
          padX + 22,
          y + cardH - 24,
        )
      }
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE 3D Learning City
  const leftW = Math.floor(contentW * 0.42)
  const rightX = padX + leftW + 24
  const rightW = contentW - leftW - 24
  let ly = 186
  if (input.headline) {
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 11px ${mono}`
    ctx.fillText('01  NET XP EARNED', padX, ly)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 62px ${sans}`
    ctx.fillText(input.headline.net_xp.toLocaleString(), padX, ly + 60)
    ly += 86

    const subStats = [
      { l: 'MASTERED', v: String(input.headline.concepts_mastered), c: pal.accentTertiary },
      { l: 'STREAK', v: `${input.headline.longest_streak_days}d`, c: pal.accentSecondary },
      { l: 'ACCURACY', v: `${input.headline.accuracy_pct}%`, c: pal.accentPrimary },
    ]
    const sw = leftW / 3
    subStats.forEach((st, i) => {
      const sx = padX + i * sw
      if (i > 0) {
        ctx.fillStyle = pal.rule
        ctx.fillRect(sx - 10, ly + 4, 1, 52)
      }
      ctx.fillStyle = st.c
      ctx.font = `600 10px ${mono}`
      ctx.fillText(st.l, sx, ly + 16)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 30px ${sans}`
      ctx.fillText(st.v, sx, ly + 50)
    })
    ly += 80
  }

  if (input.domains && input.domains.breakdown.length > 0) {
    const top = input.domains.breakdown.slice(0, 3)
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    ctx.fillText('TOP SUBJECTS', padX, ly + 8)
    const maxV = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
    let dy = ly + 26
    for (const d of top) {
      const ratio = Math.max(0.08, (d.attempts + d.mastered_in_year * 5) / maxV)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 14px ${sans}`
      ctx.fillText(domainLabel(d.domain), padX, dy + 12)
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 11px ${mono}`
      const meta = `${d.mastered_in_year} mastered`
      ctx.fillText(meta, padX + leftW - ctx.measureText(meta).width, dy + 12)
      ctx.fillStyle = pal.surfaceAlt
      ctx.fillRect(padX, dy + 18, leftW, 6)
      ctx.fillStyle = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
      ctx.fillRect(padX, dy + 18, Math.round(leftW * ratio), 6)
      dy += 34
    }
  }

  if (grid) {
    if (visualMode === 'calendar') {
      drawHairlineBox(ctx, rightX, 114, rightW, h - 174, pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 12px ${mono}`
      ctx.fillText(`${input.year} 52-WEEK CONSISTENCY MATRIX`, rightX + 22, 146)
      drawSharpCalendarStrip(ctx, rightX + 22, 206, rightW - 44, 220, grid, pal, mono)
    } else {
      drawArchitecturalMaquette(ctx, rightX - 10, 86, rightW + 22, h - 134, grid, pal, mono, true)
    }
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 2. CLASSIC BENTO STUDIO (Sharp 0px Swiss Architectural Monograph Edition)
// ============================================================================

function drawClassicMonographPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  visualMode: CardVisualMode,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 48)

  // Double-ruled sharp architectural outer sheet frame
  const inset = isStory ? 24 : 16
  ctx.strokeStyle = pal.ruleStrong
  ctx.lineWidth = 2
  ctx.strokeRect(inset + 0.5, inset + 0.5, w - inset * 2 - 1, h - inset * 2 - 1)
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1
  ctx.strokeRect(inset + 6.5, inset + 6.5, w - (inset + 6) * 2 - 1, h - (inset + 6) * 2 - 1)

  const padX = isStory ? 62 : 48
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

  // Inverted solid-ink header band (Swiss monograph style)
  drawInvertedTextBand(
    ctx,
    padX,
    isStory ? 54 : 34,
    contentW,
    isStory ? 38 : 28,
    `λ MATHUA WRAPPED · ${input.year}`,
    'CLASSIC STUDIO EDITION',
    pal.textPrimary,
    pal.bg,
    mono,
    isStory ? 14 : 11,
  )

  // Sculpted 3D-framed Avatar + Editorial Serif Masthead
  const avR = isStory ? 44 : 28
  const avCx = isStory ? w - padX - avR - 18 : padX + avR + 14
  const avCy = isStory ? 176 : 114
  draw3DLeagueAvatar(ctx, avCx, avCy, avR, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  const nameX = isStory ? padX : avCx + avR + 26
  const nameMaxW = isStory ? contentW - 156 : contentW * 0.54
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 50 : 32}px ${serif}`
  if (ctx.measureText(input.displayName).width > nameMaxW) {
    ctx.font = `700 ${isStory ? 38 : 25}px ${serif}`
  }
  const nLines = wrapText(ctx, input.displayName, nameMaxW, isStory ? 2 : 1)
  const ny = isStory ? (nLines.length > 1 ? 156 : 178) : 114
  nLines.forEach((line, i) => ctx.fillText(line, nameX, ny + i * (isStory ? 48 : 30)))
  const lvlLine = [input.level, input.archetype?.title].filter(Boolean).join(' · ').toUpperCase()
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 ${isStory ? 14 : 11}px ${mono}`
  ctx.fillText(wrapText(ctx, lvlLine, nameMaxW, 1)[0] ?? lvlLine, nameX, ny + (nLines.length - 1) * 48 + (isStory ? 30 : 22))

  if (isStory) {
    let y = 256
    if (grid) {
      drawHairlineBox(ctx, padX, y, contentW, 380, pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`01  ${input.year} 3D LEARNING SKYLINE`, padX + 20, y + 30)
      const statLine = `${input.headline?.active_days ?? grid.activeDays} ACTIVE DAYS · ${input.headline?.longest_streak_days ?? 0}D PEAK STREAK`
      ctx.fillStyle = pal.textMuted
      ctx.fillText(statLine, padX + contentW - 20 - ctx.measureText(statLine).width, y + 30)
      drawArchitecturalMaquette(ctx, padX + 8, y + 36, contentW - 16, 334, grid, pal, mono, true)
      y += 398

      drawHairlineBox(ctx, padX, y, contentW, 208, pal)
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`02  ${input.year} CONSISTENCY MATRIX · 52 WEEKS UTC`, padX + 20, y + 30)
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cs = `${input.headline!.consistency_pct}% CONSISTENCY`
        ctx.fillStyle = pal.accentTertiary
        ctx.fillText(cs, padX + contentW - 20 - ctx.measureText(cs).width, y + 30)
      }
      drawSharpCalendarStrip(ctx, padX + 20, y + 48, contentW - 40, 140, grid, pal, mono)
      y += 226
    }

    if (input.headline) {
      const gap = 16
      const tw = Math.floor((contentW - gap) / 2)
      const th = 132
      drawMonographStatCell(ctx, padX, y, tw, th, '03A', 'Net XP Earned', input.headline.net_xp.toLocaleString(), `${plural(input.headline.days_met_daily_goal, 'goal day')} met`, pal.accentPrimary, pal, mono, sans)
      drawMonographStatCell(ctx, padX + tw + gap, y, tw, th, '03B', 'Concepts Mastered', input.headline.concepts_mastered.toLocaleString(), `${plural(input.headline.total_attempts, 'attempt')} · ${input.headline.accuracy_pct}% acc`, pal.accentTertiary, pal, mono, sans)
      y += th + gap
      drawMonographStatCell(ctx, padX, y, tw, th, '03C', 'Longest UTC Streak', `${input.headline.longest_streak_days}d`, `${plural(input.headline.active_days, 'active day')}`, pal.accentSecondary, pal, mono, sans)
      const hasFsrs = Boolean(input.fsrs && input.fsrs.reviews_completed > 0)
      drawMonographStatCell(
        ctx,
        padX + tw + gap,
        y,
        tw,
        th,
        '03D',
        hasFsrs ? 'FSRS Retention' : 'Active Solving',
        hasFsrs ? `${input.fsrs!.retention_pct}%` : `${input.headline.active_answer_minutes}m`,
        hasFsrs ? `${input.fsrs!.reviews_completed} reviews · ${input.fsrs!.lapses_recovered} recovered` : 'capped solving time',
        pal.accentWarm,
        pal,
        mono,
        sans,
      )
      y += th + 20
    }

    if (input.domains && input.domains.breakdown.length > 0 && y + 180 < h - 84) {
      const top = input.domains.breakdown.slice(0, 4)
      const panelH = 74 + top.length * 52
      drawHairlineBox(ctx, padX, y, contentW, panelH, pal)
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 13px ${mono}`
      ctx.fillText('04  SUBJECT SPECTRUM · TOP DOMAINS', padX + 20, y + 30)
      let dy = y + 58
      const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
      for (const dom of top) {
        const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 18px ${sans}`
        ctx.fillText(domainLabel(dom.domain), padX + 20, dy + 14)
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 13px ${mono}`
        const meta = `${dom.mastered_in_year} mastered · ${dom.attempts} att · ${dom.accuracy_pct}%`
        ctx.fillText(meta, padX + contentW - 20 - ctx.measureText(meta).width, dy + 14)
        drawSegmentedMeter(
          ctx,
          padX + 20,
          dy + 24,
          contentW - 40,
          9,
          ratio,
          domainColor(dom.domain, pal.isLight ? 'light' : 'dark'),
          pal.surfaceAlt,
          28,
        )
        dy += 52
      }
      y += panelH + 18
    }

    if (input.competitive && !input.competitive.hidden_by_privacy && y + 88 < h - 72) {
      const parts = [
        input.competitive.annual_rank > 0 ? `Rank #${input.competitive.annual_rank} (Top ${input.competitive.top_percentile}%)` : null,
        input.competitive.peak_league_tier ? `Peak ${input.competitive.peak_league_tier.toUpperCase()} League` : null,
      ].filter(Boolean)
      if (parts.length > 0) {
        drawHairlineBox(ctx, padX, y, contentW, 88, pal, { border: pal.ruleStrong })
        ctx.fillStyle = pal.accentSecondary
        ctx.font = `600 12px ${mono}`
        ctx.fillText('05  COMPETITIVE STANDING', padX + 20, y + 30)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 24px ${serif}`
        ctx.fillText(parts.join('  ·  '), padX + 20, y + 66)
      }
    }
    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Classic Studio Monograph
  const startY = 162
  const bodyBottom = h - 66
  const bodyH = bodyBottom - startY
  const leftW = Math.floor(contentW * 0.46)
  const rightX = padX + leftW + 18
  const rightW = contentW - leftW - 18
  if (input.headline) {
    const gap = 12
    const tw = Math.floor((leftW - gap) / 2)
    const th = 108
    drawMonographStatCell(ctx, padX, startY, tw, th, '01', 'Net XP', input.headline.net_xp.toLocaleString(), plural(input.headline.active_days, 'active day'), pal.accentPrimary, pal, mono, sans)
    drawMonographStatCell(ctx, padX + tw + gap, startY, tw, th, '02', 'Mastered', input.headline.concepts_mastered.toLocaleString(), `${input.headline.accuracy_pct}% acc`, pal.accentTertiary, pal, mono, sans)
    drawMonographStatCell(ctx, padX, startY + th + gap, tw, th, '03', 'Best Streak', `${input.headline.longest_streak_days}d`, plural(input.headline.days_met_daily_goal, 'goal day'), pal.accentSecondary, pal, mono, sans)
    drawMonographStatCell(ctx, padX + tw + gap, startY + th + gap, tw, th, '04', 'Attempts', input.headline.total_attempts.toLocaleString(), `${input.headline.active_answer_minutes}m active`, pal.accentWarm, pal, mono, sans)
  }
  const domY = startY + 240
  if (input.domains && input.domains.breakdown.length > 0 && domY + 70 <= bodyBottom) {
    drawHairlineBox(ctx, padX, domY, leftW, bodyBottom - domY, pal)
    const top = input.domains.breakdown.slice(0, 3)
    const maxV = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
    let dy = domY + 26
    for (const d of top) {
      const ratio = Math.max(0.08, (d.attempts + d.mastered_in_year * 5) / maxV)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 13px ${sans}`
      ctx.fillText(domainLabel(d.domain), padX + 14, dy)
      drawSegmentedMeter(ctx, padX + 14, dy + 8, leftW - 28, 6, ratio, domainColor(d.domain, pal.isLight ? 'light' : 'dark'), pal.surfaceAlt, 20)
      dy += 34
    }
  }
  if (grid) {
    drawHairlineBox(ctx, rightX, startY, rightW, bodyH, pal, { border: pal.ruleStrong })
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 12px ${mono}`
    ctx.fillText(visualMode === 'calendar' ? `05  ${input.year} CONSISTENCY MATRIX` : `05  ${input.year} 3D LEARNING SKYLINE`, rightX + 18, startY + 28)
    if (visualMode === 'calendar') {
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cs = `${input.headline!.consistency_pct}% CONSISTENCY`
        ctx.fillStyle = pal.accentTertiary
        ctx.fillText(cs, rightX + rightW - 18 - ctx.measureText(cs).width, startY + 28)
      }
      drawSharpCalendarStrip(ctx, rightX + 18, startY + 114, rightW - 36, 200, grid, pal, mono)
      if (input.headline?.longest_streak_start) {
        ctx.fillStyle = pal.accentSecondary
        ctx.font = `600 11px ${mono}`
        ctx.fillText(
          `PEAK STREAK: ${input.headline.longest_streak_start} → ${input.headline.longest_streak_end} (${input.headline.longest_streak_days}D)`,
          rightX + 18,
          startY + bodyH - 22,
        )
      }
    } else {
      drawArchitecturalMaquette(ctx, rightX + 6, startY + 34, rightW - 12, bodyH - 42, grid, pal, mono, true)
    }
  }
  const footY = h - inset - 18
  ctx.fillStyle = pal.rule
  ctx.fillRect(padX, footY - 18, contentW, 1)
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 11px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', padX, footY)
  const monoRight = `λ MATHUA · ${input.year}`
  ctx.fillText(monoRight, padX + contentW - ctx.measureText(monoRight).width, footY)
}

// ============================================================================
// 3. YEAR IN PIXELS (Printed Almanac + Exact Peak Curve + 3D Avatar)
// ============================================================================

function drawCalendarAlmanacPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  fillFlatSurface(ctx, w, h, pal)
  drawRegistrationMarks(ctx, 26, 26, w - 52, h - 52, pal.rule, 10)

  const grid = buildYearCalendarGrid(
    input.year,
    input.activityHeatmap ?? [],
    input.headline?.longest_streak_start,
    input.headline?.longest_streak_end,
  )
  const padX = isStory ? 62 : 48
  const contentW = w - padX * 2
  const activeDays = input.headline?.active_days ?? grid.activeDays
  const consistency = input.headline?.consistency_pct ?? Math.round((activeDays / 365) * 1000) / 10
  const streak = input.headline?.longest_streak_days ?? 0

  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 ${isStory ? 15 : 12}px ${mono}`
  ctx.fillText(`λ MATHUA ALMANAC · YEAR IN PIXELS · ${input.year}`, padX, isStory ? 72 : 44)
  ctx.fillStyle = pal.ruleStrong
  ctx.fillRect(padX, isStory ? 88 : 56, contentW, 2)

  if (isStory) {
    // 3D-framed Avatar cleanly anchoring top-right beside giant active-days numeral
    draw3DLeagueAvatar(ctx, w - padX - 66, 200, 48, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 176px ${sans}`
    const bigNum = String(activeDays)
    ctx.fillText(bigNum, padX - 6, 258)
    const numW = ctx.measureText(bigNum).width

    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 400 32px ${serif}`
    ctx.fillText('active UTC days', padX + numW + 20, 194)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `600 18px ${mono}`
    ctx.fillText(`${consistency}% OF ${input.year}`, padX + numW + 20, 232)
    ctx.fillStyle = pal.accentSecondary
    ctx.fillText(`${streak}-DAY PEAK STREAK`, padX + numW + 20, 260)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 28px ${serif}`
    ctx.fillText(`${input.displayName}`, padX, 318)
    const nameW = ctx.measureText(input.displayName).width
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 16px ${mono}`
    ctx.fillText(`  //  ${input.level.toUpperCase()} · ${rctx.frameTier.toUpperCase()}`, padX + nameW, 318)

    // Sharp 52-week ink almanac matrix
    const calY = 356
    const calH = 408
    drawHairlineBox(ctx, padX, calY, contentW, calH, pal, { border: pal.ruleStrong })
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 13px ${mono}`
    ctx.fillText('PLATE I  —  52-WEEK UTC CONSISTENCY MATRIX', padX + 24, calY + 34)
    if (input.headline?.longest_streak_start) {
      const sTag = `PEAK STREAK: ${input.headline.longest_streak_start} → ${input.headline.longest_streak_end}`
      ctx.fillStyle = pal.accentSecondary
      ctx.fillText(sTag, padX + contentW - 24 - ctx.measureText(sTag).width, calY + 34)
    }

    const cols = Math.max(52, grid.weeks.length)
    const innerPadL = 56
    const innerPadR = 26
    const step = (contentW - innerPadL - innerPadR) / cols
    const gap = Math.max(2, step * 0.2)
    const cellSz = Math.max(6, step - gap)
    const gridTop = calY + 90
    const rowStep = 35

    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    for (const m of grid.monthLabels) {
      const mx = padX + innerPadL + m.weekIndex * step
      if (mx < padX + contentW - 36) ctx.fillText(m.label.toUpperCase(), mx, gridTop - 16)
    }
    for (const d of [
      { row: 1, label: 'MON' },
      { row: 3, label: 'WED' },
      { row: 5, label: 'FRI' },
    ]) {
      ctx.fillText(d.label, padX + 20, gridTop + d.row * rowStep + cellSz * 0.85)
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

    const legY = calY + calH - 22
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 12px ${mono}`
    ctx.fillText('LESS', padX + contentW - 196, legY)
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = pal.heatStops[i]
      ctx.fillRect(padX + contentW - 148 + i * 18, legY - 11, 13, 13)
    }
    ctx.fillStyle = pal.textMuted
    ctx.fillText('MORE', padX + contentW - 56, legY)

    // Plate II: Monthly Momentum Curve (Tufte-inspired hairline chart with drop-line on peak!)
    const waveY = calY + calH + 26
    const waveH = 446
    drawHairlineBox(ctx, padX, waveY, contentW, waveH, pal, { border: pal.ruleStrong })
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 13px ${mono}`
    ctx.fillText('PLATE II  —  MONTHLY MOMENTUM CURVE (VERIFIED ATTEMPTS)', padX + 24, waveY + 34)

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
    const chartL = padX + 46
    const chartR = padX + contentW - 46
    const chartTop = waveY + 104
    const chartBot = waveY + waveH - 64
    const curvePts: [number, number][] = series.map((m, idx) => [
      chartL + (idx / Math.max(1, series.length - 1)) * (chartR - chartL),
      chartBot - (m.attempts / maxAtt) * (chartBot - chartTop),
    ])

    ctx.save()
    // Subtle horizontal reference hairlines
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1
    for (const frac of [0, 0.5, 1]) {
      const gy = chartBot - frac * (chartBot - chartTop)
      ctx.beginPath()
      ctx.moveTo(chartL, gy)
      ctx.lineTo(chartR, gy)
      ctx.stroke()
    }

    // Flat editorial tint fill under curve
    ctx.beginPath()
    ctx.moveTo(chartL, chartBot)
    ctx.lineTo(curvePts[0][0], curvePts[0][1])
    traceSmoothCurve(ctx, curvePts)
    ctx.lineTo(chartR, chartBot)
    ctx.closePath()
    ctx.fillStyle = hexToRgba(pal.accentPrimary, pal.isLight ? 0.14 : 0.22)
    ctx.fill()

    // Crisp ink curve
    ctx.beginPath()
    traceSmoothCurve(ctx, curvePts)
    ctx.strokeStyle = pal.accentPrimary
    ctx.lineWidth = 3.5
    ctx.stroke()

    let peakIdx = 0
    for (let i = 0; i < series.length; i++) {
      if (series[i].attempts > series[peakIdx].attempts) peakIdx = i
      // Small tick mark on x-axis
      ctx.fillStyle = pal.textMuted
      ctx.fillRect(curvePts[i][0] - 0.5, chartBot, 1, 6)
      ctx.font = `500 12px ${mono}`
      const lbl = series[i].label.toUpperCase()
      ctx.fillText(lbl, curvePts[i][0] - ctx.measureText(lbl).width / 2, chartBot + 30)
    }
    if (series[peakIdx].attempts > 0) {
      const [px, py] = curvePts[peakIdx]
      // Crisp vertical drop-line to x-axis
      ctx.strokeStyle = pal.accentSecondary
      ctx.lineWidth = 1.5
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 4])
      ctx.beginPath()
      ctx.moveTo(px, py)
      ctx.lineTo(px, chartBot)
      ctx.stroke()
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])

      // Crisp ringed target dot (zero glow!)
      ctx.beginPath()
      ctx.arc(px, py, 7, 0, Math.PI * 2)
      ctx.fillStyle = pal.accentSecondary
      ctx.fill()
      ctx.strokeStyle = pal.surface
      ctx.lineWidth = 2.5
      ctx.stroke()

      const pkTxt = `PEAK ${series[peakIdx].label.toUpperCase()} · ${series[peakIdx].attempts} ATT`
      ctx.font = `700 14px ${mono}`
      const pkw = ctx.measureText(pkTxt).width
      drawStampTag(
        ctx,
        Math.min(chartR - pkw - 20, Math.max(chartL, px - pkw / 2 - 10)),
        py - 40,
        pkTxt,
        pal.bg,
        pal.accentSecondary,
        pal.accentSecondary,
        mono,
        13,
      )
    }
    ctx.restore()

    // Bottom rhythm KPIs + Editorial Summary Note
    let botY = waveY + waveH + 34
    if (input.headline) {
      const items = [
        { idx: '01', k: 'TOTAL ATTEMPTS', v: input.headline.total_attempts.toLocaleString(), c: pal.accentPrimary },
        { idx: '02', k: 'GOAL DAYS MET', v: String(input.headline.days_met_daily_goal), c: pal.accentTertiary },
        { idx: '03', k: 'ACTIVE SOLVING', v: `${input.headline.active_answer_minutes}m`, c: pal.accentSecondary },
      ]
      const cw = contentW / 3
      items.forEach((it, idx) => {
        const ix = padX + idx * cw
        if (idx > 0) {
          ctx.fillStyle = pal.rule
          ctx.fillRect(ix - 14, botY + 4, 1, 86)
        }
        ctx.fillStyle = it.c
        ctx.font = `600 13px ${mono}`
        ctx.fillText(`${it.idx}  ${it.k}`, ix, botY + 18)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 54px ${sans}`
        ctx.fillText(it.v, ix, botY + 80)
      })
      botY += 122
    }

    if (botY + 140 <= h - 82) {
      drawHairlineBox(ctx, padX, botY, contentW, Math.min(204, h - 86 - botY), pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.accentSecondary
      ctx.font = `600 13px ${mono}`
      ctx.fillText('ALMANAC NOTE', padX + 24, botY + 34)
      const peakM = series[peakIdx]
      const summary =
        peakM && peakM.attempts > 0
          ? `Peaked in ${peakM.label} with ${peakM.attempts} verified attempts and ${input.headline?.accuracy_pct ?? 0}% overall accuracy across ${input.domains?.domains_explored ?? 1} domains.`
          : `Logged ${activeDays} active UTC days with ${input.headline?.accuracy_pct ?? 0}% verified accuracy.`
      ctx.fillStyle = pal.textPrimary
      ctx.font = `italic 400 22px ${serif}`
      wrapText(ctx, summary, contentW - 48, 2).forEach((line, i) => ctx.fillText(line, padX + 24, botY + 76 + i * 32))
      if (input.domains && input.domains.breakdown.length > 0) {
        let px = padX + 24
        for (const d of input.domains.breakdown.slice(0, 3)) {
          const domCol = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
          const pw = drawStampTag(ctx, px, botY + 144, domainLabel(d.domain).toUpperCase(), domCol, pal.bg, domCol, mono, 12)
          px += pw + 10
        }
      }
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Year in Pixels Almanac
  draw3DLeagueAvatar(ctx, w - padX - 46, 108, 32, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 94px ${sans}`
  ctx.fillText(String(activeDays), padX, 148)
  const nw = ctx.measureText(String(activeDays)).width
  ctx.fillStyle = pal.textPrimary
  ctx.font = `italic 400 28px ${serif}`
  ctx.fillText('active UTC days', padX + nw + 18, 112)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `600 14px ${mono}`
  ctx.fillText(`${consistency}% OF ${input.year}  ·  ${streak}-DAY PEAK STREAK  ·  ${input.displayName.toUpperCase()}`, padX + nw + 18, 142)

  drawHairlineBox(ctx, padX, 176, contentW, 388, pal, { border: pal.ruleStrong })
  drawSharpCalendarStrip(ctx, padX + 28, 212, contentW - 56, 286, grid, pal, mono)
  ctx.fillStyle = pal.accentSecondary
  ctx.font = `600 12px ${mono}`
  if (input.headline?.longest_streak_start) {
    ctx.fillText(`HIGHLIGHTED PEAK STREAK: ${input.headline.longest_streak_start} → ${input.headline.longest_streak_end}`, padX + 28, 536)
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 4. THE LEARNING RECEIPT (Serrated Thermal Slip on Matte Desk — Zero Slop!)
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

  // Sharp realistic offset paper shadow on matte desk
  ctx.save()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)'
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
  ctx.fillStyle = '#f6f2e7'
  ctx.fill()
  ctx.strokeStyle = 'rgba(20, 21, 24, 0.22)'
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
  ctx.fillStyle = '#141518'
  let cx = x
  while (cx < x + w - 4) {
    const barW = rand() > 0.62 ? 5 : rand() > 0.3 ? 3 : 1.5
    const gap = rand() > 0.55 ? 4 : 2
    if (cx + barW <= x + w) ctx.fillRect(cx, y, barW, h)
    cx += barW + gap
  }
  ctx.font = `500 14px ${mono}`
  const tw = ctx.measureText(caption).width
  ctx.fillText(caption, x + (w - tw) / 2, y + h + 22)
  ctx.restore()
}

function drawReceiptPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  seed: number,
) {
  const { mono, sans, serif } = rctx
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 56)

  const ink = '#141518'
  const inkMuted = '#57534e'
  const dashLine = (rx: number, ry: number, rw: number) => {
    ctx.save()
    ctx.strokeStyle = '#78716c'
    ctx.lineWidth = 1.4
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

  if (isStory) {
    const recW = 820
    const recH = 1700
    const recX = (w - recW) / 2
    const recY = 96
    drawSerratedReceiptPaper(ctx, recX, recY, recW, recH, 24, 14)

    const px = recX + 56
    const pw = recW - 112

    // Sculpted 3D-framed Avatar Seal centered at top of thermal receipt
    draw3DLeagueAvatar(ctx, recX + recW / 2, recY + 104, 46, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    let y = recY + 210
    ctx.fillStyle = ink
    ctx.font = `700 38px ${sans}`
    const title = 'λ MATHUA RECEIPT'
    ctx.fillText(title, recX + (recW - ctx.measureText(title).width) / 2, y)
    y += 32

    ctx.fillStyle = inkMuted
    ctx.font = `500 16px ${mono}`
    const sub = `${input.year} ANNUAL KNOWLEDGE STATEMENT`
    ctx.fillText(sub, recX + (recW - ctx.measureText(sub).width) / 2, y)
    y += 32
    dashLine(px, y, pw)
    y += 34

    drawRow(px, pw, y, `ORDER #MTH-${input.year}`, input.windowEnd ? input.windowEnd.slice(0, 10) : `${input.year}-12-31`, 17)
    y += 30
    drawRow(px, pw, y, `LEARNER: ${input.displayName.toUpperCase()}`, `${input.level.toUpperCase()} · ${rctx.frameTier.toUpperCase()}`, 17, true)
    if (input.archetype) {
      y += 30
      drawRow(px, pw, y, `IDENTITY: ${input.archetype.title.toUpperCase()}`, 'VERIFIED', 16)
    }
    y += 28
    dashLine(px, y, pw)
    y += 32

    drawRow(px, pw, y, 'QTY  SUBJECT / DOMAIN', 'MAST / ATT', 16, true)
    y += 34
    const doms = input.domains?.breakdown.slice(0, 6) ?? []
    doms.forEach((d, idx) => {
      const qty = String(idx + 1).padStart(2, '0')
      drawRow(px, pw, y, `${qty}   ${domainLabel(d.domain).toUpperCase()}`, `${d.mastered_in_year}M / ${d.attempts}A`, 19)
      y += 38
    })

    y += 6
    dashLine(px, y, pw)
    y += 36

    if (input.headline) {
      drawRow(px, pw, y, 'ACTIVE UTC DAYS', `${input.headline.active_days} DAYS`, 19)
      y += 36
      drawRow(px, pw, y, 'LONGEST STREAK', `${input.headline.longest_streak_days} DAYS`, 19)
      y += 36
      drawRow(px, pw, y, 'VERIFIED ACCURACY', `${input.headline.accuracy_pct}%`, 19)
      y += 36
      drawRow(px, pw, y, 'ACTIVE SOLVING TIME', `${input.headline.active_answer_minutes} MIN`, 19)
      y += 36
    }
    if (input.fsrs && input.fsrs.reviews_completed > 0) {
      drawRow(px, pw, y, 'FSRS-6 RETENTION', `${input.fsrs.retention_pct}% (${input.fsrs.reviews_completed} REV)`, 19)
      y += 36
    }
    if (input.proofs && input.proofs.reasoning_solved > 0) {
      drawRow(px, pw, y, 'REASONING LAB PROOFS', `${input.proofs.reasoning_solved} SOLVED`, 19)
      y += 36
    }
    if (input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0) {
      drawRow(px, pw, y, 'COHORT STANDING', `RANK #${input.competitive.annual_rank}`, 19)
      y += 36
    }

    y += 10
    dashLine(px, y, pw)
    y += 44

    drawRow(px, pw, y, 'CONCEPTS MASTERED', String(input.headline?.concepts_mastered ?? 0), 24, true)
    y += 44
    drawRow(px, pw, y, 'TOTAL NET XP', (input.headline?.net_xp ?? 0).toLocaleString(), 32, true)
    y += 40
    dashLine(px, y, pw)
    y += 32

    // Crisp rubber-stamped verification box (ZERO AI sparkles!)
    const stampY = Math.min(y + 10, recY + recH - 302)
    ctx.save()
    ctx.strokeStyle = ink
    ctx.lineWidth = 2.2
    ctx.strokeRect(px, stampY, pw, 96)
    ctx.strokeStyle = '#78716c'
    ctx.lineWidth = 1
    ctx.strokeRect(px + 5, stampY + 5, pw - 10, 86)
    ctx.fillStyle = ink
    ctx.font = `700 17px ${mono}`
    const stampH = `[ VERIFIED ${input.year} LEARNING RECORD ]`
    ctx.fillText(stampH, recX + (recW - ctx.measureText(stampH).width) / 2, stampY + 38)
    ctx.fillStyle = inkMuted
    ctx.font = `500 15px ${mono}`
    const stampSub = `TIER: ${rctx.frameTier.toUpperCase()}  ·  CONSISTENCY: ${input.headline?.consistency_pct ?? 0}%  ·  RETAIN FOR RECORDS`
    ctx.fillText(stampSub, recX + (recW - ctx.measureText(stampSub).width) / 2, stampY + 68)
    ctx.restore()

    const bcY = recY + recH - 168
    drawReceiptBarcode(
      ctx,
      px + 48,
      bcY,
      pw - 96,
      90,
      seed,
      `MTH-${input.year}-${String(input.headline?.net_xp ?? 0).padStart(6, '0')}-${String(input.headline?.active_days ?? 0).padStart(3, '0')}`,
      mono,
    )

    drawFooterBar(ctx, w, h, 62, input.year, true, pal, mono)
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
  ctx.font = `500 13px ${mono}`
  ctx.fillText(`${input.year} STATEMENT · ${input.displayName.toUpperCase()}`, px, y + 24)
  y += 42
  dashLine(px, y, pw)
  y += 28
  for (const d of (input.domains?.breakdown ?? []).slice(0, 4)) {
    drawRow(px, pw, y, domainLabel(d.domain).toUpperCase(), `${d.mastered_in_year}M / ${d.attempts}A`, 14)
    y += 28
  }
  y += 6
  dashLine(px, y, pw)
  y += 30
  if (input.headline) {
    drawRow(px, pw, y, 'ACTIVE DAYS / STREAK', `${input.headline.active_days}D / ${input.headline.longest_streak_days}D`, 14)
    y += 26
    drawRow(px, pw, y, 'ACCURACY', `${input.headline.accuracy_pct}%`, 14)
    y += 26
    drawRow(px, pw, y, 'TOTAL NET XP', input.headline.net_xp.toLocaleString(), 20, true)
  }
  drawReceiptBarcode(ctx, px + 24, recY + recH - 114, pw - 48, 56, seed, `MTH-${input.year}-VERIFIED`, mono)

  const rx = recX + recW + 52
  const rw = w - rx - 48
  draw3DLeagueAvatar(ctx, rx + 54, 128, 38, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })
  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 12px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ${input.year}`, rx, 224)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 46px ${serif}`
  wrapText(ctx, input.displayName, rw, 2).forEach((line, i) => ctx.fillText(line, rx, 278 + i * 50))
  if (input.archetype) {
    ctx.fillStyle = pal.accentSecondary
    ctx.font = `600 16px ${mono}`
    ctx.fillText(input.archetype.title.toUpperCase(), rx, 386)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `italic 400 19px ${serif}`
    wrapText(ctx, input.archetype.tagline, rw, 3).forEach((line, i) => ctx.fillText(line, rx, 422 + i * 26))
  }
  const recFootY = h - 22
  ctx.fillStyle = pal.rule
  ctx.fillRect(rx, recFootY - 18, rw, 1)
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 11px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', rx, recFootY)
  const recRight = `λ MATHUA · ${input.year}`
  ctx.fillText(recRight, rx + rw - ctx.measureText(recRight).width, recFootY)
}

// ============================================================================
// 5. SPECIMEN PLATE (Museum / Archival Press Collector Card — Zero Holo Slop!)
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
    proof_builder: 'PROOF',
    problem_solver: 'SOLVER',
    foundation_architect: 'FOUND.',
    explorer: 'EXPLORE',
    consistent_learner: 'STREAK',
    deep_thinker: 'DEPTH',
    mathematical_generalist: 'POLY',
  }
  const axes = Object.entries(metrics).slice(0, 7)
  if (axes.length < 3) return
  const n = axes.length

  ctx.save()
  // Concentric technical webs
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
    ctx.lineWidth = 1
    ctx.stroke()
  }

  // Axis spokes + crisp labels
  ctx.font = `600 ${radius > 100 ? 11 : 10}px ${mono}`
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
    const lx = cx + Math.cos(ang) * (radius + 20)
    const ly = cy + Math.sin(ang) * (radius + 16)
    const lbl = shortLabels[k] ?? k.slice(0, 6).toUpperCase()
    const tw = ctx.measureText(lbl).width
    ctx.fillStyle = pal.textSecondary
    ctx.fillText(lbl, Math.cos(ang) < -0.2 ? lx - tw : Math.cos(ang) > 0.2 ? lx : lx - tw / 2, ly + 4)
  }

  // Flat architectural fill + crisp inked perimeter + vertex dots
  ctx.beginPath()
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
  ctx.closePath()
  ctx.fillStyle = hexToRgba(pal.accentPrimary, pal.isLight ? 0.18 : 0.26)
  ctx.fill()
  ctx.strokeStyle = pal.accentPrimary
  ctx.lineWidth = 2.2
  ctx.stroke()

  for (const [px, py] of pts) {
    ctx.fillStyle = pal.accentSecondary
    ctx.fillRect(px - 3, py - 3, 6, 6)
  }
  ctx.restore()
}

function drawSpecimenPlateCard(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  seed: number,
) {
  const { mono, sans, serif } = rctx
  const arch = input.archetype!
  fillFlatSurface(ctx, w, h, pal)

  const m = isStory ? 38 : 22
  const cw = w - m * 2
  const ch = h - m * 2

  // Museum specimen double-ruled frame + crop marks (ZERO rainbow foil border!)
  drawRegistrationMarks(ctx, m - 14, m - 14, cw + 28, ch + 28, pal.rule, 10)
  ctx.strokeStyle = pal.ruleStrong
  ctx.lineWidth = 2.5
  ctx.strokeRect(m + 0.5, m + 0.5, cw - 1, ch - 1)
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1
  ctx.strokeRect(m + 8.5, m + 8.5, cw - 17, ch - 17)

  const rarity =
    input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0
      ? `RANK #${input.competitive.annual_rank} · ${rctx.frameTier.toUpperCase()}`
      : arch.is_light_fallback
        ? 'EARLY EDITION'
        : `EDITION ${input.year} · ${rctx.frameTier.toUpperCase()}`

  const px = m + (isStory ? 44 : 30)
  const pw = cw - (isStory ? 88 : 60)

  if (isStory) {
    drawInvertedTextBand(
      ctx,
      px,
      m + 34,
      pw,
      40,
      `λ MATHUA SPECIMEN · PLATE NO. ${String(seed % 999).padStart(3, '0')}`,
      rarity,
      pal.textPrimary,
      pal.bg,
      mono,
      14,
    )

    // Large Editorial Italic Serif Archetype Headline
    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 700 66px ${serif}`
    const titleLines = wrapText(ctx, arch.title, pw, 2)
    titleLines.forEach((line, i) => ctx.fillText(line, px, m + 150 + i * 68))
    const afterTitleY = m + 150 + (titleLines.length - 1) * 68
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 18px ${mono}`
    ctx.fillText(`${input.displayName.toUpperCase()}  //  ${input.level.toUpperCase()}`, px, afterTitleY + 38)

    // MUSEUM SPECIMEN PORTRAIT PLATE (Drafted compass medallion + real 3D LeagueAvatar!)
    const winY = afterTitleY + 60
    const winH = 548
    drawHairlineBox(ctx, px, winY, pw, winH, pal, { border: pal.ruleStrong })

    const winCx = px + pw / 2
    const winCy = winY + 236

    // Crisp drafted circular compass-rose ticks behind avatar (ZERO floating low-poly crystals!)
    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(winCx, winCy, 204, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(winCx, winCy, 186, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 36; i++) {
      const a = (i * 10 * Math.PI) / 180
      const major = i % 3 === 0
      const rIn = major ? 186 : 194
      ctx.beginPath()
      ctx.moveTo(winCx + Math.cos(a) * rIn, winCy + Math.sin(a) * rIn)
      ctx.lineTo(winCx + Math.cos(a) * 204, winCy + Math.sin(a) * 204)
      ctx.strokeStyle = major ? pal.ruleStrong : pal.rule
      ctx.lineWidth = major ? 1.4 : 0.8
      ctx.stroke()
    }
    // Horizontal and vertical specimen axis hairlines
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(px + 28, winCy)
    ctx.lineTo(winCx - 216, winCy)
    ctx.moveTo(winCx + 216, winCy)
    ctx.lineTo(px + pw - 28, winCy)
    ctx.stroke()

    ctx.fillStyle = pal.textMuted
    ctx.font = `500 12px ${mono}`
    ctx.fillText('FIG. 01', px + 22, winY + 30)
    const coord = `TIER ${rctx.frameTier.toUpperCase()} · ${input.year}`
    ctx.fillText(coord, px + pw - 22 - ctx.measureText(coord).width, winY + 30)
    ctx.restore()

    // CENTERPIECE: Learner's real Profile Picture inside Mathua's sculpted 3D Level/League Frame
    draw3DLeagueAvatar(ctx, winCx, winCy, 114, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: `${rctx.frameTier} · ${input.level}`,
    })

    ctx.fillStyle = pal.textSecondary
    ctx.font = `italic 400 22px ${serif}`
    const tagLines = wrapText(ctx, `“${arch.tagline}”`, pw - 72, 2)
    tagLines.forEach((line, i) => {
      const tw = ctx.measureText(line).width
      ctx.fillText(line, px + (pw - tw) / 2, winY + winH - 54 + i * 28)
    })

    // Middle Data Plates: Left 7-Axis Drafted Radar, Right Segmented Industrial Meters
    const statsY = winY + winH + 24
    const statsH = 446
    const leftW = Math.floor(pw * 0.48)
    const rightX = px + leftW + 20
    const rightW = pw - leftW - 20

    drawHairlineBox(ctx, px, statsY, leftW, statsH, pal)
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
    ctx.fillText('FIG. 02  —  DIMENSIONAL PROFILE', px + 18, statsY + 30)
    if (arch.supporting_metrics) {
      drawDraftedRadar(ctx, px + leftW / 2, statsY + statsH / 2 + 16, 118, arch.supporting_metrics, pal, mono)
    }

    drawHairlineBox(ctx, rightX, statsY, rightW, statsH, pal)
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
    ctx.fillText('FIG. 03  —  MEASURED INDICES', rightX + 20, statsY + 30)
    const powers = [
      { lbl: 'NET XP', val: (input.headline?.net_xp ?? 0).toLocaleString(), pct: Math.min(1, (input.headline?.net_xp ?? 0) / 10000), col: pal.accentPrimary },
      { lbl: 'ACCURACY', val: `${input.headline?.accuracy_pct ?? 0}%`, pct: (input.headline?.accuracy_pct ?? 0) / 100, col: pal.accentTertiary },
      { lbl: 'CONSISTENCY', val: `${input.headline?.active_days ?? 0}d`, pct: Math.min(1, (input.headline?.active_days ?? 0) / 180), col: pal.accentSecondary },
      { lbl: 'FSRS RECALL', val: `${input.fsrs?.retention_pct ?? 0}%`, pct: (input.fsrs?.retention_pct ?? 0) / 100, col: pal.accentWarm },
      { lbl: 'MASTERED', val: String(input.headline?.concepts_mastered ?? 0), pct: Math.min(1, (input.headline?.concepts_mastered ?? 0) / 25), col: pal.textPrimary },
    ]
    let py = statsY + 70
    for (const p of powers) {
      ctx.fillStyle = pal.textSecondary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(p.lbl, rightX + 20, py)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 18px ${sans}`
      ctx.fillText(p.val, rightX + rightW - 20 - ctx.measureText(p.val).width, py)
      drawSegmentedMeter(ctx, rightX + 20, py + 12, rightW - 40, 11, Math.max(0.06, p.pct), p.col, pal.surfaceAlt, 20)
      py += 72
    }

    // Lower Archival Specimen Notes & Secondary Traits (ZERO sparkles or rounded pills!)
    const traitY = statsY + statsH + 22
    const traitH = Math.max(166, m + ch - 82 - traitY)
    drawHairlineBox(ctx, px, traitY, pw, traitH, pal, { border: pal.ruleStrong })
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `700 13px ${mono}`
    ctx.fillText('ARCHIVAL CLASSIFICATION & EVIDENCE', px + 22, traitY + 32)

    if (arch.secondary_strengths && arch.secondary_strengths.length > 0) {
      let sx = px + 22
      arch.secondary_strengths.slice(0, 3).forEach((s, i) => {
        const spw = drawStampTag(
          ctx,
          sx,
          traitY + 46,
          `0${i + 1}  ${s.toUpperCase()}`,
          pal.accentTertiary,
          pal.bg,
          pal.accentTertiary,
          mono,
          12,
        )
        sx += spw + 10
      })
    }
    ctx.fillStyle = pal.textPrimary
    ctx.font = `400 20px ${serif}`
    wrapText(ctx, arch.evidence, pw - 44, 2).forEach((line, i) => {
      ctx.fillText(line, px + 22, traitY + 110 + i * 28)
    })

    // Compact 3-column archival specimen summary ledger to balance the lower plate
    if (traitH >= 280 && input.headline) {
      const ledgerY = traitY + 178
      ctx.fillStyle = pal.rule
      ctx.fillRect(px + 22, ledgerY, pw - 44, 1)
      const cols = [
        { k: 'ACTIVE DAYS', v: `${input.headline.active_days} UTC` },
        { k: 'PEAK STREAK', v: `${input.headline.longest_streak_days} DAYS` },
        {
          k: 'TOP SUBJECT',
          v: input.domains?.top_domain ? prettyDomainName(input.domains.top_domain).toUpperCase() : input.level.toUpperCase(),
        },
      ]
      const cw3 = (pw - 44) / 3
      cols.forEach((col, i) => {
        const cx = px + 22 + i * cw3
        if (i > 0) {
          ctx.fillStyle = pal.rule
          ctx.fillRect(cx - 12, ledgerY + 14, 1, 64)
        }
        ctx.fillStyle = pal.textMuted
        ctx.font = `600 12px ${mono}`
        ctx.fillText(col.k, cx, ledgerY + 32)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 24px ${sans}`
        ctx.fillText(wrapText(ctx, col.v, cw3 - 20, 1)[0] ?? col.v, cx, ledgerY + 68)
      })
    }

    const topAch = collectAchievementsList(input.achievements)[0]
    if (topAch && traitH >= 186) {
      ctx.fillStyle = pal.rule
      ctx.fillRect(px + 22, traitY + traitH - 50, pw - 44, 1)
      ctx.fillStyle = pal.accentSecondary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`NOTABLE RECORD — ${topAch.title.toUpperCase()}: ${topAch.value}`, px + 22, traitY + traitH - 22)
    }

    ctx.fillStyle = pal.textMuted
    ctx.font = `600 13px ${mono}`
    ctx.fillText(`MTH-${input.year}-ARCHIVE-SPECIMEN`, px, m + ch - 30)
    const wm = 'mathua.com/wrapped · Mastery-gated adaptive learning'
    ctx.fillText(wm, m + cw - 44 - ctx.measureText(wm).width, m + ch - 30)
    return
  }

  // LANDSCAPE Specimen Plate
  const winW = 356
  drawHairlineBox(ctx, px, m + 28, winW, ch - 56, pal, { border: pal.ruleStrong })
  ctx.save()
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(px + winW / 2, m + ch / 2 - 22, 134, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  draw3DLeagueAvatar(ctx, px + winW / 2, m + ch / 2 - 22, 88, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
    badgeText: rctx.frameTier,
  })
  ctx.fillStyle = pal.textMuted
  ctx.font = `600 11px ${mono}`
  ctx.fillText(rarity, px + (winW - ctx.measureText(rarity).width) / 2, m + ch - 44)

  const rx = px + winW + 32
  const rw = m + cw - 30 - rx
  drawInvertedTextBand(ctx, rx, m + 28, rw, 30, `λ MATHUA SPECIMEN · ${input.year}`, `NO. ${String(seed % 999).padStart(3, '0')}`, pal.textPrimary, pal.bg, mono, 11)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `italic 700 44px ${serif}`
  ctx.fillText(wrapText(ctx, arch.title, rw, 1)[0] ?? arch.title, rx, m + 114)
  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 14px ${mono}`
  ctx.fillText(`${input.displayName.toUpperCase()}  //  ${input.level.toUpperCase()}`, rx, m + 146)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `italic 400 18px ${serif}`
  wrapText(ctx, arch.tagline, rw, 2).forEach((line, i) => ctx.fillText(line, rx, m + 188 + i * 26))

  if (arch.supporting_metrics) {
    drawDraftedRadar(ctx, rx + rw - 134, m + ch - 178, 90, arch.supporting_metrics, pal, mono)
  }
  const miniStats = [
    `01  NET XP: ${(input.headline?.net_xp ?? 0).toLocaleString()}`,
    `02  MASTERED: ${input.headline?.concepts_mastered ?? 0}`,
    `03  ACCURACY: ${input.headline?.accuracy_pct ?? 0}%`,
    `04  STREAK: ${input.headline?.longest_streak_days ?? 0} DAYS`,
  ]
  ctx.font = `600 14px ${mono}`
  miniStats.forEach((s, i) => {
    ctx.fillStyle = i % 2 === 0 ? pal.textPrimary : pal.accentPrimary
    ctx.fillText(s, rx, m + 284 + i * 34)
  })
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 11px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', rx, m + ch - 28)
}

// ============================================================================
// 6. SWISS EDITORIAL PRINT (Risograph Overprint + Registration Marks + 3D Avatar)
// ============================================================================

function drawSwissRisographPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  fillFlatSurface(ctx, w, h, pal)
  drawRegistrationMarks(ctx, 28, 28, w - 56, h - 56, pal.ruleStrong, 12)

  const padX = isStory ? 62 : 48
  const contentW = w - padX * 2
  const inkA = pal.accentPrimary
  const inkB = pal.accentSecondary
  const inkC = pal.accentTertiary
  const inkD = pal.accentWarm

  // Authentic 2-plate risograph slight misregistration on colossal year
  const yrStr = String(input.year)
  const yrFont = isStory ? 330 : 206
  ctx.save()
  ctx.font = `700 ${yrFont}px ${sans}`
  ctx.fillStyle = hexToRgba(inkB, pal.isLight ? 0.30 : 0.34)
  ctx.fillText(yrStr, padX - 8 + 8, isStory ? 284 + 6 : 180 + 4)
  ctx.fillStyle = inkA
  ctx.fillText(yrStr, padX - 8, isStory ? 284 : 180)
  ctx.restore()

  const ruleY = isStory ? 318 : 206
  ctx.fillStyle = pal.ruleStrong
  ctx.fillRect(padX, ruleY, contentW, 5)

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 18 : 13}px ${mono}`
  ctx.fillText('λ MATHUA ARCHIVE · EDITION 01', padX, ruleY + (isStory ? 36 : 24))
  const rightMeta = `${input.displayName.toUpperCase()} // ${input.level.toUpperCase()}`
  ctx.fillText(rightMeta, padX + contentW - ctx.measureText(rightMeta).width, ruleY + (isStory ? 36 : 24))

  ctx.fillStyle = pal.rule
  ctx.fillRect(padX, ruleY + (isStory ? 54 : 36), contentW, 1.5)

  const doms = (input.domains?.breakdown ?? []).slice(0, 4)
  const circleColors = [inkA, inkB, inkC, inkD]

  if (isStory) {
    const artTop = ruleY + 84
    const artH = 650
    const cx0 = w * 0.5
    const cy0 = artTop + artH * 0.48
    const maxW = Math.max(1, ...doms.map((d) => d.attempts + d.mastered_in_year * 5))
    const offsets: [number, number][] = [
      [-120, -40],
      [115, -18],
      [-55, 130],
      [135, 125],
    ]

    doms.forEach((d, idx) => {
      const ratio = Math.max(0.36, Math.sqrt((d.attempts + d.mastered_in_year * 5) / maxW))
      const r = Math.round(ratio * 212)
      const [ox, oy] = offsets[idx] ?? [0, 0]
      const col = circleColors[idx % circleColors.length]
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx0 + ox, cy0 + oy, r, 0, Math.PI * 2)
      ctx.fillStyle = hexToRgba(col, pal.isLight ? 0.22 : 0.26)
      ctx.fill()
      drawHalftoneCircle(ctx, cx0 + ox, cy0 + oy, r * 0.92, hexToRgba(col, pal.isLight ? 0.55 : 0.5), 11)
      ctx.strokeStyle = col
      ctx.lineWidth = 2.2
      ctx.stroke()
      ctx.restore()
    })

    let ly = artTop + 26
    doms.forEach((d, idx) => {
      ctx.fillStyle = circleColors[idx % circleColors.length]
      ctx.font = `700 15px ${mono}`
      ctx.fillText(`0${idx + 1} · ${domainLabel(d.domain).toUpperCase()} (${d.mastered_in_year}M)`, padX, ly)
      ly += 28
    })

    const gridY = artTop + artH + 20
    ctx.fillStyle = pal.ruleStrong
    ctx.fillRect(padX, gridY, contentW, 4)

    const figs = [
      { fig: 'FIG. 01', lbl: 'NET XP EARNED', val: (input.headline?.net_xp ?? 0).toLocaleString(), col: inkA },
      { fig: 'FIG. 02', lbl: 'CONCEPTS MASTERED', val: String(input.headline?.concepts_mastered ?? 0), col: inkB },
      { fig: 'FIG. 03', lbl: 'ACTIVE UTC DAYS', val: `${input.headline?.active_days ?? 0}d`, col: inkC },
      { fig: 'FIG. 04', lbl: 'PEAK STREAK', val: `${input.headline?.longest_streak_days ?? 0}d`, col: inkD },
    ]
    const colW = contentW / 2
    figs.forEach((f, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const fx = padX + col * colW
      const fy = gridY + 34 + row * 204
      if (col === 1) {
        ctx.fillStyle = pal.rule
        ctx.fillRect(fx - 20, fy - 12, 1.5, 174)
      }
      if (row === 1) {
        ctx.fillStyle = pal.rule
        ctx.fillRect(padX, fy - 24, contentW, 1.5)
      }
      ctx.fillStyle = f.col
      ctx.font = `700 15px ${mono}`
      ctx.fillText(`${f.fig} — ${f.lbl}`, fx, fy + 16)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 84px ${sans}`
      ctx.fillText(f.val, fx, fy + 112)
    })

    // Swiss Editorial Colophon with Sculpted 3D-framed Avatar Seal
    const archY = gridY + 456
    ctx.fillStyle = pal.ruleStrong
    ctx.fillRect(padX, archY, contentW, 2.5)

    draw3DLeagueAvatar(ctx, padX + contentW - 72, archY + 106, 48, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
    })

    ctx.fillStyle = inkA
    ctx.font = `700 15px ${mono}`
    ctx.fillText('ARCHETYPE CLASSIFICATION // VERIFIED LEARNER', padX, archY + 40)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 700 48px ${serif}`
    ctx.fillText(input.archetype?.title ?? input.displayName, padX, archY + 102)
    if (input.archetype) {
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 19px ${sans}`
      ctx.fillText(wrapText(ctx, input.archetype.tagline, contentW - 184, 1)[0] ?? input.archetype.tagline, padX, archY + 146)
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Swiss Editorial Print
  const leftW = Math.floor(contentW * 0.5)
  const rightX = padX + leftW + 30
  const rightW = contentW - leftW - 30
  const maxW = Math.max(1, ...doms.map((d) => d.attempts + d.mastered_in_year * 5))
  const cOffsets: [number, number][] = [
    [-70, -25],
    [65, -10],
    [-20, 68],
    [76, 62],
  ]
  const cx0 = rightX + rightW / 2
  const cy0 = 415
  doms.forEach((d, idx) => {
    const ratio = Math.max(0.4, Math.sqrt((d.attempts + d.mastered_in_year * 5) / maxW))
    const r = Math.round(ratio * 108)
    const [ox, oy] = cOffsets[idx] ?? [0, 0]
    const col = circleColors[idx % circleColors.length]
    ctx.beginPath()
    ctx.arc(cx0 + ox, cy0 + oy, r, 0, Math.PI * 2)
    ctx.fillStyle = hexToRgba(col, 0.24)
    ctx.fill()
    drawHalftoneCircle(ctx, cx0 + ox, cy0 + oy, r * 0.9, hexToRgba(col, 0.5), 9)
  })
  draw3DLeagueAvatar(ctx, w - padX - 52, 108, 36, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  const figsL = [
    { fig: 'FIG. 01 · NET XP', val: (input.headline?.net_xp ?? 0).toLocaleString(), col: inkA },
    { fig: 'FIG. 02 · MASTERED', val: String(input.headline?.concepts_mastered ?? 0), col: inkB },
    { fig: 'FIG. 03 · ACTIVE DAYS', val: `${input.headline?.active_days ?? 0}d`, col: inkC },
    { fig: 'FIG. 04 · PEAK STREAK', val: `${input.headline?.longest_streak_days ?? 0}d`, col: inkD },
  ]
  const cw2 = leftW / 2
  figsL.forEach((f, idx) => {
    const fx = padX + (idx % 2) * cw2
    const fy = 286 + Math.floor(idx / 2) * 134
    ctx.fillStyle = f.col
    ctx.font = `700 12px ${mono}`
    ctx.fillText(f.fig, fx, fy)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 56px ${sans}`
    ctx.fillText(f.val, fx, fy + 64)
  })
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 7. HALL OF MILESTONES (Engraved Academic Certificate — Zero Sun-Rays!)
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
  isStory: boolean,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  fillFlatSurface(ctx, w, h, pal)
  const items = collectAchievementsList(input.achievements)
  const hero = items[0]
  const padX = isStory ? 72 : 54
  const contentW = w - padX * 2

  // Engraved sharp double hairline certificate border + corner L-brackets
  const inset = isStory ? 30 : 20
  ctx.strokeStyle = pal.ruleStrong
  ctx.lineWidth = 2
  ctx.strokeRect(inset + 0.5, inset + 0.5, w - inset * 2 - 1, h - inset * 2 - 1)
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1
  ctx.strokeRect(inset + 8.5, inset + 8.5, w - (inset + 8) * 2 - 1, h - (inset + 8) * 2 - 1)
  drawCornerBrackets(ctx, inset + 16, inset + 16, w - (inset + 16) * 2, h - (inset + 16) * 2, pal.accentSecondary, isStory ? 28 : 18)

  if (isStory) {
    ctx.fillStyle = pal.accentSecondary
    ctx.font = `600 15px ${mono}`
    const topStr = `λ MATHUA ARCHIVE · CERTIFICATE OF MILESTONES · ${input.year}`
    ctx.fillText(topStr, (w - ctx.measureText(topStr).width) / 2, 100)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 44px ${serif}`
    ctx.fillText(input.displayName, (w - ctx.measureText(input.displayName).width) / 2, 162)

    // Centered crisp engraved rings + 3D LeagueAvatar Seal
    const avY = 366
    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(w / 2, avY, 178, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(padX, avY)
    ctx.lineTo(w / 2 - 194, avY)
    ctx.moveTo(w / 2 + 194, avY)
    ctx.lineTo(padX + contentW, avY)
    ctx.stroke()
    ctx.restore()

    draw3DLeagueAvatar(ctx, w / 2, avY, 102, {
      displayName: input.displayName,
      tier: rctx.frameTier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: `${rctx.frameTier} · ${input.level}`,
    })

    let y = 576
    if (hero) {
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `700 15px ${mono}`
      const hTitle = `CITATION 01  —  ${hero.title.toUpperCase()}`
      ctx.fillText(hTitle, (w - ctx.measureText(hTitle).width) / 2, y)
      y += 66

      ctx.fillStyle = pal.textPrimary
      ctx.font = `italic 700 62px ${serif}`
      const valLines = wrapText(ctx, hero.value, contentW, 2)
      valLines.forEach((line, i) => {
        ctx.fillText(line, (w - ctx.measureText(line).width) / 2, y + i * 68)
      })
      y += valLines.length * 68 + 14

      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 20px ${sans}`
      wrapText(ctx, hero.detail, contentW - 60, 2).forEach((line, i) => {
        ctx.fillText(line, (w - ctx.measureText(line).width) / 2, y + i * 28)
      })
      y += 78
    }

    ctx.fillStyle = pal.ruleStrong
    ctx.fillRect(padX, y, contentW, 2.5)
    y += 38

    const rest = items.slice(1, 7)
    rest.forEach((item, idx) => {
      if (y > h - 110) return
      const valDisplay =
        item.domain && item.value.toLowerCase() === item.domain.toLowerCase()
          ? prettyDomainName(item.domain)
          : item.value
      const num = String(idx + 2).padStart(2, '0')
      ctx.fillStyle = pal.accentSecondary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`${num}  ${item.title.toUpperCase()}`, padX, y)
      if (item.date) {
        ctx.fillStyle = pal.textMuted
        ctx.fillText(item.date, padX + contentW - ctx.measureText(item.date).width, y)
      }
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 32px ${serif}`
      ctx.fillText(wrapText(ctx, valDisplay, contentW, 1)[0] ?? valDisplay, padX, y + 40)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 16px ${sans}`
      ctx.fillText(wrapText(ctx, item.detail, contentW, 1)[0] ?? item.detail, padX, y + 68)
      ctx.fillStyle = pal.rule
      ctx.fillRect(padX, y + 86, contentW, 1)
      y += 116
    })

    const certFootY = h - inset - 46
    ctx.fillStyle = pal.rule
    ctx.fillRect(padX, certFootY - 26, contentW, 1)
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 14px ${mono}`
    ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', padX, certFootY)
    const certRight = `λ MATHUA · ${input.year}`
    ctx.fillText(certRight, padX + contentW - ctx.measureText(certRight).width, certFootY)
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
  ctx.fillStyle = pal.accentSecondary
  ctx.font = `600 12px ${mono}`
  ctx.fillText(`λ CERTIFICATE OF MILESTONES · ${input.year} · ${input.displayName.toUpperCase()}`, rx, 76)
  if (hero) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
    ctx.fillText(`01  ${hero.title.toUpperCase()}`, rx, 114)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 700 44px ${serif}`
    ctx.fillText(wrapText(ctx, hero.value, rw, 1)[0] ?? hero.value, rx, 166)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 17px ${sans}`
    ctx.fillText(wrapText(ctx, hero.detail, rw, 1)[0] ?? hero.detail, rx, 200)
  }
  ctx.fillStyle = pal.ruleStrong
  ctx.fillRect(rx, 228, rw, 2)

  const restL = items.slice(1, 5)
  const colW = rw / 2
  restL.forEach((item, idx) => {
    const cx = rx + (idx % 2) * colW
    const cy = 272 + Math.floor(idx / 2) * 134
    const valDisplay =
      item.domain && item.value.toLowerCase() === item.domain.toLowerCase()
        ? prettyDomainName(item.domain)
        : item.value
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 11px ${mono}`
    ctx.fillText(`0${idx + 2}  ${item.title.toUpperCase()}`, cx, cy)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 28px ${serif}`
    ctx.fillText(wrapText(ctx, valDisplay, colW - 22, 1)[0] ?? valDisplay, cx, cy + 36)
    ctx.fillStyle = pal.textMuted
    ctx.font = `400 12px ${mono}`
    ctx.fillText(wrapText(ctx, item.date || item.detail, colW - 22, 1)[0] ?? '', cx, cy + 62)
  })
  const certLandFootY = h - inset - 22
  ctx.fillStyle = pal.rule
  ctx.fillRect(rx, certLandFootY - 18, rw, 1)
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 11px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', rx, certLandFootY)
  const certLandRight = `λ MATHUA · ${input.year}`
  ctx.fillText(certLandRight, rx + rw - ctx.measureText(certLandRight).width, certLandFootY)
}

// ============================================================================
// 8. EVOLUTION ARC (Technical Elevation Diagram — Zero Neon Flow Slop!)
// ============================================================================

function drawEvolutionElevationPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  const tr = input.transformation!
  const metrics = (tr.metrics ?? []).slice(0, 4)
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 48)
  drawRegistrationMarks(ctx, 26, 26, w - 52, h - 52, pal.rule, 10)

  const padX = isStory ? 64 : 50
  const contentW = w - padX * 2

  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 ${isStory ? 15 : 12}px ${mono}`
  ctx.fillText(`λ ELEVATION STUDY · ${(tr.baseline_label ?? 'START').toUpperCase()} → ${(tr.end_label ?? 'END').toUpperCase()}`, padX, isStory ? 74 : 46)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 54 : 36}px ${serif}`
  ctx.fillText(input.displayName, padX, isStory ? 148 : 96)

  draw3DLeagueAvatar(ctx, w - padX - (isStory ? 64 : 44), isStory ? 140 : 92, isStory ? 44 : 28, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  ctx.fillStyle = pal.ruleStrong
  ctx.fillRect(padX, isStory ? 204 : 138, contentW, 2)

  const drawElevationBlocks = (sx: number, sy: number, sw: number, sh: number) => {
    const count = Math.max(1, metrics.length)
    const slotW = sw / count
    const baseY = sy + sh - (isStory ? 54 : 36)
    const maxBarH = sh - (isStory ? 136 : 92)
    const rx = Math.min(36, slotW * 0.18)
    const ry = rx * 0.42

    // Technical datum baseline + horizontal reference lines
    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 1
    for (const frac of [0.33, 0.66, 1]) {
      const gy = baseY - frac * maxBarH
      ctx.beginPath()
      ctx.moveTo(sx, gy)
      ctx.lineTo(sx + sw, gy)
      ctx.stroke()
    }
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

      const startHex = pal.isLight ? '#9e9b93' : '#3d4149'
      drawIsoMaquetteTower(
        ctx,
        center - rx * 1.15,
        baseY,
        rx,
        ry,
        hStart,
        shadeHex(startHex, 1.18),
        startHex,
        shadeHex(startHex, 0.72),
        pal.ruleStrong,
      )

      const endHex = m.delta >= 0 ? pal.accentTertiary : pal.accentSecondary
      drawIsoMaquetteTower(
        ctx,
        center + rx * 1.15,
        baseY,
        rx,
        ry,
        hEnd,
        shadeHex(endHex, 1.2),
        endHex,
        shadeHex(endHex, 0.68),
        pal.ruleStrong,
      )

      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const dStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      ctx.font = `700 ${isStory ? 24 : 16}px ${mono}`
      ctx.fillStyle = endHex
      ctx.fillText(dStr, center + rx * 1.15 - ctx.measureText(dStr).width / 2, baseY - hEnd - ry - 14)

      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 ${isStory ? 13 : 10}px ${mono}`
      const shortLbl = m.label.split(' ').slice(0, 2).join(' ').toUpperCase()
      ctx.fillText(shortLbl, center - ctx.measureText(shortLbl).width / 2, baseY + ry + (isStory ? 30 : 24))
    })
  }

  if (isStory) {
    drawElevationBlocks(padX, 224, contentW, 540)
    let y = 816
    metrics.forEach((m, i) => {
      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      const col = m.delta >= 0 ? pal.accentTertiary : pal.accentSecondary
      ctx.fillStyle = pal.rule
      ctx.fillRect(padX, y, contentW, 1.5)
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 14px ${mono}`
      ctx.fillText(`0${i + 1}  ${m.label.toUpperCase()}`, padX, y + 36)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 58px ${sans}`
      ctx.fillText(`${fmt(m.start_val)}  →  ${fmt(m.end_val)}`, padX, y + 108)

      ctx.font = `700 32px ${mono}`
      const dtw = Math.round(ctx.measureText(deltaStr).width + 36)
      drawStampTag(ctx, padX + contentW - dtw, y + 60, deltaStr, pal.bg, col, col, mono, 28)
      y += 184
    })

    if (y + 150 <= h - 84) {
      const sumH = Math.min(220, h - 92 - y)
      drawHairlineBox(ctx, padX, y + 16, contentW, sumH, pal, { border: pal.ruleStrong })
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 13px ${mono}`
      ctx.fillText('VERIFIED LEARNING TRAJECTORY', padX + 24, y + 52)
      const note =
        tr.proofs_solved_year > 0
          ? `Expanded from ${tr.mastered_start} to ${tr.mastered_end} mastered concepts across ${tr.domains_end} domains, backed by ${tr.proofs_solved_year} solved Reasoning Lab proofs.`
          : `Expanded from ${tr.mastered_start} to ${tr.mastered_end} mastered concepts across ${tr.domains_end} domains through verified mastery checks.`
      ctx.fillStyle = pal.textPrimary
      ctx.font = `italic 400 23px ${serif}`
      wrapText(ctx, note, contentW - 48, 3).forEach((line, i) => ctx.fillText(line, padX + 24, y + 96 + i * 32))
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  const leftW = Math.floor(contentW * 0.5)
  drawElevationBlocks(padX, 152, leftW, h - 198)
  const rx = padX + leftW + 34
  const rw = contentW - leftW - 34
  let ry = 172
  metrics.forEach((m, i) => {
    const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
    const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
    const col = m.delta >= 0 ? pal.accentTertiary : pal.accentSecondary
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    ctx.fillText(`0${i + 1}  ${m.label.toUpperCase()}`, rx, ry)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 32px ${sans}`
    ctx.fillText(`${fmt(m.start_val)} → ${fmt(m.end_val)}`, rx, ry + 38)
    ctx.fillStyle = col
    ctx.font = `700 24px ${mono}`
    ctx.fillText(deltaStr, rx + rw - ctx.measureText(deltaStr).width, ry + 36)
    ctx.fillStyle = pal.rule
    ctx.fillRect(rx, ry + 54, rw, 1)
    ry += 94
  })
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 9. CHAMPIONSHIP BANNER (Editorial Honor Roll Broadsheet — Zero Neon Slop!)
// ============================================================================

function drawChampionshipBroadsheetPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  const c = input.competitive!
  const tier = resolveAvatarFrameTier(c.peak_league_tier || input.leagueTier, input.level)
  const metal = LEAGUE_METALS[tier] ?? LEAGUE_METALS.gold
  const accentInk = pal.isLight ? metal.low : metal.hi

  fillFlatSurface(ctx, w, h, pal)
  drawRegistrationMarks(ctx, 26, 26, w - 52, h - 52, pal.rule, 10)

  // Flat oversized architectural rank watermark
  ctx.save()
  ctx.fillStyle = pal.watermark
  ctx.font = `700 ${isStory ? 440 : 280}px ${sans}`
  const wm = c.annual_rank > 0 ? `#${c.annual_rank}` : tier.slice(0, 3).toUpperCase()
  ctx.fillText(wm, w - ctx.measureText(wm).width - 28, isStory ? 550 : 340)
  ctx.restore()

  const padX = isStory ? 64 : 50
  const contentW = w - padX * 2

  drawInvertedTextBand(
    ctx,
    padX,
    isStory ? 54 : 34,
    contentW,
    isStory ? 38 : 28,
    `λ CHAMPIONSHIP HONOR ROLL · ${input.year}`,
    `${tier.toUpperCase()} DIVISION`,
    pal.textPrimary,
    pal.bg,
    mono,
    isStory ? 14 : 11,
  )

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 54 : 38}px ${serif}`
  ctx.fillText(input.displayName, padX, isStory ? 156 : 108)

  if (isStory) {
    draw3DLeagueAvatar(ctx, padX + 132, 344, 96, {
      displayName: input.displayName,
      tier,
      image: rctx.avatarImg,
      preset: input.avatarPreset,
      monoFont: mono,
      portraitBg: pal.portraitBg,
      badgeText: `${tier} league`,
    })

    const tx = padX + 292
    ctx.fillStyle = accentInk
    ctx.font = `700 16px ${mono}`
    ctx.fillText(`${input.year} COHORT STANDING`, tx, 286)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 96px ${sans}`
    ctx.fillText(c.annual_rank > 0 ? `#${c.annual_rank}` : tier.toUpperCase(), tx, 384)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `600 19px ${mono}`
    ctx.fillText(
      c.annual_rank > 0 ? `TOP ${c.top_percentile}% OF ${c.cohort_size} LEARNERS` : `${c.league_weeks_competed} WEEKS COMPETED`,
      tx,
      426,
    )

    // Stepped Square-Tick League Progression Ruler (BRONZE — SILVER — GOLD — PLATINUM — DIAMOND)
    let y = 514
    const tiers: AvatarFrameTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond']
    const reachedIdx = tiers.indexOf(tier)
    const trackY = y + 26
    const stepW = (contentW - 40) / 4
    ctx.save()
    ctx.strokeStyle = pal.rule
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(padX + 20, trackY)
    ctx.lineTo(padX + contentW - 20, trackY)
    ctx.stroke()
    if (reachedIdx > 0) {
      ctx.strokeStyle = pal.ruleStrong
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.moveTo(padX + 20, trackY)
      ctx.lineTo(padX + 20 + reachedIdx * stepW, trackY)
      ctx.stroke()
    }
    tiers.forEach((t, idx) => {
      const nx = padX + 20 + idx * stepW
      const reached = idx <= reachedIdx
      const tMetal = LEAGUE_METALS[t]
      const sz = idx === reachedIdx ? 18 : 12
      ctx.fillStyle = reached ? (pal.isLight ? tMetal.mid : tMetal.hi) : pal.surfaceAlt
      ctx.fillRect(nx - sz / 2, trackY - sz / 2, sz, sz)
      ctx.strokeStyle = pal.ruleStrong
      ctx.lineWidth = 1.5
      ctx.strokeRect(nx - sz / 2, trackY - sz / 2, sz, sz)
      ctx.fillStyle = reached ? pal.textPrimary : pal.textMuted
      ctx.font = `${idx === reachedIdx ? '700' : '500'} 12px ${mono}`
      const tl = t.toUpperCase()
      const txPos = Math.min(padX + contentW - ctx.measureText(tl).width, Math.max(padX, nx - ctx.measureText(tl).width / 2))
      ctx.fillText(tl, txPos, trackY + 32)
    })
    ctx.restore()
    y += 96

    ctx.fillStyle = pal.ruleStrong
    ctx.fillRect(padX, y, contentW, 2)
    y += 34

    const metrics = [
      { idx: '01', l: 'LEAGUE WEEKS', v: `${c.league_weeks_competed}w`, s: `${c.league_podiums} podiums` },
      { idx: '02', l: 'BEST WEEK XP', v: c.best_week_xp.toLocaleString(), s: c.best_week_key || 'peak week' },
      { idx: '03', l: 'DAYS AT #1', v: `${c.days_at_rank_1}d`, s: `${c.consecutive_days_at_rank_1 ?? 0}d streak` },
      { idx: '04', l: 'TOP-10 DAYS', v: `${c.days_in_top_10}d`, s: `${c.tracked_snapshot_days}d tracked` },
    ]
    const cw2 = contentW / 2
    metrics.forEach((m, i) => {
      const mx = padX + (i % 2) * cw2
      const my = y + Math.floor(i / 2) * 144
      if (i % 2 === 1) {
        ctx.fillStyle = pal.rule
        ctx.fillRect(mx - 18, my + 2, 1, 114)
      }
      ctx.fillStyle = accentInk
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`${m.idx}  ${m.l}`, mx, my + 16)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 60px ${sans}`
      ctx.fillText(m.v, mx, my + 82)
      ctx.fillStyle = pal.textMuted
      ctx.font = `italic 400 15px ${mono}`
      ctx.fillText(m.s, mx, my + 112)
    })
    y += 308

    if (c.titles && c.titles.length > 0) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `700 14px ${mono}`
      ctx.fillText('PERMANENT EARNED TITLES', padX, y)
      y += 24
      c.titles.slice(0, 4).forEach((t, idx) => {
        drawHairlineBox(ctx, padX, y, contentW, 66, pal, { border: pal.ruleStrong })
        // Left solid ink accent bar (no rounded pill, no sparkle!)
        ctx.fillStyle = pal.textPrimary
        ctx.fillRect(padX, y, 42, 66)
        ctx.fillStyle = pal.bg
        ctx.font = `700 16px ${mono}`
        const num = String(idx + 1).padStart(2, '0')
        ctx.fillText(num, padX + 11, y + 40)

        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 24px ${serif}`
        ctx.fillText(t.label, padX + 60, y + 41)
        ctx.fillStyle = accentInk
        ctx.font = `600 15px ${mono}`
        const pk = `${t.period_key}${t.shared_tie ? ' · SHARED #1' : ''}`
        ctx.fillText(pk, padX + contentW - 22 - ctx.measureText(pk).width, y + 40)
        y += 80
      })
      y += 20
    }

    if (c.leadership_timeline && c.leadership_timeline.length > 0 && y + 140 < h - 82) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 14px ${mono}`
      ctx.fillText('LEADERSHIP CHRONOLOGY', padX, y)
      y += 30
      const lineX = padX + 8
      const events = c.leadership_timeline.slice(0, 5)
      ctx.strokeStyle = pal.ruleStrong
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(lineX, y + 8)
      ctx.lineTo(lineX, y + (events.length - 1) * 56 + 8)
      ctx.stroke()

      events.forEach((ev, idx) => {
        const ey = y + idx * 56
        if (ey > h - 94) return
        ctx.fillStyle = pal.accentSecondary
        ctx.fillRect(lineX - 5, ey + 3, 10, 10)
        ctx.fillStyle = pal.textMuted
        ctx.font = `600 14px ${mono}`
        ctx.fillText(ev.date, padX + 28, ey + 13)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 19px ${sans}`
        ctx.fillText(wrapText(ctx, `${ev.title} — ${ev.detail}`, contentW - 166, 1)[0] ?? ev.title, padX + 154, ey + 13)
      })
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Championship Broadsheet
  draw3DLeagueAvatar(ctx, 162, 294, 78, {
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
  ctx.fillStyle = accentInk
  ctx.font = `700 13px ${mono}`
  ctx.fillText(`${input.year} COHORT STANDING`, rightStartX, 206)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 78px ${sans}`
  ctx.fillText(c.annual_rank > 0 ? `#${c.annual_rank}` : tier.toUpperCase(), rightStartX, 282)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `600 15px ${mono}`
  ctx.fillText(
    `${tier.toUpperCase()} LEAGUE  ·  ${c.days_at_rank_1}D AT #1  ·  ${c.days_in_top_10}D TOP-10  ·  ${c.league_weeks_competed}W COMPETED`,
    rightStartX,
    318,
  )

  // Stepped tier ruler along right column
  const tiersL: AvatarFrameTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond']
  const reachedL = tiersL.indexOf(tier)
  const rTrackY = 362
  const rStepW = (rightAreaW - 24) / 4
  ctx.save()
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.moveTo(rightStartX + 12, rTrackY)
  ctx.lineTo(rightStartX + rightAreaW - 12, rTrackY)
  ctx.stroke()
  if (reachedL > 0) {
    ctx.strokeStyle = pal.ruleStrong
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
    ctx.font = `${idx === reachedL ? '700' : '500'} 10px ${mono}`
    const tl = t.toUpperCase()
    const txPos = Math.min(rightStartX + rightAreaW - ctx.measureText(tl).width, Math.max(rightStartX, nx - ctx.measureText(tl).width / 2))
    ctx.fillText(tl, txPos, rTrackY + 24)
  })
  ctx.restore()

  // Earned title stamps cleanly positioned below the ruler in the right column (zero avatar overlap!)
  if (c.titles.length > 0) {
    let txCursor = rightStartX
    let tyRow = 424
    c.titles.slice(0, 3).forEach((t, idx) => {
      const lbl = `0${idx + 1}  ${t.label.toUpperCase()} · ${t.period_key}`
      ctx.font = `600 12px ${mono}`
      const estW = ctx.measureText(lbl).width + 26
      if (txCursor + estW > rightStartX + rightAreaW && txCursor > rightStartX) {
        txCursor = rightStartX
        tyRow += 40
      }
      const pw = drawStampTag(ctx, txCursor, tyRow, lbl, pal.textPrimary, pal.surface, pal.ruleStrong, mono, 12)
      txCursor += pw + 12
    })
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 10. NEXT FRONTIER ATLAS (Scientific Cartographic Plate — Zero Space Slop!)
// ============================================================================

function drawFrontierAtlasPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  rctx: RenderContextData,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
) {
  const { mono, sans, serif } = rctx
  const fr = input.frontier!
  const frTitle = fr.domain ? prettyDomainName(fr.domain) : fr.domain_label
  fillFlatSurface(ctx, w, h, pal)
  drawDraftingGrid(ctx, w, h, pal, 56)
  drawRegistrationMarks(ctx, 26, 26, w - 52, h - 52, pal.ruleStrong, 10)

  const padX = isStory ? 64 : 50
  const contentW = w - padX * 2
  const fx = isStory ? w * 0.54 : w * 0.68
  const fy = isStory ? 610 : h * 0.48

  // Scientific cartographic compass rose + degree markings (zero glowing nebula!)
  ctx.save()
  ctx.strokeStyle = pal.rule
  ctx.lineWidth = 1.2
  const rings = isStory ? [108, 208, 316, 424] : [62, 120, 178]
  for (const r of rings) {
    ctx.beginPath()
    ctx.arc(fx, fy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  const outerR = rings[rings.length - 1]
  ctx.fillStyle = pal.textMuted
  ctx.font = `600 11px ${mono}`
  ctx.fillText('000° N', fx - 20, fy - outerR - 10)
  ctx.fillText('180° S', fx - 20, fy + outerR + 18)
  ctx.fillText('090° E', fx + outerR + 8, isStory ? fy + 4 : fy - 8)
  ctx.fillText('270° W', fx - outerR - 48, isStory ? fy + 4 : fy - 8)

  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 7])
  ctx.beginPath()
  ctx.moveTo(fx, isStory ? 176 : 64)
  ctx.lineTo(fx, isStory ? 1044 : h - 64)
  ctx.moveTo(isStory ? 64 : w * 0.36, fy)
  ctx.lineTo(w - 44, fy)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  ctx.fillStyle = pal.accentTertiary
  ctx.font = `600 ${isStory ? 15 : 12}px ${mono}`
  ctx.fillText(`λ CURRICULUM ATLAS · PLATE ${input.year}.12 · DAG-VERIFIED`, padX, isStory ? 74 : 46)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 46 : 34}px ${serif}`
  ctx.fillText(input.displayName, padX, isStory ? 140 : 94)

  draw3DLeagueAvatar(ctx, w - padX - (isStory ? 64 : 44), isStory ? 136 : 92, isStory ? 44 : 28, {
    displayName: input.displayName,
    tier: rctx.frameTier,
    image: rctx.avatarImg,
    preset: input.avatarPreset,
    monoFont: mono,
    portraitBg: pal.portraitBg,
  })

  const prereqs = (fr.supporting_domains?.length ? fr.supporting_domains : ['Core Foundations'])
    .slice(0, 3)
    .map(prettyDomainName)
  const sats = fr.ready_concepts.slice(0, 3)

  const prereqPts: [number, number, string][] = prereqs.map((lbl, idx) => {
    const spread = prereqs.length === 1 ? 0 : (idx / (prereqs.length - 1) - 0.5) * (isStory ? 340 : 210)
    return [isStory ? 204 : w * 0.48, fy + spread, lbl]
  })
  const satPts: [number, number, string][] = sats.map((rc, idx) => {
    const spread = sats.length === 1 ? 0 : (idx / (sats.length - 1) - 0.5) * (isStory ? 310 : 200)
    return [isStory ? 872 : w * 0.88, fy + spread, rc.label]
  })

  ctx.save()
  for (const [px, py] of prereqPts) {
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.quadraticCurveTo((px + fx) / 2, py * 0.6 + fy * 0.4, fx, fy)
    ctx.strokeStyle = pal.accentPrimary
    ctx.lineWidth = 2.4
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([7, 6])
  for (const [sx, sy] of satPts) {
    ctx.beginPath()
    ctx.moveTo(fx, fy)
    ctx.quadraticCurveTo((fx + sx) / 2, fy * 0.5 + sy * 0.5, sx, sy)
    ctx.strokeStyle = pal.accentSecondary
    ctx.lineWidth = 2
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  // Crisp cartographic survey nodes (zero blurry spotlights!)
  const drawSurveyNode = (cx: number, cy: number, r: number, color: string, isTarget = false) => {
    ctx.save()
    if (isTarget) {
      ctx.beginPath()
      ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2)
      ctx.strokeStyle = color
      ctx.lineWidth = 2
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
    const padH = 6
    const fontPx = parseInt(font.match(/(\d+)px/)?.[1] ?? '14', 10)
    ctx.fillStyle = pal.bg
    ctx.fillRect(lx - padH, ly - fontPx, tw + padH * 2, fontPx + 6)
    ctx.fillStyle = color
    ctx.fillText(text, lx, ly)
    ctx.restore()
  }

  for (const [px, py, lbl] of prereqPts) {
    drawSurveyNode(px, py, isStory ? 15 : 10, pal.accentPrimary)
    const fnt = `600 ${isStory ? 17 : 12}px ${sans}`
    ctx.font = fnt
    drawAtlasLabel(lbl, px - ctx.measureText(lbl).width / 2, py + (isStory ? 42 : 28), fnt, pal.textPrimary)
  }

  drawSurveyNode(fx, fy, isStory ? 26 : 18, pal.accentTertiary, true)
  const frFnt = `700 ${isStory ? 30 : 20}px ${serif}`
  ctx.font = frFnt
  drawAtlasLabel(frTitle, fx - ctx.measureText(frTitle).width / 2, fy + (isStory ? 76 : 54), frFnt, pal.textPrimary)

  const satFnt = `500 ${isStory ? 13 : 10}px ${mono}`
  ctx.font = satFnt
  for (const [sx, sy, lbl] of satPts) {
    drawSurveyNode(sx, sy, isStory ? 10 : 7, pal.accentSecondary)
    const short = wrapText(ctx, lbl, isStory ? 210 : 150, 1)[0] ?? lbl
    const lx = Math.min(w - 38 - ctx.measureText(short).width, sx - ctx.measureText(short).width / 2)
    drawAtlasLabel(short, lx, sy + (isStory ? 32 : 22), satFnt, pal.textSecondary)
  }

  const cleanExpl = fr.domain ? fr.explanation.replace(new RegExp(`\\b${fr.domain}\\b`, 'gi'), frTitle) : fr.explanation

  if (isStory) {
    let y = 1084
    ctx.fillStyle = pal.ruleStrong
    ctx.fillRect(padX, y - 28, contentW, 2.5)
    ctx.fillStyle = pal.accentTertiary
    ctx.font = `700 15px ${mono}`
    ctx.fillText('NEXT REACHABLE FRONTIER', padX, y + 6)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `italic 700 82px ${serif}`
    ctx.fillText(wrapText(ctx, frTitle, contentW, 1)[0] ?? frTitle, padX, y + 92)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 24px ${sans}`
    wrapText(ctx, cleanExpl, contentW, 3).forEach((line, i) => ctx.fillText(line, padX, y + 148 + i * 34))

    y += 278
    ctx.fillStyle = pal.rule
    ctx.fillRect(padX, y, contentW, 1.5)
    y += 38
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 15px ${mono}`
    ctx.fillText('UNLOCKED TARGET CONCEPTS', padX, y)
    y += 46
    sats.forEach((rc, idx) => {
      const num = String(idx + 1).padStart(2, '0')
      ctx.fillStyle = pal.accentSecondary
      ctx.font = `700 18px ${mono}`
      ctx.fillText(num, padX, y)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 28px ${serif}`
      ctx.fillText(wrapText(ctx, rc.label, contentW - 44, 1)[0] ?? rc.label, padX + 42, y)
      if (rc.prereq_labels?.length) {
        ctx.fillStyle = pal.textMuted
        ctx.font = `400 14px ${mono}`
        ctx.fillText(`PREREQUISITES: ${rc.prereq_labels.join(' · ')}`, padX + 42, y + 26)
      }
      y += 78
    })
    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  const lw = w * 0.4
  ctx.fillStyle = pal.accentTertiary
  ctx.font = `700 12px ${mono}`
  ctx.fillText('NEXT FRONTIER', padX, 174)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `italic 700 52px ${serif}`
  ctx.fillText(wrapText(ctx, frTitle, lw, 1)[0] ?? frTitle, padX, 234)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 17px ${sans}`
  wrapText(ctx, cleanExpl, lw, 3).forEach((line, i) => ctx.fillText(line, padX, 274 + i * 24))
  let cy = 382
  sats.forEach((rc, idx) => {
    ctx.fillStyle = pal.accentSecondary
    ctx.font = `700 13px ${mono}`
    ctx.fillText(`0${idx + 1}`, padX, cy)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 17px ${serif}`
    ctx.fillText(wrapText(ctx, rc.label, lw - 32, 1)[0] ?? rc.label, padX + 30, cy)
    cy += 34
  })
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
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
): Promise<void> {
  const blob = await exportWrappedCardBlob(input, options)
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
}

export function canNativeShareFiles(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File !== 'undefined'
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
