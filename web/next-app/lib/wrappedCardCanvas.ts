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
  WrappedPayload,
  WrappedProofSummary,
  WrappedPublicShare,
  WrappedTransformationSummary,
} from './wrappedApi'

export type CardFormat = 'story' | 'landscape'
export type CardTheme = 'dark' | 'light'
export type CardLayout = 'year' | 'identity' | 'achievement' | 'transformation' | 'legacy' | 'frontier'
export type CardVisualMode = 'skyline' | 'calendar'

export interface CardLayoutOption {
  id: CardLayout
  label: string
  shortLabel: string
}

export const ALL_CARD_LAYOUTS: CardLayoutOption[] = [
  { id: 'year', label: 'My Year on Mathua', shortLabel: 'Year' },
  { id: 'identity', label: 'My Learner Identity', shortLabel: 'Identity' },
  { id: 'achievement', label: 'My Greatest Achievement', shortLabel: 'Achievement' },
  { id: 'transformation', label: 'My Learning Transformation', shortLabel: 'Transformation' },
  { id: 'legacy', label: 'My Competitive Legacy', shortLabel: 'Legacy' },
  { id: 'frontier', label: 'My Next Frontier', shortLabel: 'Frontier' },
]

export interface CardRenderInput {
  year: number
  displayName: string
  level: string
  isPartialYear: boolean
  windowEnd: string
  headline?: WrappedHeadline
  activityHeatmap?: WrappedDailyPoint[]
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

interface Palette {
  bgTop: string
  bgMid: string
  bgBottom: string
  surface: string
  surfaceElevated: string
  panelGlass: string
  panelSpecular: string
  border: string
  borderStrong: string
  grid: string
  textPrimary: string
  textSecondary: string
  textMuted: string
  accentBlue: string
  accentCyan: string
  accentGreen: string
  accentAmber: string
  heatStops: [string, string, string, string, string]
  plinthTop: string
  plinthLeft: string
  plinthRight: string
  plinthEdge: string
}

const PALETTES: Record<CardTheme, Palette> = {
  dark: {
    bgTop: '#0a0d14',
    bgMid: '#101624',
    bgBottom: '#0b0e16',
    surface: 'rgba(20, 25, 36, 0.9)',
    surfaceElevated: 'rgba(30, 38, 54, 0.92)',
    panelGlass: 'rgba(18, 24, 36, 0.86)',
    panelSpecular: 'rgba(255, 255, 255, 0.08)',
    border: 'rgba(116, 146, 192, 0.24)',
    borderStrong: 'rgba(98, 174, 245, 0.45)',
    grid: 'rgba(120, 152, 200, 0.075)',
    textPrimary: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#8996ab',
    accentBlue: '#49a6eb',
    accentCyan: '#63d8ff',
    accentGreen: '#22c58b',
    accentAmber: '#f5b84c',
    heatStops: ['#1a2130', '#164270', '#1e69b8', '#3c9af5', '#73d4ff'],
    plinthTop: '#192233',
    plinthLeft: '#111827',
    plinthRight: '#0c111d',
    plinthEdge: 'rgba(99, 216, 255, 0.42)',
  },
  light: {
    bgTop: '#f5f8fd',
    bgMid: '#ffffff',
    bgBottom: '#edf2fa',
    surface: 'rgba(255, 255, 255, 0.94)',
    surfaceElevated: '#e8eef7',
    panelGlass: 'rgba(255, 255, 255, 0.9)',
    panelSpecular: 'rgba(255, 255, 255, 0.9)',
    border: 'rgba(148, 163, 184, 0.38)',
    borderStrong: 'rgba(45, 123, 229, 0.45)',
    grid: 'rgba(45, 82, 136, 0.065)',
    textPrimary: '#111827',
    textSecondary: '#374151',
    textMuted: '#64748b',
    accentBlue: '#256fd9',
    accentCyan: '#0284c7',
    accentGreen: '#059669',
    accentAmber: '#d9821f',
    heatStops: ['#e5ebf3', '#bdd8fc', '#72aaf0', '#246fcc', '#0c4b94'],
    plinthTop: '#e3eaf4',
    plinthLeft: '#cfd9e8',
    plinthRight: '#bcc9dc',
    plinthEdge: 'rgba(37, 111, 217, 0.35)',
  },
}

const LEAGUE_METALS: Record<string, { hi: string; mid: string; low: string; glow: string }> = {
  bronze: { hi: '#e3a574', mid: '#b9723c', low: '#7c451d', glow: 'rgba(205, 127, 50, 0.28)' },
  silver: { hi: '#eef2f7', mid: '#aeb9c7', low: '#687587', glow: 'rgba(174, 185, 199, 0.26)' },
  gold: { hi: '#ffe38e', mid: '#e7ad2b', low: '#9e6d0f', glow: 'rgba(245, 184, 76, 0.32)' },
  platinum: { hi: '#d6f5ff', mid: '#71cbe8', low: '#2a7f9e', glow: 'rgba(113, 203, 232, 0.32)' },
  diamond: { hi: '#c9e8ff', mid: '#5ca9ff', low: '#2458b8', glow: 'rgba(92, 169, 255, 0.36)' },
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
  return ALL_CARD_LAYOUTS.filter((opt) => {
    switch (opt.id) {
      case 'year':
        return Boolean(
          input.headline ||
            (input.domains && input.domains.breakdown.length > 0) ||
            (input.activityHeatmap && input.activityHeatmap.length > 0),
        )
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
      return kind === 'mono' ? `${resolved}, "JetBrains Mono", monospace` : `${resolved}, "Space Grotesk", sans-serif`
    }
  }
  return kind === 'mono' ? '"JetBrains Mono", monospace' : '"Space Grotesk", sans-serif'
}

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rad, y)
  ctx.lineTo(x + w - rad, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad)
  ctx.lineTo(x + w, y + h - rad)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h)
  ctx.lineTo(x + rad, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad)
  ctx.lineTo(x, y + rad)
  ctx.quadraticCurveTo(x, y, x + rad, y)
  ctx.closePath()
}

function fillGlassPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: Palette,
  opts?: { radius?: number; accentTop?: string; borderColor?: string },
) {
  const r = opts?.radius ?? 16
  ctx.save()
  roundedRectPath(ctx, x, y, w, h, r)
  ctx.fillStyle = pal.panelGlass
  ctx.fill()
  ctx.strokeStyle = opts?.borderColor ?? pal.border
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Specular top edge highlight.
  ctx.beginPath()
  ctx.moveTo(x + r, y + 1.5)
  ctx.lineTo(x + w - r, y + 1.5)
  ctx.strokeStyle = opts?.accentTop ?? pal.panelSpecular
  ctx.lineWidth = opts?.accentTop ? 3 : 1
  ctx.stroke()
  ctx.restore()
}

function drawSpotlight(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  innerColor: string,
) {
  if (typeof ctx.createRadialGradient !== 'function') return
  ctx.save()
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
  grad.addColorStop(0, innerColor)
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(cx, cy, radius, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

function drawStudioBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  theme: CardTheme,
  layout: CardLayout,
  pal: Palette,
) {
  const bgGrad = ctx.createLinearGradient(0, 0, w, h)
  bgGrad.addColorStop(0, pal.bgTop)
  bgGrad.addColorStop(0.5, pal.bgMid)
  bgGrad.addColorStop(1, pal.bgBottom)
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, w, h)

  // Layout-themed atmospheric spotlights.
  const isDark = theme === 'dark'
  if (layout === 'legacy' || layout === 'achievement') {
    drawSpotlight(ctx, w * 0.78, h * 0.18, Math.max(w, h) * 0.45, isDark ? 'rgba(245, 184, 76, 0.20)' : 'rgba(217, 130, 31, 0.12)')
    drawSpotlight(ctx, w * 0.2, h * 0.76, Math.max(w, h) * 0.42, isDark ? 'rgba(73, 166, 235, 0.16)' : 'rgba(37, 111, 217, 0.09)')
  } else if (layout === 'frontier' || layout === 'transformation') {
    drawSpotlight(ctx, w * 0.76, h * 0.22, Math.max(w, h) * 0.48, isDark ? 'rgba(34, 197, 139, 0.20)' : 'rgba(5, 150, 105, 0.11)')
    drawSpotlight(ctx, w * 0.18, h * 0.72, Math.max(w, h) * 0.44, isDark ? 'rgba(73, 166, 235, 0.17)' : 'rgba(37, 111, 217, 0.10)')
  } else {
    drawSpotlight(ctx, w * 0.8, h * 0.16, Math.max(w, h) * 0.48, isDark ? 'rgba(73, 166, 235, 0.24)' : 'rgba(37, 111, 217, 0.12)')
    drawSpotlight(ctx, w * 0.18, h * 0.56, Math.max(w, h) * 0.44, isDark ? 'rgba(34, 197, 139, 0.14)' : 'rgba(5, 150, 105, 0.08)')
    drawSpotlight(ctx, w * 0.72, h * 0.88, Math.max(w, h) * 0.36, isDark ? 'rgba(245, 184, 76, 0.12)' : 'rgba(217, 130, 31, 0.07)')
  }

  // Precision architectural drafting grid.
  ctx.save()
  ctx.strokeStyle = pal.grid
  ctx.lineWidth = 1
  const step = 48
  for (let x = step; x < w; x += step) {
    ctx.beginPath()
    ctx.moveTo(x, 0)
    ctx.lineTo(x, h)
    ctx.stroke()
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y)
    ctx.lineTo(w, y)
    ctx.stroke()
  }
  ctx.restore()

  // Outer studio frame + luminous top accent beam.
  const inset = 22
  ctx.save()
  roundedRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, 22)
  ctx.strokeStyle = pal.border
  ctx.lineWidth = 1.75
  ctx.stroke()

  const beam = ctx.createLinearGradient(inset + 24, 0, w - inset - 24, 0)
  beam.addColorStop(0, pal.accentBlue)
  beam.addColorStop(0.55, pal.accentGreen)
  beam.addColorStop(1, pal.accentAmber)
  ctx.fillStyle = beam
  ctx.fillRect(inset + 28, inset, w - inset * 2 - 56, 4)
  ctx.restore()
}

function drawPill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  accent: string,
  bgColor: string,
  mono: string,
  fontSize: number,
): number {
  ctx.save()
  ctx.font = `600 ${fontSize}px ${mono}`
  const tw = ctx.measureText(text).width
  const padX = Math.round(fontSize * 0.85)
  const ph = Math.round(fontSize * 1.95)
  const pw = tw + padX * 2
  roundedRectPath(ctx, x, y, pw, ph, ph / 2)
  ctx.fillStyle = bgColor
  ctx.fill()
  ctx.strokeStyle = accent
  ctx.lineWidth = 1.25
  ctx.stroke()
  ctx.fillStyle = accent
  ctx.fillText(text, x + padX, y + Math.round(ph * 0.68))
  ctx.restore()
  return pw
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (lines.length === maxLines - 1) {
        let truncated = current || word
        while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
          truncated = truncated.slice(0, -1).trimEnd()
        }
        lines.push(`${truncated}…`)
        return lines
      }
      if (current) lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, maxLines)
}

