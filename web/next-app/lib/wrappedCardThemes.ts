import { domainColor } from './graphDomains'

export type CardArtTheme = 'chalk' | 'carbon' | 'blueprint' | 'cobalt' | 'swiss' | 'personal'
export type LegacyCardTheme =
  | 'dark'
  | 'light'
  | 'obsidian'
  | 'holographic'
  | 'risograph'
  | 'solar'
  | 'gallery'
  | 'ink'
  | 'paper'
  | 'terracotta'
  | 'monochrome'
export type CardTheme = CardArtTheme | LegacyCardTheme

export interface ThemeOption {
  id: CardArtTheme
  label: string
  swatch: [string, string, string]
}

export const CARD_THEME_OPTIONS: ThemeOption[] = [
  { id: 'chalk', label: 'Studio Chalk', swatch: ['#f7f8fa', '#0d1117', '#1448c8'] },
  { id: 'carbon', label: 'Matte Carbon', swatch: ['#0f1216', '#f5f7fa', '#5aa9ff'] },
  { id: 'blueprint', label: 'Prussian Blueprint', swatch: ['#0b2444', '#f4f8fc', '#f2c138'] },
  { id: 'cobalt', label: 'Poster Cobalt', swatch: ['#1239a8', '#ffffff', '#ffd447'] },
  { id: 'swiss', label: 'Swiss Signal', swatch: ['#ffffff', '#0a0a0c', '#d41919'] },
  { id: 'personal', label: 'Personal Ink', swatch: ['#f7f8fa', '#0d1117', '#0d6e4f'] },
]

export function resolveArtTheme(theme: CardTheme): CardArtTheme {
  switch (theme) {
    case 'chalk':
    case 'carbon':
    case 'blueprint':
    case 'cobalt':
    case 'swiss':
    case 'personal':
      return theme
    case 'paper':
    case 'risograph':
    case 'light':
    case 'gallery':
      return 'chalk'
    case 'ink':
    case 'dark':
    case 'obsidian':
      return 'carbon'
    case 'holographic':
      return 'blueprint'
    case 'terracotta':
    case 'solar':
      return 'cobalt'
    case 'monochrome':
      return 'swiss'
  }
}

export interface StudioPalette {
  id: CardArtTheme
  isLight: boolean
  bg: string
  surface: string
  surfaceAlt: string
  rule: string
  ruleStrong: string
  grid: string
  textPrimary: string
  textSecondary: string
  textMuted: string
  accentPrimary: string
  accentOnPrimary: string
  accentSecondary: string
  accentTertiary: string
  heatStops: [string, string, string, string, string]
  plinthTop: string
  plinthLeft: string
  plinthRight: string
  plinthEdge: string
  watermark: string
  grainAlpha: number
  portraitBg: string
}

// ============================================================================
// WCAG 2.2 CONTRAST MATH — CALCULATED, NEVER EYEBALLED
// ============================================================================

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim()
  if (clean.length !== 6) return [0, 0, 0]
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHexRgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function wcagContrastRatio(hexA: string, hexB: string): number {
  const la = relativeLuminance(hexA)
  const lb = relativeLuminance(hexB)
  const lighter = Math.max(la, lb)
  const darker = Math.min(la, lb)
  return (lighter + 0.05) / (darker + 0.05)
}

function darkenHexUntilContrast(hex: string, bgHex: string, minRatio: number): string {
  if (!hex.startsWith('#') || hex.replace('#', '').length !== 6) return '#1448c8'
  let [r, g, b] = parseHexRgb(hex)
  const toHex = (cr: number, cg: number, cb: number) =>
    `#${[cr, cg, cb].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`
  for (let step = 0; step < 18; step++) {
    const candidate = toHex(r, g, b)
    if (wcagContrastRatio(candidate, bgHex) >= minRatio) return candidate
    r *= 0.86
    g *= 0.86
    b *= 0.86
  }
  return '#1448c8'
}

