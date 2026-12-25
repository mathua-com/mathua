export type CardArtTheme = 'ink' | 'paper' | 'blueprint' | 'terracotta' | 'monochrome'
export type LegacyCardTheme = 'dark' | 'light' | 'obsidian' | 'holographic' | 'risograph' | 'solar' | 'gallery'
export type CardTheme = CardArtTheme | LegacyCardTheme

export interface ThemeOption {
  id: CardArtTheme
  label: string
  swatch: [string, string, string]
}

export const CARD_THEME_OPTIONS: ThemeOption[] = [
  { id: 'paper', label: 'Editorial Paper', swatch: ['#f4efe4', '#1949bd', '#cf3e2e'] },
  { id: 'ink', label: 'Archival Ink', swatch: ['#111214', '#3b8de3', '#d49b38'] },
  { id: 'blueprint', label: 'Drafting Blueprint', swatch: ['#0e2b4e', '#f2f6fb', '#e8bc48'] },
  { id: 'terracotta', label: 'Studio Ochre', swatch: ['#171412', '#d95f36', '#d8a24a'] },
  { id: 'monochrome', label: 'Swiss Monochrome', swatch: ['#f8f8f7', '#111111', '#d62828'] },
]

export function resolveArtTheme(theme: CardTheme): CardArtTheme {
  switch (theme) {
    case 'ink':
    case 'paper':
    case 'blueprint':
    case 'terracotta':
    case 'monochrome':
      return theme
    case 'dark':
    case 'obsidian':
      return 'ink'
    case 'risograph':
      return 'paper'
    case 'holographic':
      return 'blueprint'
    case 'solar':
      return 'terracotta'
    case 'light':
    case 'gallery':
      return 'monochrome'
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
  accentSecondary: string
  accentTertiary: string
  accentWarm: string
  heatStops: [string, string, string, string, string]
  plinthTop: string
  plinthLeft: string
  plinthRight: string
  plinthEdge: string
  watermark: string
  grainAlpha: number
  portraitBg: string
}

export const STUDIO_PALETTES: Record<CardArtTheme, StudioPalette> = {
  paper: {
    id: 'paper',
    isLight: true,
    bg: '#f4efe4',
    surface: '#faf6ed',
    surfaceAlt: '#e8e0cf',
    rule: 'rgba(20, 21, 24, 0.20)',
    ruleStrong: '#141518',
    grid: 'rgba(25, 73, 189, 0.065)',
    textPrimary: '#141518',
    textSecondary: '#3b3d44',
    textMuted: '#6b6a64',
    accentPrimary: '#1949bd',
    accentSecondary: '#cf3e2e',
    accentTertiary: '#147554',
    accentWarm: '#c87d1a',
    heatStops: ['#e4dccb', '#a8c1ee', '#5984dc', '#1949bd', '#cf3e2e'],
    plinthTop: '#e3dbc9',
    plinthLeft: '#cfc5b0',
    plinthRight: '#bcb19a',
    plinthEdge: '#141518',
    watermark: 'rgba(25, 73, 189, 0.08)',
    grainAlpha: 0.065,
    portraitBg: '#1c1d22',
  },
  ink: {
    id: 'ink',
    isLight: false,
    bg: '#111214',
    surface: '#17191c',
    surfaceAlt: '#22252a',
    rule: 'rgba(244, 242, 236, 0.16)',
    ruleStrong: 'rgba(244, 242, 236, 0.72)',
    grid: 'rgba(244, 242, 236, 0.045)',
    textPrimary: '#f4f2ec',
    textSecondary: '#c4c1b8',
    textMuted: '#86847d',
    accentPrimary: '#3b8de3',
    accentSecondary: '#d96b43',
    accentTertiary: '#3aa374',
    accentWarm: '#d49b38',
    heatStops: ['#1e2024', '#1b436e', '#2669ad', '#3b8de3', '#d49b38'],
    plinthTop: '#1d2025',
    plinthLeft: '#14161a',
    plinthRight: '#0d0e11',
    plinthEdge: 'rgba(244, 242, 236, 0.28)',
    watermark: 'rgba(244, 242, 236, 0.05)',
    grainAlpha: 0.055,
    portraitBg: '#1b1d22',
  },
  blueprint: {
    id: 'blueprint',
    isLight: false,
    bg: '#0e2b4e',
    surface: '#12345e',
    surfaceAlt: '#1a4273',
    rule: 'rgba(242, 246, 251, 0.24)',
    ruleStrong: 'rgba(242, 246, 251, 0.85)',
    grid: 'rgba(242, 246, 251, 0.09)',
    textPrimary: '#f2f6fb',
    textSecondary: '#c7dbf0',
    textMuted: '#89add4',
    accentPrimary: '#7bc8f6',
    accentSecondary: '#e8bc48',
    accentTertiary: '#63d2a5',
    accentWarm: '#e8bc48',
    heatStops: ['#143761', '#1d5491', '#2c77c2', '#7bc8f6', '#e8bc48'],
    plinthTop: '#153b68',
    plinthLeft: '#0d2647',
    plinthRight: '#091c36',
    plinthEdge: 'rgba(242, 246, 251, 0.55)',
    watermark: 'rgba(242, 246, 251, 0.065)',
    grainAlpha: 0.055,
    portraitBg: '#0c223f',
  },
  terracotta: {
    id: 'terracotta',
    isLight: false,
    bg: '#171412',
    surface: '#201b18',
    surfaceAlt: '#2d2621',
    rule: 'rgba(243, 236, 224, 0.16)',
    ruleStrong: 'rgba(243, 236, 224, 0.72)',
    grid: 'rgba(243, 236, 224, 0.045)',
    textPrimary: '#f3ece0',
    textSecondary: '#cbbda8',
    textMuted: '#918371',
    accentPrimary: '#d95f36',
    accentSecondary: '#d8a24a',
    accentTertiary: '#54a379',
    accentWarm: '#d8a24a',
    heatStops: ['#241e1a', '#5c2d1d', '#9c4324', '#d95f36', '#e6b85c'],
    plinthTop: '#26201c',
    plinthLeft: '#1a1512',
    plinthRight: '#110e0c',
    plinthEdge: 'rgba(216, 162, 74, 0.45)',
    watermark: 'rgba(243, 236, 224, 0.05)',
    grainAlpha: 0.06,
    portraitBg: '#1c1815',
  },
  monochrome: {
    id: 'monochrome',
    isLight: true,
    bg: '#f8f8f7',
    surface: '#ffffff',
    surfaceAlt: '#ebebea',
    rule: 'rgba(17, 17, 17, 0.18)',
    ruleStrong: '#111111',
    grid: 'rgba(17, 17, 17, 0.05)',
    textPrimary: '#111111',
    textSecondary: '#404247',
    textMuted: '#6c6f75',
    accentPrimary: '#111111',
    accentSecondary: '#d62828',
    accentTertiary: '#1f6f54',
    accentWarm: '#d62828',
    heatStops: ['#e7e7e5', '#bebebd', '#7e8084', '#2e3034', '#d62828'],
    plinthTop: '#eaeae8',
    plinthLeft: '#d5d5d2',
    plinthRight: '#bfbfb9',
    plinthEdge: '#111111',
    watermark: 'rgba(17, 17, 17, 0.06)',
    grainAlpha: 0.04,
    portraitBg: '#16171a',
  },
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

export function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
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

// Fast deterministic tiled paper/film grain (safe in JSDOM).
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
        img.data[i + 3] = Math.floor(rand() * 140)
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

// Print-craft corner registration / crop marks (+).
export function drawRegistrationMarks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  arm = 12,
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

// Sharp architectural / editorial hairline box (0px corners, zero glassmorphism blur).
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

// Sharp 0px editorial stamp tag (replaces glowing rounded pill badges).
export function drawStampTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  fg: string,
  bg: string,
  border: string,
  mono: string,
  fontSize: number,
): number {
  ctx.save()
  ctx.font = `600 ${fontSize}px ${mono}`
  const tw = ctx.measureText(text).width
  const padX = Math.round(fontSize * 0.72)
  const ph = Math.round(fontSize * 1.85)
  const pw = Math.round(tw + padX * 2)
  ctx.fillStyle = bg
  ctx.fillRect(x, y, pw, ph)
  ctx.strokeStyle = border
  ctx.lineWidth = 1.25
  ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1)
  ctx.fillStyle = fg
  ctx.fillText(text, x + padX, y + Math.round(ph * 0.69))
  ctx.restore()
  return pw
}

