import { domainColor, domainLabel } from './graphDomains'
import type {
  WrappedArchetype,
  WrappedCompetitiveSummary,
  WrappedDomainSummary,
  WrappedFSRSSummary,
  WrappedHeadline,
  WrappedPayload,
  WrappedProofSummary,
  WrappedPublicShare,
} from './wrappedApi'

export type CardFormat = 'story' | 'landscape'
export type CardTheme = 'dark' | 'light'

export interface CardRenderInput {
  year: number
  displayName: string
  level: string
  isPartialYear: boolean
  windowEnd: string
  headline?: WrappedHeadline
  archetype?: WrappedArchetype
  domains?: WrappedDomainSummary
  fsrs?: WrappedFSRSSummary
  proofs?: WrappedProofSummary
  competitive?: WrappedCompetitiveSummary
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

export function cardInputFromPayload(p: WrappedPayload): CardRenderInput {
  return {
    year: p.year,
    displayName: p.identity.display_name,
    level: p.identity.level,
    isPartialYear: p.is_partial_year,
    windowEnd: p.window_end,
    headline: p.headline,
    archetype: p.archetype,
    domains: p.domains,
    fsrs: p.fsrs,
    proofs: p.proofs,
    competitive: p.competitive.hidden_by_privacy ? undefined : p.competitive,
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
    fsrs: pub.fsrs,
    proofs: pub.proofs,
    competitive: pub.competitive && !pub.competitive.hidden_by_privacy ? pub.competitive : undefined,
  }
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

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
      if (lines.length >= maxLines - 1) break
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current)
  }
  return lines
}

function drawGrid(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, step: number) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  for (let x = step; x < w; x += step) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, h)
    ctx.stroke()
  }
  for (let y = step; y < h; y += step) {
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(w, y + 0.5)
    ctx.stroke()
  }
  ctx.restore()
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

  ctx.fillStyle = pal.textMuted
  ctx.font = `500 18px ${mono}`
  ctx.fillText(label.toUpperCase(), x + 24, y + 40)

  ctx.fillStyle = pal.textPrimary
  ctx.font = `700 46px ${sans}`
  ctx.fillText(value, x + 24, y + 96)

  if (sub) {
    ctx.fillStyle = pal.textSecondary
    ctx.font = `400 16px ${mono}`
    ctx.fillText(sub, x + 24, y + h - 22)
  }
}