function plural(n: number, singular: string, pluralWord = `${singular}s`): string {
  return `${n.toLocaleString()} ${n === 1 ? singular : pluralWord}`
}

function drawStatTile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  sub: string,
  accent: string,
  pal: Palette,
  mono: string,
  sans: string,
) {
  fillGlassPanel(ctx, x, y, w, h, pal, { radius: 14, accentTop: accent })

  const compact = h <= 122
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 ${compact ? 12 : 15}px ${mono}`
  ctx.fillText(label.toUpperCase(), x + 18, y + (compact ? 28 : 34))

  ctx.fillStyle = pal.textPrimary
  const valSize = compact ? (value.length > 11 ? 23 : 32) : value.length > 12 ? 30 : 42
  ctx.font = `700 ${valSize}px ${sans}`
  const fittedVal = wrapText(ctx, value, w - 36, 1)[0] ?? value
  ctx.fillText(fittedVal, x + 18, y + (compact ? 68 : 86))

  if (sub) {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 ${compact ? 12 : 14}px ${mono}`
    const subLine = wrapText(ctx, sub, w - 36, 1)[0] ?? sub
    ctx.fillText(subLine, x + 18, y + h - (compact ? 14 : 20))
  }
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

// ============================================================================
// 3D VISUAL PRIMITIVES (Pure Canvas 2D — deterministic, crisp, zero WebGL lag)
// ============================================================================

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)))
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)))
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)))
  return `rgb(${r}, ${g}, ${b})`
}

function drawIsoPrism(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  edgeCol?: string,
) {
  const topY = baseY - h
  // Left face
  ctx.beginPath()
  ctx.moveTo(cx - rx, topY)
  ctx.lineTo(cx, topY + ry)
  ctx.lineTo(cx, baseY + ry)
  ctx.lineTo(cx - rx, baseY)
  ctx.closePath()
  ctx.fillStyle = leftCol
  ctx.fill()

  // Right face
  ctx.beginPath()
  ctx.moveTo(cx + rx, topY)
  ctx.lineTo(cx, topY + ry)
  ctx.lineTo(cx, baseY + ry)
  ctx.lineTo(cx + rx, baseY)
  ctx.closePath()
  ctx.fillStyle = rightCol
  ctx.fill()

  // Top face
  ctx.beginPath()
  ctx.moveTo(cx, topY - ry)
  ctx.lineTo(cx + rx, topY)
  ctx.lineTo(cx, topY + ry)
  ctx.lineTo(cx - rx, topY)
  ctx.closePath()
  ctx.fillStyle = topCol
  ctx.fill()

  if (edgeCol) {
    ctx.strokeStyle = edgeCol
    ctx.lineWidth = 0.75
    ctx.stroke()
  }
}

function drawIsometricSkylinePanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  year: number,
  grid: YearCalendarGrid,
  headline: WrappedHeadline | undefined,
  theme: CardTheme,
  pal: Palette,
  mono: string,
) {
  fillGlassPanel(ctx, x, y, w, h, pal, { radius: 18, borderColor: pal.borderStrong })
  drawSpotlight(
    ctx,
    x + w * 0.52,
    y + h * 0.52,
    Math.min(w, h) * 0.65,
    theme === 'dark' ? 'rgba(73, 166, 235, 0.22)' : 'rgba(37, 111, 217, 0.11)',
  )

  const compact = h < 340
  ctx.fillStyle = pal.accentBlue
  ctx.font = `600 ${compact ? 12 : 15}px ${mono}`
  ctx.fillText(`${year} 3D LEARNING SKYLINE`, x + 22, y + (compact ? 28 : 34))

  const badgeText = headline
    ? `${headline.active_days} ACTIVE DAYS · ${headline.longest_streak_days}D BEST STREAK`
    : `${grid.activeDays} ACTIVE DAYS`
  ctx.font = `500 ${compact ? 11 : 13}px ${mono}`
  const bw = ctx.measureText(badgeText).width
  ctx.fillStyle = pal.textSecondary
  ctx.fillText(badgeText, x + w - 22 - bw, y + (compact ? 28 : 34))

  // Project 53 weeks × 7 days onto an isometric crystal plinth.
  const cols = grid.weeks.length
  const rows = 7
  // Isometric basis vectors: col goes right-and-slightly-up, row goes down-right.
  const usableW = w - 68
  const spanX = cols * 0.88 + rows * 0.62
  const unit = Math.min(usableW / Math.max(1, spanX), compact ? 9.2 : 12.6)
  const dxCol = unit * 0.88
  const dyCol = -unit * 0.22
  const dxRow = unit * 0.62
  const dyRow = unit * 0.34
  const plinthH = compact ? 13 : 18

  // Compute exact vertical bounds so neither the tallest Dec towers nor the Jan label clip.
  const totalDx = (cols - 1) * dxCol + (rows - 1) * dxRow
  const startX = x + (w - totalDx) / 2
  const slopeRise = (cols - 1) * Math.abs(dyCol)
  const bottomMargin = compact ? 16 : 20
  const labelDrop = (rows - 1) * dyRow + plinthH + (compact ? 18 : 22)
  const baseStartY = y + h - bottomMargin - labelDrop
  const headerClearY = y + (compact ? 48 : 56)

  // Draw architectural chamfered plinth beneath the grid.
  const pPad = 0.75
  const pt = (c: number, r: number): [number, number] => [
    startX + c * dxCol + r * dxRow,
    baseStartY + c * dyCol + r * dyRow,
  ]
  const p00 = pt(-pPad, -pPad)
  const p10 = pt(cols - 1 + pPad, -pPad)
  const p11 = pt(cols - 1 + pPad, rows - 1 + pPad)
  const p01 = pt(-pPad, rows - 1 + pPad)

  // Plinth front-left skirt (p00 -> p01)
  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1])
  ctx.lineTo(p01[0], p01[1])
  ctx.lineTo(p01[0], p01[1] + plinthH)
  ctx.lineTo(p00[0], p00[1] + plinthH)
  ctx.closePath()
  ctx.fillStyle = pal.plinthLeft
  ctx.fill()

  // Plinth front-right skirt (p01 -> p11)
  ctx.beginPath()
  ctx.moveTo(p01[0], p01[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p11[0], p11[1] + plinthH)
  ctx.lineTo(p01[0], p01[1] + plinthH)
  ctx.closePath()
  ctx.fillStyle = pal.plinthRight
  ctx.fill()

  // Plinth top face
  ctx.beginPath()
  ctx.moveTo(p00[0], p00[1])
  ctx.lineTo(p10[0], p10[1])
  ctx.lineTo(p11[0], p11[1])
  ctx.lineTo(p01[0], p01[1])
  ctx.closePath()
  ctx.fillStyle = pal.plinthTop
  ctx.fill()
  ctx.strokeStyle = pal.plinthEdge
  ctx.lineWidth = 1.5
  ctx.stroke()

  // Render towers back-to-front (painter's order: ascending row, descending col because dyCol < 0).
  const maxAtt = Math.max(1, grid.maxAttempts)
  const rx = unit * 0.44
  const ry = unit * 0.24
  const headroomAtHighestCol = Math.max(44, baseStartY - slopeRise - headerClearY - ry - 4)
  const maxTowerH = Math.min(compact ? 116 : 138, headroomAtHighestCol)

  for (let r = 0; r < rows; r++) {
    for (let c = cols - 1; c >= 0; c--) {
      const cell = grid.weeks[c]?.[r]
      if (!cell || !cell.inYear) continue
      const [cx, cy] = pt(c, r)
      const norm = cell.attempts > 0 ? Math.pow(cell.attempts / maxAtt, 0.72) : 0
      const towerH = cell.attempts > 0 ? Math.max(6, norm * maxTowerH) : 2.5

      const baseHex = cell.inLongestStreak ? pal.accentAmber : pal.heatStops[cell.level]
      const topCol = cell.attempts > 0 ? shadeHex(baseHex, theme === 'dark' ? 1.25 : 1.12) : baseHex
      const leftCol = shadeHex(baseHex, theme === 'dark' ? 0.88 : 0.92)
      const rightCol = shadeHex(baseHex, theme === 'dark' ? 0.64 : 0.78)
      const edgeCol =
        cell.inLongestStreak
          ? 'rgba(255, 232, 160, 0.75)'
          : cell.level >= 3
            ? 'rgba(180, 235, 255, 0.4)'
            : undefined

      drawIsoPrism(ctx, cx, cy, rx, ry, towerH, topCol, leftCol, rightCol, edgeCol)
    }
  }

  // Month anchor captions along the front plinth edge (Jan, Apr, Jul, Oct, Dec).
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 ${compact ? 10 : 12}px ${mono}`
  for (const m of grid.monthLabels) {
    if (!['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov'].includes(m.label)) continue
    const [mx, my] = pt(m.weekIndex, rows + 0.35)
    ctx.fillText(m.label.toUpperCase(), mx - 10, my + plinthH + 10)
  }
}

function drawConsistencyCalendarPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  year: number,
  grid: YearCalendarGrid,
  headline: WrappedHeadline | undefined,
  pal: Palette,
  mono: string,
) {
  fillGlassPanel(ctx, x, y, w, h, pal, { radius: 18 })

  const compact = h < 230
  ctx.fillStyle = pal.accentBlue
  ctx.font = `600 ${compact ? 12 : 15}px ${mono}`
  ctx.fillText(`${year} CONSISTENCY CALENDAR · 52 WEEKS UTC`, x + 22, y + (compact ? 26 : 32))

  if (headline && (headline.consistency_pct ?? 0) > 0) {
    const pctStr = `${headline.consistency_pct}% CONSISTENCY`
    ctx.font = `600 ${compact ? 11 : 13}px ${mono}`
    ctx.fillStyle = pal.accentGreen
    ctx.fillText(pctStr, x + w - 22 - ctx.measureText(pctStr).width, y + (compact ? 26 : 32))
  }

  const cols = Math.max(52, grid.weeks.length)
  const leftPad = compact ? 38 : 48
  const rightPad = 22
  const availW = w - leftPad - rightPad
  const step = availW / cols
  const gap = Math.max(1.5, Math.min(3.2, step * 0.22))
  const cellSize = Math.max(4, step - gap)

  const gridH = 7 * step
  const gridTop = y + Math.round((h - gridH) / 2) + (compact ? 4 : 6)

  // Month labels
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 ${compact ? 9 : 11}px ${mono}`
  for (const m of grid.monthLabels) {
    const mx = x + leftPad + m.weekIndex * step
    if (mx < x + w - 34) {
      ctx.fillText(m.label, mx, gridTop - (compact ? 6 : 9))
    }
  }

  // Weekday labels (Mon, Wed, Fri)
  for (const d of [
    { row: 1, label: 'Mon' },
    { row: 3, label: 'Wed' },
    { row: 5, label: 'Fri' },
  ]) {
    ctx.fillText(d.label, x + 16, gridTop + d.row * step + cellSize * 0.85)
  }

  // Cells
  for (let wIdx = 0; wIdx < grid.weeks.length; wIdx++) {
    const week = grid.weeks[wIdx]
    for (let dIdx = 0; dIdx < week.length; dIdx++) {
      const cell = week[dIdx]
      if (!cell.inYear) continue
      const cx = x + leftPad + wIdx * step
      const cy = gridTop + dIdx * step
      roundedRectPath(ctx, cx, cy, cellSize, cellSize, Math.max(1.5, cellSize * 0.22))
      ctx.fillStyle = pal.heatStops[cell.level]
      ctx.fill()
      if (cell.inLongestStreak) {
        ctx.strokeStyle = pal.accentAmber
        ctx.lineWidth = Math.max(1.2, cellSize * 0.16)
        ctx.stroke()
      }
    }
  }

  // Legend row at bottom
  const legY = y + h - (compact ? 14 : 18)
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 ${compact ? 10 : 12}px ${mono}`
  const streakLabel =
    headline?.longest_streak_start && headline?.longest_streak_end && headline.longest_streak_days >= 2
      ? `BEST STREAK: ${headline.longest_streak_start} → ${headline.longest_streak_end}`
      : 'UTC CALENDAR DAYS'
  ctx.fillText(streakLabel, x + 22, legY)

  // Heat legend swatches on bottom-right
  const swSize = compact ? 9 : 11
  const swGap = 4
  const moreW = ctx.measureText('More').width
  const lessW = ctx.measureText('Less').width
  const swatchesW = 5 * swSize + 4 * swGap
  let lx = x + w - 22 - moreW - 8 - swatchesW - 8 - lessW
  ctx.fillText('Less', lx, legY)
  lx += lessW + 8
  for (let i = 0; i < 5; i++) {
    roundedRectPath(ctx, lx + i * (swSize + swGap), legY - swSize + 1, swSize, swSize, 2)
    ctx.fillStyle = pal.heatStops[i]
    ctx.fill()
  }
  ctx.fillStyle = pal.textMuted
  ctx.fillText('More', lx + swatchesW + 8, legY)
}

function draw3DPolyhedronEmblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  archetypeId: string,
  theme: CardTheme,
  pal: Palette,
) {
  // Choose accent hue per archetype.
  const accentMap: Record<string, string> = {
    proof_builder: pal.accentBlue,
    problem_solver: pal.accentAmber,
    foundation_architect: pal.accentGreen,
    explorer: pal.accentCyan,
    consistent_learner: pal.accentBlue,
    deep_thinker: '#8b7cf6',
    mathematical_generalist: pal.accentGreen,
  }
  const baseHex = accentMap[archetypeId] ?? pal.accentBlue

  drawSpotlight(
    ctx,
    cx,
    cy,
    radius * 1.85,
    theme === 'dark' ? 'rgba(73, 166, 235, 0.28)' : 'rgba(37, 111, 217, 0.14)',
  )

  // Concentric orbital rings.
  ctx.save()
  ctx.strokeStyle = pal.border
  ctx.lineWidth = 1.25
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 1.22, 0, Math.PI * 2)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') {
    ctx.setLineDash([4, 6])
  }
  ctx.beginPath()
  ctx.arc(cx, cy, radius * 1.42, 0, Math.PI * 2)
  ctx.stroke()
  if (typeof ctx.setLineDash === 'function') {
    ctx.setLineDash([])
  }
  ctx.restore()

  // Procedural 3D faceted crystal solid (projected octahedron / bipyramid with directional lighting).
  const sides = archetypeId === 'explorer' ? 6 : archetypeId === 'foundation_architect' ? 4 : 5
  const rotY = 0.42
  const tiltX = 0.36
  const topPole: [number, number, number] = [0, -1.12, 0]
  const botPole: [number, number, number] = [0, 1.12, 0]
  const ring: [number, number, number][] = []
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + rotY
    ring.push([Math.cos(a), 0.08 * Math.sin(a * 2), Math.sin(a)])
  }

  const project = (v: [number, number, number]): [number, number, number] => {
    const [vx, vy, vz] = v
    const y1 = vy * Math.cos(tiltX) - vz * Math.sin(tiltX)
    const z1 = vy * Math.sin(tiltX) + vz * Math.cos(tiltX)
    const scale = 3.2 / (3.2 - z1 * 0.55)
    return [cx + vx * radius * 0.88 * scale, cy + y1 * radius * 0.88 * scale, z1]
  }

  const faces: [number[], number[], number[]][] = []
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides
    faces.push([topPole, ring[i], ring[next]])
    faces.push([botPole, ring[next], ring[i]])
  }

  const lightDir = [-0.45, -0.68, 0.58]
  const projected = faces
    .map(([a, b, c]) => {
      const pa = project(a as [number, number, number])
      const pb = project(b as [number, number, number])
      const pc = project(c as [number, number, number])
      const ux = b[0] - a[0]
      const uy = b[1] - a[1]
      const uz = b[2] - a[2]
      const vx = c[0] - a[0]
      const vy = c[1] - a[1]
      const vz = c[2] - a[2]
      let nx = uy * vz - uz * vy
      let ny = uz * vx - ux * vz
      let nz = ux * vy - uy * vx
      const len = Math.hypot(nx, ny, nz) || 1
      nx /= len
      ny /= len
      nz /= len
      const dot = Math.max(0.18, Math.min(1, nx * lightDir[0] + ny * lightDir[1] + nz * lightDir[2] * 0.9 + 0.45))
      const depth = (pa[2] + pb[2] + pc[2]) / 3
      return { pa, pb, pc, dot, depth }
    })
    .sort((f1, f2) => f1.depth - f2.depth)

  ctx.save()
  for (const f of projected) {
    ctx.beginPath()
    ctx.moveTo(f.pa[0], f.pa[1])
    ctx.lineTo(f.pb[0], f.pb[1])
    ctx.lineTo(f.pc[0], f.pc[1])
    ctx.closePath()
    ctx.fillStyle = shadeHex(baseHex.startsWith('#') ? baseHex : '#49a6eb', 0.55 + f.dot * 0.78)
    ctx.fill()
    ctx.strokeStyle = theme === 'dark' ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.75)'
    ctx.lineWidth = 1.2
    ctx.stroke()
  }
  ctx.restore()
}

function drawIdentityRadarChart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  metrics: Record<string, number>,
  theme: CardTheme,
  pal: Palette,
  mono: string,
) {
  const shortAxisLabels: Record<string, string> = {
    proof_builder: 'PROOF',
    problem_solver: 'SOLVER',
    foundation_architect: 'FOUNDATION',
    explorer: 'EXPLORER',
    consistent_learner: 'CONSISTENCY',
    deep_thinker: 'DEPTH',
    mathematical_generalist: 'POLYMATH',
  }
  const entries = Object.entries(metrics)
  if (entries.length < 3) return
  const axes = entries.slice(0, 7)
  const n = axes.length

  ctx.save()
  // Concentric polygon rings (25%, 50%, 75%, 100%).
  for (const frac of [0.25, 0.5, 0.75, 1]) {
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
    ctx.lineWidth = frac === 1 ? 1.5 : 1
    ctx.stroke()
  }

  // Axis spokes + labels.
  ctx.font = `600 ${radius > 130 ? 13 : 11}px ${mono}`
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2
    const ex = cx + Math.cos(ang) * radius
    const ey = cy + Math.sin(ang) * radius
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(ex, ey)
    ctx.strokeStyle = pal.border
    ctx.lineWidth = 1
    ctx.stroke()

    const [key, score] = axes[i]
    const label = shortAxisLabels[key] ?? key.replace(/_/g, ' ').toUpperCase().slice(0, 10)
    const lx = cx + Math.cos(ang) * (radius + (radius > 130 ? 28 : 22))
    const ly = cy + Math.sin(ang) * (radius + (radius > 130 ? 24 : 18))
    const text = `${label} ${Math.round(score)}`
    const tw = ctx.measureText(text).width
    ctx.fillStyle = pal.textSecondary
    const tx = Math.cos(ang) < -0.2 ? lx - tw : Math.cos(ang) > 0.2 ? lx : lx - tw / 2
    ctx.fillText(text, tx, ly + 4)
  }

  // Data polygon with glowing fill.
  ctx.beginPath()
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2
    const val = Math.max(0.14, Math.min(1, axes[i][1] / 100))
    const px = cx + Math.cos(ang) * radius * val
    const py = cy + Math.sin(ang) * radius * val
    pts.push([px, py])
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fillStyle = theme === 'dark' ? 'rgba(73, 166, 235, 0.28)' : 'rgba(37, 111, 217, 0.20)'
  ctx.fill()
  ctx.strokeStyle = pal.accentCyan
  ctx.lineWidth = 2.5
  ctx.stroke()

  for (const [px, py] of pts) {
    ctx.beginPath()
    ctx.arc(px, py, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = pal.accentBlue
    ctx.fill()
    ctx.strokeStyle = pal.textPrimary
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
  ctx.restore()
}

function drawMetallicCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  tier: string,
  pal: Palette,
  mono: string,
) {
  const metal = LEAGUE_METALS[tier.toLowerCase()] ?? LEAGUE_METALS.gold
  drawSpotlight(ctx, cx, cy, size * 1.9, metal.glow)

  ctx.save()
  // Shield / faceted hexagon emblem
  const pts: [number, number][] = [
    [cx, cy - size],
    [cx + size * 0.86, cy - size * 0.42],
    [cx + size * 0.72, cy + size * 0.52],
    [cx, cy + size],
    [cx - size * 0.72, cy + size * 0.52],
    [cx - size * 0.86, cy - size * 0.42],
  ]

  // Left half (lighter bevel)
  ctx.beginPath()
  ctx.moveTo(cx, cy - size)
  ctx.lineTo(cx, cy + size)
  ctx.lineTo(pts[4][0], pts[4][1])
  ctx.lineTo(pts[5][0], pts[5][1])
  ctx.closePath()
  ctx.fillStyle = metal.hi
  ctx.fill()

  // Right half (deeper metallic bevel)
  ctx.beginPath()
  ctx.moveTo(cx, cy - size)
  ctx.lineTo(pts[1][0], pts[1][1])
  ctx.lineTo(pts[2][0], pts[2][1])
  ctx.lineTo(cx, cy + size)
  ctx.closePath()
  ctx.fillStyle = metal.mid
  ctx.fill()

  // Inner dark core diamond
  ctx.beginPath()
  ctx.moveTo(cx, cy - size * 0.62)
  ctx.lineTo(cx + size * 0.52, cy - size * 0.24)
  ctx.lineTo(cx + size * 0.42, cy + size * 0.34)
  ctx.lineTo(cx, cy + size * 0.64)
  ctx.lineTo(cx - size * 0.42, cy + size * 0.34)
  ctx.lineTo(cx - size * 0.52, cy - size * 0.24)
  ctx.closePath()
  ctx.fillStyle = metal.low
  ctx.fill()
  ctx.strokeStyle = metal.hi
  ctx.lineWidth = 2
  ctx.stroke()

  // Outer frame
  ctx.beginPath()
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  })
  ctx.closePath()
  ctx.strokeStyle = metal.hi
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Center lambda mark
  ctx.fillStyle = '#ffffff'
  ctx.font = `700 ${Math.round(size * 0.62)}px ${mono}`
  const glyph = 'λ'
  ctx.fillText(glyph, cx - ctx.measureText(glyph).width / 2, cy + Math.round(size * 0.22))
  ctx.restore()
}

// ============================================================================
// MAIN RENDER ENTRYPOINT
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
  const visualMode: CardVisualMode = options.visualMode ?? 'skyline'
  const { width, height } = DIMENSIONS[options.format]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable')
  }

  const pal = PALETTES[options.theme]
  const mono = getFontFamily('mono')
  const sans = getFontFamily('sans')

  drawStudioBackdrop(ctx, width, height, options.theme, layout, pal)

  const isStory = options.format === 'story'
  const padX = isStory ? 68 : 56
  const contentW = width - padX * 2
  const dateCutoff =
    input.isPartialYear && input.windowEnd
      ? `THROUGH ${input.windowEnd.slice(0, 10)} UTC`
      : `${input.year} UTC FULL YEAR`

  // Header brand + layout pill.
  const brandY = isStory ? 86 : 62
  ctx.fillStyle = pal.accentBlue
  ctx.font = `600 ${isStory ? 22 : 16}px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ${input.year}`, padX, brandY)

  const layoutTitle = layoutBannerTitle(layout).toUpperCase()
  const pillFont = isStory ? 14 : 11
  ctx.font = `600 ${pillFont}px ${mono}`
  const pillW = ctx.measureText(layoutTitle).width + Math.round(pillFont * 1.7)
  drawPill(
    ctx,
    width - padX - pillW,
    brandY - (isStory ? 22 : 17),
    layoutTitle,
    pal.accentBlue,
    options.theme === 'dark' ? 'rgba(73, 166, 235, 0.14)' : 'rgba(37, 111, 217, 0.10)',
    mono,
    pillFont,
  )

  ctx.fillStyle = pal.textMuted
  ctx.font = `500 ${isStory ? 15 : 12}px ${mono}`
  ctx.fillText(dateCutoff, padX, isStory ? 114 : 82)

  // Learner display name (wraps up to 2 lines on Story; auto-scales cleanly on Landscape).
  let y = isStory ? 174 : 122
  ctx.fillStyle = pal.textPrimary
  const baseNameSize = isStory ? 48 : 34
  ctx.font = `700 ${baseNameSize}px ${sans}`
  const nameMaxW = isStory ? contentW : contentW - 240
  if (!isStory && ctx.measureText(input.displayName).width > nameMaxW) {
    ctx.font = `700 26px ${sans}`
  }
  const nameLines = wrapText(ctx, input.displayName, nameMaxW, isStory ? 2 : 1)
  const nameStep = isStory ? 56 : 38
  for (let i = 0; i < nameLines.length; i++) {
    ctx.fillText(nameLines[i], padX, y + i * nameStep)
  }
  const lastNameY = y + (nameLines.length - 1) * nameStep

  const levelLine = input.archetype && layout !== 'identity'
    ? `${input.level.toUpperCase()}  ·  ${input.archetype.title.toUpperCase()}`
    : input.level.toUpperCase()

  if (isStory) {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 17px ${mono}`
    ctx.fillText(wrapText(ctx, levelLine, contentW, 1)[0] ?? levelLine, padX, lastNameY + 30)
    y = lastNameY + 58
  } else {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 13px ${mono}`
    const lvlStr = wrapText(ctx, levelLine, 360, 1)[0] ?? levelLine
    ctx.fillText(lvlStr, width - padX - ctx.measureText(lvlStr).width, lastNameY - 4)
    y = lastNameY + 26
  }

  const safeBottom = height - (isStory ? 84 : 58)

  if (layout === 'identity' && input.archetype) {
    drawIdentityLayout(ctx, input, padX, y, contentW, safeBottom, isStory, options.theme, pal, mono, sans)
  } else if (layout === 'achievement' && collectAchievementsList(input.achievements).length > 0) {
    drawAchievementLayout(ctx, input, padX, y, contentW, safeBottom, isStory, options.theme, pal, mono, sans)
  } else if (layout === 'transformation' && input.transformation?.available) {
    drawTransformationLayout(ctx, input, padX, y, contentW, safeBottom, isStory, options.theme, pal, mono, sans)
  } else if (layout === 'legacy' && hasCompetitiveData(input.competitive)) {
    drawLegacyLayout(ctx, input, padX, y, contentW, safeBottom, isStory, options.theme, pal, mono, sans)
  } else if (layout === 'frontier' && input.frontier) {
    drawFrontierLayout(ctx, input, padX, y, contentW, safeBottom, isStory, options.theme, pal, mono, sans)
  } else {
    drawYearLayout(
      ctx,
      input,
      padX,
      y,
      contentW,
      safeBottom,
      isStory,
      options.theme,
      visualMode,
      pal,
      mono,
      sans,
    )
  }

  // Footer watermark (discipline-agnostic).
  const footerY = height - (isStory ? 46 : 32)
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 ${isStory ? 16 : 12}px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive learning', padX, footerY)
  const rightMark = `${input.year} EDITION`
  ctx.fillText(rightMark, width - padX - ctx.measureText(rightMark).width, footerY)

  return canvas
}

// ============================================================================
// LAYOUT 1: MY YEAR ON MATHUA (3D Isometric Skyline + 52-Week Calendar)
// ============================================================================

function drawYearLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  safeBottom: number,
  isStory: boolean,
  theme: CardTheme,
  visualMode: CardVisualMode,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const heatmap = input.activityHeatmap ?? []
  const hasHeatmap = heatmap.length > 0
  const grid = hasHeatmap
    ? buildYearCalendarGrid(
        input.year,
        heatmap,
        input.headline?.longest_streak_start,
        input.headline?.longest_streak_end,
      )
    : null

  if (isStory) {
    let y = startY
    const availH = safeBottom - y

    if (grid) {
      // 1. 3D Isometric Extruded Learning Skyline Hero
      const skylineH = availH > 1480 ? 372 : 340
      drawIsometricSkylinePanel(ctx, padX, y, contentW, skylineH, input.year, grid, input.headline, theme, pal, mono)
      y += skylineH + 22

      // 2. 52-Week Consistency Calendar Panel
      const calH = 228
      drawConsistencyCalendarPanel(ctx, padX, y, contentW, calH, input.year, grid, input.headline, pal, mono)
      y += calH + 24
    } else if (input.archetype) {
      fillGlassPanel(ctx, padX, y, contentW, 174, pal, { radius: 18, borderColor: pal.borderStrong })
      ctx.fillStyle = pal.accentBlue
      ctx.font = `600 16px ${mono}`
      ctx.fillText('LEARNER IDENTITY', padX + 24, y + 36)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 38px ${sans}`
      ctx.fillText(input.archetype.title, padX + 24, y + 86)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 19px ${sans}`
      wrapText(ctx, input.archetype.tagline, contentW - 48, 2).forEach((line, idx) => {
        ctx.fillText(line, padX + 24, y + 124 + idx * 26)
      })
      y += 198
    }

    // 3. 4-Tile KPI Grid
    if (input.headline) {
      const gap = 18
      const tileW = Math.floor((contentW - gap) / 2)
      const tileH = grid ? 136 : 152
      drawStatTile(
        ctx,
        padX,
        y,
        tileW,
        tileH,
        'Net XP Earned',
        input.headline.net_xp.toLocaleString(),
        `${plural(input.headline.days_met_daily_goal, 'goal day')} met`,
        pal.accentBlue,
        pal,
        mono,
        sans,
      )
      drawStatTile(
        ctx,
        padX + tileW + gap,
        y,
        tileW,
        tileH,
        'Concepts Mastered',
        input.headline.concepts_mastered.toLocaleString(),
        `${plural(input.headline.total_attempts, 'attempt')} · ${input.headline.accuracy_pct}% acc`,
        pal.accentGreen,
        pal,
        mono,
        sans,
      )
      y += tileH + gap
      const streakSub =
        (input.headline.consistency_pct ?? 0) > 0
          ? `${plural(input.headline.active_days, 'active day')} · ${input.headline.consistency_pct}% consistency`
          : plural(input.headline.active_days, 'active UTC day')
      drawStatTile(
        ctx,
        padX,
        y,
        tileW,
        tileH,
        'Longest UTC Streak',
        `${input.headline.longest_streak_days}d`,
        streakSub,
        pal.accentAmber,
        pal,
        mono,
        sans,
      )
      const hasFsrs = Boolean(input.fsrs && input.fsrs.reviews_completed > 0)
      drawStatTile(
        ctx,
        padX + tileW + gap,
        y,
        tileW,
        tileH,
        hasFsrs ? 'FSRS Retention' : 'Active Solving',
        hasFsrs ? `${input.fsrs!.retention_pct}%` : `${input.headline.active_answer_minutes}m`,
        hasFsrs
          ? `${input.fsrs!.reviews_completed} reviews · ${input.fsrs!.lapses_recovered} recovered`
          : 'capped question solving time',
        pal.accentCyan,
        pal,
        mono,
        sans,
      )
      y += tileH + 24
    }

    // 4. Top Domains Spectrum Card
    if (input.domains && input.domains.breakdown.length > 0 && y + 170 < safeBottom) {
      const top = input.domains.breakdown.slice(0, 4)
      const showCount = Math.min(top.length, safeBottom - y > 350 ? 4 : 3)
      const visible = top.slice(0, showCount)
      const panelH = 88 + visible.length * 56
      fillGlassPanel(ctx, padX, y, contentW, panelH, pal, { radius: 18 })
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 15px ${mono}`
      ctx.fillText('KNOWLEDGE SPECTRUM · TOP DOMAINS', padX + 24, y + 34)

      // Multi-domain proportional color ribbon
      const ribbonY = y + 48
      const ribbonW = contentW - 48
      const totalWeight = Math.max(
        1,
        visible.reduce((acc, d) => acc + d.attempts + d.mastered_in_year * 4, 0),
      )
      let rx = padX + 24
      visible.forEach((d, idx) => {
        const segW =
          idx === visible.length - 1
            ? padX + 24 + ribbonW - rx
            : Math.max(12, Math.round(((d.attempts + d.mastered_in_year * 4) / totalWeight) * ribbonW))
        ctx.fillStyle = domainColor(d.domain, theme)
        ctx.fillRect(rx, ribbonY, Math.max(2, segW - 3), 10)
        rx += segW
      })

      let dy = y + 84
      const maxVal = Math.max(1, ...visible.map((d) => d.attempts + d.mastered_in_year * 5))
      for (const dom of visible) {
        const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 19px ${sans}`
        ctx.fillText(domainLabel(dom.domain), padX + 24, dy + 16)
        ctx.fillStyle = pal.textMuted
        ctx.font = `500 15px ${mono}`
        const meta = `${dom.mastered_in_year} mastered · ${dom.attempts} att · ${dom.accuracy_pct}%`
        ctx.fillText(meta, padX + contentW - 24 - ctx.measureText(meta).width, dy + 16)
        ctx.fillStyle = pal.surfaceElevated
        roundedRectPath(ctx, padX + 24, dy + 26, contentW - 48, 9, 4)
        ctx.fill()
        ctx.fillStyle = domainColor(dom.domain, theme)
        roundedRectPath(ctx, padX + 24, dy + 26, Math.round((contentW - 48) * ratio), 9, 4)
        ctx.fill()
        dy += 56
      }
      y += panelH + 20
    }

    // 5. Competitive Standing Strip (only when visible and room permits)
    if (input.competitive && !input.competitive.hidden_by_privacy && y + 92 <= safeBottom) {
      const parts: string[] = []
      if (input.competitive.annual_rank > 0) {
        parts.push(`Rank #${input.competitive.annual_rank} (Top ${input.competitive.top_percentile}%)`)
      }
      if (input.competitive.peak_league_tier) {
        parts.push(`Peak ${input.competitive.peak_league_tier.toUpperCase()} League`)
      }
      if (parts.length > 0) {
        fillGlassPanel(ctx, padX, y, contentW, 88, pal, { radius: 16, accentTop: pal.accentAmber })
        ctx.fillStyle = pal.accentAmber
        ctx.font = `600 14px ${mono}`
        ctx.fillText('COMPETITIVE STANDING', padX + 24, y + 32)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `700 22px ${sans}`
        ctx.fillText(parts.join('  ·  '), padX + 24, y + 66)
      }
    }
    return
  }

  // LANDSCAPE (1200×630) — Left: KPIs + Domains; Right: Hero 3D Skyline OR 52-Week Calendar
  const bodyH = safeBottom - startY
  const leftW = Math.floor(contentW * 0.45)
  const rightX = padX + leftW + 24
  const rightW = contentW - leftW - 24

  let ly = startY
  if (input.headline) {
    const gap = 12
    const tileW = Math.floor((leftW - gap) / 2)
    const tileH = 112
    drawStatTile(
      ctx,
      padX,
      ly,
      tileW,
      tileH,
      'Net XP',
      input.headline.net_xp.toLocaleString(),
      plural(input.headline.active_days, 'active day'),
      pal.accentBlue,
      pal,
      mono,
      sans,
    )
    drawStatTile(
      ctx,
      padX + tileW + gap,
      ly,
      tileW,
      tileH,
      'Mastered',
      input.headline.concepts_mastered.toLocaleString(),
      `${input.headline.accuracy_pct}% acc`,
      pal.accentGreen,
      pal,
      mono,
      sans,
    )
    ly += tileH + gap
    drawStatTile(
      ctx,
      padX,
      ly,
      tileW,
      tileH,
      'Best Streak',
      `${input.headline.longest_streak_days}d`,
      plural(input.headline.days_met_daily_goal, 'goal day'),
      pal.accentAmber,
      pal,
      mono,
      sans,
    )
    drawStatTile(
      ctx,
      padX + tileW + gap,
      ly,
      tileW,
      tileH,
      'Attempts',
      input.headline.total_attempts.toLocaleString(),
      `${input.headline.active_answer_minutes}m active`,
      pal.accentCyan,
      pal,
      mono,
      sans,
    )
    ly += tileH + 14
  }

  if (input.domains && input.domains.breakdown.length > 0 && ly + 70 <= safeBottom) {
    const domPanelH = safeBottom - ly
    fillGlassPanel(ctx, padX, ly, leftW, domPanelH, pal, { radius: 14 })
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    ctx.fillText('TOP DOMAINS', padX + 16, ly + 24)
    const top = input.domains.breakdown.slice(0, domPanelH > 140 ? 3 : 2)
    const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
    let dy = ly + 40
    for (const dom of top) {
      const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 13px ${sans}`
      ctx.fillText(domainLabel(dom.domain), padX + 16, dy + 12)
      ctx.fillStyle = pal.textMuted
      ctx.font = `400 11px ${mono}`
      const m = `${dom.mastered_in_year}m · ${dom.attempts}att`
      ctx.fillText(m, padX + leftW - 16 - ctx.measureText(m).width, dy + 12)
      ctx.fillStyle = pal.surfaceElevated
      roundedRectPath(ctx, padX + 16, dy + 18, leftW - 32, 7, 3)
      ctx.fill()
      ctx.fillStyle = domainColor(dom.domain, theme)
      roundedRectPath(ctx, padX + 16, dy + 18, Math.round((leftW - 32) * ratio), 7, 3)
      ctx.fill()
      dy += 34
    }
  }

  // Right hero stage: 3D Skyline or 52-Week Calendar (or Archetype fallback if no heatmap).
  if (grid) {
    if (visualMode === 'calendar') {
      drawConsistencyCalendarPanel(
        ctx,
        rightX,
        startY,
        rightW,
        bodyH,
        input.year,
        grid,
        input.headline,
        pal,
        mono,
      )
    } else {
      drawIsometricSkylinePanel(
        ctx,
        rightX,
        startY,
        rightW,
        bodyH,
        input.year,
        grid,
        input.headline,
        theme,
        pal,
        mono,
      )
    }
  } else if (input.archetype) {
    fillGlassPanel(ctx, rightX, startY, rightW, bodyH, pal, { radius: 18, borderColor: pal.borderStrong })
    draw3DPolyhedronEmblem(ctx, rightX + rightW / 2, startY + 118, 66, input.archetype.id, theme, pal)
    ctx.fillStyle = pal.accentBlue
    ctx.font = `600 13px ${mono}`
    ctx.fillText('LEARNER IDENTITY', rightX + 24, startY + 230)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 32px ${sans}`
    ctx.fillText(input.archetype.title, rightX + 24, startY + 272)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 16px ${sans}`
    wrapText(ctx, input.archetype.tagline, rightW - 48, 3).forEach((line, idx) => {
      ctx.fillText(line, rightX + 24, startY + 306 + idx * 24)
    })
  }
}

// ============================================================================
// LAYOUT 2: MY LEARNER IDENTITY (3D Polyhedron + 7-Axis Radar)
// ============================================================================

function drawIdentityLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  safeBottom: number,
  isStory: boolean,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const arch = input.archetype!

  if (isStory) {
    let y = startY
    // Hero card with 3D Polyhedron Emblem
    const heroH = 440
    fillGlassPanel(ctx, padX, y, contentW, heroH, pal, { radius: 20, borderColor: pal.borderStrong })
    draw3DPolyhedronEmblem(ctx, padX + contentW - 155, y + 175, 92, arch.id, theme, pal)

    const textMaxW = contentW - 315
    ctx.fillStyle = pal.accentBlue
    ctx.font = `600 17px ${mono}`
    ctx.fillText(arch.is_light_fallback ? 'EARLY IDENTITY' : `${input.year} LEARNER IDENTITY`, padX + 28, y + 48)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 54px ${sans}`
    const titleLines = wrapText(ctx, arch.title, textMaxW, 2)
    titleLines.forEach((line, i) => {
      ctx.fillText(line, padX + 28, y + 114 + i * 62)
    })

    const tagY = y + 114 + titleLines.length * 62 + 10
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 23px ${sans}`
    wrapText(ctx, arch.tagline, textMaxW, 3).forEach((line, idx) => {
      ctx.fillText(line, padX + 28, tagY + idx * 32)
    })

    ctx.fillStyle = pal.textMuted
    ctx.font = `400 16px ${mono}`
    wrapText(ctx, `Basis: ${arch.evidence}`, contentW - 56, 2).forEach((line, idx) => {
      ctx.fillText(line, padX + 28, y + heroH - 54 + idx * 24)
    })
    y += heroH + 24

    if (arch.secondary_strengths && arch.secondary_strengths.length > 0) {
      let sx = padX
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 15px ${mono}`
      const lbl = 'SECONDARY STRENGTHS'
      ctx.fillText(lbl, sx, y + 24)
      sx += ctx.measureText(lbl).width + 18
      for (const strength of arch.secondary_strengths.slice(0, 3)) {
        const pw = drawPill(
          ctx,
          sx,
          y + 2,
          strength.toUpperCase(),
          pal.accentGreen,
          theme === 'dark' ? 'rgba(34, 197, 139, 0.14)' : 'rgba(5, 150, 105, 0.10)',
          mono,
          14,
        )
        sx += pw + 12
      }
      y += 58
    }

    // 7-Axis Identity Radar Panel
    if (arch.supporting_metrics && Object.keys(arch.supporting_metrics).length >= 3) {
      const radarH = Math.min(530, safeBottom - y - 220)
      if (radarH >= 360) {
        fillGlassPanel(ctx, padX, y, contentW, radarH, pal, { radius: 20 })
        ctx.fillStyle = pal.textMuted
        ctx.font = `600 15px ${mono}`
        ctx.fillText('ARCHETYPE DIMENSION RADAR', padX + 26, y + 34)
        drawIdentityRadarChart(
          ctx,
          padX + contentW / 2,
          y + radarH / 2 + 16,
          Math.min(176, radarH * 0.35),
          arch.supporting_metrics,
          theme,
          pal,
          mono,
        )
        y += radarH + 22
      }

      // Top dimension bars in remaining space
      const entries = Object.entries(arch.supporting_metrics)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
      const rem = safeBottom - y
      if (rem >= 180) {
        const count = Math.min(entries.length, Math.floor((rem - 40) / 52))
        fillGlassPanel(ctx, padX, y, contentW, 44 + count * 52, pal, { radius: 18 })
        ctx.fillStyle = pal.textMuted
        ctx.font = `600 14px ${mono}`
        ctx.fillText('TOP DIMENSION SCORES', padX + 24, y + 30)
        let by = y + 52
        for (const [k, score] of entries.slice(0, count)) {
          const name = k === 'mathematical_generalist'
            ? 'The Polymath'
            : k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
          ctx.fillStyle = pal.textPrimary
          ctx.font = `600 18px ${sans}`
          ctx.fillText(name, padX + 24, by + 14)
          ctx.fillStyle = pal.accentCyan
          ctx.font = `600 15px ${mono}`
          const sTxt = `${Math.round(score)}/100`
          ctx.fillText(sTxt, padX + contentW - 24 - ctx.measureText(sTxt).width, by + 14)
          ctx.fillStyle = pal.surfaceElevated
          roundedRectPath(ctx, padX + 24, by + 24, contentW - 48, 9, 4)
          ctx.fill()
          ctx.fillStyle = pal.accentBlue
          roundedRectPath(ctx, padX + 24, by + 24, Math.round((contentW - 48) * Math.max(0.05, score / 100)), 9, 4)
          ctx.fill()
          by += 52
        }
      }
    }
    return
  }

  // Landscape Identity Layout
  const bodyH = safeBottom - startY
  const hasRadar = Boolean(arch.supporting_metrics && Object.keys(arch.supporting_metrics).length >= 3)
  const leftW = hasRadar ? Math.floor(contentW * 0.56) : contentW
  fillGlassPanel(ctx, padX, startY, leftW, bodyH, pal, { radius: 18, borderColor: pal.borderStrong })
  draw3DPolyhedronEmblem(ctx, padX + leftW - 92, startY + 96, 56, arch.id, theme, pal)

  ctx.fillStyle = pal.accentBlue
  ctx.font = `600 13px ${mono}`
  ctx.fillText(arch.is_light_fallback ? 'EARLY IDENTITY' : `${input.year} LEARNER IDENTITY`, padX + 24, startY + 36)

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 38px ${sans}`
  wrapText(ctx, arch.title, leftW - 200, 2).forEach((line, i) => {
    ctx.fillText(line, padX + 24, startY + 84 + i * 44)
  })

  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 17px ${sans}`
  wrapText(ctx, arch.tagline, leftW - 48, 3).forEach((line, i) => {
    ctx.fillText(line, padX + 24, startY + 184 + i * 24)
  })

  if (arch.secondary_strengths && arch.secondary_strengths.length > 0) {
    let sx = padX + 24
    for (const s of arch.secondary_strengths.slice(0, 2)) {
      const pw = drawPill(
        ctx,
        sx,
        startY + bodyH - 96,
        s.toUpperCase(),
        pal.accentGreen,
        theme === 'dark' ? 'rgba(34, 197, 139, 0.14)' : 'rgba(5, 150, 105, 0.10)',
        mono,
        11,
      )
      sx += pw + 10
    }
  }

  ctx.fillStyle = pal.textMuted
  ctx.font = `400 13px ${mono}`
  wrapText(ctx, `Basis: ${arch.evidence}`, leftW - 48, 2).forEach((line, i) => {
    ctx.fillText(line, padX + 24, startY + bodyH - 42 + i * 18)
  })

  if (hasRadar && arch.supporting_metrics) {
    const rightX = padX + leftW + 22
    const rightW = contentW - leftW - 22
    fillGlassPanel(ctx, rightX, startY, rightW, bodyH, pal, { radius: 18 })
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
    ctx.fillText('IDENTITY RADAR', rightX + 20, startY + 28)
    drawIdentityRadarChart(
      ctx,
      rightX + rightW / 2,
      startY + bodyH / 2 + 12,
      Math.min(118, bodyH * 0.31),
      arch.supporting_metrics,
      theme,
      pal,
      mono,
    )
  }
}

