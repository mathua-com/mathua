'use client'

import { useEffect, useRef, useState } from 'react'
import { useTheme } from '../../../hooks/useTheme'
import { CropFrame } from './CropFrame'

type LabMode = 'particles' | 'dither'
type FieldPreset = 'vortex' | 'saddle' | 'dipole' | 'sink'

const FIELD_PRESETS: readonly { id: FieldPreset; label: string; formula: string; div: string; curl: string }[] = [
  { id: 'dipole', label: 'Magnetic dipole', formula: 'F = ∇(x / r³)', div: '0.00', curl: '0.00' },
  { id: 'vortex', label: 'Vortex', formula: 'F(x, y) = (-y, x)', div: '0.00', curl: '+2.00' },
  { id: 'saddle', label: 'Hyperbolic saddle', formula: 'F(x, y) = (x, -y)', div: '0.00', curl: '0.00' },
  { id: 'sink', label: 'Spiral attractor', formula: 'F(x, y) = (-y - 0.35x, x - 0.35y)', div: '-0.70', curl: '+2.00' },
]

// 4x4 ordered Bayer threshold matrix (normalized 0..1) for crisp Blood-style halftone dithering
const BAYER_4 = [
  0, 8 / 16, 2 / 16, 10 / 16,
  12 / 16, 4 / 16, 14 / 16, 6 / 16,
  3 / 16, 11 / 16, 1 / 16, 9 / 16,
  15 / 16, 7 / 16, 13 / 16, 5 / 16,
]

function fieldVector(preset: FieldPreset, x: number, y: number): [number, number] {
  switch (preset) {
    case 'vortex':
      return [-y, x]
    case 'saddle':
      return [x * 0.9, -y * 0.9]
    case 'dipole': {
      const r2 = x * x + y * y + 0.08
      const r4 = r2 * r2
      return [(x * x - y * y) / r4 * 0.35, (2 * x * y) / r4 * 0.35]
    }
    case 'sink':
      return [-y - 0.35 * x, x - 0.35 * y]
  }
}

