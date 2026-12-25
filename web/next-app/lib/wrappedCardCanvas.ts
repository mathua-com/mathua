import { buildYearCalendarGrid, type YearCalendarGrid } from '../components/wrapped/ConsistencyCalendar'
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
  drawFilmGrain,
  drawGenerativeFlowField,
  drawGlassPanel,
  drawHalftoneCircle,
  drawHolographicSheen,
  drawIsoTower,
  drawPill,
  drawSpotlight,
  drawStarfield,
  hexToRgba,
  plural,
  resolveArtTheme,
  roundedRectPath,
  seededRand,
  shadeHex,
  wrapText,
  type CardArtTheme,
  type CardTheme,
  type StudioPalette,
  type ThemeOption,
} from './wrappedCardThemes'

export { CARD_THEME_OPTIONS, resolveArtTheme }
export type { CardArtTheme, CardTheme, ThemeOption }

export type CardFormat = 'story' | 'landscape'
export type CardLayout =
  | 'year'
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
  { id: 'year', label: '3D Learning City', shortLabel: '3D City', styleTag: 'Metropolis' },
  { id: 'calendar', label: 'Year in Pixels', shortLabel: 'Calendar', styleTag: 'Tapestry' },
  { id: 'receipt', label: 'The Learning Receipt', shortLabel: 'Receipt', styleTag: 'Thermal' },
  { id: 'identity', label: "Collector's Foil Card", shortLabel: 'Foil Card', styleTag: 'Trading Card' },
  { id: 'poster', label: 'Swiss Editorial Print', shortLabel: 'Swiss Print', styleTag: 'Risograph' },
  { id: 'achievement', label: 'Hall of Milestones', shortLabel: 'Milestones', styleTag: 'Plaque' },
  { id: 'transformation', label: 'Evolution Arc', shortLabel: 'Evolution', styleTag: 'Flow 3D' },
  { id: 'legacy', label: 'Championship Banner', shortLabel: 'Legacy', styleTag: 'Trophy' },
  { id: 'frontier', label: 'Next Frontier Star Chart', shortLabel: 'Star Chart', styleTag: 'Celestial' },
]

export interface CardRenderInput {
  year: number
  displayName: string
  level: string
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

const DIMENSIONS: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  landscape: { width: 1200, height: 630 },
}