// ============================================================================
// LAYOUT 3: MY GREATEST ACHIEVEMENT (3D Metallic Crest + Milestone Wall)
// ============================================================================

function drawAchievementLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  safeBottom: number,
  isStory: boolean,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const items = collectAchievementsList(input.achievements)
  const hero = items[0]
  let y = startY

  if (hero) {
    const heroH = isStory ? 360 : 158
    fillGlassPanel(ctx, padX, y, contentW, heroH, pal, {
      radius: 20,
      accentTop: pal.accentAmber,
      borderColor: theme === 'dark' ? 'rgba(245, 184, 76, 0.45)' : 'rgba(217, 130, 31, 0.45)',
    })
    const crestR = isStory ? 74 : 46
    const crestX = padX + (isStory ? contentW - 122 : 76)
    const crestY = y + heroH / 2
    drawMetallicCrest(ctx, crestX, crestY, crestR, 'gold', pal, mono)

    const tx = isStory ? padX + 28 : padX + 150
    const tw = isStory ? contentW - 260 : contentW - 180
    ctx.fillStyle = pal.accentAmber
    ctx.font = `600 ${isStory ? 18 : 13}px ${mono}`
    ctx.fillText(hero.title.toUpperCase(), tx, y + (isStory ? 52 : 34))

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isStory ? 54 : 34}px ${sans}`
    const valLines = wrapText(ctx, hero.value, tw, isStory ? 2 : 1)
    valLines.forEach((line, i) => {
      ctx.fillText(line, tx, y + (isStory ? 124 : 78) + i * 60)
    })

    const detailY = y + (isStory ? 132 + valLines.length * 60 : 112)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 ${isStory ? 22 : 15}px ${sans}`
    wrapText(ctx, hero.detail, tw, 2).forEach((line, idx) => {
      ctx.fillText(line, tx, detailY + idx * (isStory ? 30 : 21))
    })

    if (hero.date && isStory) {
      drawPill(
        ctx,
        tx,
        y + heroH - 58,
        `VERIFIED ${hero.date} UTC`,
        pal.accentAmber,
        theme === 'dark' ? 'rgba(245, 184, 76, 0.14)' : 'rgba(217, 130, 31, 0.10)',
        mono,
        14,
      )
    }
    y += heroH + (isStory ? 26 : 16)
  }

  const rest = items.slice(1, isStory ? 7 : 5)
  const gap = isStory ? 18 : 12
  const tileW = Math.floor((contentW - gap) / 2)
  const rows = Math.max(1, Math.ceil(rest.length / 2))
  const availH = safeBottom - y
  const tileH = isStory ? Math.min(186, Math.floor((availH - gap * (rows - 1)) / rows)) : Math.min(112, Math.floor((availH - gap * (rows - 1)) / rows))

  rest.forEach((item, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    const accent = idx % 3 === 0 ? pal.accentBlue : idx % 3 === 1 ? pal.accentGreen : pal.accentAmber
    drawStatTile(
      ctx,
      padX + col * (tileW + gap),
      y + row * (tileH + gap),
      tileW,
      tileH,
      item.title,
      item.value,
      item.date ? `${item.date} · ${item.detail}` : item.detail,
      accent,
      pal,
      mono,
      sans,
    )
  })
}

