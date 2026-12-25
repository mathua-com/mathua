export type CardArtTheme = 'obsidian' | 'holographic' | 'risograph' | 'solar' | 'gallery'
export type CardTheme = CardArtTheme | 'dark' | 'light'

export interface ThemeOption {
  id: CardArtTheme
  label: string
  swatch: [string, string, string]
}

export const CARD_THEME_OPTIONS: ThemeOption[] = [
  { id: 'obsidian', label: 'Obsidian Neon', swatch: ['#070b14', '#49a6eb', '#f5b84c'] },
  { id: 'holographic', label: 'Holographic Foil', swatch: ['#0c091e', '#a855f7', '#22d3ee'] },
  { id: 'risograph', label: 'Swiss Risograph', swatch: ['#f5efe4', '#1649c6', '#e84a3c'] },
  { id: 'solar', label: 'Solar Gold', swatch: ['#120c08', '#f59e0b', '#fb7185'] },
  { id: 'gallery', label: 'Studio White', swatch: ['#f8fafc', '#256fd9', '#059669'] },
]

export function resolveArtTheme(theme: CardTheme): CardArtTheme {
  if (theme === 'dark') return 'obsidian'
  if (theme === 'light') return 'gallery'
  return theme
}

export interface StudioPalette {
  id: CardArtTheme
  isLight: boolean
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
  holoIntensity: number
}