export function cardInputFromPayload(p: WrappedPayload, includedSections?: string[]): CardRenderInput {
  const allow = sectionAllowSet(includedSections)
  return {
    year: p.year,
    displayName: p.identity.display_name,
    level: p.identity.level,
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
  if (!includedSections || includedSections.length === 0) {
    return () => true
  }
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

function fillStudioBackground(ctx: CanvasRenderingContext2D, w: number, h: number, pal: StudioPalette) {
  const bg = ctx.createLinearGradient(0, 0, w, h)
  bg.addColorStop(0, pal.bgTop)
  bg.addColorStop(0.5, pal.bgMid)
  bg.addColorStop(1, pal.bgBottom)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)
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
  const y = h - (isStory ? 44 : 28)
  ctx.fillStyle = overrideColor ?? pal.textMuted
  ctx.font = `500 ${isStory ? 15 : 11}px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', padX, y)
  const right = `λ MATHUA · ${year}`
  ctx.fillText(right, w - padX - ctx.measureText(right).width, y)
}

// ============================================================================
// MAIN RENDER ENTRYPOINT — ROUTES TO 9 DISTINCT ART-DIRECTED POSTERS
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

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable')
  }

  const mono = getFontFamily('mono')
  const sans = getFontFamily('sans')
  const seed = seedFromInput(input)

  if (layout === 'receipt') {
    drawReceiptPoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'poster') {
    drawSwissRisographPoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'identity' && input.archetype) {
    drawFoilTradingCard(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'calendar' && input.activityHeatmap && input.activityHeatmap.length > 0) {
    drawCalendarTapestryPoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'achievement' && collectAchievementsList(input.achievements).length > 0) {
    drawMilestonePlaquePoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'transformation' && input.transformation?.available) {
    drawEvolutionArcPoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'legacy' && hasCompetitiveData(input.competitive)) {
    drawChampionshipBannerPoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else if (layout === 'frontier' && input.frontier) {
    drawStarChartPoster(ctx, input, width, height, isStory, pal, mono, sans, seed)
  } else {
    drawLearningCityPoster(ctx, input, width, height, isStory, visualMode, pal, mono, sans, seed)
  }

  // Subtle physical print/film grain finish across all posters.
  drawFilmGrain(ctx, width, height, pal.grainAlpha, seed)

  return canvas
}

// ============================================================================
// 1. 3D LEARNING CITY (Full-Bleed Metropolis Poster — GitHub Skyline Evolved)
// ============================================================================

function drawFullBleedMetropolis(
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
  const usableW = w - (compact ? 46 : 76)
  const spanX = cols * 0.88 + rows * 0.64
  const unit = Math.min(usableW / Math.max(1, spanX), compact ? 9.8 : 15.2)
  const dxCol = unit * 0.88
  const dyCol = -unit * 0.22
  const dxRow = unit * 0.64
  const dyRow = unit * 0.34
  const plinthH = compact ? 14 : 22

  const totalDx = (cols - 1) * dxCol + (rows - 1) * dxRow
  const startX = x + (w - totalDx) / 2
  const slopeRise = (cols - 1) * Math.abs(dyCol)
  const labelDrop = (rows - 1) * dyRow + plinthH + (compact ? 22 : 28)
  const baseStartY = y + h - labelDrop - 8
  const topBound = y + (compact ? 18 : 28)

  const pt = (c: number, r: number): [number, number] => [
    startX + c * dxCol + r * dxRow,
    baseStartY + c * dyCol + r * dyRow,
  ]

  // Atmospheric city horizon glow behind skyline
  drawSpotlight(ctx, x + w * 0.56, baseStartY - slopeRise * 0.5 - 40, w * 0.52, hexToRgba(pal.accentPrimary, pal.isLight ? 0.16 : 0.32))
  drawSpotlight(ctx, x + w * 0.72, baseStartY - slopeRise * 0.75 - 50, w * 0.32, hexToRgba(pal.accentWarm, pal.isLight ? 0.12 : 0.24))

  // Chamfered architectural plinth with soft floor shadow
  const pPad = 0.85
  const p00 = pt(-pPad, -pPad)
  const p10 = pt(cols - 1 + pPad, -pPad)
  const p11 = pt(cols - 1 + pPad, rows - 1 + pPad)
  const p01 = pt(-pPad, rows - 1 + pPad)

  // Soft cast drop shadow beneath plinth
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1] + plinthH + 14)
  ctx.lineTo(p10[0], p10[1] + plinthH + 14)
  ctx.lineTo(p11[0], p11[1] + plinthH + 18)
  ctx.lineTo(p01[0], p01[1] + plinthH + 18)
  ctx.closePath()
  ctx.fillStyle = pal.isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(0, 0, 0, 0.52)'
  ctx.fill()
  ctx.restore()

  // Left & right plinth skirts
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

  // Top plinth deck
  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1])
  ctx.lineTo(p10[0], p10[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p01[0], p01[1])
  ctx.closePath()
  ctx.fillStyle = pal.plinthTop
  ctx.fill()
  ctx.strokeStyle = pal.plinthEdge
  ctx.lineWidth = 1.8
  ctx.stroke()

  // Render towers back-to-front with illuminated windows & golden streak beams
  const maxAtt = Math.max(1, grid.maxAttempts)
  const rx = unit * 0.45
  const ry = unit * 0.24
  const headroom = Math.max(54, baseStartY - slopeRise - topBound - ry - 6)
  const maxTowerH = Math.min(compact ? 145 : 230, headroom)

  for (let r = 0; r < rows; r++) {
    for (let c = cols - 1; c >= 0; c--) {
      const cell = grid.weeks[c]?.[r]
      if (!cell || !cell.inYear) continue
      const [cx, cy] = pt(c, r)
      const norm = cell.attempts > 0 ? Math.pow(cell.attempts / maxAtt, 0.7) : 0
      const towerH = cell.attempts > 0 ? Math.max(8, norm * maxTowerH) : 2.5

      const baseHex = cell.inLongestStreak ? pal.accentWarm : pal.heatStops[cell.level]
      const topCol = cell.attempts > 0 ? shadeHex(baseHex, pal.isLight ? 1.15 : 1.32) : baseHex
      const leftCol = shadeHex(baseHex, pal.isLight ? 0.92 : 0.9)
      const rightCol = shadeHex(baseHex, pal.isLight ? 0.76 : 0.62)

      drawIsoTower(ctx, cx, cy, rx, ry, towerH, topCol, leftCol, rightCol, {
        edgeCol: cell.inLongestStreak
          ? 'rgba(255, 240, 180, 0.85)'
          : cell.level >= 3
            ? hexToRgba(pal.accentSecondary, 0.48)
            : undefined,
        windowCol:
          !pal.isLight && cell.attempts > 0 && towerH > 38
            ? cell.inLongestStreak
              ? 'rgba(255, 248, 210, 0.75)'
              : 'rgba(186, 242, 255, 0.55)'
            : undefined,
        beamCol:
          !pal.isLight && cell.inLongestStreak && r === 0
            ? hexToRgba(pal.accentWarm, 0.26)
            : undefined,
      })
    }
  }

  // Month anchors along front rail
  ctx.fillStyle = pal.textMuted
  ctx.font = `600 ${compact ? 10 : 13}px ${mono}`
  for (const m of grid.monthLabels) {
    if (!['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'].includes(m.label)) continue
    const [mx, my] = pt(m.weekIndex, rows + 0.45)
    ctx.fillText(m.label.toUpperCase(), mx - 12, my + plinthH + 12)
  }
}

function drawMiniCalendarRibbon(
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
  const gap = Math.max(1.5, step * 0.22)
  const cellSize = Math.max(4, Math.min(step - gap, (h - 24) / 7 - gap))
  const gridH = 7 * (cellSize + gap)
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
      roundedRectPath(ctx, cx, cy, cellSize, cellSize, Math.max(1.5, cellSize * 0.22))
      ctx.fillStyle = pal.heatStops[cell.level]
      ctx.fill()
      if (cell.inLongestStreak) {
        ctx.strokeStyle = pal.accentWarm
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    }
  }
  return topY + gridH
}

function drawLearningCityPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  visualMode: CardVisualMode,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  fillStudioBackground(ctx, w, h, pal)
  if (!pal.isLight) {
    drawStarfield(ctx, 0, 0, w, h * 0.55, seed, '#e2f1ff', isStory ? 95 : 55)
  }
  if (pal.holoIntensity > 0.25) {
    drawHolographicSheen(ctx, 0, 0, w, h, pal.holoIntensity * 0.55, seed)
  }

  const padX = isStory ? 66 : 52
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

  // Colossal architectural watermark year behind skyline
  ctx.save()
  ctx.fillStyle = pal.watermark
  ctx.font = `700 ${isStory ? 310 : 190}px ${sans}`
  const yrStr = String(input.year)
  const yrw = ctx.measureText(yrStr).width
  ctx.fillText(yrStr, isStory ? (w - yrw) / 2 : w - yrw - 36, isStory ? 540 : 270)
  ctx.restore()

  // Minimalist editorial top bar (NO boxed dashboard header!)
  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 ${isStory ? 20 : 14}px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ${input.year}`, padX, isStory ? 82 : 52)

  const editionTag = input.isPartialYear && input.windowEnd
    ? `MY YEAR ON MATHUA · ${input.windowEnd.slice(0, 10)}`
    : 'MY YEAR ON MATHUA'
  ctx.font = `600 ${isStory ? 13 : 10}px ${mono}`
  const etw = ctx.measureText(editionTag).width + 26
  drawPill(
    ctx,
    w - padX - etw,
    isStory ? 60 : 35,
    editionTag,
    pal.accentPrimary,
    hexToRgba(pal.accentPrimary, pal.isLight ? 0.1 : 0.16),
    mono,
    isStory ? 13 : 10,
  )

  // Bold editorial Learner Name
  ctx.fillStyle = pal.textPrimary
  const nameSize = isStory ? 64 : 40
  ctx.font = `700 ${nameSize}px ${sans}`
  const nameMaxW = isStory ? contentW : contentW * 0.5
  if (ctx.measureText(input.displayName).width > nameMaxW) {
    ctx.font = `700 ${isStory ? 46 : 30}px ${sans}`
  }
  const nameLines = wrapText(ctx, input.displayName, nameMaxW, isStory ? 2 : 1)
  const nameY = isStory ? 164 : 106
  nameLines.forEach((line, i) => ctx.fillText(line, padX, nameY + i * (isStory ? 62 : 40)))
  const afterNameY = nameY + (nameLines.length - 1) * (isStory ? 62 : 40)

  const subMeta = [input.archetype?.title, input.level].filter(Boolean).join('  ·  ').toUpperCase()
  ctx.fillStyle = pal.accentSecondary
  ctx.font = `600 ${isStory ? 18 : 13}px ${mono}`
  ctx.fillText(subMeta, padX, afterNameY + (isStory ? 34 : 24))

  if (isStory) {
    // Full-bleed 3D Metropolis Hero!
    let y = afterNameY + 56
    if (grid) {
      const cityH = 610
      drawFullBleedMetropolis(ctx, 24, y, w - 48, cityH, grid, pal, mono, false)
      y += cityH + 14

      // Hairline divider
      ctx.fillStyle = pal.border
      ctx.fillRect(padX, y, contentW, 1.5)
      y += 28
    }

    // Hero floating editorial metrics row (Giant numerals, hairline vertical dividers — ZERO heavy boxes!)
    if (input.headline) {
      const cols4 = [
        { val: input.headline.net_xp.toLocaleString(), lbl: 'NET XP EARNED', sub: plural(input.headline.days_met_daily_goal, 'goal day'), col: pal.accentPrimary },
        { val: input.headline.concepts_mastered.toLocaleString(), lbl: 'MASTERED', sub: `${input.headline.accuracy_pct}% accuracy`, col: pal.accentTertiary },
        { val: `${input.headline.longest_streak_days}d`, lbl: 'BEST STREAK', sub: `${input.headline.active_days} active UTC days`, col: pal.accentWarm },
      ]
      const colW = contentW / 3
      cols4.forEach((item, idx) => {
        const cx = padX + idx * colW
        if (idx > 0) {
          ctx.fillStyle = pal.border
          ctx.fillRect(cx - 14, y + 6, 1.5, 126)
        }
        ctx.fillStyle = item.col
        ctx.font = `600 14px ${mono}`
        ctx.fillText(item.lbl, cx, y + 20)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 ${item.val.length > 6 ? 54 : 66}px ${sans}`
        ctx.fillText(item.val, cx, y + 92)
        ctx.fillStyle = pal.textSecondary
        ctx.font = `400 15px ${mono}`
        ctx.fillText(wrapText(ctx, item.sub, colW - 22, 1)[0] ?? item.sub, cx, y + 124)
      })
      y += 164
    }

    // Sleek 52-Week Consistency Ribbon
    if (grid) {
      drawGlassPanel(ctx, padX, y, contentW, 206, pal, { radius: 18 })
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 14px ${mono}`
      ctx.fillText(`${input.year} CONSISTENCY MAP · 52 WEEKS UTC`, padX + 24, y + 32)
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cStr = `${input.headline!.consistency_pct}% CONSISTENCY`
        ctx.fillStyle = pal.accentTertiary
        ctx.fillText(cStr, padX + contentW - 24 - ctx.measureText(cStr).width, y + 32)
      }
      drawMiniCalendarRibbon(ctx, padX + 24, y + 48, contentW - 48, 138, grid, pal, mono)
      y += 232
    }

    // Knowledge Spectrum Bar + Top 3 Domains
    if (input.domains && input.domains.breakdown.length > 0 && y + 140 < h - 70) {
      const top = input.domains.breakdown.slice(0, 4)
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 14px ${mono}`
      ctx.fillText('KNOWLEDGE SPECTRUM', padX, y + 16)
      const totalWeight = Math.max(1, top.reduce((s, d) => s + d.attempts + d.mastered_in_year * 4, 0))
      let rx = padX
      top.forEach((d, idx) => {
        const segW =
          idx === top.length - 1
            ? padX + contentW - rx
            : Math.max(20, Math.round(((d.attempts + d.mastered_in_year * 4) / totalWeight) * contentW))
        roundedRectPath(ctx, rx, y + 30, Math.max(4, segW - 6), 16, 8)
        ctx.fillStyle = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
        ctx.fill()
        rx += segW
      })

      let lx = padX
      let ly = y + 76
      for (const d of top) {
        const col = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
        const txt = `${domainLabel(d.domain)} · ${d.mastered_in_year}m`
        ctx.font = `600 16px ${sans}`
        const tw = ctx.measureText(txt).width + 36
        if (lx + tw > padX + contentW) {
          lx = padX
          ly += 34
        }
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(lx + 6, ly - 5, 5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = pal.textPrimary
        ctx.fillText(txt, lx + 18, ly)
        lx += tw
      }
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE (1200×630): Left dramatic editorial stats + domain bar, Right full-bleed 3D Metropolis OR Calendar!
  const leftW = Math.floor(contentW * 0.42)
  const rightX = padX + leftW + 24
  const rightW = contentW - leftW - 24

  let ly = afterNameY + 52
  if (input.headline) {
    // Big editorial primary XP hero
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 12px ${mono}`
    ctx.fillText('NET XP EARNED', padX, ly)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 68px ${sans}`
    ctx.fillText(input.headline.net_xp.toLocaleString(), padX, ly + 66)
    ly += 94

    // 3 compact editorial columns separated by hairlines
    const subStats = [
      { l: 'MASTERED', v: String(input.headline.concepts_mastered), c: pal.accentTertiary },
      { l: 'STREAK', v: `${input.headline.longest_streak_days}d`, c: pal.accentWarm },
      { l: 'ACCURACY', v: `${input.headline.accuracy_pct}%`, c: pal.accentSecondary },
    ]
    const sw = leftW / 3
    subStats.forEach((st, i) => {
      const sx = padX + i * sw
      if (i > 0) {
        ctx.fillStyle = pal.border
        ctx.fillRect(sx - 10, ly + 4, 1, 56)
      }
      ctx.fillStyle = st.c
      ctx.font = `600 11px ${mono}`
      ctx.fillText(st.l, sx, ly + 16)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 32px ${sans}`
      ctx.fillText(st.v, sx, ly + 54)
    })
    ly += 86
  }

  if (input.domains && input.domains.breakdown.length > 0) {
    const top = input.domains.breakdown.slice(0, 3)
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    ctx.fillText('TOP DOMAINS', padX, ly + 8)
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
      ctx.fillStyle = pal.surfaceElevated
      roundedRectPath(ctx, padX, dy + 18, leftW, 7, 3.5)
      ctx.fill()
      ctx.fillStyle = domainColor(d.domain, pal.isLight ? 'light' : 'dark')
      roundedRectPath(ctx, padX, dy + 18, Math.round(leftW * ratio), 7, 3.5)
      ctx.fill()
      dy += 36
    }
  }

  if (grid) {
    if (visualMode === 'calendar') {
      drawGlassPanel(ctx, rightX, 118, rightW, h - 178, pal, { radius: 20, borderColor: pal.borderStrong })
      ctx.fillStyle = pal.accentPrimary
      ctx.font = `600 13px ${mono}`
      ctx.fillText(`${input.year} 52-WEEK CONSISTENCY MAP`, rightX + 24, 152)
      if ((input.headline?.consistency_pct ?? 0) > 0) {
        const cs = `${input.headline!.consistency_pct}% CONSISTENCY`
        ctx.fillStyle = pal.accentTertiary
        ctx.fillText(cs, rightX + rightW - 24 - ctx.measureText(cs).width, 152)
      }
      drawMiniCalendarRibbon(ctx, rightX + 24, 210, rightW - 48, 220, grid, pal, mono)
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 12px ${mono}`
      const streakTxt = input.headline?.longest_streak_start
        ? `BEST STREAK: ${input.headline.longest_streak_start} → ${input.headline.longest_streak_end}`
        : `${grid.activeDays} ACTIVE UTC DAYS`
      ctx.fillText(streakTxt, rightX + 24, h - 84)
    } else {
      drawFullBleedMetropolis(ctx, rightX - 10, 90, rightW + 24, h - 138, grid, pal, mono, true)
    }
  }

  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 2. YEAR IN PIXELS (Dedicated Consistency Tapestry & Monthly Momentum Wave)
// ============================================================================

function drawCalendarTapestryPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  fillStudioBackground(ctx, w, h, pal)
  drawSpotlight(ctx, w * 0.25, h * 0.2, w * 0.65, hexToRgba(pal.accentPrimary, pal.isLight ? 0.14 : 0.28))
  drawSpotlight(ctx, w * 0.8, h * 0.72, w * 0.55, hexToRgba(pal.accentWarm, pal.isLight ? 0.10 : 0.20))
  if (pal.holoIntensity > 0.25) {
    drawHolographicSheen(ctx, 0, 0, w, h, pal.holoIntensity * 0.45, seed)
  }

  const grid = buildYearCalendarGrid(
    input.year,
    input.activityHeatmap ?? [],
    input.headline?.longest_streak_start,
    input.headline?.longest_streak_end,
  )
  const padX = isStory ? 66 : 52
  const contentW = w - padX * 2

  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 ${isStory ? 18 : 13}px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · YEAR IN PIXELS · ${input.year}`, padX, isStory ? 84 : 50)

  const activeDays = input.headline?.active_days ?? grid.activeDays
  const consistency = input.headline?.consistency_pct ?? Math.round((activeDays / 365) * 1000) / 10
  const streak = input.headline?.longest_streak_days ?? 0

  if (isStory) {
    // Massive typographic hero: "157" bleeding bold
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 184px ${sans}`
    const bigNum = String(activeDays)
    ctx.fillText(bigNum, padX - 6, 266)
    const numW = ctx.measureText(bigNum).width

    ctx.fillStyle = pal.accentSecondary
    ctx.font = `700 34px ${sans}`
    ctx.fillText('ACTIVE UTC DAYS', padX + numW + 24, 198)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 22px ${mono}`
    ctx.fillText(`${consistency}% OF ${input.year}`, padX + numW + 24, 236)
    ctx.fillStyle = pal.accentWarm
    ctx.fillText(`${streak}-DAY PEAK STREAK`, padX + numW + 24, 268)

    ctx.fillStyle = pal.textSecondary
    ctx.font = `600 26px ${sans}`
    ctx.fillText(input.displayName, padX, 326)

    // Luminous 3D-Beveled 52-Week Gem Calendar
    const calY = 374
    const calH = 408
    drawGlassPanel(ctx, padX, calY, contentW, calH, pal, { radius: 24, borderColor: pal.borderStrong })
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 14px ${mono}`
    ctx.fillText('52-WEEK UTC CONSISTENCY TAPESTRY', padX + 28, calY + 38)
    if (input.headline?.longest_streak_start) {
      const sTag = `GOLD STREAK · ${input.headline.longest_streak_start} → ${input.headline.longest_streak_end}`
      ctx.fillStyle = pal.accentWarm
      ctx.fillText(sTag, padX + contentW - 28 - ctx.measureText(sTag).width, calY + 38)
    }

    const cols = Math.max(52, grid.weeks.length)
    const innerPadL = 58
    const innerPadR = 28
    const step = (contentW - innerPadL - innerPadR) / cols
    const gap = Math.max(2, step * 0.2)
    const cellSz = Math.max(6, step - gap)
    const gridTop = calY + 96
    const rowStep = 34

    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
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
        if (c.inLongestStreak && !pal.isLight) {
          drawSpotlight(ctx, cx + cellSz / 2, cy + cellSz / 2, cellSz * 1.4, hexToRgba(pal.accentWarm, 0.35))
        }
        roundedRectPath(ctx, cx, cy, cellSz, Math.min(24, cellSz * 1.65), 4)
        ctx.fillStyle = pal.heatStops[c.level]
        ctx.fill()
        if (c.level >= 2) {
          // Specular top bevel highlight on active gems
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'
          ctx.fillRect(cx + 2, cy + 1.5, cellSz - 4, 2)
        }
        if (c.inLongestStreak) {
          ctx.strokeStyle = pal.accentWarm
          ctx.lineWidth = 2
          ctx.stroke()
        }
      }
    }

    // Heat scale legend
    const legY = calY + calH - 26
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 13px ${mono}`
    ctx.fillText('LESS', padX + contentW - 196, legY)
    for (let i = 0; i < 5; i++) {
      roundedRectPath(ctx, padX + contentW - 148 + i * 18, legY - 11, 13, 13, 3)
      ctx.fillStyle = pal.heatStops[i]
      ctx.fill()
    }
    ctx.fillStyle = pal.textMuted
    ctx.fillText('MORE', padX + contentW - 56, legY)

    // Generative Smooth Monthly Momentum Wave Panel
    const waveY = calY + calH + 30
    const waveH = 440
    drawGlassPanel(ctx, padX, waveY, contentW, waveH, pal, { radius: 24 })
    ctx.fillStyle = pal.accentPrimary
    ctx.font = `600 14px ${mono}`
    ctx.fillText('MONTHLY MOMENTUM WAVE · VERIFIED ATTEMPTS', padX + 28, waveY + 38)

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
    const chartTop = waveY + 96
    const chartBot = waveY + waveH - 68
    const pts: [number, number, WrappedMonthlyPoint][] = series.map((m, idx) => {
      const px = chartL + (idx / Math.max(1, series.length - 1)) * (chartR - chartL)
      const py = chartBot - (m.attempts / maxAtt) * (chartBot - chartTop)
      return [px, py, m]
    })

    // Smooth filled gradient wave under curve
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(chartL, chartBot)
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.lineTo(px, py)
      else {
        const [prevX, prevY] = pts[i - 1]
        const midX = (prevX + px) / 2
        ctx.quadraticCurveTo(prevX, prevY, midX, (prevY + py) / 2)
        if (i === pts.length - 1) ctx.lineTo(px, py)
      }
    })
    ctx.lineTo(chartR, chartBot)
    ctx.closePath()
    const fillG = ctx.createLinearGradient(0, chartTop, 0, chartBot)
    fillG.addColorStop(0, hexToRgba(pal.accentPrimary, pal.isLight ? 0.34 : 0.45))
    fillG.addColorStop(1, hexToRgba(pal.accentPrimary, 0.02))
    ctx.fillStyle = fillG
    ctx.fill()

    // Glowing wave stroke
    ctx.beginPath()
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(px, py)
      else {
        const [prevX, prevY] = pts[i - 1]
        const midX = (prevX + px) / 2
        ctx.quadraticCurveTo(prevX, prevY, midX, (prevY + py) / 2)
        if (i === pts.length - 1) ctx.lineTo(px, py)
      }
    })
    ctx.strokeStyle = pal.accentSecondary
    ctx.lineWidth = 4
    ctx.stroke()

    // Peak node + month labels
    let peak = pts[0]
    for (const p of pts) {
      if (p[2].attempts > peak[2].attempts) peak = p
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 13px ${mono}`
      const lbl = p[2].label.toUpperCase()
      ctx.fillText(lbl, p[0] - ctx.measureText(lbl).width / 2, chartBot + 32)
    }
    if (peak && peak[2].attempts > 0) {
      drawSpotlight(ctx, peak[0], peak[1], 36, hexToRgba(pal.accentWarm, 0.45))
      ctx.beginPath()
      ctx.arc(peak[0], peak[1], 7, 0, Math.PI * 2)
      ctx.fillStyle = pal.accentWarm
      ctx.fill()
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 16px ${mono}`
      const pkTxt = `PEAK ${peak[2].label.toUpperCase()} · ${peak[2].attempts} ATT`
      ctx.fillText(pkTxt, Math.min(chartR - ctx.measureText(pkTxt).width, Math.max(chartL, peak[0] - 70)), peak[1] - 18)
    }
    ctx.restore()

    // Bottom rhythm telemetry bar
    const botY = waveY + waveH + 38
    if (input.headline) {
      const items = [
        { k: 'TOTAL ATTEMPTS', v: input.headline.total_attempts.toLocaleString(), c: pal.accentPrimary },
        { k: 'GOAL DAYS MET', v: String(input.headline.days_met_daily_goal), c: pal.accentTertiary },
        { k: 'ACTIVE SOLVING', v: `${input.headline.active_answer_minutes}m`, c: pal.accentWarm },
      ]
      const cw = contentW / 3
      items.forEach((it, idx) => {
        const ix = padX + idx * cw
        ctx.fillStyle = it.c
        ctx.font = `600 14px ${mono}`
        ctx.fillText(it.k, ix, botY + 20)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 52px ${sans}`
        ctx.fillText(it.v, ix, botY + 80)
      })
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Year in Pixels
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 94px ${sans}`
  ctx.fillText(String(activeDays), padX, 146)
  const nw = ctx.measureText(String(activeDays)).width
  ctx.fillStyle = pal.accentSecondary
  ctx.font = `700 24px ${sans}`
  ctx.fillText('ACTIVE UTC DAYS', padX + nw + 18, 108)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 15px ${mono}`
  ctx.fillText(`${consistency}% OF ${input.year}  ·  ${streak}-DAY PEAK STREAK  ·  ${input.displayName.toUpperCase()}`, padX + nw + 18, 138)

  drawGlassPanel(ctx, padX, 178, contentW, 386, pal, { radius: 22, borderColor: pal.borderStrong })
  drawMiniCalendarRibbon(ctx, padX + 30, 214, contentW - 60, 286, grid, pal, mono)
  ctx.fillStyle = pal.accentWarm
  ctx.font = `600 13px ${mono}`
  if (input.headline?.longest_streak_start) {
    ctx.fillText(`HIGHLIGHTED PEAK STREAK: ${input.headline.longest_streak_start} → ${input.headline.longest_streak_end}`, padX + 30, 536)
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 3. THE LEARNING RECEIPT (Viral Physical Thermal Paper Slip + Barcode!)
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

  // Drop shadow behind floating receipt
  ctx.save()
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)'
  ctx.fillRect(x + 12, y + 18, w, h - 12)
  ctx.restore()

  ctx.save()
  ctx.beginPath()
  // Top serrated edge
  ctx.moveTo(x, y + toothH)
  for (let i = 0; i < teeth; i++) {
    ctx.lineTo(x + i * step + step / 2, y)
    ctx.lineTo(x + (i + 1) * step, y + toothH)
  }
  ctx.lineTo(x + w, y + h - toothH)
  // Bottom serrated edge
  for (let i = teeth; i > 0; i--) {
    ctx.lineTo(x + i * step - step / 2, y + h)
    ctx.lineTo(x + (i - 1) * step, y + h - toothH)
  }
  ctx.closePath()

  const paperGrad = ctx.createLinearGradient(x, y, x + w, y + h)
  paperGrad.addColorStop(0, '#fbf8f0')
  paperGrad.addColorStop(0.5, '#f4efe2')
  paperGrad.addColorStop(1, '#ede6d6')
  ctx.fillStyle = paperGrad
  ctx.fill()
  ctx.strokeStyle = 'rgba(120, 110, 92, 0.25)'
  ctx.lineWidth = 1.5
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
  ctx.fillStyle = '#18181b'
  let cx = x
  while (cx < x + w - 4) {
    const barW = rand() > 0.62 ? 5 : rand() > 0.3 ? 3 : 1.5
    const gap = rand() > 0.55 ? 4 : 2
    if (cx + barW <= x + w) {
      ctx.fillRect(cx, y, barW, h)
    }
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
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  // Rich contrasting backdrop behind the physical thermal receipt!
  fillStudioBackground(ctx, w, h, pal)
  drawSpotlight(ctx, w * 0.5, h * 0.45, Math.max(w, h) * 0.6, hexToRgba(pal.accentPrimary, 0.24))
  drawGenerativeFlowField(ctx, 0, 0, w, h, seed, pal.accentPrimary, pal.accentSecondary, 18)

  const ink = '#17171b'
  const inkMuted = '#57534e'
  const dashLine = (rx: number, ry: number, rw: number) => {
    ctx.save()
    ctx.strokeStyle = '#78716c'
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

  if (isStory) {
    const recW = 820
    const recH = 1660
    const recX = (w - recW) / 2
    const recY = 120
    drawSerratedReceiptPaper(ctx, recX, recY, recW, recH, 24, 14)

    const px = recX + 58
    const pw = recW - 116
    let y = recY + 92

    // Receipt Store Header
    ctx.fillStyle = ink
    ctx.font = `700 44px ${sans}`
    const title = 'λ MATHUA RECEIPT'
    ctx.fillText(title, recX + (recW - ctx.measureText(title).width) / 2, y)
    y += 38

    ctx.fillStyle = inkMuted
    ctx.font = `500 18px ${mono}`
    const sub = `${input.year} ANNUAL KNOWLEDGE STATEMENT`
    ctx.fillText(sub, recX + (recW - ctx.measureText(sub).width) / 2, y)
    y += 38
    dashLine(px, y, pw)
    y += 38

    drawRow(px, pw, y, `ORDER #MTH-${input.year}`, input.windowEnd ? input.windowEnd.slice(0, 10) : `${input.year}-12-31`, 18)
    y += 32
    drawRow(px, pw, y, `LEARNER: ${input.displayName.toUpperCase()}`, input.level.toUpperCase(), 18, true)
    if (input.archetype) {
      y += 32
      drawRow(px, pw, y, `IDENTITY: ${input.archetype.title.toUpperCase()}`, 'VERIFIED', 17)
    }
    y += 32
    dashLine(px, y, pw)
    y += 36

    // Itemized Domains Section
    drawRow(px, pw, y, 'QTY  SUBJECT / DOMAIN', 'MAST / ATT', 16, true)
    y += 36
    const doms = input.domains?.breakdown.slice(0, 6) ?? []
    doms.forEach((d, idx) => {
      const qty = String(idx + 1).padStart(2, '0')
      drawRow(px, pw, y, `${qty}   ${domainLabel(d.domain).toUpperCase()}`, `${d.mastered_in_year}M / ${d.attempts}A`, 20)
      y += 40
    })

    y += 8
    dashLine(px, y, pw)
    y += 40

    // Core Telemetry Items
    if (input.headline) {
      drawRow(px, pw, y, 'ACTIVE UTC DAYS', `${input.headline.active_days} DAYS`, 20)
      y += 38
      drawRow(px, pw, y, 'LONGEST STREAK', `${input.headline.longest_streak_days} DAYS`, 20)
      y += 38
      drawRow(px, pw, y, 'VERIFIED ACCURACY', `${input.headline.accuracy_pct}%`, 20)
      y += 38
      drawRow(px, pw, y, 'ACTIVE SOLVING TIME', `${input.headline.active_answer_minutes} MIN`, 20)
      y += 38
    }
    if (input.fsrs && input.fsrs.reviews_completed > 0) {
      drawRow(px, pw, y, 'FSRS-6 RETENTION', `${input.fsrs.retention_pct}% (${input.fsrs.reviews_completed} REV)`, 20)
      y += 38
    }
    if (input.proofs && input.proofs.reasoning_solved > 0) {
      drawRow(px, pw, y, 'REASONING LAB PROOFS', `${input.proofs.reasoning_solved} SOLVED`, 20)
      y += 38
    }
    if (input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0) {
      drawRow(px, pw, y, 'COHORT STANDING', `RANK #${input.competitive.annual_rank}`, 20)
      y += 38
    }

    y += 12
    dashLine(px, y, pw)
    y += 48

    // Big Grand Total
    drawRow(px, pw, y, 'CONCEPTS MASTERED', String(input.headline?.concepts_mastered ?? 0), 26, true)
    y += 46
    drawRow(px, pw, y, 'TOTAL NET XP', (input.headline?.net_xp ?? 0).toLocaleString(), 32, true)
    y += 46
    dashLine(px, y, pw)
    y += 44

    ctx.fillStyle = inkMuted
    ctx.font = `500 17px ${mono}`
    const thanks = 'THANK YOU FOR LEARNING WITH MATHUA!'
    ctx.fillText(thanks, recX + (recW - ctx.measureText(thanks).width) / 2, y)

    // Deterministic Barcode near bottom of receipt
    const bcY = recY + recH - 178
    drawReceiptBarcode(
      ctx,
      px + 48,
      bcY,
      pw - 96,
      92,
      seed,
      `MTH-${input.year}-${String(input.headline?.net_xp ?? 0).padStart(6, '0')}-${String(input.headline?.active_days ?? 0).padStart(3, '0')}`,
      mono,
    )

    drawFooterBar(ctx, w, h, 66, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Receipt: Floating thermal receipt on left, editorial summary & barcode seal on right
  const recW = 540
  const recH = 540
  const recX = 64
  const recY = 44
  drawSerratedReceiptPaper(ctx, recX, recY, recW, recH, 18, 10)

  const px = recX + 36
  const pw = recW - 72
  let y = recY + 58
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

  // Right editorial callout
  const rx = recX + recW + 52
  const rw = w - rx - 52
  ctx.fillStyle = pal.accentPrimary
  ctx.font = `600 14px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ${input.year}`, rx, 118)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 54px ${sans}`
  wrapText(ctx, input.displayName, rw, 2).forEach((line, i) => ctx.fillText(line, rx, 184 + i * 58))
  if (input.archetype) {
    ctx.fillStyle = pal.accentWarm
    ctx.font = `600 20px ${mono}`
    ctx.fillText(input.archetype.title.toUpperCase(), rx, 310)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 18px ${sans}`
    wrapText(ctx, input.archetype.tagline, rw, 3).forEach((line, i) => ctx.fillText(line, rx, 348 + i * 26))
  }
  drawFooterBar(ctx, w, h, rx, input.year, false, pal, mono)
}

// ============================================================================
// 4. COLLECTOR'S FOIL CARD (Graded Holographic Trading Card — Identity!)
// ============================================================================

function draw3DCrystalSolid(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  archetypeId: string,
  pal: StudioPalette,
) {
  const accentMap: Record<string, string> = {
    proof_builder: pal.accentPrimary,
    problem_solver: pal.accentWarm,
    foundation_architect: pal.accentTertiary,
    explorer: pal.accentSecondary,
    consistent_learner: pal.accentPrimary,
    deep_thinker: '#a855f7',
    mathematical_generalist: pal.accentTertiary,
  }
  const baseHex = accentMap[archetypeId] ?? pal.accentPrimary
  drawSpotlight(ctx, cx, cy, radius * 2.1, hexToRgba(baseHex, pal.isLight ? 0.22 : 0.42))

  // Concentric precision rings
  ctx.save()
  ctx.strokeStyle = hexToRgba(pal.accentSecondary, 0.38)
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 1.24, 0, Math.PI * 2)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([5, 7])
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 1.48, 0, Math.PI * 2)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  const sides = archetypeId === 'explorer' ? 6 : archetypeId === 'foundation_architect' ? 4 : 5
  const rotY = 0.44
  const tiltX = 0.34
  const topPole: [number, number, number] = [0, -1.16, 0]
  const botPole: [number, number, number] = [0, 1.16, 0]
  const ring: [number, number, number][] = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + rotY
    ring.push([Math.cos(a), 0.1 * Math.sin(a * 2), Math.sin(a)])
  }

  const project = (v: [number, number, number]): [number, number, number] => {
    const [vx, vy, vz] = v
    const y1 = vy * Math.cos(tiltX) - vz * Math.sin(tiltX)
    const z1 = vy * Math.sin(tiltX) + vz * Math.cos(tiltX)
    const scale = 3.2 / (3.2 - z1 * 0.55)
    return [cx + vx * radius * 0.9 * scale, cy + y1 * radius * 0.9 * scale, z1]
  }

  const faces: [number[], number[], number[]][] = []
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides
    faces.push([topPole, ring[i], ring[next]])
    faces.push([botPole, ring[next], ring[i]])
  }

  const lightDir = [-0.45, -0.7, 0.55]
  const projected = faces
    .map(([a, b, c]) => {
      const pa = project(a as [number, number, number])
      const pb = project(b as [number, number, number])
      const pc = project(c as [number, number, number])
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]
      let nx = uy * vz - uz * vy
      let ny = uz * vx - ux * vz
      let nz = ux * vy - uy * vx
      const len = Math.hypot(nx, ny, nz) || 1
      nx /= len; ny /= len; nz /= len
      const dot = Math.max(0.2, Math.min(1, nx * lightDir[0] + ny * lightDir[1] + nz * lightDir[2] * 0.9 + 0.45))
      return { pa, pb, pc, dot, depth: (pa[2] + pb[2] + pc[2]) / 3 }
    })
    .sort((f1, f2) => f1.depth - f2.depth)

  ctx.save()
  for (const f of projected) {
    ctx.beginPath()
    ctx.moveTo(f.pa[0], f.pa[1])
    ctx.lineTo(f.pb[0], f.pb[1])
    ctx.lineTo(f.pc[0], f.pc[1])
    ctx.closePath()
    ctx.fillStyle = shadeHex(baseHex.startsWith('#') ? baseHex : '#49a6eb', 0.5 + f.dot * 0.85)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    ctx.lineWidth = 1.4
    ctx.stroke()
  }
  ctx.restore()
}