// Tactile industrial segmented bar meter (Braun / Teenage Engineering aesthetic).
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

// Matte architectural scale-model isometric tower (zero sci-fi neon rays!).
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
  accent?: string
  violet?: string
  violetHi?: string
}

const FRAME_METALS: Record<AvatarFrameTier, FrameMetalPalette> = {
  bronze: {
    hi: '#FFE6CC',
    lit: '#EC9F65',
    mid: '#B7622C',
    deep: '#5A2A0D',
    rim: '#2B1103',
  },
  silver: {
    hi: '#FFFFFF',
    lit: '#E6EFFA',
    mid: '#9BA9BE',
    deep: '#485568',
    rim: '#1F2630',
  },
  gold: {
    hi: '#FFFBE2',
    lit: '#FCD562',
    mid: '#D49312',
    deep: '#6F4300',
    rim: '#361F00',
  },
  platinum: {
    hi: '#FFFFFF',
    lit: '#DFF3FF',
    mid: '#85BBE4',
    deep: '#2E5272',
    rim: '#15283B',
    accent: '#7CE8FF',
  },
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
  { bg: '#2563EB', fg: '#ffffff' },
  { bg: '#15803D', fg: '#ffffff' },
  { bg: '#CA8A04', fg: '#141518' },
  { bg: '#BE185D', fg: '#ffffff' },
  { bg: '#DC2626', fg: '#ffffff' },
  { bg: '#0F766E', fg: '#ffffff' },
  { bg: '#C2410C', fg: '#ffffff' },
  { bg: '#4B5563', fg: '#ffffff' },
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

// Sculpted 3D LeagueAvatar border in Canvas 2D — crisp metallic geometry, zero blurred neon fog.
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

  // 1. Back 3D Armillary Rings (Silver & Gold) behind the circular portrait
  const armRx = imgR + gutter * 0.88
  const armRy = imgR + gutter * 0.16
  if (opts.tier === 'silver') {
    drawRotatedEllipseArc(ctx, cx, cy, armRx, armRy, -28, Math.PI, Math.PI * 2, m.deep, gutter * 0.16, 0.8)
  } else if (opts.tier === 'gold') {
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, 26, Math.PI, Math.PI * 2, m.deep, gutter * 0.17, 0.8)
    drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, -26, Math.PI, Math.PI * 2, m.deep, gutter * 0.17, 0.8)
  }

  // 2. Clipped Circular Profile Picture
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, imgR, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  if (opts.image && (opts.image.naturalWidth > 0 || opts.image.width > 0)) {
    ctx.fillStyle = opts.portraitBg ?? '#161922'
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

  // 3. Foreground Sculpted 3D Metallic Frame in the outer gutter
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
    ctx.beginPath()
    ctx.arc(cx, cy, r2, (-125 * Math.PI) / 180, (-65 * Math.PI) / 180)
    ctx.strokeStyle = '#ffffff'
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
    // Diamond: 4D Polytope Crystal Gyroscope (exact LeagueAvatar geometry, crisp metallic facets)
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

  // Crisp sharp-cornered (0px) engraved tier plate tucked below the 3D frame
  if (opts.badgeText) {
    const label = opts.badgeText.toUpperCase()
    const fontSz = Math.max(10, Math.round(imgR * 0.20))
    ctx.save()
    ctx.font = `700 ${fontSz}px ${opts.monoFont}`
    const tw = ctx.measureText(label).width
    const pw = Math.round(tw + fontSz * 1.3)
    const ph = Math.round(fontSz * 1.75)
    const bx = Math.round(cx - pw / 2)
    const by = Math.round(cy + outerR - ph * 0.38)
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