// ============================================================================
// LAYOUT 4: MY LEARNING TRANSFORMATION (3D Rising Before→After Columns)
// ============================================================================

function drawTransformationLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  safeBottom: number,
  isStory: boolean,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const tr = input.transformation!
  const metrics = (tr.metrics ?? []).slice(0, 4)

  const draw3DRisingStage = (sx: number, sy: number, sw: number, sh: number) => {
    fillGlassPanel(ctx, sx, sy, sw, sh, pal, { radius: 18, borderColor: pal.borderStrong })
    drawSpotlight(
      ctx,
      sx + sw * 0.55,
      sy + sh * 0.45,
      Math.min(sw, sh) * 0.65,
      theme === 'dark' ? 'rgba(34, 197, 139, 0.22)' : 'rgba(5, 150, 105, 0.11)',
    )
    ctx.fillStyle = pal.accentGreen
    ctx.font = `600 ${isStory ? 15 : 12}px ${mono}`
    ctx.fillText(
      `${(tr.baseline_label ?? 'START').toUpperCase()}  →  ${(tr.end_label ?? 'END').toUpperCase()}`,
      sx + 22,
      sy + (isStory ? 34 : 26),
    )

    const count = Math.max(1, metrics.length)
    const slotW = (sw - 48) / count
    const baseY = sy + sh - (isStory ? 62 : 44)
    const maxBarH = sh - (isStory ? 150 : 112)
    const rx = Math.min(28, slotW * 0.17)
    const ry = rx * 0.46

    metrics.forEach((m, i) => {
      const center = sx + 24 + slotW * i + slotW / 2
      const peak = Math.max(1, m.start_val, m.end_val, m.unit === 'pct' ? 100 : 1)
      const hStart = Math.max(12, (m.start_val / peak) * maxBarH)
      const hEnd = Math.max(14, (m.end_val / peak) * maxBarH)

      // Start 3D prism (muted slate-blue)
      const startHex = theme === 'dark' ? '#3a4b66' : '#9eb0c9'
      drawIsoPrism(
        ctx,
        center - rx * 1.15,
        baseY,
        rx,
        ry,
        hStart,
        shadeHex(startHex, 1.18),
        startHex,
        shadeHex(startHex, 0.72),
      )

      // End 3D prism (luminous emerald or amber if negative)
      const endHex = m.delta >= 0 ? pal.accentGreen : pal.accentAmber
      drawIsoPrism(
        ctx,
        center + rx * 1.15,
        baseY,
        rx,
        ry,
        hEnd,
        shadeHex(endHex, 1.24),
        endHex,
        shadeHex(endHex, 0.7),
        'rgba(255, 255, 255, 0.4)',
      )

      // Floating delta pill above end column
      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const dStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
      ctx.font = `700 ${isStory ? 16 : 12}px ${mono}`
      ctx.fillStyle = endHex
      ctx.fillText(dStr, center + rx * 1.15 - ctx.measureText(dStr).width / 2, baseY - hEnd - ry - 10)

      // Metric short label below
      ctx.fillStyle = pal.textSecondary
      ctx.font = `500 ${isStory ? 13 : 10}px ${mono}`
      const shortLbl = m.label.split(' ').slice(0, 2).join(' ').toUpperCase()
      ctx.fillText(shortLbl, center - ctx.measureText(shortLbl).width / 2, baseY + (isStory ? 34 : 24))
    })
  }

  if (isStory) {
    let y = startY
    const stageH = 420
    draw3DRisingStage(padX, y, contentW, stageH)
    y += stageH + 26

    const gap = 18
    const availH = safeBottom - y
    const rowH = Math.min(182, Math.floor((availH - gap * Math.max(0, metrics.length - 1)) / Math.max(1, metrics.length)))
    for (const m of metrics) {
      const accent = m.delta >= 0 ? pal.accentGreen : pal.accentAmber
      fillGlassPanel(ctx, padX, y, contentW, rowH, pal, { radius: 16, accentTop: accent })
      const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
      const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`

      ctx.fillStyle = pal.textMuted
      ctx.font = `600 16px ${mono}`
      ctx.fillText(m.label.toUpperCase(), padX + 24, y + 38)

      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 44px ${sans}`
      ctx.fillText(`${fmt(m.start_val)}  →  ${fmt(m.end_val)}`, padX + 24, y + Math.min(104, rowH - 28))

      ctx.font = `600 20px ${mono}`
      const pw = ctx.measureText(deltaStr).width + 34
      drawPill(
        ctx,
        padX + contentW - 24 - pw,
        y + Math.round(rowH / 2) - 20,
        deltaStr,
        accent,
        theme === 'dark' ? 'rgba(34, 197, 139, 0.14)' : 'rgba(5, 150, 105, 0.10)',
        mono,
        20,
      )
      y += rowH + gap
    }
    return
  }

  // Landscape Transformation: Left 3D rising prisms, Right stacked delta cards
  const bodyH = safeBottom - startY
  const leftW = Math.floor(contentW * 0.49)
  const rightX = padX + leftW + 22
  const rightW = contentW - leftW - 22
  draw3DRisingStage(padX, startY, leftW, bodyH)

  const gap = 12
  const rowH = Math.floor((bodyH - gap * Math.max(0, metrics.length - 1)) / Math.max(1, metrics.length))
  let ry = startY
  for (const m of metrics) {
    const accent = m.delta >= 0 ? pal.accentGreen : pal.accentAmber
    fillGlassPanel(ctx, rightX, ry, rightW, rowH, pal, { radius: 14, accentTop: accent })
    const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
    const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`

    ctx.fillStyle = pal.textMuted
    ctx.font = `600 12px ${mono}`
    ctx.fillText(m.label.toUpperCase(), rightX + 18, ry + 26)

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 28px ${sans}`
    ctx.fillText(`${fmt(m.start_val)}  →  ${fmt(m.end_val)}`, rightX + 18, ry + rowH - 20)

    ctx.fillStyle = accent
    ctx.font = `700 20px ${mono}`
    ctx.fillText(deltaStr, rightX + rightW - 18 - ctx.measureText(deltaStr).width, ry + rowH - 22)
    ry += rowH + gap
  }
}