export const STUDIO_PALETTES: Record<CardArtTheme, StudioPalette> = {
  obsidian: {
    id: 'obsidian',
    isLight: false,
    bgTop: '#050811',
    bgMid: '#0b1222',
    bgBottom: '#070a13',
    surface: 'rgba(15, 22, 36, 0.88)',
    surfaceElevated: 'rgba(26, 36, 56, 0.9)',
    panelGlass: 'rgba(13, 19, 32, 0.82)',
    panelSpecular: 'rgba(255, 255, 255, 0.09)',
    border: 'rgba(116, 152, 208, 0.24)',
    borderStrong: 'rgba(90, 178, 255, 0.5)',
    grid: 'rgba(104, 146, 210, 0.07)',
    textPrimary: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#8896ad',
    accentPrimary: '#49a6eb',
    accentSecondary: '#38e8ff',
    accentTertiary: '#22c58b',
    accentWarm: '#f5b84c',
    heatStops: ['#161e2e', '#134272', '#1d6fc4', '#3ca0ff', '#7ce0ff'],
    plinthTop: '#162033',
    plinthLeft: '#0e1524',
    plinthRight: '#090e19',
    plinthEdge: 'rgba(100, 218, 255, 0.52)',
    watermark: 'rgba(73, 166, 235, 0.08)',
    grainAlpha: 0.055,
    holoIntensity: 0.14,
  },
  holographic: {
    id: 'holographic',
    isLight: false,
    bgTop: '#08061a',
    bgMid: '#130d2e',
    bgBottom: '#0a071c',
    surface: 'rgba(22, 16, 48, 0.86)',
    surfaceElevated: 'rgba(38, 28, 78, 0.88)',
    panelGlass: 'rgba(19, 14, 42, 0.82)',
    panelSpecular: 'rgba(255, 255, 255, 0.14)',
    border: 'rgba(178, 134, 255, 0.30)',
    borderStrong: 'rgba(84, 234, 255, 0.58)',
    grid: 'rgba(168, 128, 255, 0.075)',
    textPrimary: '#fdfcff',
    textSecondary: '#dfd7f7',
    textMuted: '#9e92c4',
    accentPrimary: '#a855f7',
    accentSecondary: '#22d3ee',
    accentTertiary: '#f472b6',
    accentWarm: '#facc15',
    heatStops: ['#1c1636', '#432582', '#7c3aed', '#c084fc', '#5eead4'],
    plinthTop: '#201842',
    plinthLeft: '#150f2e',
    plinthRight: '#0e0a21',
    plinthEdge: 'rgba(244, 114, 182, 0.58)',
    watermark: 'rgba(168, 85, 247, 0.10)',
    grainAlpha: 0.06,
    holoIntensity: 0.42,
  },
  risograph: {
    id: 'risograph',
    isLight: true,
    bgTop: '#f6f0e4',
    bgMid: '#f2eadb',
    bgBottom: '#ece2cf',
    surface: 'rgba(255, 251, 243, 0.90)',
    surfaceElevated: '#e4dac7',
    panelGlass: 'rgba(253, 249, 240, 0.86)',
    panelSpecular: 'rgba(255, 255, 255, 0.75)',
    border: 'rgba(22, 73, 198, 0.28)',
    borderStrong: 'rgba(22, 73, 198, 0.65)',
    grid: 'rgba(22, 73, 198, 0.075)',
    textPrimary: '#131622',
    textSecondary: '#353a4a',
    textMuted: '#6a6860',
    accentPrimary: '#1649c6',
    accentSecondary: '#e84a3c',
    accentTertiary: '#0d8a67',
    accentWarm: '#d97706',
    heatStops: ['#e3d9c6', '#9bb9f2', '#4c7be0', '#1649c6', '#e84a3c'],
    plinthTop: '#dfd5c3',
    plinthLeft: '#cdc1ac',
    plinthRight: '#bab09c',
    plinthEdge: 'rgba(22, 73, 198, 0.5)',
    watermark: 'rgba(22, 73, 198, 0.09)',
    grainAlpha: 0.08,
    holoIntensity: 0,
  },
  solar: {
    id: 'solar',
    isLight: false,
    bgTop: '#120b07',
    bgMid: '#1c120b',
    bgBottom: '#0e0805',
    surface: 'rgba(34, 22, 14, 0.88)',
    surfaceElevated: 'rgba(52, 34, 22, 0.9)',
    panelGlass: 'rgba(30, 19, 12, 0.82)',
    panelSpecular: 'rgba(255, 226, 174, 0.12)',
    border: 'rgba(245, 168, 72, 0.28)',
    borderStrong: 'rgba(251, 191, 36, 0.55)',
    grid: 'rgba(245, 168, 72, 0.07)',
    textPrimary: '#fff9f0',
    textSecondary: '#e8d5bd',
    textMuted: '#ab9278',
    accentPrimary: '#f59e0b',
    accentSecondary: '#fb7185',
    accentTertiary: '#34d399',
    accentWarm: '#fde047',
    heatStops: ['#261912', '#6b3410', '#b45309', '#f59e0b', '#fde047'],
    plinthTop: '#2c1c12',
    plinthLeft: '#1e120b',
    plinthRight: '#140b06',
    plinthEdge: 'rgba(251, 191, 36, 0.52)',
    watermark: 'rgba(245, 158, 11, 0.09)',
    grainAlpha: 0.06,
    holoIntensity: 0.16,
  },
  gallery: {
    id: 'gallery',
    isLight: true,
    bgTop: '#f6f9fe',
    bgMid: '#ffffff',
    bgBottom: '#eef3fb',
    surface: 'rgba(255, 255, 255, 0.94)',
    surfaceElevated: '#e6edf8',
    panelGlass: 'rgba(255, 255, 255, 0.88)',
    panelSpecular: 'rgba(255, 255, 255, 0.95)',
    border: 'rgba(148, 163, 184, 0.36)',
    borderStrong: 'rgba(37, 111, 217, 0.5)',
    grid: 'rgba(37, 78, 138, 0.055)',
    textPrimary: '#0f172a',
    textSecondary: '#334155',
    textMuted: '#64748b',
    accentPrimary: '#256fd9',
    accentSecondary: '#0284c7',
    accentTertiary: '#059669',
    accentWarm: '#d97706',
    heatStops: ['#e4ebf4', '#b7d5fc', '#69a4ef', '#226bc9', '#0b478f'],
    plinthTop: '#e3ebf6',
    plinthLeft: '#cdd9ea',
    plinthRight: '#b8c8df',
    plinthEdge: 'rgba(37, 111, 217, 0.42)',
    watermark: 'rgba(37, 111, 217, 0.075)',
    grainAlpha: 0.035,
    holoIntensity: 0,
  },
}