export const STUDIO_PALETTES: Record<Exclude<CardArtTheme, 'personal'>, StudioPalette> = {
  chalk: {
    id: 'chalk',
    isLight: true,
    bg: '#f7f8fa',
    surface: '#ffffff',
    surfaceAlt: '#e4e8ef',
    rule: 'rgba(13, 17, 23, 0.16)',
    ruleStrong: '#0d1117',
    grid: 'rgba(20, 72, 200, 0.055)',
    textPrimary: '#0d1117',
    textSecondary: '#2d3542',
    textMuted: '#4c5564',
    accentPrimary: '#1448c8',
    accentOnPrimary: '#ffffff',
    accentSecondary: '#c81e3a',
    accentTertiary: '#0c6b4d',
    heatStops: ['#e4e8ef', '#adc3f5', '#5b86e5', '#1448c8', '#c81e3a'],
    plinthTop: '#e3e8f0',
    plinthLeft: '#cfd6e2',
    plinthRight: '#bac3d4',
    plinthEdge: '#0d1117',
    watermark: 'rgba(13, 17, 23, 0.055)',
    grainAlpha: 0.035,
    portraitBg: '#161b22',
  },
  carbon: {
    id: 'carbon',
    isLight: false,
    bg: '#0f1216',
    surface: '#161b22',
    surfaceAlt: '#242c37',
    rule: 'rgba(245, 247, 250, 0.16)',
    ruleStrong: '#e6ecf5',
    grid: 'rgba(245, 247, 250, 0.045)',
    textPrimary: '#f5f7fa',
    textSecondary: '#c9d3e0',
    textMuted: '#9aa8bc',
    accentPrimary: '#5aa9ff',
    accentOnPrimary: '#0b121c',
    accentSecondary: '#ff6b57',
    accentTertiary: '#46c790',
    heatStops: ['#1c222b', '#1b477a', '#2b70bd', '#5aa9ff', '#ff6b57'],
    plinthTop: '#1d242e',
    plinthLeft: '#141920',
    plinthRight: '#0b0e13',
    plinthEdge: 'rgba(245, 247, 250, 0.30)',
    watermark: 'rgba(245, 247, 250, 0.048)',
    grainAlpha: 0.045,
    portraitBg: '#161b22',
  },
  blueprint: {
    id: 'blueprint',
    isLight: false,
    bg: '#0b2444',
    surface: '#10305a',
    surfaceAlt: '#194378',
    rule: 'rgba(244, 248, 252, 0.22)',
    ruleStrong: '#e9f2fc',
    grid: 'rgba(244, 248, 252, 0.085)',
    textPrimary: '#f4f8fc',
    textSecondary: '#cfe2f7',
    textMuted: '#a2c6ea',
    accentPrimary: '#f2c138',
    accentOnPrimary: '#0b2444',
    accentSecondary: '#75ccff',
    accentTertiary: '#5ce0a8',
    heatStops: ['#133561', '#1d5291', '#2c78c9', '#75ccff', '#f2c138'],
    plinthTop: '#143866',
    plinthLeft: '#0c2545',
    plinthRight: '#071a33',
    plinthEdge: 'rgba(244, 248, 252, 0.55)',
    watermark: 'rgba(244, 248, 252, 0.065)',
    grainAlpha: 0.045,
    portraitBg: '#091d38',
  },
  cobalt: {
    id: 'cobalt',
    isLight: false,
    bg: '#1239a8',
    surface: '#0d2c87',
    surfaceAlt: '#1e4cc9',
    rule: 'rgba(255, 255, 255, 0.22)',
    ruleStrong: '#ffffff',
    grid: 'rgba(255, 255, 255, 0.07)',
    textPrimary: '#ffffff',
    textSecondary: '#e2ebff',
    textMuted: '#bdd2ff',
    accentPrimary: '#ffd447',
    accentOnPrimary: '#0d1a40',
    accentSecondary: '#ff7059',
    accentTertiary: '#63f0b5',
    heatStops: ['#1744bf', '#2c62e0', '#6397ff', '#c9dcff', '#ffd447'],
    plinthTop: '#1947c7',
    plinthLeft: '#0f2f8c',
    plinthRight: '#092066',
    plinthEdge: 'rgba(255, 255, 255, 0.55)',
    watermark: 'rgba(255, 255, 255, 0.08)',
    grainAlpha: 0.04,
    portraitBg: '#0c1f5e',
  },
  swiss: {
    id: 'swiss',
    isLight: true,
    bg: '#ffffff',
    surface: '#f4f5f7',
    surfaceAlt: '#e1e4e8',
    rule: 'rgba(10, 10, 12, 0.16)',
    ruleStrong: '#0a0a0c',
    grid: 'rgba(10, 10, 12, 0.045)',
    textPrimary: '#0a0a0c',
    textSecondary: '#2d3138',
    textMuted: '#505662',
    accentPrimary: '#d41919',
    accentOnPrimary: '#ffffff',
    accentSecondary: '#0a0a0c',
    accentTertiary: '#0d6b4b',
    heatStops: ['#e8eaee', '#bcc2cc', '#77808f', '#262a33', '#d41919'],
    plinthTop: '#eceef1',
    plinthLeft: '#d5d9e0',
    plinthRight: '#bec4ce',
    plinthEdge: '#0a0a0c',
    watermark: 'rgba(10, 10, 12, 0.055)',
    grainAlpha: 0.03,
    portraitBg: '#121418',
  },
}