export async function renderWrappedCardCanvas(
  input: CardRenderInput,
  options: { format: CardFormat; theme: CardTheme },
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready
    } catch {
      /* continue with fallback fonts */
    }
  }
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

  // Base background & architectural grid.
  ctx.fillStyle = pal.bg
  ctx.fillRect(0, 0, width, height)
  drawGrid(ctx, width, height, pal.grid, 48)

  // Outer frame.
  const inset = 24
  ctx.strokeStyle = pal.border
  ctx.lineWidth = 2
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2)

  const padX = options.format === 'story' ? 72 : 64
  const contentW = width - padX * 2
  const dateCutoff = input.isPartialYear && input.windowEnd
    ? `THROUGH ${input.windowEnd.slice(0, 10)} UTC`
    : `${input.year} UTC FULL YEAR`

  // Brand top bar.
  ctx.fillStyle = pal.accentBlue
  ctx.font = `500 ${options.format === 'story' ? 26 : 20}px ${mono}`
  ctx.fillText(`λ MATHUA WRAPPED · ${input.year}`, padX, options.format === 'story' ? 112 : 84)

  ctx.fillStyle = pal.textMuted
  ctx.font = `400 ${options.format === 'story' ? 18 : 14}px ${mono}`
  ctx.fillText(dateCutoff, padX, options.format === 'story' ? 148 : 108)

  if (options.format === 'story') {
    // Learner heading.
    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 68px ${sans}`
    const nameLines = wrapText(ctx, input.displayName, contentW, 2)
    let y = 244
    for (const line of nameLines) {
      ctx.fillText(line, padX, y)
      y += 78
    }

    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 24px ${mono}`
    ctx.fillText(input.level.toUpperCase(), padX, y + 6)
    y += 54

    // Archetype callout (Full tier only).
    if (input.archetype) {
      ctx.fillStyle = pal.surface
      ctx.fillRect(padX, y, contentW, 196)
      ctx.strokeStyle = pal.accentBlue
      ctx.lineWidth = 2
      ctx.strokeRect(padX + 1, y + 1, contentW - 2, 194)

      ctx.fillStyle = pal.accentBlue
      ctx.font = `500 18px ${mono}`
      ctx.fillText('2026 LEARNING IDENTITY', padX + 28, y + 42)

      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 44px ${sans}`
      ctx.fillText(input.archetype.title, padX + 28, y + 98)

      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 22px ${sans}`
      const tagLines = wrapText(ctx, input.archetype.tagline, contentW - 56, 2)
      tagLines.forEach((tl, idx) => {
        ctx.fillText(tl, padX + 28, y + 138 + idx * 30)
      })
      y += 232
    }

    // 2x2 headline stat grid.
    if (input.headline) {
      const gap = 24
      const tileW = Math.floor((contentW - gap) / 2)
      const tileH = 160
      drawStatTile(
        ctx, padX, y, tileW, tileH,
        'Net XP Earned', input.headline.net_xp.toLocaleString(),
        `${input.headline.days_met_daily_goal} goal days met`,
        pal.accentBlue, pal, mono, sans,
      )
      drawStatTile(
        ctx, padX + tileW + gap, y, tileW, tileH,
        'Concepts Mastered', input.headline.concepts_mastered.toLocaleString(),
        `${input.headline.total_attempts.toLocaleString()} attempts · ${input.headline.accuracy_pct}% acc`,
        pal.accentGreen, pal, mono, sans,
      )
      y += tileH + gap
      drawStatTile(
        ctx, padX, y, tileW, tileH,
        'Longest UTC Streak', `${input.headline.longest_streak_days}d`,
        `${input.headline.active_days} active days in ${input.year}`,
        pal.accentAmber, pal, mono, sans,
      )
      const fourthLabel = input.fsrs && input.fsrs.reviews_completed > 0
        ? 'FSRS Retention'
        : 'Active Solving'
      const fourthVal = input.fsrs && input.fsrs.reviews_completed > 0
        ? `${input.fsrs.retention_pct}%`
        : `${input.headline.active_answer_minutes}m`
      const fourthSub = input.fsrs && input.fsrs.reviews_completed > 0
        ? `${input.fsrs.reviews_completed} reviews · ${input.fsrs.lapses_recovered} recovered`
        : 'active question time'
      drawStatTile(
        ctx, padX + tileW + gap, y, tileW, tileH,
        fourthLabel, fourthVal, fourthSub,
        pal.accentBlue, pal, mono, sans,
      )
      y += tileH + 44
    }

    // Top domains bar chart.
    if (input.domains && input.domains.breakdown.length > 0) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 20px ${mono}`
      ctx.fillText('TOP DOMAINS', padX, y)
      y += 28
      const top = input.domains.breakdown.slice(0, 4)
      const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
      for (const dom of top) {
        const label = domainLabel(dom.domain)
        const fill = domainColor(dom.domain, options.theme)
        const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)

        ctx.fillStyle = pal.textPrimary
        ctx.font = `500 24px ${sans}`
        ctx.fillText(label, padX, y + 26)

        ctx.fillStyle = pal.textMuted
        ctx.font = `400 18px ${mono}`
        const rightMeta = `${dom.mastered_in_year} mastered · ${dom.attempts} att`
        const metaW = ctx.measureText(rightMeta).width
        ctx.fillText(rightMeta, padX + contentW - metaW, y + 26)

        ctx.fillStyle = pal.surfaceElevated
        ctx.fillRect(padX, y + 40, contentW, 14)
        ctx.fillStyle = fill
        ctx.fillRect(padX, y + 40, Math.round(contentW * ratio), 14)
        y += 80
      }
      y += 20
    }

    // Competitive highlight (strictly omitted when hidden_by_privacy).
    if (input.competitive && !input.competitive.hidden_by_privacy && (input.competitive.annual_rank > 0 || input.competitive.peak_league_tier)) {
      ctx.fillStyle = pal.surface
      ctx.fillRect(padX, y, contentW, 132)
      ctx.strokeStyle = pal.border
      ctx.lineWidth = 2
      ctx.strokeRect(padX + 1, y + 1, contentW - 2, 130)

      ctx.fillStyle = pal.textMuted
      ctx.font = `500 18px ${mono}`
      ctx.fillText('COMPETITIVE STANDING', padX + 24, y + 38)

      const parts: string[] = []
      if (input.competitive.annual_rank > 0) {
        parts.push(`#${input.competitive.annual_rank} of ${input.competitive.cohort_size} (Top ${input.competitive.top_percentile}%)`)
      }
      if (input.competitive.peak_league_tier) {
        parts.push(`Peak ${input.competitive.peak_league_tier.toUpperCase()} League`)
      }
      if (input.competitive.titles.length > 0) {
        parts.push(`${input.competitive.titles.length} permanent title${input.competitive.titles.length === 1 ? '' : 's'}`)
      }
      ctx.fillStyle = pal.textPrimary
      ctx.font = `600 28px ${sans}`
      ctx.fillText(parts.join(' · '), padX + 24, y + 92)
    }

    // Footer watermark.
    ctx.fillStyle = pal.textMuted
    ctx.font = `400 20px ${mono}`
    ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive mathematics', padX, height - 64)
  } else {
    // 1200x630 landscape layout: left identity + archetype, right stat grid + top domains.
    const leftW = 500
    const rightX = padX + leftW + 40
    const rightW = width - rightX - padX

    ctx.fillStyle = pal.textPrimary
    ctx.font = `700 48px ${sans}`
    const nameLines = wrapText(ctx, input.displayName, leftW, 2)
    let ly = 186
    for (const line of nameLines) {
      ctx.fillText(line, padX, ly)
      ly += 56
    }

    ctx.fillStyle = pal.textSecondary
    ctx.font = `500 18px ${mono}`
    ctx.fillText(input.level.toUpperCase(), padX, ly + 8)
    ly += 42

    if (input.archetype) {
      ctx.fillStyle = pal.surface
      ctx.fillRect(padX, ly, leftW, 148)
      ctx.strokeStyle = pal.accentBlue
      ctx.lineWidth = 2
      ctx.strokeRect(padX + 1, ly + 1, leftW - 2, 146)

      ctx.fillStyle = pal.accentBlue
      ctx.font = `500 14px ${mono}`
      ctx.fillText('LEARNING IDENTITY', padX + 20, ly + 32)

      ctx.fillStyle = pal.textPrimary
      ctx.font = `700 30px ${sans}`
      ctx.fillText(input.archetype.title, padX + 20, ly + 72)

      ctx.fillStyle = pal.textSecondary
      ctx.font = `400 16px ${sans}`
      const tagLines = wrapText(ctx, input.archetype.tagline, leftW - 40, 2)
      tagLines.forEach((tl, idx) => {
        ctx.fillText(tl, padX + 20, ly + 104 + idx * 22)
      })
    }

    let ry = 80
    if (input.headline) {
      const gap = 16
      const tileW = Math.floor((rightW - gap) / 2)
      const tileH = 128
      drawStatTile(
        ctx, rightX, ry, tileW, tileH,
        'Net XP', input.headline.net_xp.toLocaleString(),
        `${input.headline.active_days} active days`,
        pal.accentBlue, pal, mono, sans,
      )
      drawStatTile(
        ctx, rightX + tileW + gap, ry, tileW, tileH,
        'Mastered', input.headline.concepts_mastered.toLocaleString(),
        `${input.headline.accuracy_pct}% accuracy`,
        pal.accentGreen, pal, mono, sans,
      )
      ry += tileH + gap
      drawStatTile(
        ctx, rightX, ry, tileW, tileH,
        'Best Streak', `${input.headline.longest_streak_days}d`,
        `${input.headline.total_attempts.toLocaleString()} attempts`,
        pal.accentAmber, pal, mono, sans,
      )
      const compTileVal = input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0
        ? `Top ${input.competitive.top_percentile}%`
        : `${input.headline.active_answer_minutes}m`
      const compTileLabel = input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0
        ? '2026 Standing'
        : 'Active Time'
      const compTileSub = input.competitive && !input.competitive.hidden_by_privacy && input.competitive.annual_rank > 0
        ? `#${input.competitive.annual_rank} of ${input.competitive.cohort_size}`
        : 'verified solving time'
      drawStatTile(
        ctx, rightX + tileW + gap, ry, tileW, tileH,
        compTileLabel, compTileVal, compTileSub,
        pal.accentBlue, pal, mono, sans,
      )
      ry += tileH + 28
    }

    if (input.domains && input.domains.breakdown.length > 0) {
      ctx.fillStyle = pal.textMuted
      ctx.font = `500 14px ${mono}`
      ctx.fillText('TOP DOMAINS', rightX, ry)
      ry += 20
      const top = input.domains.breakdown.slice(0, 3)
      const maxVal = Math.max(1, ...top.map((d) => d.attempts + d.mastered_in_year * 5))
      for (const dom of top) {
        const ratio = Math.max(0.08, (dom.attempts + dom.mastered_in_year * 5) / maxVal)
        ctx.fillStyle = pal.textPrimary
        ctx.font = `500 17px ${sans}`
        ctx.fillText(domainLabel(dom.domain), rightX, ry + 18)

        ctx.fillStyle = pal.surfaceElevated
        ctx.fillRect(rightX, ry + 28, rightW, 10)
        ctx.fillStyle = domainColor(dom.domain, options.theme)
        ctx.fillRect(rightX, ry + 28, Math.round(rightW * ratio), 10)
        ry += 50
      }
    }

    ctx.fillStyle = pal.textMuted
    ctx.font = `400 15px ${mono}`
    ctx.fillText('mathua.com/wrapped · Mastery-gated adaptive mathematics', padX, height - 48)
  }

  return canvas
}

export async function exportWrappedCardBlob(
  input: CardRenderInput,
  options: { format: CardFormat; theme: CardTheme },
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
  options: { format: CardFormat; theme: CardTheme },
): Promise<void> {
  const blob = await exportWrappedCardBlob(input, options)
  const url = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = `mathua-wrapped-${input.year}-${options.format}-${options.theme}.png`
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