function drawMiniRadar(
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
    ctx.strokeStyle = pal.border
    ctx.lineWidth = 1.2
    ctx.stroke()
  }

  ctx.font = `600 ${radius > 100 ? 12 : 10}px ${mono}`
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2
    const [k, score] = axes[i]
    const val = Math.max(0.15, Math.min(1, score / 100))
    pts.push([cx + Math.cos(ang) * radius * val, cy + Math.sin(ang) * radius * val])
    const lx = cx + Math.cos(ang) * (radius + 20)
    const ly = cy + Math.sin(ang) * (radius + 16)
    const lbl = shortLabels[k] ?? k.slice(0, 6).toUpperCase()
    const tw = ctx.measureText(lbl).width
    ctx.fillStyle = pal.textSecondary
    ctx.fillText(lbl, Math.cos(ang) < -0.2 ? lx - tw : Math.cos(ang) > 0.2 ? lx : lx - tw / 2, ly + 4)
  }

  ctx.beginPath()
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
  ctx.closePath()
  ctx.fillStyle = hexToRgba(pal.accentPrimary, 0.34)
  ctx.fill()
  ctx.strokeStyle = pal.accentSecondary
  ctx.lineWidth = 2.5
  ctx.stroke()
  ctx.restore()
}

function drawFoilTradingCard(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  const arch = input.archetype!
  fillStudioBackground(ctx, w, h, pal)

  // Outer graded collectible foil card frame
  const m = isStory ? 44 : 26
  const cw = w - m * 2
  const ch = h - m * 2

  ctx.save()
  roundedRectPath(ctx, m, m, cw, ch, 34)
  // Prismatic holographic outer frame gradient!
  const foilBorder = ctx.createLinearGradient(m, m, m + cw, m + ch)
  foilBorder.addColorStop(0.0, '#ff6ec7')
  foilBorder.addColorStop(0.25, '#818cf8')
  foilBorder.addColorStop(0.5, '#22d3ee')
  foilBorder.addColorStop(0.75, '#34d399')
  foilBorder.addColorStop(1.0, '#facc15')
  ctx.strokeStyle = foilBorder
  ctx.lineWidth = isStory ? 12 : 8
  ctx.stroke()

  // Clip inner card interior to apply shimmering foil sheen cleanly
  roundedRectPath(ctx, m + 6, m + 6, cw - 12, ch - 12, 28)
  ctx.fillStyle = pal.isLight ? '#fdfcff' : '#0c0a1d'
  ctx.fill()
  ctx.clip()
  drawHolographicSheen(ctx, m, m, cw, ch, pal.isLight ? 0.24 : 0.42, seed)
  ctx.restore()

  const rarity =
    input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0
      ? `MYTHIC · RANK #${input.competitive.annual_rank}`
      : arch.is_light_fallback
        ? 'RARE · EARLY EDITION'
        : `FOIL · ${input.year} EDITION`

  const px = m + (isStory ? 48 : 36)
  const pw = cw - (isStory ? 96 : 72)

  if (isStory) {
    // Trading Card Top Title Bar
    ctx.fillStyle = pal.accentSecondary
    ctx.font = `700 17px ${mono}`
    ctx.fillText(`λ MATHUA COLLECTIBLE · NO. ${String(seed % 999).padStart(3, '0')}`, px, m + 58)
    ctx.font = `700 14px ${mono}`
    const rw = ctx.measureText(rarity).width + 28
    drawPill(ctx, m + cw - 48 - rw, m + 36, rarity, pal.accentWarm, hexToRgba(pal.accentWarm, 0.18), mono, 14)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 62px ${sans}`
    const titleLines = wrapText(ctx, arch.title, pw, 2)
    titleLines.forEach((line, i) => ctx.fillText(line, px, m + 128 + i * 64))
    const afterTitleY = m + 128 + (titleLines.length - 1) * 64
    ctx.fillStyle = pal.textSecondary
    ctx.font = `600 22px ${mono}`
    ctx.fillText(`${input.displayName.toUpperCase()}  ·  ${input.level.toUpperCase()}`, px, afterTitleY + 38)

    // Recessed Holographic Artwork Window with 3D Crystal Emblem!
    const winY = afterTitleY + 62
    const winH = 520
    drawGlassPanel(ctx, px, winY, pw, winH, pal, {
      radius: 22,
      borderColor: pal.accentSecondary,
      fill: pal.isLight ? 'rgba(240, 245, 255, 0.72)' : 'rgba(10, 8, 28, 0.78)',
    })
    drawStarfield(ctx, px + 10, winY + 10, pw - 20, winH - 20, seed + 7, '#ffffff', 55)
    draw3DCrystalSolid(ctx, px + pw / 2, winY + winH / 2 - 14, 152, arch.id, pal)

    // Tagline banner floating inside bottom of artwork window
    ctx.fillStyle = pal.textPrimary
    ctx.font = `500 22px ${sans}`
    const tagLines = wrapText(ctx, arch.tagline, pw - 64, 2)
    tagLines.forEach((line, i) => {
      const tw = ctx.measureText(line).width
      ctx.fillText(line, px + (pw - tw) / 2, winY + winH - 52 + i * 28)
    })

    // Lower Card Stats Area: Left 7-Axis Radar, Right RPG Attack/Power Bars!
    const statsY = winY + winH + 34
    const statsH = 440
    const leftW = Math.floor(pw * 0.48)
    const rightX = px + leftW + 24
    const rightW = pw - leftW - 24

    drawGlassPanel(ctx, px, statsY, leftW, statsH, pal, { radius: 20 })
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 13px ${mono}`
    ctx.fillText('IDENTITY RADAR', px + 20, statsY + 30)
    if (arch.supporting_metrics) {
      drawMiniRadar(ctx, px + leftW / 2, statsY + statsH / 2 + 14, 118, arch.supporting_metrics, pal, mono)
    }

    drawGlassPanel(ctx, rightX, statsY, rightW, statsH, pal, { radius: 20 })
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 13px ${mono}`
    ctx.fillText('POWER RATINGS', rightX + 22, statsY + 30)

    const powers = [
      { lbl: 'NET XP', val: (input.headline?.net_xp ?? 0).toLocaleString(), pct: Math.min(1, (input.headline?.net_xp ?? 0) / 10000), col: pal.accentPrimary },
      { lbl: 'ACCURACY', val: `${input.headline?.accuracy_pct ?? 0}%`, pct: (input.headline?.accuracy_pct ?? 0) / 100, col: pal.accentTertiary },
      { lbl: 'CONSISTENCY', val: `${input.headline?.active_days ?? 0}d`, pct: Math.min(1, (input.headline?.active_days ?? 0) / 180), col: pal.accentWarm },
      { lbl: 'FSRS RECALL', val: `${input.fsrs?.retention_pct ?? 0}%`, pct: (input.fsrs?.retention_pct ?? 0) / 100, col: pal.accentSecondary },
      { lbl: 'MASTERED', val: String(input.headline?.concepts_mastered ?? 0), pct: Math.min(1, (input.headline?.concepts_mastered ?? 0) / 25), col: '#a855f7' },
    ]
    let py = statsY + 66
    for (const p of powers) {
      ctx.fillStyle = pal.textSecondary
      ctx.font = `600 14px ${mono}`
      ctx.fillText(p.lbl, rightX + 22, py)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 18px ${sans}`
      ctx.fillText(p.val, rightX + rightW - 22 - ctx.measureText(p.val).width, py)
      ctx.fillStyle = pal.surfaceElevated
      roundedRectPath(ctx, rightX + 22, py + 12, rightW - 44, 10, 5)
      ctx.fill()
      ctx.fillStyle = p.col
      roundedRectPath(ctx, rightX + 22, py + 12, Math.max(10, Math.round((rightW - 44) * Math.max(0.08, p.pct))), 10, 5)
      ctx.fill()
      py += 72
    }

    // Secondary strengths & engraved serial footer
    const footTop = statsY + statsH + 28
    if (arch.secondary_strengths && arch.secondary_strengths.length > 0) {
      let sx = px
      for (const s of arch.secondary_strengths.slice(0, 3)) {
        const spw = drawPill(ctx, sx, footTop, `✦ ${s.toUpperCase()}`, pal.accentTertiary, hexToRgba(pal.accentTertiary, 0.16), mono, 14)
        sx += spw + 12
      }
    }
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 15px ${mono}`
    ctx.fillText(wrapText(ctx, `BASIS: ${arch.evidence}`, pw, 1)[0] ?? arch.evidence, px, m + ch - 78)
    ctx.fillStyle = pal.accentSecondary
    ctx.fillText(`MTH-${input.year}-FIRST-EDITION`, px, m + ch - 40)
    const wm = 'mathua.com/wrapped · Mastery-gated adaptive learning'
    ctx.fillStyle = pal.textMuted
    ctx.font = `400 14px ${mono}`
    ctx.fillText(wm, m + cw - 48 - ctx.measureText(wm).width, m + ch - 40)
    return
  }

  // LANDSCAPE Collector's Foil Card
  const winW = 360
  drawGlassPanel(ctx, px, m + 36, winW, ch - 72, pal, {
    radius: 20,
    borderColor: pal.accentSecondary,
    fill: pal.isLight ? 'rgba(240, 245, 255, 0.72)' : 'rgba(10, 8, 28, 0.8)',
  })
  drawStarfield(ctx, px + 10, m + 46, winW - 20, ch - 92, seed + 7, '#ffffff', 40)
  draw3DCrystalSolid(ctx, px + winW / 2, m + ch / 2 - 20, 118, arch.id, pal)
  ctx.fillStyle = pal.accentWarm
  ctx.font = `700 12px ${mono}`
  ctx.fillText(rarity, px + (winW - ctx.measureText(rarity).width) / 2, m + ch - 62)

  const rx = px + winW + 36
  const rw = m + cw - 36 - rx
  ctx.fillStyle = pal.accentSecondary
  ctx.font = `600 13px ${mono}`
  ctx.fillText(`λ MATHUA COLLECTIBLE · ${input.year} EDITION`, rx, m + 58)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 46px ${sans}`
  ctx.fillText(wrapText(ctx, arch.title, rw, 1)[0] ?? arch.title, rx, m + 114)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `600 16px ${mono}`
  ctx.fillText(`${input.displayName.toUpperCase()} · ${input.level.toUpperCase()}`, rx, m + 148)
  ctx.font = `400 18px ${sans}`
  wrapText(ctx, arch.tagline, rw, 2).forEach((line, i) => ctx.fillText(line, rx, m + 190 + i * 26))

  if (arch.supporting_metrics) {
    drawMiniRadar(ctx, rx + rw - 135, m + ch - 180, 92, arch.supporting_metrics, pal, mono)
  }
  const miniStats = [
    `NET XP: ${(input.headline?.net_xp ?? 0).toLocaleString()}`,
    `MASTERED: ${input.headline?.concepts_mastered ?? 0}`,
    `ACCURACY: ${input.headline?.accuracy_pct ?? 0}%`,
    `STREAK: ${input.headline?.longest_streak_days ?? 0} DAYS`,
  ]
  ctx.font = `600 15px ${mono}`
  miniStats.forEach((s, i) => {
    ctx.fillStyle = i % 2 === 0 ? pal.textPrimary : pal.accentPrimary
    ctx.fillText(s, rx, m + 286 + i * 34)
  })
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 12px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', rx, m + ch - 34)
}