// Resolves the active palette, dynamically tinting 'personal' from the learner's #1 subject
// while guaranteeing >= 4.5:1 WCAG AA contrast on crisp cool chalk.
export function resolveStudioPalette(theme: CardTheme, topDomainSlug?: string): StudioPalette {
  const art = resolveArtTheme(theme)
  if (art !== 'personal') {
    return STUDIO_PALETTES[art]
  }
  const base = STUDIO_PALETTES.chalk
  const rawDom = topDomainSlug ? domainColor(topDomainSlug.toLowerCase(), 'light') : '#0c6b4d'
  const safeAccent = darkenHexUntilContrast(rawDom, base.bg, 4.8)
  const accentOnPrimary = wcagContrastRatio('#ffffff', safeAccent) >= 4.5 ? '#ffffff' : '#0d1117'
  return {
    ...base,
    id: 'personal',
    accentPrimary: safeAccent,
    accentOnPrimary,
    grid: hexToRgba(safeAccent, 0.055),
    heatStops: [
      '#e4e8ef',
      mixHex(safeAccent, '#f7f8fa', 0.32),
      mixHex(safeAccent, '#f7f8fa', 0.62),
      safeAccent,
      '#0d1117',
    ],
  }
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const [ra, ga, ba] = parseHexRgb(hexA)
  const [rb, gb, bb] = parseHexRgb(hexB)
  const w = Math.max(0, Math.min(1, weightA))
  const r = Math.round(ra * w + rb * (1 - w))
  const g = Math.round(ga * w + gb * (1 - w))
  const b = Math.round(ba * w + bb * (1 - w))
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
}

export const LEAGUE_METALS: Record<string, { hi: string; mid: string; low: string }> = {
  bronze: { hi: '#e3a87b', mid: '#a8612f', low: '#5c2e10' },
  silver: { hi: '#eef2f6', mid: '#8e9bab', low: '#465261' },
  gold: { hi: '#f6d46b', mid: '#c48a14', low: '#664004' },
  platinum: { hi: '#d6eaf7', mid: '#5f8fb3', low: '#24455e' },
  diamond: { hi: '#b8ecf5', mid: '#219ab0', low: '#0d4e61' },
}

export function seededRand(seed: number): () => number {
  let s = (seed >>> 0) || 1337
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

export function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)))
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)))
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)))
  return `rgb(${r}, ${g}, ${b})`
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// Fast deterministic tiled film/paper grain (safe in JSDOM).
let cachedGrainTile: HTMLCanvasElement | null = null
export function drawFilmGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  alpha: number,
  seed = 2026,
) {
  if (alpha <= 0 || typeof document === 'undefined' || typeof ctx.createPattern !== 'function') return
  try {
    if (!cachedGrainTile) {
      const tile = document.createElement('canvas')
      tile.width = 128
      tile.height = 128
      const tctx = tile.getContext('2d')
      if (!tctx || typeof tctx.createImageData !== 'function') return
      const img = tctx.createImageData(128, 128)
      const rand = seededRand(seed)
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(rand() * 255)
        img.data[i] = v
        img.data[i + 1] = v
        img.data[i + 2] = v
        img.data[i + 3] = Math.floor(rand() * 130)
      }
      tctx.putImageData(img, 0, 0)
      cachedGrainTile = tile
    }
    const pat = ctx.createPattern(cachedGrainTile, 'repeat')
    if (!pat) return
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = pat
    ctx.fillRect(0, 0, w, h)
    ctx.restore()
  } catch {
    /* skip safely in minimal Canvas mocks */
  }
}

