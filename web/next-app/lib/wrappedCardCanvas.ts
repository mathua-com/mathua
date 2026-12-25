import { domainColor, domainLabel } from './graphDomains'
import type {
  WrappedAchievementHighlight,
  WrappedAchievementsSummary,
  WrappedArchetype,
  WrappedCompetitiveSummary,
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

export interface CardLayoutOption {
  id: CardLayout
  label: string
  shortLabel: string
}

export const ALL_CARD_LAYOUTS: CardLayoutOption[] = [
  { id: 'year', label: 'My Year in Mathematics', shortLabel: 'Year' },
  { id: 'identity', label: 'My Mathematical Identity', shortLabel: 'Identity' },
  { id: 'achievement', label: 'My Greatest Achievement', shortLabel: 'Achievement' },
  { id: 'transformation', label: 'My Learning Transformation', shortLabel: 'Transformation' },
  { id: 'legacy', label: 'My Leaderboard Legacy', shortLabel: 'Legacy' },
  { id: 'frontier', label: 'My Mathematical Frontier', shortLabel: 'Frontier' },
]

export interface CardRenderInput {
  year: number
  displayName: string
  level: string
  isPartialYear: boolean
  windowEnd: string
  headline?: WrappedHeadline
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
  includedSections?: string[]
}

interface Palette {
  bg: string
  surface: string
  surfaceElevated: string
  border: string
  grid: string
  textPrimary: string
  textSecondary: string
  textMuted: string
  accentBlue: string
  accentGreen: string
  accentAmber: string
}

// Resolved sRGB palettes matching app/globals.css (:root and .dark).
// Using explicit hex avoids CSS oklch()/color-mix() parsing gaps in Canvas 2D.
const PALETTES: Record<CardTheme, Palette> = {
  dark: {
    bg: '#16171a',
    surface: '#1d1f24',
    surfaceElevated: '#24272e',
    border: '#3a3d46',
    grid: 'rgba(58, 61, 70, 0.35)',
    textPrimary: '#ffffff',
    textSecondary: '#c7cad1',
    textMuted: '#8d929c',
    accentBlue: '#49a6eb',
    accentGreen: '#10b981',
    accentAmber: '#e8a445',
  },
  light: {
    bg: '#ffffff',
    surface: '#f2f2f2',
    surfaceElevated: '#e8e8e8',
    border: '#d0d4dc',
    grid: 'rgba(208, 212, 220, 0.45)',
    textPrimary: '#1a1b1e',
    textSecondary: '#474b54',
    textMuted: '#6e6e6e',
    accentBlue: '#2d7be5',
    accentGreen: '#059669',
    accentAmber: '#d98a2b',
  },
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

// availableCardLayouts hides any layout whose underlying data is unavailable
// or suppressed by learner privacy/metric toggles.
export function availableCardLayouts(input: CardRenderInput): CardLayoutOption[] {
  return ALL_CARD_LAYOUTS.filter((opt) => {
    switch (opt.id) {
      case 'year':
        return Boolean(input.headline || (input.domains && input.domains.breakdown.length > 0))
      case 'identity':
        return Boolean(input.archetype)
      case 'achievement':
        return collectAchievementsList(input.achievements).length > 0
      case 'transformation':
        return Boolean(input.transformation && input.transformation.available && (input.transformation.metrics?.length ?? 0) > 0)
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

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, step: number) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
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
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  let i = 0
  for (; i < words.length; i++) {
    const word = words[i]
    const test = current ? `${current} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (lines.length === maxLines - 1) {
        // Fit remaining text on the last allowed line with an ellipsis if needed.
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
  ctx.fillStyle = pal.surface
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = pal.border
  ctx.lineWidth = 2
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2)

  ctx.fillStyle = accent
  ctx.fillRect(x + 1, y + 1, w - 2, 4)

  const compact = h <= 130
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 ${compact ? 14 : 18}px ${mono}`
  ctx.fillText(label.toUpperCase(), x + 20, y + (compact ? 30 : 38))

  ctx.fillStyle = pal.textPrimary
  const valSize = compact ? (value.length > 12 ? 24 : 34) : value.length > 14 ? 32 : 44
  ctx.font = `700 ${valSize}px ${sans}`
  ctx.fillText(value, x + 20, y + (compact ? 72 : 92))

  if (sub) {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 ${compact ? 14 : 16}px ${mono}`
    const subLine = wrapText(ctx, sub, w - 40, 1)[0] ?? sub
    ctx.fillText(subLine, x + 20, y + h - (compact ? 16 : 22))
  }
}

function layoutBannerTitle(layout: CardLayout): string {
  return ALL_CARD_LAYOUTS.find((l) => l.id === layout)?.label ?? 'My Year in Mathematics'
}

function applyIncludedFilter(input: CardRenderInput, included?: string[]): CardRenderInput {
  if (!included || included.length === 0) return input
  const allow = sectionAllowSet(included)
  return {
    ...input,
    headline: allow('headline') || allow('streak') ? input.headline : undefined,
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

  ctx.fillStyle = pal.bg
  ctx.fillRect(0, 0, width, height)
  drawGrid(ctx, width, height, pal.grid, 48)

  const inset = 24
  ctx.strokeStyle = pal.border
  ctx.lineWidth = 2
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2)

  const isStory = options.format === 'story'
  const padX = isStory ? 72 : 64
  const contentW = width - padX * 2
  const dateCutoff = input.isPartialYear && input.windowEnd
    ? `THROUGH ${input.windowEnd.slice(0, 10)} UTC`
    : `${input.year} UTC FULL YEAR`

  // Brand + layout header.
  ctx.fillStyle = pal.accentBlue
  ctx.font = `500 ${isStory ? 24 : 18}px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ${input.year}`, padX, isStory ? 104 : 76)

  const layoutHeading = layoutBannerTitle(layout).toUpperCase()
  ctx.fillStyle = pal.textMuted
  ctx.font = `500 ${isStory ? 18 : 14}px ${mono}`
  ctx.fillText(`${layoutHeading} · ${dateCutoff}`, padX, isStory ? 138 : 100)

  // Learner identity row (allows 2 clean wrapped lines on Story; auto-scales on Landscape).
  let y = isStory ? 214 : 150
  ctx.fillStyle = pal.textPrimary
  const baseNameSize = isStory ? 54 : 38
  ctx.font = `700 ${baseNameSize}px ${sans}`
  if (!isStory && ctx.measureText(input.displayName).width > contentW) {
    ctx.font = `700 30px ${sans}`
  }
  const nameLines = wrapText(ctx, input.displayName, contentW, isStory ? 2 : 1)
  const nameLineStep = isStory ? 64 : 44
  for (let i = 0; i < nameLines.length; i++) {
    ctx.fillText(nameLines[i], padX, y + i * nameLineStep)
  }
  const lastNameY = y + (nameLines.length - 1) * nameLineStep
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 ${isStory ? 20 : 15}px ${mono}`
  ctx.fillText(input.level.toUpperCase(), padX, lastNameY + (isStory ? 34 : 26))
  y = lastNameY + (isStory ? 72 : 50)

  if (layout === 'identity' && input.archetype) {
    drawIdentityLayout(ctx, input, padX, y, contentW, height, isStory, pal, mono, sans)
  } else if (layout === 'achievement' && collectAchievementsList(input.achievements).length > 0) {
    drawAchievementLayout(ctx, input, padX, y, contentW, height, isStory, pal, mono, sans)
  } else if (layout === 'transformation' && input.transformation?.available) {
    drawTransformationLayout(ctx, input, padX, y, contentW, height, isStory, pal, mono, sans)
  } else if (layout === 'legacy' && hasCompetitiveData(input.competitive)) {
    drawLegacyLayout(ctx, input, padX, y, contentW, height, isStory, pal, mono, sans)
  } else if (layout === 'frontier' && input.frontier) {
    drawFrontierLayout(ctx, input, padX, y, contentW, height, isStory, pal, mono, sans)
  } else {
    drawYearLayout(ctx, input, padX, y, contentW, height, isStory, options.theme, pal, mono, sans)
  }

  // Footer watermark.
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 ${isStory ? 18 : 14}px ${mono}`
  ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive mathematics', padX, height - (isStory ? 54 : 40))

  return canvas
}

function drawYearLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  height: number,
  isStory: boolean,
  theme: CardTheme,
  pal: Palette,
  mono: string,
  sans: string,
) {
  let y = startY
  if (isStory) {
    if (input.archetype) {
      ctx.fillStyle = pal.surface
      ctx.fillRect(padX, y, contentW, 178)
      ctx.strokeStyle = pal.accentBlue
      ctx.lineWidth = 2
      ctx.strokeRect(padX + 1, y + 1, contentW - 2, 176)
      ctx.fillStyle = pal.accentBlue
      ctx.font = `500 18px ${mono}`
      ctx.fillText('MATHEMATICAL IDENTITY', padX + 24, y + 38)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 40px ${sans}`
      ctx.fillText(input.archetype.title, padX + 24, y + 90)
      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 20px ${sans}`
      wrapText(ctx, input.archetype.tagline, contentW - 48, 2).forEach((line, idx) => {
        ctx.fillText(line, padX + 24, y + 128 + idx * 28)
      })
      y += 208
    }
    if (input.headline) {
      const gap = 22
      const tileW = Math.floor((contentW - gap) / 2)
      const tileH = 152
      drawStatTile(ctx, padX, y, tileW, tileH, 'Net XP Earned', input.headline.net_xp.toLocaleString(), `${plural(input.headline.days_met_daily_goal, 'goal day')} met`, pal.accentBlue, pal, mono, sans)
      drawStatTile(ctx, padX + tileW + gap, y, tileW, tileH, 'Concepts Mastered', input.headline.concepts_mastered.toLocaleString(), `${plural(input.headline.total_attempts, 'attempt')} · ${input.headline.accuracy_pct}% acc`, pal.accentGreen, pal, mono, sans)
      y += tileH + gap
      drawStatTile(ctx, padX, y, tileW, tileH, 'Longest UTC Streak', `${input.headline.longest_streak_days}d`, `${plural(input.headline.active_days, 'active UTC day')}`, pal.accentAmber, pal, mono, sans)
      const fourthLabel = input.fsrs && input.fsrs.reviews_completed > 0 ? 'FSRS Retention' : 'Active Solving'
      const fourthVal = input.fsrs && input.fsrs.reviews_completed > 0 ? `${input.fsrs.retention_pct}%` : `${input.headline.active_answer_minutes}m`
      const fourthSub = input.fsrs && input.fsrs.reviews_completed > 0 ? `${input.fsrs.reviews_completed} reviews · ${input.fsrs.lapses_recovered} recovered` : 'active question time'
      drawStatTile(ctx, padX + tileW + gap, y, tileW, tileH, fourthLabel, fourthVal, fourthSub, pal.accentBlue, pal, mono, sans)
      y += tileH + 40
    }
    if (input.domains && input.domains.breakdown.length > 0) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 20px ${mono}`
      ctx.fillText('TOP DOMAINS', padX, y)
      y += 26
      const top = input.domains.breakdown.slice(0, 4)
      const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
      for (const dom of top) {
        const label = domainLabel(dom.domain)
        const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `500 22px ${sans}`
        ctx.fillText(label, padX, y + 24)
        ctx.fillStyle = pal.textMuted
        ctx.font = `400 18px ${mono}`
        const meta = `${dom.mastered_in_year} mastered · ${dom.attempts} att`
        ctx.fillText(meta, padX + contentW - ctx.measureText(meta).width, y + 24)
        ctx.fillStyle = pal.surfaceElevated
        ctx.fillRect(padX, y + 36, contentW, 12)
        ctx.fillStyle = domainColor(dom.domain, theme)
        ctx.fillRect(padX, y + 36, Math.round(contentW * ratio), 12)
        y += 72
      }
    }
    if (input.competitive && !input.competitive.hidden_by_privacy && y + 120 < height - 80) {
      const parts: string[] = []
      if (input.competitive.annual_rank > 0) parts.push(`Rank #${input.competitive.annual_rank} (Top ${input.competitive.top_percentile}%)`)
      if (input.competitive.peak_league_tier) parts.push(`Peak ${input.competitive.peak_league_tier.toUpperCase()} League`)
      if (parts.length > 0) {
        ctx.fillStyle = pal.surface
        ctx.fillRect(padX, y + 12, contentW, 96)
        ctx.strokeStyle = pal.border
        ctx.strokeRect(padX + 1, y + 13, contentW - 2, 94)
        ctx.fillStyle = pal.accentAmber
        ctx.font = `500 16px ${mono}`
        ctx.fillText('COMPETITIVE STANDING', padX + 24, y + 46)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `600 24px ${sans}`
        ctx.fillText(parts.join(' · '), padX + 24, y + 84)
      }
    }
    return
  }

  // Landscape Year layout.
  const leftW = Math.floor(contentW * 0.52)
  const rightX = padX + leftW + 32
  const rightW = contentW - leftW - 32
  if (input.headline) {
    const gap = 14
    const tileW = Math.floor((leftW - gap) / 2)
    const tileH = 124
    drawStatTile(ctx, padX, y, tileW, tileH, 'Net XP', input.headline.net_xp.toLocaleString(), plural(input.headline.active_days, 'active day'), pal.accentBlue, pal, mono, sans)
    drawStatTile(ctx, padX + tileW + gap, y, tileW, tileH, 'Mastered', input.headline.concepts_mastered.toLocaleString(), `${input.headline.accuracy_pct}% acc`, pal.accentGreen, pal, mono, sans)
    drawStatTile(ctx, padX, y + tileH + gap, tileW, tileH, 'Best Streak', `${input.headline.longest_streak_days}d`, plural(input.headline.days_met_daily_goal, 'goal day'), pal.accentAmber, pal, mono, sans)
    drawStatTile(ctx, padX + tileW + gap, y + tileH + gap, tileW, tileH, 'Attempts', input.headline.total_attempts.toLocaleString(), `${input.headline.active_answer_minutes}m active`, pal.accentBlue, pal, mono, sans)
  }
  let ry = y + 12
  if (input.archetype) {
    ctx.fillStyle = pal.accentBlue
    ctx.font = `500 14px ${mono}`
    ctx.fillText(input.archetype.title.toUpperCase(), rightX, ry + 14)
    ry += 32
  }
  if (input.domains && input.domains.breakdown.length > 0) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 14px ${mono}`
    ctx.fillText('TOP DOMAINS', rightX, ry + 12)
    ry += 26
    const top = input.domains.breakdown.slice(0, 4)
    const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
    for (const dom of top) {
      const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
      ctx.fillStyle = pal.textPrimary
      ctx.font = `500 16px ${sans}`
      ctx.fillText(domainLabel(dom.domain), rightX, ry + 16)
      ctx.fillStyle = pal.surfaceElevated
      ctx.fillRect(rightX, ry + 24, rightW, 9)
      ctx.fillStyle = domainColor(dom.domain, theme)
      ctx.fillRect(rightX, ry + 24, Math.round(rightW * ratio), 9)
      ry += 44
    }
  }
}

function drawIdentityLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  _height: number,
  isStory: boolean,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const arch = input.archetype!
  let y = startY
  ctx.fillStyle = pal.surface
  const boxH = isStory ? 340 : 210
  ctx.fillRect(padX, y, contentW, boxH)
  ctx.strokeStyle = pal.accentBlue
  ctx.lineWidth = 2
  ctx.strokeRect(padX + 1, y + 1, contentW - 2, boxH - 2)

  ctx.fillStyle = pal.accentBlue
  ctx.font = `500 ${isStory ? 20 : 15}px ${mono}`
  ctx.fillText(arch.is_light_fallback ? 'EARLY IDENTITY' : '2026 MATHEMATICAL IDENTITY', padX + 28, y + (isStory ? 48 : 34))

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 60 : 42}px ${sans}`
  ctx.fillText(arch.title, padX + 28, y + (isStory ? 124 : 88))

  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 ${isStory ? 26 : 18}px ${sans}`
  wrapText(ctx, arch.tagline, contentW - 56, 2).forEach((line, idx) => {
    ctx.fillText(line, padX + 28, y + (isStory ? 178 : 126) + idx * (isStory ? 34 : 24))
  })

  ctx.fillStyle = pal.textMuted
  ctx.font = `400 ${isStory ? 18 : 14}px ${mono}`
  wrapText(ctx, `Basis: ${arch.evidence}`, contentW - 56, 2).forEach((line, idx) => {
    ctx.fillText(line, padX + 28, y + (isStory ? 264 : 176) + idx * 24)
  })
  y += boxH + (isStory ? 36 : 20)

  if (arch.secondary_strengths && arch.secondary_strengths.length > 0) {
    ctx.fillStyle = pal.accentGreen
    ctx.font = `500 ${isStory ? 20 : 14}px ${mono}`
    ctx.fillText(`SECONDARY STRENGTHS · ${arch.secondary_strengths.join('  ·  ')}`, padX, y + 20)
    y += isStory ? 56 : 36
  }

  if (isStory && arch.supporting_metrics) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 18px ${mono}`
    ctx.fillText('IDENTITY PROFILE SCORES', padX, y + 16)
    y += 38
    const entries = Object.entries(arch.supporting_metrics).sort((a, b) => b[1] - a[1]).slice(0, 6)
    for (const [k, score] of entries) {
      const label = k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      ctx.fillStyle = pal.textPrimary
      ctx.font = `500 22px ${sans}`
      ctx.fillText(label, padX, y + 22)
      ctx.fillStyle = pal.textMuted
      ctx.font = `400 18px ${mono}`
      const valStr = `${Math.round(score)}/100`
      ctx.fillText(valStr, padX + contentW - ctx.measureText(valStr).width, y + 22)
      ctx.fillStyle = pal.surfaceElevated
      ctx.fillRect(padX, y + 34, contentW, 12)
      ctx.fillStyle = pal.accentBlue
      ctx.fillRect(padX, y + 34, Math.round(contentW * Math.max(0.04, score / 100)), 12)
      y += 68
    }
  }
}

function drawAchievementLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  _height: number,
  isStory: boolean,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const items = collectAchievementsList(input.achievements)
  const hero = items[0]
  let y = startY
  if (hero) {
    const heroH = isStory ? 250 : 142
    ctx.fillStyle = pal.surface
    ctx.fillRect(padX, y, contentW, heroH)
    ctx.strokeStyle = pal.accentAmber
    ctx.lineWidth = 2
    ctx.strokeRect(padX + 1, y + 1, contentW - 2, heroH - 2)
    ctx.fillStyle = pal.accentAmber
    ctx.font = `500 ${isStory ? 20 : 14}px ${mono}`
    ctx.fillText(hero.title.toUpperCase(), padX + 26, y + (isStory ? 46 : 32))
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isStory ? 50 : 34}px ${sans}`
    ctx.fillText(wrapText(ctx, hero.value, contentW - 52, 1)[0] ?? hero.value, padX + 26, y + (isStory ? 118 : 78))
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 ${isStory ? 22 : 15}px ${sans}`
    wrapText(ctx, hero.detail, contentW - 52, 2).forEach((line, idx) => {
      ctx.fillText(line, padX + 26, y + (isStory ? 168 : 110) + idx * 28)
    })
    y += heroH + (isStory ? 28 : 16)
  }

  const rest = items.slice(1, isStory ? 7 : 5)
  const gap = isStory ? 20 : 14
  const tileW = Math.floor((contentW - gap) / 2)
  const tileH = isStory ? 164 : 104
  rest.forEach((item, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    drawStatTile(
      ctx,
      padX + col * (tileW + gap),
      y + row * (tileH + gap),
      tileW,
      tileH,
      item.title,
      item.value,
      item.date ? `${item.date} · ${item.detail}` : item.detail,
      col === 0 ? pal.accentBlue : pal.accentGreen,
      pal,
      mono,
      sans,
    )
  })
}

function drawTransformationLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  _height: number,
  isStory: boolean,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const tr = input.transformation!
  let y = startY
  ctx.fillStyle = pal.textSecondary
  ctx.font = `500 ${isStory ? 22 : 16}px ${mono}`
  ctx.fillText(`${(tr.baseline_label ?? 'Start').toUpperCase()}  →  ${(tr.end_label ?? 'End').toUpperCase()}`, padX, y + 18)
  y += isStory ? 54 : 36

  const metrics = (tr.metrics ?? []).slice(0, 4)
  const rowH = isStory ? 184 : 74
  const gap = isStory ? 22 : 12
  for (const m of metrics) {
    ctx.fillStyle = pal.surface
    ctx.fillRect(padX, y, contentW, rowH)
    ctx.strokeStyle = pal.border
    ctx.lineWidth = 2
    ctx.strokeRect(padX + 1, y + 1, contentW - 2, rowH - 2)
    const fmt = (v: number) => (m.unit === 'pct' ? `${v.toFixed(1)}%` : String(Math.round(v)))
    const deltaStr = `${m.delta >= 0 ? '+' : ''}${fmt(m.delta)}`
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 ${isStory ? 18 : 13}px ${mono}`
    ctx.fillText(m.label.toUpperCase(), padX + 24, y + (isStory ? 40 : 26))

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 ${isStory ? 44 : 26}px ${sans}`
    ctx.fillText(`${fmt(m.start_val)}  →  ${fmt(m.end_val)}`, padX + 24, y + (isStory ? 104 : 58))

    ctx.fillStyle = m.delta >= 0 ? pal.accentGreen : pal.accentAmber
    ctx.font = `600 ${isStory ? 30 : 20}px ${mono}`
    const dw = ctx.measureText(deltaStr).width
    ctx.fillText(deltaStr, padX + contentW - 24 - dw, y + (isStory ? 100 : 54))
    y += rowH + gap
  }
}

function drawLegacyLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  _height: number,
  isStory: boolean,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const c = input.competitive!
  let y = startY
  const gap = isStory ? 22 : 14
  const tileW = Math.floor((contentW - gap) / 2)
  const tileH = isStory ? 160 : 112

  const tiles: { label: string; value: string; sub: string; accent: string }[] = []
  if (c.annual_rank > 0) {
    tiles.push({ label: `${input.year} Standing`, value: `#${c.annual_rank}`, sub: `Top ${c.top_percentile}% of ${c.cohort_size}`, accent: pal.accentAmber })
  }
  if (c.peak_league_tier) {
    tiles.push({ label: 'Peak League', value: c.peak_league_tier.toUpperCase(), sub: `${c.league_weeks_competed} weeks · ${c.league_podiums} podiums`, accent: pal.accentBlue })
  }
  if (c.tracked_snapshot_days > 0) {
    tiles.push({
      label: 'Top-10 Days',
      value: String(c.days_in_top_10),
      sub: `${c.consecutive_days_in_top_10 ?? 0}d longest streak · ${c.days_at_rank_1}d at #1`,
      accent: pal.accentGreen,
    })
  }
  if (c.best_week_xp > 0) {
    tiles.push({ label: 'Best Week XP', value: c.best_week_xp.toLocaleString(), sub: c.best_week_key ? `Week of ${c.best_week_key}` : '', accent: pal.accentBlue })
  }
  tiles.slice(0, 4).forEach((t, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    drawStatTile(ctx, padX + col * (tileW + gap), y + row * (tileH + gap), tileW, tileH, t.label, t.value, t.sub, t.accent, pal, mono, sans)
  })
  y += Math.ceil(Math.min(4, tiles.length) / 2) * (tileH + gap) + (isStory ? 24 : 10)

  if (c.titles && c.titles.length > 0) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 ${isStory ? 18 : 13}px ${mono}`
    ctx.fillText('PERMANENT EARNED TITLES', padX, y + 16)
    y += isStory ? 40 : 28
    for (const t of c.titles.slice(0, isStory ? 6 : 2)) {
      ctx.fillStyle = pal.accentBlue
      ctx.font = `500 ${isStory ? 22 : 16}px ${mono}`
      ctx.fillText(`• ${t.label} (${t.period_key})${t.shared_tie ? ' · shared #1' : ''}`, padX, y + 18)
      y += isStory ? 38 : 24
    }
  }
}

function drawFrontierLayout(
  ctx: CanvasRenderingContext2D,
  input: CardRenderInput,
  padX: number,
  startY: number,
  contentW: number,
  _height: number,
  isStory: boolean,
  pal: Palette,
  mono: string,
  sans: string,
) {
  const fr = input.frontier!
  let y = startY
  const boxH = isStory ? 300 : 186
  ctx.fillStyle = pal.surface
  ctx.fillRect(padX, y, contentW, boxH)
  ctx.strokeStyle = pal.accentGreen
  ctx.lineWidth = 2
  ctx.strokeRect(padX + 1, y + 1, contentW - 2, boxH - 2)

  ctx.fillStyle = pal.accentGreen
  ctx.font = `500 ${isStory ? 20 : 14}px ${mono}`
  ctx.fillText('NEXT MATHEMATICAL FRONTIER (DAG-VERIFIED)', padX + 26, y + (isStory ? 46 : 32))

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 ${isStory ? 56 : 38}px ${sans}`
  ctx.fillText(fr.domain_label, padX + 26, y + (isStory ? 118 : 82))

  ctx.fillStyle = pal.textSecondary
  ctx.font = `400 ${isStory ? 24 : 17}px ${sans}`
  wrapText(ctx, fr.explanation, contentW - 52, 2).forEach((line, idx) => {
    ctx.fillText(line, padX + 26, y + (isStory ? 168 : 118) + idx * (isStory ? 32 : 24))
  })
  ctx.fillStyle = pal.textMuted
  ctx.font = `400 ${isStory ? 17 : 13}px ${mono}`
  ctx.fillText(wrapText(ctx, fr.evidence, contentW - 52, 1)[0] ?? fr.evidence, padX + 26, y + boxH - 22)
  y += boxH + (isStory ? 36 : 18)

  if (fr.ready_concepts.length > 0) {
    ctx.fillStyle = pal.textMuted
    ctx.font = `500 ${isStory ? 18 : 13}px ${mono}`
    ctx.fillText('UNLOCKED CONCEPTS READY NOW', padX, y + 14)
    y += isStory ? 38 : 26
    for (const rc of fr.ready_concepts.slice(0, isStory ? 3 : 2)) {
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 ${isStory ? 26 : 18}px ${sans}`
      ctx.fillText(`→ ${rc.label}`, padX, y + 20)
      y += isStory ? 44 : 26
    }
  }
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
  const layout = options.layout ?? 'year'
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = `mathua-wrapped-${input.year}-${layout}-${options.format}-${options.theme}.png`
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

// shareWrappedCardNative uses Web Share API with an attached PNG File when
// supported on mobile/desktop browsers and falls back cleanly to PNG download.
export async function shareWrappedCardNative(
  input: CardRenderInput,
  options: CardRenderOptions,
): Promise<'shared' | 'downloaded'> {
  const blob = await exportWrappedCardBlob(input, options)
  const layout = options.layout ?? 'year'
  const filename = `mathua-wrapped-${input.year}-${layout}-${options.format}-${options.theme}.png`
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