// ============================================================================
// 5. SWISS EDITORIAL PRINT (Museum Risograph Art Print with Halftone Overprints!)
// ============================================================================

function drawSwissRisographPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  // Always honor Swiss risograph editorial contrast (adapting gracefully to the chosen color world)
  fillStudioBackground(ctx, w, h, pal)
  const padX = isStory ? 64 : 50
  const contentW = w - padX * 2

  // Risograph ink colors
  const inkA = pal.accentPrimary
  const inkB = pal.accentSecondary
  const inkC = pal.accentTertiary
  const inkD = pal.accentWarm

  // Colossal bleeding "2026" Swiss typography with subtle 2-plate risograph offset!
  const yrStr = String(input.year)
  const yrFont = isStory ? 330 : 210
  ctx.save()
  ctx.font = `700 ${yrFont}px ${sans}`
  ctx.fillStyle = hexToRgba(inkB, pal.isLight ? 0.28 : 0.32)
  ctx.fillText(yrStr, padX - 8 + 7, isStory ? 286 + 6 : 186 + 4)
  ctx.fillStyle = inkA
  ctx.fillText(yrStr, padX - 8, isStory ? 286 : 186)
  ctx.restore()

  // Swiss hairline rules
  const ruleY = isStory ? 320 : 212
  ctx.fillStyle = pal.textPrimary
  ctx.fillRect(padX, ruleY, contentW, 4)

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 20 : 14}px ${mono}`
  ctx.fillText('λ MATHUA ARCHIVE · EDITION 01', padX, ruleY + (isStory ? 36 : 26))
  const rightMeta = `${input.displayName.toUpperCase()} // ${input.level.toUpperCase()}`
  ctx.fillText(rightMeta, padX + contentW - ctx.measureText(rightMeta).width, ruleY + (isStory ? 36 : 26))

  ctx.fillStyle = pal.borderStrong
  ctx.fillRect(padX, ruleY + (isStory ? 54 : 38), contentW, 1.5)

  // Overlapping Risograph Halftone Domain Circles (Multiply-style overprint art!)
  const doms = (input.domains?.breakdown ?? []).slice(0, 4)
  const circleColors = [inkA, inkB, inkC, inkD]

  if (isStory) {
    const artTop = ruleY + 86
    const artH = 660
    const cx0 = w * 0.5
    const cy0 = artTop + artH * 0.48
    const maxW = Math.max(1, ...(doms.map((d) => d.attempts + d.mastered_in_year * 5)))

    const offsets: [number, number][] = [
      [-120, -40],
      [115, -18],
      [-55, 130],
      [135, 125],
    ]

    doms.forEach((d, idx) => {
      const ratio = Math.max(0.36, Math.sqrt((d.attempts + d.mastered_in_year * 5) / maxW))
      const r = Math.round(ratio * 215)
      const [ox, oy] = offsets[idx] ?? [0, 0]
      const col = circleColors[idx % circleColors.length]

      // Translucent ink disc + risograph halftone overlay
      ctx.save()
      ctx.beginPath()
      ctx.arc(cx0 + ox, cy0 + oy, r, 0, Math.PI * 2)
      ctx.fillStyle = hexToRgba(col, pal.isLight ? 0.24 : 0.28)
      ctx.fill()
      drawHalftoneCircle(ctx, cx0 + ox, cy0 + oy, r * 0.92, hexToRgba(col, pal.isLight ? 0.55 : 0.5), 11)
      ctx.strokeStyle = col
      ctx.lineWidth = 2.5
      ctx.stroke()
      ctx.restore()
    })

    // Editorial figure callout tags over/beside artwork
    let ly = artTop + 28
    doms.forEach((d, idx) => {
      const col = circleColors[idx % circleColors.length]
      ctx.fillStyle = col
      ctx.font = `700 15px ${mono}`
      ctx.fillText(`0${idx + 1} · ${domainLabel(d.domain).toUpperCase()} (${d.mastered_in_year}M)`, padX, ly)
      ly += 28
    })

    // Asymmetric Swiss 4-Figure Data Grid
    const gridY = artTop + artH + 24
    ctx.fillStyle = pal.textPrimary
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
      const fy = gridY + 34 + row * 214
      if (col === 1) {
        ctx.fillStyle = pal.border
        ctx.fillRect(fx - 20, fy - 12, 1.5, 180)
      }
      if (row === 1) {
        ctx.fillStyle = pal.border
        ctx.fillRect(padX, fy - 24, contentW, 1.5)
      }
      ctx.fillStyle = f.col
      ctx.font = `700 16px ${mono}`
      ctx.fillText(`${f.fig} — ${f.lbl}`, fx, fy + 16)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 84px ${sans}`
      ctx.fillText(f.val, fx, fy + 114)
    })

    if (input.archetype) {
      const archY = gridY + 476
      ctx.fillStyle = pal.textPrimary
      ctx.fillRect(padX, archY, contentW, 2)
      ctx.fillStyle = inkA
      ctx.font = `700 16px ${mono}`
      ctx.fillText('ARCHETYPE CLASSIFICATION', padX, archY + 36)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 44px ${sans}`
      ctx.fillText(input.archetype.title, padX, archY + 92)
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
    const r = Math.round(ratio * 110)
    const [ox, oy] = cOffsets[idx] ?? [0, 0]
    const col = circleColors[idx % circleColors.length]
    ctx.beginPath()
    ctx.arc(cx0 + ox, cy0 + oy, r, 0, Math.PI * 2)
    ctx.fillStyle = hexToRgba(col, 0.25)
    ctx.fill()
    drawHalftoneCircle(ctx, cx0 + ox, cy0 + oy, r * 0.9, hexToRgba(col, 0.5), 9)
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
// 6. HALL OF MILESTONES (Obsidian & Molten Gold Championship Plaque)
// ============================================================================

function drawMetallicCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  tier: string,
  mono: string,
) {
  const metal = LEAGUE_METALS[tier.toLowerCase()] ?? LEAGUE_METALS.gold
  drawSpotlight(ctx, cx, cy, size * 2.2, metal.glow)

  ctx.save()
  const pts: [number, number][] = [
    [cx, cy - size],
    [cx + size * 0.88, cy - size * 0.4],
    [cx + size * 0.72, cy + size * 0.54],
    [cx, cy + size],
    [cx - size * 0.72, cy + size * 0.54],
    [cx - size * 0.88, cy - size * 0.4],
  ]

  ctx.beginPath()
  ctx.moveTo(cx, cy - size)
  ctx.lineTo(cx, cy + size)
  ctx.lineTo(pts[4][0], pts[4][1])
  ctx.lineTo(pts[5][0], pts[5][1])
  ctx.closePath()
  ctx.fillStyle = metal.hi
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(cx, cy - size)
  ctx.lineTo(pts[1][0], pts[1][1])
  ctx.lineTo(pts[2][0], pts[2][1])
  ctx.lineTo(cx, cy + size)
  ctx.closePath()
  ctx.fillStyle = metal.mid
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(cx, cy - size * 0.62)
  ctx.lineTo(cx + size * 0.54, cy - size * 0.24)
  ctx.lineTo(cx + size * 0.42, cy + size * 0.34)
  ctx.lineTo(cx, cy + size * 0.64)
  ctx.lineTo(cx - size * 0.42, cy + size * 0.34)
  ctx.lineTo(cx - size * 0.54, cy - size * 0.24)
  ctx.closePath()
  ctx.fillStyle = metal.low
  ctx.fill()
  ctx.strokeStyle = metal.hi
  ctx.lineWidth = 2.2
  ctx.stroke()

  ctx.beginPath()
  pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)))
  ctx.closePath()
  ctx.strokeStyle = metal.hi
  ctx.lineWidth = 2.6
  ctx.stroke()

  ctx.fillStyle = '#ffffff'
  ctx.font = `700 ${Math.round(size * 0.64)}px ${mono}`
  ctx.fillText('λ', cx - ctx.measureText('λ').width / 2, cy + Math.round(size * 0.22))
  ctx.restore()
}

function drawMilestonePlaquePoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  fillStudioBackground(ctx, w, h, pal)
  const items = collectAchievementsList(input.achievements)
  const hero = items[0]
  const padX = isStory ? 68 : 54
  const contentW = w - padX * 2

  // Radiating geometric championship sun-rays behind crest!
  const rayCx = isStory ? w / 2 : 168
  const rayCy = isStory ? 440 : h / 2 - 14
  ctx.save()
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(rayCx, rayCy)
    ctx.lineTo(rayCx + Math.cos(a) * Math.max(w, h) * 0.55, rayCy + Math.sin(a) * Math.max(w, h) * 0.55)
    ctx.strokeStyle = hexToRgba(pal.accentWarm, pal.isLight ? 0.08 : 0.11)
    ctx.lineWidth = i % 2 === 0 ? 2 : 1
    ctx.stroke()
  }
  ctx.restore()

  if (pal.holoIntensity > 0.25) {
    drawHolographicSheen(ctx, 0, 0, w, h, pal.holoIntensity * 0.4, seed)
  }

  // Engraved metallic outer double-border plaque frame
  const inset = isStory ? 32 : 22
  roundedRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, 20)
  ctx.strokeStyle = hexToRgba(pal.accentWarm, 0.55)
  ctx.lineWidth = 2
  ctx.stroke()
  roundedRectPath(ctx, inset + 8, inset + 8, w - (inset + 8) * 2, h - (inset + 8) * 2, 16)
  ctx.strokeStyle = hexToRgba(pal.accentWarm, 0.22)
  ctx.lineWidth = 1
  ctx.stroke()

  if (isStory) {
    ctx.fillStyle = pal.accentWarm
    ctx.font = `600 18px ${mono}`
    const topStr = `λ MATHUA HALL OF MILESTONES · ${input.year}`
    ctx.fillText(topStr, (w - ctx.measureText(topStr).width) / 2, 108)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 42px ${sans}`
    const nm = input.displayName
    ctx.fillText(nm, (w - ctx.measureText(nm).width) / 2, 168)

    // Centerpiece 3D Gold Crest
    drawMetallicCrest(ctx, w / 2, 410, 128, 'gold', mono)

    // Hero Breakthrough Statement
    let y = 608
    if (hero) {
      ctx.fillStyle = pal.accentWarm
      ctx.font = `700 18px ${mono}`
      const hTitle = hero.title.toUpperCase()
      ctx.fillText(hTitle, (w - ctx.measureText(hTitle).width) / 2, y)
      y += 66

      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 62px ${sans}`
      const valLines = wrapText(ctx, hero.value, contentW, 2)
      valLines.forEach((line, i) => {
        ctx.fillText(line, (w - ctx.measureText(line).width) / 2, y + i * 68)
      })
      y += valLines.length * 68 + 14

      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 23px ${sans}`
      wrapText(ctx, hero.detail, contentW - 60, 2).forEach((line, i) => {
        ctx.fillText(line, (w - ctx.measureText(line).width) / 2, y + i * 32)
      })
      y += 86
    }

    // Engraved divider + Clean Editorial Milestone Ledger (NO identical rounded boxes!)
    ctx.fillStyle = hexToRgba(pal.accentWarm, 0.5)
    ctx.fillRect(padX, y, contentW, 2)
    y += 38

    const rest = items.slice(1, 7)
    for (const item of rest) {
      if (y > h - 120) break
      const valDisplay = item.domain && item.value.toLowerCase() === item.domain.toLowerCase()
        ? prettyDomainName(item.domain)
        : item.value
      ctx.fillStyle = pal.accentWarm
      ctx.font = `600 14px ${mono}`
      ctx.fillText(item.title.toUpperCase(), padX, y)
      if (item.date) {
        ctx.fillStyle = pal.textMuted
        ctx.fillText(item.date, padX + contentW - ctx.measureText(item.date).width, y)
      }
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 32px ${sans}`
      ctx.fillText(wrapText(ctx, valDisplay, contentW, 1)[0] ?? valDisplay, padX, y + 40)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 17px ${sans}`
      ctx.fillText(wrapText(ctx, item.detail, contentW, 1)[0] ?? item.detail, padX, y + 68)
      ctx.fillStyle = pal.border
      ctx.fillRect(padX, y + 86, contentW, 1)
      y += 116
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Hall of Milestones
  drawMetallicCrest(ctx, 168, h / 2 - 14, 96, 'gold', mono)
  const rx = 310
  const rw = w - rx - 58
  ctx.fillStyle = pal.accentWarm
  ctx.font = `600 13px ${mono}`
  ctx.fillText(`λ MATHUA HALL OF MILESTONES · ${input.year} · ${input.displayName.toUpperCase()}`, rx, 76)
  if (hero) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 13px ${mono}`
    ctx.fillText(hero.title.toUpperCase(), rx, 118)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 44px ${sans}`
    ctx.fillText(wrapText(ctx, hero.value, rw, 1)[0] ?? hero.value, rx, 170)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 18px ${sans}`
    ctx.fillText(wrapText(ctx, hero.detail, rw, 1)[0] ?? hero.detail, rx, 204)
  }
  ctx.fillStyle = hexToRgba(pal.accentWarm, 0.45)
  ctx.fillRect(rx, 234, rw, 1.5)

  const restL = items.slice(1, 5)
  const colW = rw / 2
  restL.forEach((item, idx) => {
    const cx = rx + (idx % 2) * colW
    const cy = 278 + Math.floor(idx / 2) * 134
    const valDisplay = item.domain && item.value.toLowerCase() === item.domain.toLowerCase()
      ? prettyDomainName(item.domain)
      : item.value
    ctx.fillStyle = pal.accentWarm
    ctx.font = `600 11px ${mono}`
    ctx.fillText(item.title.toUpperCase(), cx, cy)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 28px ${sans}`
    ctx.fillText(wrapText(ctx, valDisplay, colW - 22, 1)[0] ?? valDisplay, cx, cy + 36)
    ctx.fillStyle = pal.textMuted
    ctx.font = `400 13px ${mono}`
    ctx.fillText(wrapText(ctx, item.date || item.detail, colW - 22, 1)[0] ?? '', cx, cy + 62)
  })
  drawFooterBar(ctx, w, h, rx, input.year, false, pal, mono)
}

// ============================================================================
// 7. EVOLUTION ARC (Generative Flow-Field + 3D Rising Glass Monoliths)
// ============================================================================

function drawEvolutionArcPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  const tr = input.transformation!
  const metrics = (tr.metrics ?? []).slice(0, 4)
  fillStudioBackground(ctx, w, h, pal)
  drawGenerativeFlowField(ctx, 0, h * 0.08, w, h * 0.72, seed + 13, pal.accentPrimary, pal.accentTertiary, 32)
  drawSpotlight(ctx, w * 0.76, h * 0.28, w * 0.55, hexToRgba(pal.accentTertiary, pal.isLight ? 0.14 : 0.28))

  const padX = isStory ? 68 : 54
  const contentW = w - padX * 2

  ctx.fillStyle = pal.accentTertiary
  ctx.font = `600 ${isStory ? 18 : 13}px ${mono}`
  ctx.fillText(`λ EVOLUTION ARC · ${(tr.baseline_label ?? 'START').toUpperCase()} → ${(tr.end_label ?? 'END').toUpperCase()}`, padX, isStory ? 84 : 52)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 56 : 38}px ${sans}`
  ctx.fillText(input.displayName, padX, isStory ? 156 : 100)

  const drawMonoliths = (sx: number, sy: number, sw: number, sh: number) => {
    const count = Math.max(1, metrics.length)
    const slotW = sw / count
    const baseY = sy + sh - (isStory ? 56 : 38)
    const maxBarH = sh - (isStory ? 136 : 92)
    const rx = Math.min(36, slotW * 0.18)
    const ry = rx * 0.44

    metrics.forEach((m, i) => {
      const center = sx + slotW * i + slotW / 2
      const peak = Math.max(1, m.start_val, m.end_val, m.unit === 'pct' ? 100 : 1)
      const hStart = Math.max(16, (m.start_val / peak) * maxBarH)
      const hEnd = Math.max(18, (m.end_val / peak) * maxBarH)

      const startHex = pal.isLight ? '#94a3b8' : '#334155'
      drawIsoTower(ctx, center - rx * 1.15, baseY, rx, ry, hStart, shadeHex(startHex, 1.2), startHex, shadeHex(startHex, 0.7))

      const endHex = m.delta >= 0 ? pal.accentTertiary : pal.accentWarm
      drawIsoTower(ctx, center + rx * 1.15, baseY, rx, ry, hEnd, shadeHex(endHex, 1.26), endHex, shadeHex(endHex, 0.68), {
        edgeCol: 'rgba(255, 255, 255, 0.5)',
        beamCol: !pal.isLight ? hexToRgba(endHex, 0.25) : undefined,
      })

      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const dStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      ctx.font = `700 ${isStory ? 28 : 18}px ${sans}`
      ctx.fillStyle = endHex
      ctx.fillText(dStr, center + rx * 1.15 - ctx.measureText(dStr).width / 2, baseY - hEnd - ry - 14)

      ctx.fillStyle = pal.textSecondary
      ctx.font = `600 ${isStory ? 14 : 11}px ${mono}`
      const shortLbl = m.label.split(' ').slice(0, 2).join(' ').toUpperCase()
      ctx.fillText(shortLbl, center - ctx.measureText(shortLbl).width / 2, baseY + (isStory ? 34 : 24))
    })
  }

  if (isStory) {
    drawMonoliths(padX, 220, contentW, 560)
    let y = 840
    for (const m of metrics) {
      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      const col = m.delta >= 0 ? pal.accentTertiary : pal.accentWarm
      ctx.fillStyle = pal.border
      ctx.fillRect(padX, y, contentW, 1.5)
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 16px ${mono}`
      ctx.fillText(m.label.toUpperCase(), padX, y + 38)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 62px ${sans}`
      ctx.fillText(`${fmt(m.start_val)}  →  ${fmt(m.end_val)}`, padX, y + 114)
      ctx.fillStyle = col
      ctx.font = `700 54px ${sans}`
      ctx.fillText(deltaStr, padX + contentW - ctx.measureText(deltaStr).width, y + 112)
      y += 196
    }
    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  const leftW = Math.floor(contentW * 0.5)
  drawMonoliths(padX, 134, leftW, h - 180)
  const rx = padX + leftW + 36
  const rw = contentW - leftW - 36
  let ry = 148
  for (const m of metrics) {
    const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
    const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
    const col = m.delta >= 0 ? pal.accentTertiary : pal.accentWarm
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
    ctx.fillText(m.label.toUpperCase(), rx, ry)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 34px ${sans}`
    ctx.fillText(`${fmt(m.start_val)} → ${fmt(m.end_val)}`, rx, ry + 40)
    ctx.fillStyle = col
    ctx.font = `700 28px ${mono}`
    ctx.fillText(deltaStr, rx + rw - ctx.measureText(deltaStr).width, ry + 38)
    ctx.fillStyle = pal.border
    ctx.fillRect(rx, ry + 56, rw, 1)
    ry += 98
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 8. CHAMPIONSHIP BANNER (Dynamic League-Metal Banner + Crown Reign Timeline)
// ============================================================================

function drawChampionshipBannerPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  const c = input.competitive!
  const tier = c.peak_league_tier || 'gold'
  const metal = LEAGUE_METALS[tier.toLowerCase()] ?? LEAGUE_METALS.gold

  fillStudioBackground(ctx, w, h, pal)
  drawSpotlight(ctx, w * 0.5, h * 0.25, w * 0.72, metal.glow)
  if (pal.holoIntensity > 0.2) {
    drawHolographicSheen(ctx, 0, 0, w, h, pal.holoIntensity * 0.45, seed)
  }

  // Colossal watermark rank behind championship banner!
  ctx.save()
  ctx.fillStyle = hexToRgba(metal.mid, pal.isLight ? 0.14 : 0.11)
  ctx.font = `700 ${isStory ? 440 : 280}px ${sans}`
  const wm = c.annual_rank > 0 ? `#${c.annual_rank}` : tier.slice(0, 3).toUpperCase()
  ctx.fillText(wm, w - ctx.measureText(wm).width - 28, isStory ? 560 : 340)
  ctx.restore()

  const padX = isStory ? 68 : 54
  const contentW = w - padX * 2

  ctx.fillStyle = metal.hi
  ctx.font = `600 ${isStory ? 18 : 13}px ${mono}`
  ctx.fillText(`λ CHAMPIONSHIP BANNER · ${input.year} · ${tier.toUpperCase()} TIER`, padX, isStory ? 84 : 52)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 54 : 38}px ${sans}`
  ctx.fillText(input.displayName, padX, isStory ? 152 : 100)

  if (isStory) {
    drawMetallicCrest(ctx, padX + 124, 344, 108, tier, mono)
    const tx = padX + 272
    ctx.fillStyle = metal.hi
    ctx.font = `700 20px ${mono}`
    ctx.fillText(`${input.year} STANDING`, tx, 286)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 94px ${sans}`
    ctx.fillText(c.annual_rank > 0 ? `#${c.annual_rank}` : tier.toUpperCase(), tx, 384)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 22px ${mono}`
    ctx.fillText(
      c.annual_rank > 0 ? `TOP ${c.top_percentile}% OF ${c.cohort_size} LEARNERS` : `${c.league_weeks_competed} WEEKS COMPETED`,
      tx,
      428,
    )

    // Clean 4-column metallic reign metrics
    let y = 528
    ctx.fillStyle = hexToRgba(metal.mid, 0.5)
    ctx.fillRect(padX, y, contentW, 2)
    y += 38

    const metrics = [
      { l: 'LEAGUE WEEKS', v: `${c.league_weeks_competed}w`, s: `${c.league_podiums} podiums` },
      { l: 'BEST WEEK XP', v: c.best_week_xp.toLocaleString(), s: c.best_week_key || 'peak week' },
      { l: 'DAYS AT #1', v: `${c.days_at_rank_1}d`, s: `${c.consecutive_days_at_rank_1 ?? 0}d streak` },
      { l: 'TOP-10 DAYS', v: `${c.days_in_top_10}d`, s: `${c.tracked_snapshot_days}d tracked` },
    ]
    const cw2 = contentW / 2
    metrics.forEach((m, i) => {
      const mx = padX + (i % 2) * cw2
      const my = y + Math.floor(i / 2) * 144
      ctx.fillStyle = metal.hi
      ctx.font = `600 14px ${mono}`
      ctx.fillText(m.l, mx, my + 16)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 60px ${sans}`
      ctx.fillText(m.v, mx, my + 82)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 16px ${mono}`
      ctx.fillText(m.s, mx, my + 112)
    })
    y += 316

    // Permanent Earned Title Championship Ribbons
    if (c.titles && c.titles.length > 0) {
      ctx.fillStyle = metal.hi
      ctx.font = `700 16px ${mono}`
      ctx.fillText('PERMANENT EARNED TITLES', padX, y)
      y += 28
      for (const t of c.titles.slice(0, 4)) {
        drawGlassPanel(ctx, padX, y, contentW, 68, pal, {
          radius: 14,
          borderColor: hexToRgba(metal.mid, 0.55),
          accentTop: metal.hi,
        })
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 24px ${sans}`
        ctx.fillText(`✦  ${t.label}`, padX + 24, y + 43)
        ctx.fillStyle = metal.hi
        ctx.font = `600 17px ${mono}`
        const pk = `${t.period_key}${t.shared_tie ? ' · SHARED #1' : ''}`
        ctx.fillText(pk, padX + contentW - 24 - ctx.measureText(pk).width, y + 42)
        y += 84
      }
      y += 18
    }

    // Glowing Leadership Timeline Track
    if (c.leadership_timeline && c.leadership_timeline.length > 0 && y + 140 < h - 80) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 15px ${mono}`
      ctx.fillText('LEADERSHIP TIMELINE', padX, y)
      y += 30
      const lineX = padX + 12
      const events = c.leadership_timeline.slice(0, 4)
      ctx.strokeStyle = hexToRgba(metal.mid, 0.6)
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(lineX, y + 8)
      ctx.lineTo(lineX, y + (events.length - 1) * 58 + 8)
      ctx.stroke()

      events.forEach((ev, idx) => {
        const ey = y + idx * 58
        ctx.beginPath()
        ctx.arc(lineX, ey + 8, 6, 0, Math.PI * 2)
        ctx.fillStyle = metal.hi
        ctx.fill()
        ctx.fillStyle = metal.hi
        ctx.font = `600 15px ${mono}`
        ctx.fillText(ev.date, padX + 36, ey + 13)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 20px ${sans}`
        ctx.fillText(wrapText(ctx, `${ev.title} — ${ev.detail}`, contentW - 170, 1)[0] ?? ev.title, padX + 160, ey + 13)
      })
    }

    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Championship Banner
  drawMetallicCrest(ctx, 146, 280, 82, tier, mono)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 74px ${sans}`
  ctx.fillText(c.annual_rank > 0 ? `#${c.annual_rank}` : tier.toUpperCase(), 266, 276)
  ctx.fillStyle = metal.hi
  ctx.font = `600 16px ${mono}`
  ctx.fillText(
    `${tier.toUpperCase()} LEAGUE · ${c.days_at_rank_1}D AT #1 · ${c.days_in_top_10}D TOP-10`,
    266,
    314,
  )

  let ty = 376
  for (const t of (c.titles ?? []).slice(0, 3)) {
    const lbl = `✦ ${t.label.toUpperCase()} · ${t.period_key}`
    drawPill(ctx, padX, ty, lbl, metal.hi, hexToRgba(metal.mid, 0.2), mono, 13)
    ty += 46
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// 9. STAR CHART (Deep-Space Astronomical Observatory Frontier Poster!)
// ============================================================================

function drawStarChartPoster(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  w: number,
  h: number,
  isStory: boolean,
  pal: StudioPalette,
  mono: string,
  sans: string,
  seed: number,
) {
  const fr = input.frontier!
  const frTitle = fr.domain ? prettyDomainName(fr.domain) : fr.domain_label
  fillStudioBackground(ctx, w, h, pal)

  // Deep astronomical starfield + equatorial coordinate arcs
  drawStarfield(ctx, 0, 0, w, h, seed + 29, pal.isLight ? pal.accentPrimary : '#e0f2fe', isStory ? 160 : 90)
  const fx = isStory ? w * 0.56 : w * 0.68
  const fy = isStory ? 620 : h * 0.48
  drawSpotlight(ctx, fx, fy, isStory ? 380 : 240, hexToRgba(pal.accentTertiary, pal.isLight ? 0.18 : 0.34))
  drawSpotlight(ctx, fx - 140, fy + 80, isStory ? 260 : 160, hexToRgba(pal.accentPrimary, pal.isLight ? 0.14 : 0.24))

  // Concentric astronomical declination rings
  ctx.save()
  ctx.strokeStyle = hexToRgba(pal.accentSecondary, pal.isLight ? 0.16 : 0.18)
  ctx.lineWidth = 1.2
  for (const r of isStory ? [110, 210, 320, 440] : [75, 145, 220]) {
    ctx.beginPath()
    ctx.arc(fx, fy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  // Crosshair meridian lines
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([4, 8])
  ctx.beginPath()
  ctx.moveTo(fx, isStory ? 180 : 60)
  ctx.lineTo(fx, isStory ? 1040 : h - 60)
  ctx.moveTo(isStory ? 60 : w * 0.36, fy)
  ctx.lineTo(w - 40, fy)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  const padX = isStory ? 68 : 54
  const contentW = w - padX * 2

  ctx.fillStyle = pal.accentTertiary
  ctx.font = `600 ${isStory ? 18 : 13}px ${mono}`
  ctx.fillText(`λ OBSERVATORY STAR CHART · RA ${input.year}.12 · DAG-VERIFIED`, padX, isStory ? 84 : 52)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 46 : 34}px ${sans}`
  ctx.fillText(input.displayName, padX, isStory ? 148 : 98)

  // Draw constellation prerequisite stars -> Frontier Star -> Unlocked Satellite Stars
  const prereqs = (fr.supporting_domains?.length ? fr.supporting_domains : ['Core Foundations'])
    .slice(0, 3)
    .map(prettyDomainName)
  const sats = fr.ready_concepts.slice(0, 3)

  const prereqPts: [number, number, string][] = prereqs.map((lbl, idx) => {
    const spread = prereqs.length === 1 ? 0 : (idx / (prereqs.length - 1) - 0.5) * (isStory ? 340 : 220)
    return [isStory ? 210 : w * 0.48, fy + spread, lbl]
  })
  const satPts: [number, number, string][] = sats.map((rc, idx) => {
    const spread = sats.length === 1 ? 0 : (idx / (sats.length - 1) - 0.5) * (isStory ? 320 : 210)
    return [isStory ? 880 : w * 0.88, fy + spread, rc.label]
  })

  // Constellation edges
  ctx.save()
  for (const [px, py] of prereqPts) {
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.quadraticCurveTo((px + fx) / 2, py * 0.6 + fy * 0.4, fx, fy)
    ctx.strokeStyle = pal.accentPrimary
    ctx.lineWidth = 2.6
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([7, 7])
  for (const [sx, sy] of satPts) {
    ctx.beginPath()
    ctx.moveTo(fx, fy)
    ctx.quadraticCurveTo((fx + sx) / 2, fy * 0.5 + sy * 0.5, sx, sy)
    ctx.strokeStyle = pal.accentTertiary
    ctx.lineWidth = 2.2
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  const drawStarNode = (cx: number, cy: number, r: number, color: string, flare = false) => {
    drawSpotlight(ctx, cx, cy, r * 2.6, hexToRgba(color, 0.45))
    if (flare) {
      ctx.save()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(cx - r * 1.9, cy)
      ctx.lineTo(cx + r * 1.9, cy)
      ctx.moveTo(cx, cy - r * 1.9)
      ctx.lineTo(cx, cy + r * 1.9)
      ctx.stroke()
      ctx.restore()
    }
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.fillStyle = color
    ctx.fill()
    ctx.beginPath()
    ctx.arc(cx - r * 0.25, cy - r * 0.25, r * 0.4, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
  }

  // Prerequisite stars
  ctx.font = `600 ${isStory ? 18 : 12}px ${sans}`
  for (const [px, py, lbl] of prereqPts) {
    drawStarNode(px, py, isStory ? 18 : 12, pal.accentPrimary)
    ctx.fillStyle = pal.textPrimary
    ctx.fillText(lbl, px - ctx.measureText(lbl).width / 2, py + (isStory ? 40 : 28))
  }

  // Hero Next Frontier Star
  drawStarNode(fx, fy, isStory ? 34 : 24, pal.accentTertiary, true)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 30 : 20}px ${sans}`
  ctx.fillText(frTitle, fx - ctx.measureText(frTitle).width / 2, fy + (isStory ? 74 : 52))

  // Satellite unlocked stars
  ctx.font = `500 ${isStory ? 14 : 11}px ${mono}`
  for (const [sx, sy, lbl] of satPts) {
    drawStarNode(sx, sy, isStory ? 11 : 8, pal.accentSecondary)
    ctx.fillStyle = pal.textSecondary
    const short = wrapText(ctx, lbl, isStory ? 210 : 150, 1)[0] ?? lbl
    ctx.fillText(short, Math.min(w - 30 - ctx.measureText(short).width, sx - ctx.measureText(short).width / 2), sy + (isStory ? 30 : 22))
  }

  if (isStory) {
    // Bottom Editorial Observatory Readout
    let y = 1090
    ctx.fillStyle = pal.accentTertiary
    ctx.font = `700 18px ${mono}`
    ctx.fillText('NEXT REACHABLE FRONTIER', padX, y)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 80px ${sans}`
    ctx.fillText(wrapText(ctx, frTitle, contentW, 1)[0] ?? frTitle, padX, y + 86)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 26px ${sans}`
    wrapText(ctx, fr.explanation, contentW, 3).forEach((line, i) => ctx.fillText(line, padX, y + 144 + i * 36))

    y += 280
    ctx.fillStyle = pal.border
    ctx.fillRect(padX, y, contentW, 1.5)
    y += 40
    ctx.fillStyle = pal.accentSecondary
    ctx.font = `600 16px ${mono}`
    ctx.fillText('UNLOCKED TARGET CONCEPTS', padX, y)
    y += 46
    for (const rc of sats) {
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 28px ${sans}`
      ctx.fillText(`✦  ${wrapText(ctx, rc.label, contentW - 36, 1)[0] ?? rc.label}`, padX, y)
      if (rc.prereq_labels?.length) {
        ctx.fillStyle = pal.textMuted
        ctx.font = `400 15px ${mono}`
        ctx.fillText(`PREREQUISITES: ${rc.prereq_labels.join(' · ')}`, padX + 36, y + 26)
      }
      y += 78
    }
    drawFooterBar(ctx, w, h, padX, input.year, true, pal, mono)
    return
  }

  // LANDSCAPE Observatory Left Readout
  const lw = w * 0.4
  ctx.fillStyle = pal.accentTertiary
  ctx.font = `700 13px ${mono}`
  ctx.fillText('NEXT FRONTIER', padX, 174)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 54px ${sans}`
  ctx.fillText(wrapText(ctx, frTitle, lw, 1)[0] ?? frTitle, padX, 236)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 18px ${sans}`
  wrapText(ctx, fr.explanation, lw, 3).forEach((line, i) => ctx.fillText(line, padX, 276 + i * 26))
  let cy = 386
  for (const rc of sats) {
    ctx.fillStyle = pal.textPrimary
    ctx.font = `600 17px ${sans}`
    ctx.fillText(`✦ ${wrapText(ctx, rc.label, lw - 20, 1)[0] ?? rc.label}`, padX, cy)
    cy += 34
  }
  drawFooterBar(ctx, w, h, padX, input.year, false, pal, mono)
}

// ============================================================================
// EXPORT & NATIVE SHARE HELPERS
// ============================================================================

function buildCardFilename(input: CardRenderInput, options: CardRenderOptions): string {
  const layout = options.layout ?? 'year'
  const themeKey = resolveArtTheme(options.theme)
  const modeSuffix =
    layout === 'year' && options.format === 'landscape' ? `-${options.visualMode ?? 'skyline'}` : ''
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