export const LEAGUE_METALS: Record<string, { hi: string; mid: string; low: string; glow: string }> = {
  bronze: { hi: '#eab080', mid: '#ba7038', low: '#6e3a16', glow: 'rgba(205, 127, 50, 0.34)' },
  silver: { hi: '#f1f5f9', mid: '#aeb9c7', low: '#5b6778', glow: 'rgba(174, 185, 199, 0.30)' },
  gold: { hi: '#ffea9f', mid: '#eab308', low: '#8f5e08', glow: 'rgba(250, 204, 21, 0.36)' },
  platinum: { hi: '#dcf7ff', mid: '#67cde8', low: '#206d88', glow: 'rgba(103, 205, 232, 0.36)' },
  diamond: { hi: '#d6eeff', mid: '#60a5fa', low: '#1e40af', glow: 'rgba(96, 165, 250, 0.42)' },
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

export function drawSpotlight(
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

// Fast deterministic tiled film-grain / paper-fiber overlay (safe in JSDOM).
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
        img.data[i + 3] = Math.floor(rand() * 145)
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
    /* skip grain safely in minimal Canvas mocks */
  }
}

export function drawHolographicSheen(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  intensity: number,
  seed = 42,
) {
  if (intensity <= 0) return
  ctx.save()
  // Iridescent prismatic diagonal band
  const g = ctx.createLinearGradient(x, y, x + w, y + h)
  g.addColorStop(0.0, `rgba(255, 86, 200, ${intensity * 0.42})`)
  g.addColorStop(0.22, `rgba(128, 90, 255, ${intensity * 0.34})`)
  g.addColorStop(0.45, `rgba(34, 228, 255, ${intensity * 0.46})`)
  g.addColorStop(0.7, `rgba(52, 235, 168, ${intensity * 0.34})`)
  g.addColorStop(1.0, `rgba(255, 212, 72, ${intensity * 0.40})`)
  ctx.fillStyle = g
  ctx.fillRect(x, y, w, h)

  // Specular foil refraction diagonal beams
  ctx.strokeStyle = `rgba(255, 255, 255, ${intensity * 0.22})`
  ctx.lineWidth = Math.max(24, w * 0.06)
  ctx.beginPath()
  ctx.moveTo(x - w * 0.1, y + h * 0.35)
  ctx.lineTo(x + w * 0.55, y - h * 0.1)
  ctx.moveTo(x + w * 0.25, y + h * 1.1)
  ctx.lineTo(x + w * 1.1, y + h * 0.42)
  ctx.stroke()

  // Micro foil sparkles
  const rand = seededRand(seed)
  for (let i = 0; i < 24; i++) {
    const sx = x + rand() * w
    const sy = y + rand() * h
    const sr = 2 + rand() * 5
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.25 + rand() * 0.5) * intensity})`
    ctx.lineWidth = 1.25
    ctx.beginPath()
    ctx.moveTo(sx - sr, sy)
    ctx.lineTo(sx + sr, sy)
    ctx.moveTo(sx, sy - sr)
    ctx.lineTo(sx, sy + sr)
    ctx.stroke()
  }
  ctx.restore()
}

export function drawGenerativeFlowField(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  colorA: string,
  colorB: string,
  strands = 26,
) {
  ctx.save()
  const rand = seededRand(seed)
  const phase = rand() * Math.PI * 2
  for (let i = 0; i < strands; i++) {
    const t = i / Math.max(1, strands - 1)
    const baseY = y + h * (0.88 - t * 0.62)
    ctx.beginPath()
    const steps = 28
    for (let s = 0; s <= steps; s++) {
      const u = s / steps
      const px = x + u * w
      const rise = -u * h * 0.32
      const wave =
        Math.sin(u * Math.PI * 2.4 + phase + t * 2.6) * (h * 0.09) +
        Math.cos(u * Math.PI * 4.2 - t * 1.8) * (h * 0.035)
      const py = baseY + rise + wave
      if (s === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.strokeStyle = t > 0.5 ? hexToRgba(colorB, 0.14 + (1 - t) * 0.25) : hexToRgba(colorA, 0.12 + t * 0.32)
    ctx.lineWidth = 1.2 + Math.sin(t * Math.PI) * 1.6
    ctx.stroke()
  }
  ctx.restore()
}

export function drawStarfield(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  seed: number,
  color: string,
  count = 65,
) {
  ctx.save()
  const rand = seededRand(seed)
  for (let i = 0; i < count; i++) {
    const sx = x + rand() * w
    const sy = y + rand() * h
    const r = 0.7 + rand() * 1.9
    ctx.globalAlpha = 0.18 + rand() * 0.65
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(sx, sy, r, 0, Math.PI * 2)
    ctx.fill()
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

export function drawGlassPanel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  pal: StudioPalette,
  opts?: { radius?: number; accentTop?: string; borderColor?: string; fill?: string },
) {
  const r = opts?.radius ?? 16
  ctx.save()
  roundedRectPath(ctx, x, y, w, h, r)
  ctx.fillStyle = opts?.fill ?? pal.panelGlass
  ctx.fill()
  ctx.strokeStyle = opts?.borderColor ?? pal.border
  ctx.lineWidth = 1.5
  ctx.stroke()

  if (opts?.accentTop) {
    ctx.beginPath()
    ctx.moveTo(x + r, y + 1.5)
    ctx.lineTo(x + w - r, y + 1.5)
    ctx.strokeStyle = opts.accentTop
    ctx.lineWidth = 3
    ctx.stroke()
  }
  ctx.restore()
}

export function drawPill(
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
  const ph = Math.round(fontSize * 1.92)
  const pw = tw + padX * 2
  roundedRectPath(ctx, x, y, pw, ph, ph / 2)
  ctx.fillStyle = bgColor
  ctx.fill()
  ctx.strokeStyle = accent
  ctx.lineWidth = 1.35
  ctx.stroke()
  ctx.fillStyle = accent
  ctx.fillText(text, x + padX, y + Math.round(ph * 0.68))
  ctx.restore()
  return pw
}

export function drawIsoTower(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  rx: number,
  ry: number,
  h: number,
  topCol: string,
  leftCol: string,
  rightCol: string,
  opts?: { edgeCol?: string; windowCol?: string; beamCol?: string },
) {
  const topY = baseY - h

  // Optional upward skyline light beam for hero streak towers
  if (opts?.beamCol && h > 40) {
    ctx.save()
    const bg = ctx.createLinearGradient(cx, topY, cx, topY - Math.min(110, h * 0.85))
    bg.addColorStop(0, opts.beamCol)
    bg.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = bg
    ctx.fillRect(cx - rx * 0.65, topY - Math.min(110, h * 0.85), rx * 1.3, Math.min(110, h * 0.85))
    ctx.restore()
  }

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

  // Lit architectural windows on tall skyscraper faces
  if (opts?.windowCol && h > 34) {
    ctx.save()
    ctx.fillStyle = opts.windowCol
    const floors = Math.min(8, Math.floor((h - 14) / 12))
    for (let f = 1; f <= floors; f++) {
      const fy = topY + f * 11
      if (fy > baseY - 6) break
      // Left facade window slit
      ctx.fillRect(cx - rx * 0.68, fy + ry * 0.35, Math.max(1.5, rx * 0.42), 2.2)
      // Right facade window slit (alternating)
      if (f % 2 === 1) {
        ctx.fillRect(cx + rx * 0.22, fy + ry * 0.45, Math.max(1.5, rx * 0.42), 2.2)
      }
    }
    ctx.restore()
  }

  // Top face
  ctx.beginPath()
  ctx.moveTo(cx, topY - ry)
  ctx.lineTo(cx + rx, topY)
  ctx.lineTo(cx, topY + ry)
  ctx.lineTo(cx - rx, topY)
  ctx.closePath()
  ctx.fillStyle = topCol
  ctx.fill()

  if (opts?.edgeCol) {
    ctx.strokeStyle = opts.edgeCol
    ctx.lineWidth = 0.8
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
  glowA: string
  glowB?: string
  accent?: string
  violet?: string
  violetHi?: string
}

// Exact sRGB tokens matching app/globals.css (.dark league palette for crisp studio punch).
const FRAME_METALS: Record<AvatarFrameTier, FrameMetalPalette> = {
  bronze: {
    hi: '#FFE6CC',
    lit: '#EC9F65',
    mid: '#B7622C',
    deep: '#5A2A0D',
    rim: '#2B1103',
    glowA: 'rgba(226, 154, 99, 0.34)',
  },
  silver: {
    hi: '#FFFFFF',
    lit: '#E6EFFA',
    mid: '#9BA9BE',
    deep: '#485568',
    rim: '#1F2630',
    glowA: 'rgba(200, 214, 232, 0.32)',
  },
  gold: {
    hi: '#FFFBE2',
    lit: '#FCD562',
    mid: '#D49312',
    deep: '#6F4300',
    rim: '#361F00',
    glowA: 'rgba(252, 213, 98, 0.44)',
  },
  platinum: {
    hi: '#FFFFFF',
    lit: '#DFF3FF',
    mid: '#85BBE4',
    deep: '#2E5272',
    rim: '#15283B',
    accent: '#7CE8FF',
    glowA: 'rgba(124, 232, 255, 0.40)',
  },
  diamond: {
    hi: '#FFFFFF',
    lit: '#B5FAFF',
    mid: '#32D0E8',
    deep: '#0D5674',
    rim: '#072638',
    violet: '#A17EFF',
    violetHi: '#E5DBFF',
    glowA: 'rgba(100, 235, 255, 0.48)',
    glowB: 'rgba(161, 126, 255, 0.56)',
  },
}

const AVATAR_FALLBACK_PALETTES: { bg: string; fg: string }[] = [
  { bg: '#5865F2', fg: '#ffffff' },
  { bg: '#57F287', fg: '#23272A' },
  { bg: '#FEE75C', fg: '#23272A' },
  { bg: '#EB459E', fg: '#ffffff' },
  { bg: '#ED4245', fg: '#ffffff' },
  { bg: '#2CC9A7', fg: '#23272A' },
  { bg: '#FAA61A', fg: '#23272A' },
  { bg: '#80848E', fg: '#ffffff' },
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
  // Fetch + Blob URL with explicit 512x512 SVG dimensions guarantees Chromium/Safari/Firefox
  // rasterize DiceBear SVGs cleanly onto HTML5 Canvas 2D without CORS taint or 0-size clipping.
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
  badgeText?: string
  monochrome?: boolean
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

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, fill: string) {
  const k = s * 0.24
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(cx, cy - s)
  ctx.lineTo(cx + k, cy - k)
  ctx.lineTo(cx + s, cy)
  ctx.lineTo(cx + k, cy + k)
  ctx.lineTo(cx, cy + s)
  ctx.lineTo(cx - k, cy + k)
  ctx.lineTo(cx - s, cy)
  ctx.lineTo(cx - k, cy - k)
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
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

// Renders Mathua's exact sculpted 3D LeagueAvatar frame + circular profile picture
// cleanly in Canvas 2D with zero picture overlap (all frame geometry lives in the outer gutter).
export function draw3DLeagueAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  imgR: number,
  opts: Draw3DAvatarOptions,
) {
  const m = FRAME_METALS[opts.tier]
  const gutter = Math.max(8, imgR * 0.46)
  const outerR = imgR + gutter

  // 0. Radiant tier aura behind avatar
  if (!opts.monochrome) {
    drawSpotlight(ctx, cx, cy, outerR * 1.65, m.glowA)
    if (m.glowB) {
      drawSpotlight(ctx, cx + outerR * 0.2, cy + outerR * 0.2, outerR * 1.45, m.glowB)
    }
  }

  // Metallic linear gradients spanning the frame diameter
  const ringGrad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR)
  if (opts.tier === 'diamond' && m.violet) {
    ringGrad.addColorStop(0, m.hi)
    ringGrad.addColorStop(0.35, m.lit)
    ringGrad.addColorStop(0.68, m.violet)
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

  // 1. Back 3D Armillary Rings (Silver & Gold) behind the avatar sphere!
  const armRx = imgR + gutter * 0.88
  const armRy = imgR + gutter * 0.16
  if (!opts.monochrome) {
    if (opts.tier === 'silver') {
      drawRotatedEllipseArc(ctx, cx, cy, armRx, armRy, -28, Math.PI, Math.PI * 2, m.deep, gutter * 0.16, 0.78)
    } else if (opts.tier === 'gold') {
      drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, 26, Math.PI, Math.PI * 2, m.deep, gutter * 0.17, 0.78)
      drawRotatedEllipseArc(ctx, cx, cy, armRx + gutter * 0.04, armRy + gutter * 0.02, -26, Math.PI, Math.PI * 2, m.deep, gutter * 0.17, 0.78)
    }
  }

  // 2. Circular Profile Picture (loaded image or deterministic Avatar.tsx palette + initial)
  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, cy, imgR, 0, Math.PI * 2)
  ctx.closePath()
  ctx.clip()

  if (opts.image && (opts.image.naturalWidth > 0 || opts.image.width > 0)) {
    // Solid circular portrait backing so transparent-background SVGs (e.g. DiceBear lorelei) pop crisply.
    ctx.fillStyle = opts.monochrome ? '#f4efe2' : '#161925'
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
    ctx.fillStyle = opts.monochrome ? '#18181b' : fallbackPal.bg
    ctx.fillRect(cx - imgR, cy - imgR, imgR * 2, imgR * 2)

    const initial = (Array.from(opts.displayName.trim())[0] ?? '?').toUpperCase()
    ctx.fillStyle = opts.monochrome ? '#fbf8f0' : fallbackPal.fg
    ctx.font = `700 ${Math.round(imgR * 0.92)}px ${opts.monoFont}`
    const tw = ctx.measureText(initial).width
    ctx.fillText(initial, cx - tw / 2, cy + Math.round(imgR * 0.32))
  }
  ctx.restore()

  // Monochrome receipt stamp ring
  if (opts.monochrome) {
    ctx.save()
    ctx.strokeStyle = '#18181b'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.arc(cx, cy, imgR + 4, 0, Math.PI * 2)
    ctx.stroke()
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.arc(cx, cy, imgR + 8, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
    return
  }

  // 3. Foreground Sculpted 3D Metallic Frame in the outer gutter
  const r1 = imgR + gutter * 0.22
  const r2 = imgR + gutter * 0.50

  ctx.save()
  if (opts.tier === 'bronze') {
    // Compass ring + 36 ticks + top pointer + bottom orb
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
    // Top compass pointer triangle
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

    // Specular highlight arc
    ctx.beginPath()
    ctx.arc(cx, cy, r2, (-125 * Math.PI) / 180, (-65 * Math.PI) / 180)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = gutter * 0.10
    ctx.stroke()

    drawMetallicOrb(ctx, cx, cy - r2, gutter * 0.15, m)
    drawMetallicOrb(ctx, cx, cy + r2, gutter * 0.12, m)

    // Front 3D tilted armillary ring wrapping over bottom half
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

    // 12 studded perimeter spheres
    for (let i = 0; i < 12; i++) {
      const ang = (i * 30 - 90) * (Math.PI / 180)
      drawMetallicOrb(ctx, cx + rCore * Math.cos(ang), cy + rCore * Math.sin(ang), gutter * 0.075, m)
    }
    // Dual golden moons on outer track
    const ma = (-55 * Math.PI) / 180
    const mb = (125 * Math.PI) / 180
    drawMetallicOrb(ctx, cx + rOuter * Math.cos(ma), cy + rOuter * Math.sin(ma), gutter * 0.16, m)
    drawMetallicOrb(ctx, cx + rOuter * Math.cos(mb), cy + rOuter * Math.sin(mb), gutter * 0.13, m)

    // Crossed front 3D dual armillary gimbal rings!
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

    // Dual counter-rotated beveled hexagons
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
    if (m.accent) {
      ctx.strokeStyle = m.accent
      ctx.lineWidth = gutter * 0.07
      ctx.stroke()
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i * 60 - 90) * (Math.PI / 180)
      drawMetallicOrb(ctx, cx + rPoly * Math.cos(ang), cy + rPoly * Math.sin(ang), gutter * 0.12, m)
    }
  } else {
    // Diamond: 4D Polytope Crystal Gyroscope (dual counter-rotated octagons + 8 diamond gems + twin stars)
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

    // 8 faceted diamond vertex gems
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
    // Twin 4-point diamond stars
    drawFourPointStar(ctx, cx - outerR * 0.72, cy - outerR * 0.72, gutter * 0.28, m.hi)
    drawFourPointStar(ctx, cx + outerR * 0.72, cy + outerR * 0.72, gutter * 0.24, m.hi)
  }
  ctx.restore()

  // Optional tiny floating level/tier pill centered at bottom rim
  if (opts.badgeText) {
    const label = opts.badgeText.toUpperCase()
    const fontSz = Math.max(10, Math.round(imgR * 0.22))
    ctx.save()
    ctx.font = `700 ${fontSz}px ${opts.monoFont}`
    const tw = ctx.measureText(label).width
    const pw = tw + fontSz * 1.4
    const ph = fontSz * 1.7
    const bx = cx - pw / 2
    const by = cy + outerR - ph * 0.45
    roundedRectPath(ctx, bx, by, pw, ph, ph / 2)
    ctx.fillStyle = m.rim
    ctx.fill()
    ctx.strokeStyle = m.lit
    ctx.lineWidth = 1.4
    ctx.stroke()
    ctx.fillStyle = m.hi
    ctx.fillText(label, bx + fontSz * 0.7, by + ph * 0.7)
    ctx.restore()
  }
}