// Signature Mathua highlight (Unvibe Rule 3): one crisp slab of solid ink swiped
// behind the single key phrase or number on a card, used sparingly.
export function drawInkSlabHighlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  baselineY: number,
  text: string,
  font: string,
  slabBg: string,
  textFg: string,
  padX = 14,
  padY = 8,
): number {
  ctx.save()
  ctx.font = font
  const tw = ctx.measureText(text).width
  const pxMatch = font.match(/(\d+(?:\.\d+)?)px/)
  const fontPx = pxMatch ? parseFloat(pxMatch[1]) : 36
  const boxH = Math.round(fontPx * 1.12 + padY * 2)
  const boxTop = Math.round(baselineY - fontPx * 0.88 - padY)
  const boxW = Math.round(tw + padX * 2)
  ctx.fillStyle = slabBg
  ctx.fillRect(Math.round(x), boxTop, boxW, boxH)
  ctx.fillStyle = textFg
  ctx.fillText(text, Math.round(x + padX), baselineY)
  ctx.restore()
  return boxW
}

// Print-craft corner crop marks (+).
export function drawRegistrationMarks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  arm = 11,
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1.25
  const corners: [number, number][] = [
    [x, y],
    [x + w, y],
    [x, y + h],
    [x + w, y + h],
  ]
  for (const [cx, cy] of corners) {
    ctx.beginPath()
    ctx.moveTo(cx - arm, cy)
    ctx.lineTo(cx + arm, cy)
    ctx.moveTo(cx, cy - arm)
    ctx.lineTo(cx, cy + arm)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawHairlineBox(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: StudioPalette,
  opts?: { fill?: string; border?: string; lineWidth?: number },
) {
  ctx.save()
  ctx.fillStyle = opts?.fill ?? pal.surface
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = opts?.border ?? pal.rule
  ctx.lineWidth = opts?.lineWidth ?? 1.25
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
  ctx.restore()
}

export function drawSegmentedMeter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  activeColor: string,
  emptyColor: string,
  segments = 20,
) {
  const gap = 3
  const segW = (w - gap * (segments - 1)) / segments
  const filled = Math.max(1, Math.round(Math.max(0, Math.min(1, ratio)) * segments))
  ctx.save()
  for (let i = 0; i < segments; i++) {
    ctx.fillStyle = i < filled ? activeColor : emptyColor
    ctx.fillRect(x + i * (segW + gap), y, Math.max(2, segW), h)
  }
  ctx.restore()
}