export default function DitheredMathLab() {
  const { theme } = useTheme()
  const dark = theme !== 'light'
  const [mode, setMode] = useState<LabMode>('particles')
  const [preset, setPreset] = useState<FieldPreset>('dipole')
  const [swirl, setSwirl] = useState(1.1)
  const [wavelength, setWavelength] = useState(26)
  const [emitterCount, setEmitterCount] = useState(2)

  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const ditherCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const handRef = useRef({ x: 0, y: 0, down: false, splash: 0 })
  const emittersRef = useRef<{ x: number; y: number }[]>([
    { x: 0.36, y: 0.5 },
    { x: 0.64, y: 0.5 },
  ])
  const draggingEmitterRef = useRef<number>(-1)

  // Mode 1: 2,048-Particle Interactive Vector Field
  useEffect(() => {
    if (mode !== 'particles') return
    const canvas = particleCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const COUNT = 2048
    const px = new Float32Array(COUNT)
    const py = new Float32Array(COUNT)
    const vx = new Float32Array(COUNT)
    const vy = new Float32Array(COUNT)
    const life = new Float32Array(COUNT)

    const respawn = (i: number) => {
      px[i] = (Math.random() - 0.5) * 3.4
      py[i] = (Math.random() - 0.5) * 2.1
      vx[i] = 0
      vy[i] = 0
      life[i] = 0.25 + Math.random() * 0.75
    }
    for (let i = 0; i < COUNT; i++) respawn(i)

    let visible = true
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((e) => e.isIntersecting)
            },
            { rootMargin: '120px 0px' },
          )
        : null
    io?.observe(canvas)

    let clearedForTheme = false
    let raf = 0
    const step = () => {
      raf = requestAnimationFrame(step)
      if (!visible) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(300, Math.round(rect.width))
      const h = Math.max(260, Math.round(rect.height))
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        clearedForTheme = false
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Solid clear on initial frame or theme switch so light mode never retains murky dark pixels
      if (!clearedForTheme) {
        ctx.fillStyle = dark ? '#0c0d0f' : '#f6f7f9'
        ctx.fillRect(0, 0, w, h)
        clearedForTheme = true
      } else {
        ctx.fillStyle = dark ? 'rgba(12, 13, 15, 0.16)' : 'rgba(246, 247, 249, 0.24)'
        ctx.fillRect(0, 0, w, h)
      }

      const scale = Math.min(w / 3.2, h / 1.95)
      const boundX = (w * 0.5) / scale + 0.2
      const boundY = (h * 0.5) / scale + 0.2
      const cx = w * 0.5
      const cy = h * 0.5
      const hand = handRef.current
      const splash = hand.splash
      if (hand.splash > 0.01) hand.splash *= 0.86

      ctx.globalCompositeOperation = dark ? 'lighter' : 'source-over'
      ctx.lineWidth = 1.25

      for (let i = 0; i < COUNT; i++) {
        const x = px[i]
        const y = py[i]
        const [fx, fy] = fieldVector(preset, x, y)
        let ax = fx * 0.014 * swirl
        let ay = fy * 0.014 * swirl

        if (hand.down || splash > 0.02) {
          const dx = x - hand.x
          const dy = y - hand.y
          const d2 = dx * dx + dy * dy + 0.05
          if (hand.down) {
            ax += (-dx * 0.018 - dy * 0.026) / d2
            ay += (-dy * 0.018 + dx * 0.026) / d2
          }
          if (splash > 0.02) {
            ax += (dx * 0.09 * splash) / d2
            ay += (dy * 0.09 * splash) / d2
          }
        }

        vx[i] = vx[i] * 0.9 + ax
        vy[i] = vy[i] * 0.9 + ay
        const nx = x + vx[i]
        const ny = y + vy[i]
        life[i] -= 0.0045

        if (life[i] <= 0 || Math.abs(nx) > boundX || Math.abs(ny) > boundY) {
          px[i] = (Math.random() - 0.5) * boundX * 1.9
          py[i] = (Math.random() - 0.5) * boundY * 1.9
          vx[i] = 0
          vy[i] = 0
          life[i] = 0.25 + Math.random() * 0.75
          continue
        }

        const speed = Math.min(1, Math.hypot(vx[i], vy[i]) * 18)
        const sx0 = cx + x * scale
        const sy0 = cy + y * scale
        const sx1 = cx + nx * scale
        const sy1 = cy + ny * scale

        ctx.strokeStyle =
          i % 11 === 0
            ? (dark ? `rgba(236, 206, 146, ${0.35 + speed * 0.55})` : `rgba(176, 118, 28, ${0.42 + speed * 0.48})`)
            : (dark ? `rgba(73, 166, 235, ${0.22 + speed * 0.72})` : `rgba(29, 100, 200, ${0.28 + speed * 0.65})`)
        ctx.beginPath()
        ctx.moveTo(sx0, sy0)
        ctx.lineTo(sx1, sy1)
        ctx.stroke()

        px[i] = nx
        py[i] = ny
      }
      ctx.globalCompositeOperation = 'source-over'
    }

    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [mode, preset, swirl, dark])

  // Mode 2: Real-Time 4x4 Ordered Bayer Halftone Wave Interference
  useEffect(() => {
    if (mode !== 'dither') return
    const canvas = ditherCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let visible = true
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              visible = entries.some((e) => e.isIntersecting)
            },
            { rootMargin: '120px 0px' },
          )
        : null
    io?.observe(canvas)

    let raf = 0
    const start = performance.now()
    const cell = 3

    const render = (now: number) => {
      raf = requestAnimationFrame(render)
      if (!visible) return

      const t = (now - start) / 1000
      const rect = canvas.getBoundingClientRect()
      const cssW = Math.max(300, Math.round(rect.width))
      const cssH = Math.max(260, Math.round(rect.height))
      const gw = Math.ceil(cssW / cell)
      const gh = Math.ceil(cssH / cell)
      if (canvas.width !== gw || canvas.height !== gh) {
        canvas.width = gw
        canvas.height = gh
      }

      const img = ctx.createImageData(gw, gh)
      const data = img.data
      const srcs = emittersRef.current.map((e) => ({ x: e.x * gw, y: e.y * gh }))
      const k = (Math.PI * 2) / Math.max(6, wavelength / cell)
      const omega = 3.2

      // Exact Mathua palette: dark #0c0d0f or crisp light #f6f7f9
      const bgR = dark ? 12 : 246
      const bgG = dark ? 13 : 247
      const bgB = dark ? 15 : 249

      const hiR = dark ? 243 : 17
      const hiG = dark ? 241 : 18
      const hiB = dark ? 236 : 20

      const acR = dark ? 73 : 35
      const acG = dark ? 166 : 108
      const acB = dark ? 235 : 224

      for (let y = 0; y < gh; y++) {
        const bRow = (y & 3) * 4
        for (let x = 0; x < gw; x++) {
          let sum = 0
          for (let s = 0; s < srcs.length; s++) {
            const dx = x - srcs[s].x
            const dy = y - srcs[s].y
            const r = Math.hypot(dx, dy) + 1.5
            sum += Math.sin(k * r - omega * t) / Math.pow(r * 0.08 + 0.5, 0.55)
          }
          const v = sum / Math.max(1, srcs.length * 0.72)
          const threshold = BAYER_4[bRow + (x & 3)]
          const idx = (y * gw + x) * 4

          if (v > 0.06 && v * 0.92 > threshold) {
            // Positive crest -> bone ink or bright cyan
            const isPeak = v > 0.62
            data[idx] = isPeak ? hiR : acR
            data[idx + 1] = isPeak ? hiG : acG
            data[idx + 2] = isPeak ? hiB : acB
            data[idx + 3] = 255
          } else if (v < -0.25 && (-v - 0.2) * 0.55 > threshold) {
            // Subtle negative trough stipple
            data[idx] = dark ? 42 : 196
            data[idx + 1] = dark ? 52 : 204
            data[idx + 2] = dark ? 68 : 216
            data[idx + 3] = 255
          } else {
            data[idx] = bgR
            data[idx + 1] = bgG
            data[idx + 2] = bgB
            data[idx + 3] = 255
          }
        }
      }

      ctx.putImageData(img, 0, 0)

      // Mark wave emitters as crisp target rings
      for (const s of srcs) {
        ctx.strokeStyle = dark ? '#f3f1ec' : '#111214'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.arc(s.x, s.y, 4, 0, Math.PI * 2)
        ctx.stroke()
      }
    }

    raf = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [mode, wavelength, dark, emitterCount])

  const activePreset = FIELD_PRESETS.find((f) => f.id === preset) ?? FIELD_PRESETS[0]

  return (
    <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2" role="tablist" aria-label="Simulation mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'particles'}
            onClick={() => setMode('particles')}
            className={`cursor-pointer border-b-2 pb-1 font-serif text-lg tracking-tight transition-colors sm:text-2xl ${
              mode === 'particles'
                ? 'border-mathua-blue text-mathua-primary'
                : 'border-transparent text-mathua-muted hover:text-mathua-primary'
            }`}
          >
            2,048-Particle Vector Field
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'dither'}
            onClick={() => setMode('dither')}
            className={`cursor-pointer border-b-2 pb-1 font-serif text-lg tracking-tight transition-colors sm:text-2xl ${
              mode === 'dither'
                ? 'border-mathua-blue text-mathua-primary'
                : 'border-transparent text-mathua-muted hover:text-mathua-primary'
            }`}
          >
            Halftone Wave Interference
          </button>
        </div>
        <span className="font-mono text-[11px] text-mathua-muted">
          {mode === 'particles'
            ? '▸ click to splash, hold and drag to pull'
            : '▸ drag wave emitters or click to add a source'}
        </span>
      </div>

      <CropFrame className="mt-6">
        {mode === 'particles' ? (
          <div className="relative h-[320px] w-full overflow-hidden sm:h-[520px]">
            <canvas
              ref={particleCanvasRef}
              aria-label="Interactive 2,048-particle mathematical vector field simulation"
              className="block h-full w-full cursor-crosshair"
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const scale = Math.min(rect.width / 3.2, rect.height / 1.95)
                handRef.current.x = (e.clientX - rect.left - rect.width * 0.5) / scale
                handRef.current.y = (e.clientY - rect.top - rect.height * 0.5) / scale
                handRef.current.down = true
                handRef.current.splash = 1.0
              }}
              onPointerMove={(e) => {
                if (!handRef.current.down) return
                const rect = e.currentTarget.getBoundingClientRect()
                const scale = Math.min(rect.width / 3.2, rect.height / 1.95)
                handRef.current.x = (e.clientX - rect.left - rect.width * 0.5) / scale
                handRef.current.y = (e.clientY - rect.top - rect.height * 0.5) / scale
              }}
              onPointerUp={() => {
                handRef.current.down = false
              }}
              onPointerLeave={() => {
                handRef.current.down = false
              }}
            />

            <div className="pointer-events-none absolute left-3 top-3 border border-black/10 bg-white/90 px-2.5 py-1 font-mono text-[11px] text-[#0c0d0f] backdrop-blur-sm dark:border-white/10 dark:bg-[#0c0d0f]/85 dark:text-[#f3efe6] sm:left-4 sm:top-4">
              <span>{activePreset.formula}</span>
              <span className="ml-3 text-[#525866] dark:text-[#9aa2b1]">
                div {activePreset.div} · curl {activePreset.curl}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative h-[320px] w-full overflow-hidden sm:h-[520px]">
            <canvas
              ref={ditherCanvasRef}
              aria-label="Interactive Bayer-dithered halftone 2D wave interference canvas"
              style={{ imageRendering: 'pixelated' }}
              className="block h-full w-full cursor-crosshair"
              onPointerDown={(e) => {
                const rect = e.currentTarget.getBoundingClientRect()
                const nx = (e.clientX - rect.left) / rect.width
                const ny = (e.clientY - rect.top) / rect.height
                const existingIdx = emittersRef.current.findIndex(
                  (src) => Math.hypot(src.x - nx, src.y - ny) < 0.06,
                )
                if (existingIdx !== -1) {
                  draggingEmitterRef.current = existingIdx
                } else {
                  if (emittersRef.current.length >= 5) {
                    emittersRef.current.shift()
                  }
                  emittersRef.current.push({ x: nx, y: ny })
                  draggingEmitterRef.current = emittersRef.current.length - 1
                  setEmitterCount(emittersRef.current.length)
                }
              }}
              onPointerMove={(e) => {
                const idx = draggingEmitterRef.current
                if (idx === -1) return
                const rect = e.currentTarget.getBoundingClientRect()
                emittersRef.current[idx] = {
                  x: Math.min(0.96, Math.max(0.04, (e.clientX - rect.left) / rect.width)),
                  y: Math.min(0.96, Math.max(0.04, (e.clientY - rect.top) / rect.height)),
                }
              }}
              onPointerUp={() => {
                draggingEmitterRef.current = -1
              }}
              onPointerLeave={() => {
                draggingEmitterRef.current = -1
              }}
            />

            <div className="pointer-events-none absolute left-3 top-3 border border-black/10 bg-white/90 px-2.5 py-1 font-mono text-[11px] text-[#0c0d0f] backdrop-blur-sm dark:border-white/10 dark:bg-[#0c0d0f]/85 dark:text-[#f3efe6] sm:left-4 sm:top-4">
              <span>ψ(r, t) = Σ sin(krᵢ − ωt) / √rᵢ</span>
              <span className="ml-3 text-[#525866] dark:text-[#9aa2b1]">{emitterCount} sources · 4×4 Bayer</span>
            </div>
          </div>
        )}
      </CropFrame>

      {/* Ultra-minimal micro-controls strip */}
      <div className="mt-5 flex flex-col gap-3 font-mono text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
        {mode === 'particles' ? (
          <>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-5">
              {FIELD_PRESETS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setPreset(item.id)}
                  className={`cursor-pointer text-left transition-colors ${
                    preset === item.id ? 'text-mathua-blue' : 'text-mathua-muted hover:text-mathua-primary'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-3 text-mathua-muted">
              <span className="tabular-nums">Flow {swirl.toFixed(1)}</span>
              <input
                type="range"
                min={0.4}
                max={2.4}
                step={0.1}
                value={swirl}
                onChange={(e) => setSwirl(Number(e.target.value))}
                className="mathua-range w-28"
              />
            </label>
          </>
        ) : (
          <>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  emittersRef.current = [
                    { x: 0.36, y: 0.5 },
                    { x: 0.64, y: 0.5 },
                  ]
                  setEmitterCount(2)
                }}
                className="text-mathua-blue hover:underline"
              >
                Reset to dipole (2)
              </button>
              <button
                type="button"
                onClick={() => {
                  emittersRef.current = [
                    { x: 0.35, y: 0.36 },
                    { x: 0.65, y: 0.36 },
                    { x: 0.5, y: 0.7 },
                  ]
                  setEmitterCount(3)
                }}
                className="text-mathua-muted hover:text-mathua-primary"
              >
                Triad (3)
              </button>
            </div>
            <label className="flex items-center gap-3 text-mathua-muted">
              <span className="tabular-nums">Wavelength {wavelength}px</span>
              <input
                type="range"
                min={14}
                max={48}
                step={2}
                value={wavelength}
                onChange={(e) => setWavelength(Number(e.target.value))}
                className="mathua-range w-28"
              />
            </label>
          </>
        )}
      </div>
    </section>
  )
}