// ============================================================================
// LAYOUT 5: MY COMPETITIVE LEGACY (3D Metallic Crest + Titles + Timeline)
// ============================================================================

function drawLegacyLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  safeBottom: number,
  isStory: boolean,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const c = input.competitive!
  const tier = c.peak_league_tier || 'gold'

  if (isStory) {
    let y = startY
    // Hero Crest Panel
    const heroH = 290
    fillGlassPanel(ctx, padX, y, contentW, heroH, pal, { radius: 20, accentTop: pal.accentAmber })
    drawMetallicCrest(ctx, padX + 112, y + heroH / 2, 74, tier, pal, mono)

    const tx = padX + 224
    ctx.fillStyle = pal.accentAmber
    ctx.font = `600 17px ${mono}`
    ctx.fillText(`${input.year} COMPETITIVE STANDING`, tx, y + 54)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 54px ${sans}`
    const heroVal = c.annual_rank > 0 ? `Rank #${c.annual_rank}` : `${tier.toUpperCase()} LEAGUE`
    ctx.fillText(heroVal, tx, y + 124)

    const heroSub = [
      c.annual_rank > 0 ? `Top ${c.top_percentile}% of ${c.cohort_size.toLocaleString()} learners` : null,
      c.peak_league_tier ? `Peak ${c.peak_league_tier.toUpperCase()} Tier` : null,
    ]
      .filter(Boolean)
      .join('  ·  ')
    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 20px ${sans}`
    ctx.fillText(wrapText(ctx, heroSub, contentW - 252, 1)[0] ?? heroSub, tx, y + 168)

    if (c.tracking_started_at) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `400 15px ${mono}`
      ctx.fillText(`Daily UTC snapshots tracked since ${c.tracking_started_at.slice(0, 10)}`, tx, y + 216)
    }
    y += heroH + 22

    // Metric tiles
    const gap = 18
    const tileW = Math.floor((contentW - gap) / 2)
    const tileH = 148
    const tiles: { label: string; value: string; sub: string; accent: string }[] = []
    if (c.league_weeks_competed > 0) {
      tiles.push({
        label: 'Weekly Leagues',
        value: `${c.league_weeks_competed}w`,
        sub: `${c.league_promotions} promotions · ${c.league_podiums} podiums`,
        accent: pal.accentBlue,
      })
    }
    if (c.best_week_xp > 0) {
      tiles.push({
        label: 'Best Week XP',
        value: c.best_week_xp.toLocaleString(),
        sub: c.best_week_key ? `Week of ${c.best_week_key}` : '',
        accent: pal.accentCyan,
      })
    }
    if (c.tracked_snapshot_days > 0) {
      tiles.push({
        label: 'Cumulative #1',
        value: `${c.days_at_rank_1}d`,
        sub: `${c.consecutive_days_at_rank_1 ?? 0}d longest consecutive reign`,
        accent: pal.accentAmber,
      })
      tiles.push({
        label: 'Cumulative Top-10',
        value: `${c.days_in_top_10}d`,
        sub: `${c.consecutive_days_in_top_10 ?? 0}d consecutive (${c.tracked_snapshot_days}d tracked)`,
        accent: pal.accentGreen,
      })
    }
    tiles.slice(0, 4).forEach((t, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      drawStatTile(ctx, padX + col * (tileW + gap), y + row * (tileH + gap), tileW, tileH, t.label, t.value, t.sub, t.accent, pal, mono, sans)
    })
    y += Math.ceil(Math.min(4, tiles.length) / 2) * (tileH + gap) + 18

    // Permanent Earned Titles
    if (c.titles && c.titles.length > 0 && y + 140 < safeBottom) {
      const visibleTitles = c.titles.slice(0, 5)
      const tPanelH = 56 + visibleTitles.length * 46
      fillGlassPanel(ctx, padX, y, contentW, tPanelH, pal, { radius: 18 })
      ctx.fillStyle = pal.accentBlue
      ctx.font = `600 15px ${mono}`
      ctx.fillText('PERMANENT EARNED TITLES', padX + 24, y + 34)
      let ty = y + 66
      for (const t of visibleTitles) {
        const line = `${t.label}  ·  ${t.period_key}${t.shared_tie ? ' (shared #1)' : ''}`
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 20px ${sans}`
        ctx.fillText(`✦  ${wrapText(ctx, line, contentW - 72, 1)[0] ?? line}`, padX + 24, ty)
        ty += 46
      }
      y += tPanelH + 20
    }

    // Leadership timeline strip
    if (c.leadership_timeline && c.leadership_timeline.length > 0 && y + 120 <= safeBottom) {
      const events = c.leadership_timeline.slice(0, 4)
      const tlH = Math.min(safeBottom - y, 52 + events.length * 42)
      fillGlassPanel(ctx, padX, y, contentW, tlH, pal, { radius: 18 })
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 14px ${mono}`
      ctx.fillText('LEADERSHIP TIMELINE', padX + 24, y + 32)
      let ey = y + 60
      for (const ev of events) {
        if (ey > y + tlH - 14) break
        ctx.fillStyle = pal.accentAmber
        ctx.font = `600 15px ${mono}`
        ctx.fillText(ev.date, padX + 24, ey)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `500 17px ${sans}`
        const desc = `${ev.title} — ${ev.detail}`
        ctx.fillText(wrapText(ctx, desc, contentW - 175, 1)[0] ?? desc, padX + 148, ey)
        ey += 40
      }
    }
    return
  }

  // Landscape Legacy Layout
  const bodyH = safeBottom - startY
  const leftW = Math.floor(contentW * 0.47)
  const rightX = padX + leftW + 22
  const rightW = contentW - leftW - 22

  // Left: Crest + Annual Standing + KPIs
  const heroH = 166
  fillGlassPanel(ctx, padX, startY, leftW, heroH, pal, { radius: 16, accentTop: pal.accentAmber })
  drawMetallicCrest(ctx, padX + 70, startY + heroH / 2, 46, tier, pal, mono)
  ctx.fillStyle = pal.accentAmber
  ctx.font = `600 12px ${mono}`
  ctx.fillText('COMPETITIVE LEGACY', padX + 136, startY + 42)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 36px ${sans}`
  ctx.fillText(c.annual_rank > 0 ? `Rank #${c.annual_rank}` : `${tier.toUpperCase()}`, padX + 136, startY + 88)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 14px ${mono}`
  const sub = c.annual_rank > 0 ? `Top ${c.top_percentile}% of ${c.cohort_size}` : `${c.league_weeks_competed} weeks`
  ctx.fillText(sub, padX + 136, startY + 120)

  const tileY = startY + heroH + 14
  const tileH = bodyH - heroH - 14
  const tileW = Math.floor((leftW - 12) / 2)
  drawStatTile(
    ctx,
    padX,
    tileY,
    tileW,
    tileH,
    'Peak League',
    tier.toUpperCase(),
    `${c.league_weeks_competed}w · ${c.league_podiums} podiums`,
    pal.accentBlue,
    pal,
    mono,
    sans,
  )
  drawStatTile(
    ctx,
    padX + tileW + 12,
    tileY,
    tileW,
    tileH,
    c.tracked_snapshot_days > 0 ? 'Top-10 Days' : 'Best Week',
    c.tracked_snapshot_days > 0 ? `${c.days_in_top_10}d` : c.best_week_xp.toLocaleString(),
    c.tracked_snapshot_days > 0 ? `${c.days_at_rank_1}d at #1` : c.best_week_key || 'XP',
    pal.accentGreen,
    pal,
    mono,
    sans,
  )

  // Right: Permanent Titles + Timeline
  fillGlassPanel(ctx, rightX, startY, rightW, bodyH, pal, { radius: 16 })
  ctx.fillStyle = pal.accentBlue
  ctx.font = `600 13px ${mono}`
  ctx.fillText('PERMANENT TITLES & MILESTONES', rightX + 20, startY + 30)
  let ry = startY + 62
  for (const t of (c.titles ?? []).slice(0, 4)) {
    const label = `${t.label} · ${t.period_key}${t.shared_tie ? ' (shared #1)' : ''}`
    drawPill(
      ctx,
      rightX + 20,
      ry - 18,
      wrapText(ctx, label, rightW - 60, 1)[0] ?? label,
      pal.accentBlue,
      theme === 'dark' ? 'rgba(73, 166, 235, 0.14)' : 'rgba(37, 111, 217, 0.10)',
      mono,
      12,
    )
    ry += 38
  }
  if (c.leadership_timeline && c.leadership_timeline.length > 0 && ry + 40 < safeBottom) {
    ry += 8
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    ctx.fillText('LEADERSHIP TIMELINE', rightX + 20, ry)
    ry += 22
    for (const ev of c.leadership_timeline.slice(0, 3)) {
      if (ry > safeBottom - 16) break
      ctx.fillStyle = pal.accentAmber
      ctx.font = `600 11px ${mono}`
      ctx.fillText(ev.date, rightX + 20, ry)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 13px ${sans}`
      ctx.fillText(wrapText(ctx, ev.title, rightW - 125, 1)[0] ?? ev.title, rightX + 106, ry)
      ry += 24
    }
  }
}

// ============================================================================
// LAYOUT 6: MY NEXT FRONTIER (3D Prerequisite Constellation DAG)
// ============================================================================

function drawFrontierConstellation(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frontier: WrappedFrontierRecommendation,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  fillGlassPanel(ctx, x, y, w, h, pal, { radius: 18, borderColor: pal.borderStrong })
  const fx = x + w * 0.62
  const fy = y + h * 0.5
  drawSpotlight(
    ctx,
    fx,
    fy,
    Math.min(w, h) * 0.52,
    theme === 'dark' ? 'rgba(34, 197, 139, 0.28)' : 'rgba(5, 150, 105, 0.15)',
  )

  ctx.fillStyle = pal.accentGreen
  ctx.font = `600 ${h > 350 ? 15 : 12}px ${mono}`
  ctx.fillText('PREREQUISITE CONSTELLATION · DAG-VERIFIED', x + 22, y + (h > 350 ? 34 : 26))

  // Left mastered foundation nodes
  const prettyDomain = (raw: string) => {
    const mapped = domainLabel(raw.toLowerCase())
    return mapped !== raw.toLowerCase() ? mapped : raw
  }
  const frontierTitle = frontier.domain ? domainLabel(frontier.domain) : frontier.domain_label
  const prereqs =
    frontier.supporting_domains && frontier.supporting_domains.length > 0
      ? frontier.supporting_domains.slice(0, 3).map(prettyDomain)
      : ['Core Foundations']
  const leftX = x + w * 0.19
  const prereqCoords: [number, number, string][] = prereqs.map((lbl, idx) => {
    const spread = prereqs.length === 1 ? 0 : (idx / (prereqs.length - 1) - 0.5) * (h * 0.54)
    return [leftX, fy + spread, lbl]
  })

  // Right unlocked satellite concepts
  const satellites = frontier.ready_concepts.slice(0, 3)
  const satX = x + w * 0.87
  const satCoords: [number, number, string][] = satellites.map((rc, idx) => {
    const spread = satellites.length === 1 ? 0 : (idx / (satellites.length - 1) - 0.5) * (h * 0.54)
    return [satX, fy + spread, rc.label]
  })

  // Luminous curved directed arcs from prerequisites -> Frontier node
  ctx.save()
  for (const [px, py] of prereqCoords) {
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.quadraticCurveTo((px + fx) / 2, py * 0.6 + fy * 0.4, fx, fy)
    ctx.strokeStyle = pal.accentBlue
    ctx.lineWidth = 2.5
    ctx.stroke()
  }
  // Dashed unlock arcs from Frontier node -> ready concepts
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([6, 6])
  for (const [sx, sy] of satCoords) {
    ctx.beginPath()
    ctx.moveTo(fx, fy)
    ctx.quadraticCurveTo((fx + sx) / 2, fy * 0.5 + sy * 0.5, sx, sy)
    ctx.strokeStyle = pal.accentGreen
    ctx.lineWidth = 2
    ctx.stroke()
  }
  if (typeof ctx.setLineDash === 'function') ctx.setLineDash([])
  ctx.restore()

  const drawLitSphere = (cx: number, cy: number, r: number, color: string) => {
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    if (typeof ctx.createRadialGradient === 'function') {
      const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r)
      grad.addColorStop(0, '#ffffff')
      grad.addColorStop(0.35, color)
      grad.addColorStop(1, shadeHex(color.startsWith('#') ? color : '#22c58b', 0.45))
      ctx.fillStyle = grad
    } else {
      ctx.fillStyle = color
    }
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.restore()
  }

  // Draw prerequisite spheres + labels
  const nodeR = h > 350 ? 22 : 16
  ctx.font = `600 ${h > 350 ? 15 : 11}px ${sans}`
  for (const [px, py, lbl] of prereqCoords) {
    drawLitSphere(px, py, nodeR, pal.accentBlue)
    ctx.fillStyle = pal.textPrimary
    const short = wrapText(ctx, lbl, w * 0.28, 1)[0] ?? lbl
    ctx.fillText(short, Math.max(x + 16, px - ctx.measureText(short).width / 2), py + nodeR + 20)
  }

  // Draw center Frontier 3D star sphere + orbital ring
  const heroR = h > 350 ? 38 : 28
  ctx.save()
  ctx.strokeStyle = pal.accentGreen
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(fx, fy, heroR + 14, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
  drawLitSphere(fx, fy, heroR, pal.accentGreen)

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${h > 350 ? 22 : 15}px ${sans}`
  const fLabel = wrapText(ctx, frontierTitle, w * 0.38, 1)[0] ?? frontierTitle
  ctx.fillText(fLabel, fx - ctx.measureText(fLabel).width / 2, fy + heroR + 34)

  // Draw unlocked satellite nodes
  const satR = h > 350 ? 13 : 10
  ctx.font = `500 ${h > 350 ? 13 : 10}px ${mono}`
  for (const [sx, sy, lbl] of satCoords) {
    drawLitSphere(sx, sy, satR, pal.accentCyan)
    ctx.fillStyle = pal.textSecondary
    const short = wrapText(ctx, lbl, w * 0.24, 1)[0] ?? lbl
    ctx.fillText(short, Math.min(x + w - 16 - ctx.measureText(short).width, sx - ctx.measureText(short).width / 2), sy + satR + 17)
  }
}

function drawFrontierLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  safeBottom: number,
  isStory: boolean,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const fr = input.frontier!
  const frLabel = fr.domain ? domainLabel(fr.domain) : fr.domain_label
  if (isStory) {
    let y = startY
    const mapH = 440
    drawFrontierConstellation(ctx, padX, y, contentW, mapH, fr, theme, pal, mono, sans)
    y += mapH + 24

    const boxH = 310
    fillGlassPanel(ctx, padX, y, contentW, boxH, pal, {
      radius: 20,
      accentTop: pal.accentGreen,
      borderColor: theme === 'dark' ? 'rgba(34, 197, 139, 0.45)' : 'rgba(5, 150, 105, 0.45)',
    })
    ctx.fillStyle = pal.accentGreen
    ctx.font = `600 17px ${mono}`
    ctx.fillText('NEXT FRONTIER · REACHABLE FROM MASTERED PREREQUISITES', padX + 26, y + 44)
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 52px ${sans}`
    ctx.fillText(wrapText(ctx, frLabel, contentW - 52, 1)[0] ?? frLabel, padX + 26, y + 114)
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 23px ${sans}`
    wrapText(ctx, fr.explanation, contentW - 52, 3).forEach((line, idx) => {
      ctx.fillText(line, padX + 26, y + 162 + idx * 32)
    })
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 16px ${mono}`
    ctx.fillText(wrapText(ctx, fr.evidence, contentW - 52, 1)[0] ?? fr.evidence, padX + 26, y + boxH - 26)
    y += boxH + 24

    if (fr.ready_concepts.length > 0 && y + 120 <= safeBottom) {
      const visible = fr.ready_concepts.slice(0, 3)
      const listH = Math.min(safeBottom - y, 60 + visible.length * 68)
      fillGlassPanel(ctx, padX, y, contentW, listH, pal, { radius: 18 })
      ctx.fillStyle = pal.textMuted
      ctx.font = `600 15px ${mono}`
      ctx.fillText('UNLOCKED CONCEPTS READY NOW', padX + 24, y + 34)
      let cy = y + 72
      for (const rc of visible) {
        if (cy > y + listH - 12) break
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 23px ${sans}`
        ctx.fillText(`→  ${rc.label}`, padX + 24, cy)
        if (rc.prereq_labels && rc.prereq_labels.length > 0) {
          ctx.fillStyle = pal.textMuted
          ctx.font = `400 14px ${mono}`
          ctx.fillText(`Built on: ${rc.prereq_labels.join(', ')}`, padX + 58, cy + 22)
        }
        cy += 64
      }
    }
    return
  }

  // Landscape Frontier: Left recommendation + concepts, Right 3D Constellation
  const bodyH = safeBottom - startY
  const leftW = Math.floor(contentW * 0.49)
  const rightX = padX + leftW + 22
  const rightW = contentW - leftW - 22

  fillGlassPanel(ctx, padX, startY, leftW, bodyH, pal, { radius: 18, accentTop: pal.accentGreen })
  ctx.fillStyle = pal.accentGreen
  ctx.font = `600 12px ${mono}`
  ctx.fillText('NEXT FRONTIER (DAG-VERIFIED)', padX + 22, startY + 34)
  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 36px ${sans}`
  ctx.fillText(wrapText(ctx, frLabel, leftW - 44, 1)[0] ?? frLabel, padX + 22, startY + 82)
  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 16px ${sans}`
  wrapText(ctx, fr.explanation, leftW - 44, 3).forEach((line, idx) => {
    ctx.fillText(line, padX + 22, startY + 118 + idx * 23)
  })
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 12px ${mono}`
  ctx.fillText(wrapText(ctx, fr.evidence, leftW - 44, 1)[0] ?? fr.evidence, padX + 22, startY + 206)

  if (fr.ready_concepts.length > 0) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `600 11px ${mono}`
    ctx.fillText('UNLOCKED CONCEPTS READY NOW', padX + 22, startY + 244)
    let cy = startY + 274
    for (const rc of fr.ready_concepts.slice(0, 3)) {
      if (cy > safeBottom - 16) break
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 17px ${sans}`
      ctx.fillText(`→ ${wrapText(ctx, rc.label, leftW - 60, 1)[0] ?? rc.label}`, padX + 22, cy)
      cy += 32
    }
  }

  drawFrontierConstellation(ctx, rightX, startY, rightW, bodyH, fr, theme, pal, mono, sans)
}

// ============================================================================
// EXPORT & NATIVE SHARE HELPERS
// ============================================================================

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

function buildCardFilename(input: CardRenderInput, options: CardRenderOptions): string {
  const layout = options.layout ?? 'year'
  const modeSuffix =
    layout === 'year' && options.format === 'landscape' ? `-${options.visualMode ?? 'skyline'}` : ''
  return `mathua-wrapped-${input.year}-${layout}-${options.format}${modeSuffix}-${options.theme}.png`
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