export function drawHalftoneCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  dotStep = 10,
) {
  ctx.save()
  ctx.fillStyle = color
  for (let dy = -radius; dy <= radius; dy += dotStep) {
    for (let dx = -radius; dx <= radius; dx += dotStep) {
      const dist = Math.hypot(dx, dy)
      if (dist <= radius) {
        const dotR = Math.max(1.1, (1 - (dist / radius) * 0.55) * (dotStep * 0.34))
        ctx.beginPath()
        ctx.arc(cx + dx, cy + dy, dotR, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.restore()
}

export function drawIsoMaquetteTower(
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

  ctx.beginPath()
  ctx.moveTo(cx - rx, topY)
  ctx.lineTo(cx, topY + ry)
  ctx.lineTo(cx, baseY + ry)
  ctx.lineTo(cx - rx, baseY)
  ctx.closePath()
  ctx.fillStyle = leftCol
  ctx.fill()

  ctx.beginPath()
  ctx.moveTo(cx + rx, topY)
  ctx.lineTo(cx, topY + ry)
  ctx.lineTo(cx, baseY + ry)
  ctx.lineTo(cx + rx, baseY)
  ctx.closePath()
  ctx.fillStyle = rightCol
  ctx.fill()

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
    ctx.lineWidth = 0.7
    ctx.stroke()
  }
}

export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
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

export function plural(n: number, singular: string, pluralWord = `${singular}s`): string {
  return `${n.toLocaleString()} ${n === 1 ? singular : pluralWord}`
}

// ============================================================================
// SCULPTED 3D LEAGUE / LEVEL AVATAR FRAME (Canvas 2D port of LeagueAvatar.tsx)
// ============================================================================

export type AvatarFrameTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond'

interface FrameMetalPalette {
  hi: string
  lit: string
  mid: string
  deep: string
  rim: string
  violet?: string
  violetHi?: string
}

const FRAME_METALS: Record<AvatarFrameTier, FrameMetalPalette> = {
  bronze: { hi: '#FFE6CC', lit: '#EC9F65', mid: '#B7622C', deep: '#5A2A0D', rim: '#2B1103' },
  silver: { hi: '#FFFFFF', lit: '#E6EFFA', mid: '#9BA9BE', deep: '#485568', rim: '#1F2630' },
  gold: { hi: '#FFFBE2', lit: '#FCD562', mid: '#D49312', deep: '#6F4300', rim: '#361F00' },
  platinum: { hi: '#FFFFFF', lit: '#DFF3FF', mid: '#85BBE4', deep: '#2E5272', rim: '#15283B' },
  diamond: {
    hi: '#FFFFFF',
    lit: '#B5FAFF',
    mid: '#32D0E8',
    deep: '#0D5674',
    rim: '#072638',
    violet: '#6C4CB8',
    violetHi: '#D8CCFF',
  },
}

const AVATAR_FALLBACK_PALETTES: { bg: string; fg: string }[] = [
  { bg: '#1448c8', fg: '#ffffff' },
  { bg: '#0c6b4d', fg: '#ffffff' },
  { bg: '#b45309', fg: '#ffffff' },
  { bg: '#be185d', fg: '#ffffff' },
  { bg: '#c81e3a', fg: '#ffffff' },
  { bg: '#0f766e', fg: '#ffffff' },
  { bg: '#374151', fg: '#ffffff' },
]

export function resolveAvatarFrameTier(leagueTier?: string | null, level?: string | null): AvatarFrameTier {
  const lt = (leagueTier ?? '').trim().toLowerCase()
  if (lt === 'bronze' || lt === 'silver' || lt === 'gold' || lt === 'platinum' || lt === 'diamond') {
    return lt
  }
  const lv = (level ?? '').trim().toLowerCase()
  if (lv.includes('grandmaster') || lv.includes('master')) return 'diamond'
  if (lv.includes('adept') || lv.includes('scholar')) return 'platinum'
  if (lv.includes('journeyman') || lv.includes('practitioner')) return 'gold'
  if (lv.includes('apprentice') || lv.includes('explorer')) return 'silver'
  return 'bronze'
}

const avatarImgCache = new Map<string, HTMLImageElement | null>()

function loadImgFromSrc(src: string, useCrossOrigin: boolean): Promise<HTMLImageElement | null> {
  return new Promise<HTMLImageElement | null>((resolve) => {
    let settled = false
    const done = (img: HTMLImageElement | null) => {
      if (settled) return
      settled = true
      resolve(img)
    }
    const timer = setTimeout(() => done(null), 2200)
    try {
      const img = new Image()
      if (useCrossOrigin) img.crossOrigin = 'anonymous'
      img.onload = () => {
        clearTimeout(timer)
        done(img.naturalWidth > 0 || img.width > 0 ? img : null)
      }
      img.onerror = () => {
        clearTimeout(timer)
        done(null)
      }
      img.src = src
    } catch {
      clearTimeout(timer)
      done(null)
    }
  })
}

function ensureSvgPixelDimensions(svgText: string): string {
  return svgText.replace(/<svg\b([^>]*)>/i, (_full, attrs: string) => {
    const cleaned = attrs
      .replace(/\swidth\s*=\s*["'][^"']*["']/gi, '')
      .replace(/\sheight\s*=\s*["'][^"']*["']/gi, '')
    return `<svg${cleaned} width="512" height="512">`
  })
}

export async function loadAvatarImage(url?: string): Promise<HTMLImageElement | null> {
  if (!url || typeof window === 'undefined' || typeof Image === 'undefined') return null
  if (avatarImgCache.has(url)) return avatarImgCache.get(url) ?? null

  let result: HTMLImageElement | null = null
  if (typeof fetch === 'function' && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    try {
      const resp = await fetch(url, { mode: url.startsWith('http') ? 'cors' : 'same-origin' })
      if (resp.ok) {
        const ct = (resp.headers.get('content-type') ?? '').toLowerCase()
        const isSvg = ct.includes('svg') || url.includes('/svg') || url.toLowerCase().endsWith('.svg')
        let blob: Blob
        if (isSvg) {
          const sized = ensureSvgPixelDimensions(await resp.text())
          blob = new Blob([sized], { type: 'image/svg+xml;charset=utf-8' })
        } else {
          blob = await resp.blob()
        }
        const objUrl = URL.createObjectURL(blob)
        try {
          result = await loadImgFromSrc(objUrl, false)
        } finally {
          setTimeout(() => URL.revokeObjectURL(objUrl), 5000)
        }
      }
    } catch {
      /* fall through to direct Image load */
    }
  }
  if (!result) {
    result = await loadImgFromSrc(url, true)
  }
  avatarImgCache.set(url, result)
  return result
}

export interface Draw3DAvatarOptions {
  displayName: string
  tier: AvatarFrameTier
  image?: HTMLImageElement | null
  preset?: number | null
  monoFont: string
  portraitBg?: string
  badgeText?: string
}

function drawPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sides: number,
  radius: number,
  rotDeg: number,
) {
  ctx.beginPath()
  for (let i = 0; i < sides; i++) {
    const a = ((rotDeg + (i * 360) / sides - 90) * Math.PI) / 180
    const px = cx + radius * Math.cos(a)
    const py = cy + radius * Math.sin(a)
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawMetallicOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  m: FrameMetalPalette,
) {
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  if (typeof ctx.createRadialGradient === 'function') {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.08, x, y, r)
    g.addColorStop(0, '#ffffff')
    g.addColorStop(0.45, m.lit)
    g.addColorStop(1, m.deep)
    ctx.fillStyle = g
  } else {
    ctx.fillStyle = m.lit
  }
  ctx.fill()
  ctx.strokeStyle = m.rim
  ctx.lineWidth = Math.max(0.8, r * 0.22)
  ctx.stroke()
  ctx.restore()
}

function drawRotatedEllipseArc(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rotDeg: number,
  startAng: number,
  endAng: number,
  stroke: string | CanvasGradient,
  lineWidth: number,
  alpha = 1,
) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(cx, cy)
  ctx.rotate((rotDeg * Math.PI) / 180)
  ctx.scale(1, ry / Math.max(1, rx))
  ctx.beginPath()
  ctx.arc(0, 0, rx, startAng, endAng)
  ctx.strokeStyle = stroke
  ctx.lineWidth = lineWidth
  ctx.stroke()
  ctx.restore()
}

export function draw3DLeagueAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  imgR: number,
  opts: Draw3DAvatarOptions,
) {
  const m = FRAME_METALS[opts.tier]
  const gutter = Math.max(8, imgR * 0.44)
  const outerR = imgR + gutter

  const ringGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR)
  if (opts.tier === 'diamond' && m.violet) {
    ringGrad.addColorStop(0, m.hi)
    ringGrad.addColorStop(0.35, m.lit)
    ringGrad.addColorStop(0.7, m.violet)
    ringGrad.addColorStop(1, m.mid)
  } else {
    ringGrad.addColorStop(0, m.hi)
    ringGrad.addColorStop(0.3, m.lit)
    ringGrad.addColorStop(0.65, m.deep)
    ringGrad.addColorStop(1, m.lit)
  }
  const revGrad = ctx.createLinearGradient(cx + outerR, cy + outerR, cx - outerR, cy - outerR)
  if (opts.tier === 'diamond' && m.violetHi) {
    revGrad.addColorStop(0, m.violetHi)
    revGrad.addColorStop(0.5, m.mid)
    revGrad.addColorStop(1, m.hi)
  } else {
    revGrad.addColorStop(0, m.hi)
    revGrad.addColorStop(0.45, m.mid)
    revGrad.addColorStop(1, m.deep)
  }

  const armRx = imgR + gutter * 0.88
  const armRy = imgR + gutter * 0.16
  if (opts.tier === 'silver') {
    drawRotatedEllipseArc(ctx, cx, cy, armRx, armRy, -28, Math.PI, Math.PI * 2, m.deep, gutter * 0.16, 0.8)
  } else if (opts.tier === 'gold') {
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, 26, Math.PI, Math.PI * 2, m.deep, gutter * 0.17, 0.8)
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, -26, Math.PI, Math.PI * 2, m.deep, gutter * 0.17, 0.8)
  }

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, imgR, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  if (opts.image && (opts.image.naturalWidth > 0 || opts.image.width > 0)) {
    ctx.fillStyle = opts.portraitBg ?? '#161b22'
    ctx.fillRect(cx - imgR, cy - imgR, imgR * 2, imgR * 2)
    const iw = opts.image.naturalWidth || opts.image.width
    const ih = opts.image.naturalHeight || opts.image.height
    if (Math.abs(iw - ih) <= 2) {
      ctx.drawImage(opts.image, cx - imgR, cy - imgR, imgR * 2, imgR * 2)
    } else {
      const side = Math.min(iw, ih)
      const sx = (iw - side) / 2
      const sy = (ih - side) / 2
      ctx.drawImage(opts.image, sx, sy, side, side, cx - imgR, cy - imgR, imgR * 2, imgR * 2)
    }
  } else {
    let h = 0
    for (let i = 0; i < opts.displayName.length; i++) {
      h = (h * 31 + opts.displayName.charCodeAt(i)) >>> 0
    }
    const fallbackPal =
      typeof opts.preset === 'number'
        ? AVATAR_FALLBACK_PALETTES[Math.abs(opts.preset) % AVATAR_FALLBACK_PALETTES.length]
        : AVATAR_FALLBACK_PALETTES[h % AVATAR_FALLBACK_PALETTES.length]
    ctx.fillStyle = fallbackPal.bg
    ctx.fillRect(cx - imgR, cy - imgR, imgR * 2, imgR * 2)
    const initial = (Array.from(opts.displayName.trim())[0] ?? '?').toUpperCase()
    ctx.fillStyle = fallbackPal.fg
    ctx.font = `700 ${Math.round(imgR * 0.92)}px ${opts.monoFont}`
    const tw = ctx.measureText(initial).width
    ctx.fillText(initial, cx - tw / 2, cy + Math.round(imgR * 0.32))
  }
  ctx.restore()

  const r1 = imgR + gutter * 0.22
  const r2 = imgR + gutter * 0.50

  ctx.save()
  if (opts.tier === 'bronze') {
    ctx.beginPath()
    ctx.arc(cx, cy, r2, 0, Math.PI * 2)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.36
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.26
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, r1, 0, Math.PI * 2)
    ctx.strokeStyle = revGrad
    ctx.lineWidth = gutter * 0.11
    ctx.stroke()
    for (let i = 0; i < 36; i++) {
      const ang = (i * 10 - 90) * (Math.PI / 180)
      const major = i % 3 === 0
      const aR = r2 - gutter * (major ? 0.16 : 0.09)
      const bR = r2 + gutter * (major ? 0.14 : 0.08)
      ctx.beginPath()
      ctx.moveTo(cx + aR * Math.cos(ang), cy + aR * Math.sin(ang))
      ctx.lineTo(cx + bR * Math.cos(ang), cy + bR * Math.sin(ang))
      ctx.strokeStyle = major ? m.hi : m.lit
      ctx.lineWidth = major ? 1.5 : 0.85
      ctx.globalAlpha = major ? 0.92 : 0.52
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.beginPath()
    ctx.moveTo(cx, cy - r2 - gutter * 0.30)
    ctx.lineTo(cx - gutter * 0.17, cy - r2 - gutter * 0.03)
    ctx.lineTo(cx + gutter * 0.17, cy - r2 - gutter * 0.03)
    ctx.closePath()
    ctx.fillStyle = ringGrad
    ctx.fill()
    ctx.strokeStyle = m.rim
    ctx.lineWidth = 1
    ctx.stroke()
    drawMetallicOrb(ctx, cx, cy + r2 + gutter * 0.14, gutter * 0.14, m)
  } else if (opts.tier === 'silver') {
    ctx.beginPath()
    ctx.arc(cx, cy, r2, 0, Math.PI * 2)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.30
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.22
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, r1, 0, Math.PI * 2)
    ctx.strokeStyle = revGrad
    ctx.lineWidth = gutter * 0.10
    ctx.stroke()
    drawMetallicOrb(ctx, cx, cy - r2, gutter * 0.15, m)
    drawMetallicOrb(ctx, cx, cy + r2, gutter * 0.12, m)
    drawRotatedEllipseArc(ctx, cx, cy, armRx, armRy, -28, 0, Math.PI, m.rim, gutter * 0.22)
    drawRotatedEllipseArc(ctx, cx, cy, armRx, armRy, -28, 0, Math.PI, ringGrad, gutter * 0.14)
  } else if (opts.tier === 'gold') {
    const rOuter = r2 + gutter * 0.15
    const rCore = r2 - gutter * 0.07
    ctx.beginPath()
    ctx.arc(cx, cy, rOuter, 0, Math.PI * 2)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.15
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.09
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(cx, cy, rCore, 0, Math.PI * 2)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.28
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.21
    ctx.stroke()
    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 - 90) * (Math.PI / 180)
      drawMetallicOrb(ctx, cx + rCore * Math.cos(ang), cy + rCore * Math.sin(ang), gutter * 0.075, m)
    }
    drawMetallicOrb(ctx, cx + rOuter * Math.cos((-55 * Math.PI) / 180), cy + rOuter * Math.sin((-55 * Math.PI) / 180), gutter * 0.16, m)
    drawMetallicOrb(ctx, cx + rOuter * Math.cos((125 * Math.PI) / 180), cy + rOuter * Math.sin((125 * Math.PI) / 180), gutter * 0.13, m)
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, 26, 0, Math.PI, m.rim, gutter * 0.22)
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, 26, 0, Math.PI, ringGrad, gutter * 0.14)
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, -26, 0, Math.PI, m.rim, gutter * 0.22)
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, -26, 0, Math.PI, revGrad, gutter * 0.14)
  } else if (opts.tier === 'platinum') {
    const rCore = imgR + gutter * 0.28
    const rPoly = imgR + gutter * 0.74
    ctx.beginPath()
    ctx.arc(cx, cy, rCore, 0, Math.PI * 2)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.25
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.18
    ctx.stroke()
    drawPolygon(ctx, cx, cy, 6, rPoly, 0)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.23
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.15
    ctx.stroke()
    drawPolygon(ctx, cx, cy, 6, rPoly, 30)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.19
    ctx.stroke()
    ctx.strokeStyle = revGrad
    ctx.lineWidth = gutter * 0.12
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const ang = (i * 60 - 90) * (Math.PI / 180)
      drawMetallicOrb(ctx, cx + rPoly * Math.cos(ang), cy + rPoly * Math.sin(ang), gutter * 0.12, m)
    }
  } else {
    const rCore = imgR + gutter * 0.28
    const rPoly = imgR + gutter * 0.80
    ctx.beginPath()
    ctx.arc(cx, cy, rCore, 0, Math.PI * 2)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.27
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.20
    ctx.stroke()
    drawPolygon(ctx, cx, cy, 8, rPoly, 0)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.23
    ctx.stroke()
    ctx.strokeStyle = ringGrad
    ctx.lineWidth = gutter * 0.15
    ctx.stroke()
    drawPolygon(ctx, cx, cy, 8, rPoly, 22.5)
    ctx.strokeStyle = m.rim
    ctx.lineWidth = gutter * 0.19
    ctx.stroke()
    ctx.strokeStyle = revGrad
    ctx.lineWidth = gutter * 0.12
    ctx.stroke()
    const gemHalf = gutter * 0.16
    for (let i = 0; i < 8; i++) {
      const ang = (i * 45 - 90) * (Math.PI / 180)
      const gx = cx + rPoly * Math.cos(ang)
      const gy = cy + rPoly * Math.sin(ang)
      ctx.beginPath()
      ctx.moveTo(gx, gy - gemHalf * 1.18)
      ctx.lineTo(gx + gemHalf, gy)
      ctx.lineTo(gx, gy + gemHalf * 1.18)
      ctx.lineTo(gx - gemHalf, gy)
      ctx.closePath()
      ctx.fillStyle = i % 2 === 0 ? m.hi : (m.violetHi ?? m.lit)
      ctx.fill()
      ctx.strokeStyle = m.rim
      ctx.lineWidth = 1
      ctx.stroke()
    }
  }
  ctx.restore()

  if (opts.badgeText) {
    const label = opts.badgeText.toUpperCase()
    const fontSz = Math.max(11, Math.round(imgR * 0.20))
    ctx.save()
    ctx.font = `700 ${fontSz}px ${opts.monoFont}`
    const tw = ctx.measureText(label).width
    const pw = Math.round(tw + fontSz * 1.3)
    const ph = Math.round(fontSz * 1.75)
    const bx = Math.round(cx - pw / 2)
    const by = Math.round(cy + outerR - ph * 0.36)
    ctx.fillStyle = m.rim
    ctx.fillRect(bx, by, pw, ph)
    ctx.strokeStyle = m.lit
    ctx.lineWidth = 1.4
    ctx.strokeRect(bx + 0.5, by + 0.5, pw - 1, ph - 1)
    ctx.fillStyle = m.hi
    ctx.fillText(label, bx + Math.round(fontSz * 0.65), by + Math.round(ph * 0.72))
    ctx.restore()
  }
}
