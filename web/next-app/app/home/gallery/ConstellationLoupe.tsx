'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTheme } from '../../../hooks/useTheme'
import { DOMAIN_ORDER, domainColor, domainLabel } from '../../../lib/graphDomains'
import { conceptCount } from '../data'
import { CropFrame } from './CropFrame'

interface ConceptStar {
  index: number
  id: string
  label: string
  domain: string
  importance: number
  nx: number
  ny: number
  prereqs: number[]
  unlocks: number[]
}

// Derive all domain filters from the canonical DOMAIN_ORDER authority so no domain is omitted.
const DOMAIN_FILTERS = [
  { id: 'all', label: `All ${conceptCount.toLocaleString()}` },
  ...DOMAIN_ORDER.map((id) => ({ id, label: domainLabel(id) })),
] as const

export default function ConstellationLoupe() {
  const { theme } = useTheme()
  const dark = theme !== 'light'
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [stars, setStars] = useState<ConceptStar[]>([])
  const [edges, setEdges] = useState<[number, number][]>([])
  const [filter, setFilter] = useState<string>('all')
  const [focused, setFocused] = useState<ConceptStar | null>(null)

  const pointerRef = useRef({ x: 0.64, y: 0.44, tx: 0.64, ty: 0.44, active: false })

  useEffect(() => {
    let alive = true
    Promise.all([
      fetch('/data/concepts.graph.json').then((r) => r.json()),
      fetch('/data/concepts.positions.json').then((r) => r.json()),
    ])
      .then(
        ([graph, positions]: [
          { nodes: [string, string, string, number][]; edges: [number, number][] },
          Record<string, [number, number, number]>,
        ]) => {
          if (!alive) return
          let minX = Infinity
          let maxX = -Infinity
          let minY = Infinity
          let maxY = -Infinity

          const rawPts: [number, number][] = graph.nodes.map(([id], idx) => {
            const pos = positions[id]
            // Project 3D coordinates slightly tilted so clusters form an organic constellation
            const px = pos ? pos[0] * 0.92 + pos[2] * 0.38 : Math.cos(idx * 2.399) * 8
            const py = pos ? pos[1] * 0.94 - pos[2] * 0.24 : Math.sin(idx * 2.399) * 8
            if (px < minX) minX = px
            if (px > maxX) maxX = px
            if (py < minY) minY = py
            if (py > maxY) maxY = py
            return [px, py]
          })

          const spanX = Math.max(1e-3, maxX - minX)
          const spanY = Math.max(1e-3, maxY - minY)

          const built: ConceptStar[] = graph.nodes.map(([id, label, domain, importance], idx) => ({
            index: idx,
            id,
            label,
            domain,
            importance,
            nx: 0.08 + ((rawPts[idx][0] - minX) / spanX) * 0.84,
            ny: 0.1 + ((rawPts[idx][1] - minY) / spanY) * 0.8,
            prereqs: [],
            unlocks: [],
          }))

          for (const [src, dst] of graph.edges) {
            if (built[src] && built[dst]) {
              built[dst].prereqs.push(src)
              built[src].unlocks.push(dst)
            }
          }

          setStars(built)
          setEdges(graph.edges)
          // Seed initial spotlight on a famous high-importance concept
          const seed =
            built.find((s) => s.domain === 'calc1' && s.prereqs.length > 0 && s.unlocks.length > 0) ??
            built[Math.floor(built.length / 2)]
          if (seed) {
            setFocused(seed)
            pointerRef.current.x = seed.nx
            pointerRef.current.y = seed.ny
            pointerRef.current.tx = seed.nx
            pointerRef.current.ty = seed.ny
          }
        },
      )
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // When a domain filter is clicked, glide the magnifying loupe right into that cluster
  const selectFilter = (domainId: string) => {
    setFilter(domainId)
    pointerRef.current.active = false
    if (domainId === 'all' || stars.length === 0) return
    const matching = stars.filter((s) => s.domain === domainId)
    if (matching.length === 0) return
    const best = matching.reduce((a, b) => (b.importance > a.importance ? b : a), matching[0])
    pointerRef.current.tx = best.nx
    pointerRef.current.ty = best.ny
    setFocused(best)
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || stars.length === 0) return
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
    let lastFocusIdx = -1
    const start = performance.now()

    const draw = (now: number) => {
      raf = requestAnimationFrame(draw)
      if (!visible) return

      const t = (now - start) / 1000
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(320, Math.round(rect.width))
      const h = Math.max(360, Math.round(rect.height))
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Smooth spring follow for the loupe
      const p = pointerRef.current
      const driftX = p.active ? p.tx : p.tx + Math.sin(t * 0.4) * 0.015
      const driftY = p.active ? p.ty : p.ty + Math.cos(t * 0.35) * 0.015
      p.x += (driftX - p.x) * 0.14
      p.y += (driftY - p.y) * 0.14

      const lx = p.x * w
      const ly = p.y * h
      const loupeR = Math.min(138, Math.max(88, Math.min(w, h) * 0.24))

      // Exact Mathua ground: dark #0c0d0f or crisp light #f6f7f9
      ctx.fillStyle = dark ? '#0c0d0f' : '#f6f7f9'
      ctx.fillRect(0, 0, w, h)

      // Faint structural filaments across the starfield
      ctx.lineWidth = 0.65
      ctx.strokeStyle = dark ? 'rgba(130, 175, 220, 0.06)' : 'rgba(20, 45, 95, 0.10)'
      ctx.beginPath()
      for (let i = 0; i < edges.length; i += 4) {
        const [a, b] = edges[i]
        const sa = stars[a]
        const sb = stars[b]
        if (!sa || !sb) continue
        if (filter !== 'all' && sa.domain !== filter && sb.domain !== filter) continue
        ctx.moveTo(sa.nx * w, sa.ny * h)
        ctx.lineTo(sb.nx * w, sb.ny * h)
      }
      ctx.stroke()

      // Draw all 4,035 concepts as crisp points (richer contrast in light mode so never washed out)
      let nearestIdx = -1
      let nearestDist = Infinity
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        const sx = s.nx * w
        const sy = s.ny * h
        const matches = filter === 'all' || s.domain === filter
        const d2 = (sx - lx) * (sx - lx) + (sy - ly) * (sy - ly)
        if (matches && d2 < nearestDist) {
          nearestDist = d2
          nearestIdx = i
        }
        const twinkle = 0.78 + 0.22 * Math.sin(t * 1.8 + i * 0.37)
        const baseR = matches ? (s.importance > 6 ? (dark ? 1.9 : 2.3) : (dark ? 1.2 : 1.55)) : (dark ? 0.8 : 1.0)
        ctx.globalAlpha = matches ? twinkle * (dark ? 0.88 : 0.92) : (dark ? 0.12 : 0.26)
        ctx.fillStyle = matches ? domainColor(s.domain, dark ? 'dark' : 'light') : (dark ? '#7a8494' : '#8b95a5')
        ctx.fillRect(sx - baseR * 0.5, sy - baseR * 0.5, baseR, baseR)
      }
      ctx.globalAlpha = 1

      if (nearestIdx !== -1 && nearestIdx !== lastFocusIdx) {
        lastFocusIdx = nearestIdx
        setFocused(stars[nearestIdx])
      }

      // Draw circular Chromatic Magnifying Loupe
      ctx.save()
      ctx.beginPath()
      ctx.arc(lx, ly, loupeR, 0, Math.PI * 2)
      ctx.clip()

      const grad = ctx.createRadialGradient(lx - loupeR * 0.25, ly - loupeR * 0.25, loupeR * 0.1, lx, ly, loupeR)
      if (dark) {
        grad.addColorStop(0, '#101520')
        grad.addColorStop(1, '#08090c')
      } else {
        grad.addColorStop(0, '#ffffff')
        grad.addColorStop(1, '#eef1f6')
      }
      ctx.fillStyle = grad
      ctx.fillRect(lx - loupeR, ly - loupeR, loupeR * 2, loupeR * 2)

      const zoom = 3.0
      const inLens: { star: ConceptStar; mx: number; my: number; dist: number }[] = []
      const searchR = loupeR / zoom + 16
      const searchR2 = searchR * searchR
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i]
        const dx = s.nx * w - lx
        const dy = s.ny * h - ly
        if (dx * dx + dy * dy > searchR2) continue
        if (filter !== 'all' && s.domain !== filter) continue
        const mx = lx + dx * zoom
        const my = ly + dy * zoom
        inLens.push({ star: s, mx, my, dist: Math.hypot(dx, dy) })
      }

      if (nearestIdx !== -1) {
        const centerStar = stars[nearestIdx]
        const cx = lx + (centerStar.nx * w - lx) * zoom
        const cy = ly + (centerStar.ny * h - ly) * zoom
        const drawLink = (otherIdx: number, color: string) => {
          const other = stars[otherIdx]
          if (!other) return
          const ox = lx + (other.nx * w - lx) * zoom
          const oy = ly + (other.ny * h - ly) * zoom
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          ctx.lineTo(ox, oy)
          ctx.strokeStyle = color
          ctx.lineWidth = 1.25
          ctx.stroke()
        }
        for (const pre of centerStar.prereqs) drawLink(pre, dark ? 'rgba(232, 196, 136, 0.72)' : 'rgba(180, 118, 28, 0.75)')
        for (const nxt of centerStar.unlocks) drawLink(nxt, dark ? 'rgba(73, 166, 235, 0.85)' : 'rgba(37, 99, 235, 0.85)')
      }

      inLens.sort((a, b) => a.dist - b.dist)
      const placedBoxes: [number, number, number, number][] = []
      const narrow = w < 520
      ctx.font = narrow ? '10px "JetBrains Mono", monospace' : '11px "JetBrains Mono", monospace'
      ctx.textBaseline = 'middle'

      for (let i = 0; i < inLens.length; i++) {
        const { star, mx, my } = inLens[i]
        const isNearest = star.index === nearestIdx
        const col = domainColor(star.domain, dark ? 'dark' : 'light')

        ctx.beginPath()
        ctx.arc(mx, my, isNearest ? 4.5 : 2.5, 0, Math.PI * 2)
        ctx.fillStyle = isNearest ? '#2d7be5' : col
        ctx.fill()

        if (isNearest) {
          ctx.beginPath()
          ctx.arc(mx, my, 9, 0, Math.PI * 2)
          ctx.strokeStyle = 'rgba(73, 166, 235, 0.75)'
          ctx.lineWidth = 1
          ctx.stroke()
        }

        const maxLabels = narrow ? 6 : 11
        if (placedBoxes.length < maxLabels) {
          const maxChars = narrow ? 16 : 25
          const text = star.label.length > maxChars ? star.label.slice(0, maxChars - 1) + '…' : star.label
          const tw = ctx.measureText(text).width + 6
          // Flip label to left side of node if placing it to the right would clip the circular rim
          const placeLeft = mx + 8 + tw > lx + loupeR - 8
          const tx = placeLeft ? mx - 8 - tw + 6 : mx + 8
          const ty = my
          const box: [number, number, number, number] = [tx, ty - 7, tx + tw, ty + 7]
          const insideRim = tx > lx - loupeR + 8 && tx + tw < lx + loupeR - 6
          const collides = placedBoxes.some(
            ([x0, y0, x1, y1]) => !(box[2] < x0 || box[0] > x1 || box[3] < y0 || box[1] > y1),
          )
          if ((insideRim && !collides) || isNearest) {
            placedBoxes.push(box)
            ctx.fillStyle = isNearest
              ? (dark ? '#ffffff' : '#0c0d0f')
              : (dark ? 'rgba(235, 238, 245, 0.84)' : 'rgba(18, 22, 28, 0.85)')
            ctx.fillText(text, tx, ty)
          }
        }
      }

      ctx.beginPath()
      ctx.arc(lx, ly, loupeR - 1.5, Math.PI * 1.12, Math.PI * 1.48)
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.85)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()

      const rings: [number, number, string][] = [
        [-1.3, 0, 'rgba(73, 166, 235, 0.62)'],
        [1.3, 0, 'rgba(232, 168, 73, 0.45)'],
        [0, 0, dark ? 'rgba(255, 255, 255, 0.5)' : 'rgba(17, 18, 20, 0.45)'],
      ]
      for (const [ox, oy, stroke] of rings) {
        ctx.beginPath()
        ctx.arc(lx + ox, ly + oy, loupeR, 0, Math.PI * 2)
        ctx.strokeStyle = stroke
        ctx.lineWidth = 1.2
        ctx.stroke()
      }

      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.38)' : 'rgba(17,18,20,0.38)'
      ctx.lineWidth = 1
      const tickGap = 7
      const tickLen = 10
      ctx.beginPath()
      ctx.moveTo(lx, ly - loupeR - tickGap)
      ctx.lineTo(lx, ly - loupeR - tickGap - tickLen)
      ctx.moveTo(lx, ly + loupeR + tickGap)
      ctx.lineTo(lx, ly + loupeR + tickGap + tickLen)
      ctx.moveTo(lx - loupeR - tickGap, ly)
      ctx.lineTo(lx - loupeR - tickGap - tickLen, ly)
      ctx.moveTo(lx + loupeR + tickGap, ly)
      ctx.lineTo(lx + loupeR + tickGap + tickLen, ly)
      ctx.stroke()
    }

    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      io?.disconnect()
    }
  }, [stars, edges, filter, dark])

  const prereqNames = useMemo(
    () => (focused ? focused.prereqs.slice(0, 3).map((i) => stars[i]?.label).filter(Boolean) : []),
    [focused, stars],
  )
  const unlockNames = useMemo(
    () => (focused ? focused.unlocks.slice(0, 3).map((i) => stars[i]?.label).filter(Boolean) : []),
    [focused, stars],
  )

  return (
    <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24">
      {/* Minimal domain mood bar — single horizontally scrollable rail covering every domain */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-baseline sm:justify-between">
        <div
          className="flex min-w-0 flex-1 flex-nowrap items-center gap-x-5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Filter constellation by domain"
        >
          {DOMAIN_FILTERS.map((item) => {
            const active = filter === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectFilter(item.id)}
                className={`shrink-0 cursor-pointer whitespace-nowrap border-b-2 pb-0.5 font-serif text-base tracking-tight transition-colors sm:text-xl ${
                  active
                    ? 'border-mathua-blue text-mathua-primary'
                    : 'border-transparent text-mathua-muted hover:text-mathua-primary'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </div>
        <Link href="/graph" className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-mathua-blue hover:underline">
          Open 3D graph ↗
        </Link>
      </div>

      {/* Full-bleed 4,035-concept starfield + chromatic loupe */}
      <CropFrame className="mt-6">
        <div
          className="relative h-[460px] w-full overflow-hidden sm:h-[560px]"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect()
            pointerRef.current.active = true
            pointerRef.current.tx = Math.min(0.95, Math.max(0.05, (e.clientX - rect.left) / rect.width))
            pointerRef.current.ty = Math.min(0.95, Math.max(0.05, (e.clientY - rect.top) / rect.height))
          }}
          onPointerLeave={() => {
            pointerRef.current.active = false
          }}
        >
          <canvas
            ref={canvasRef}
            aria-label="Interactive 4,035-concept constellation with chromatic magnifying loupe"
            className="block h-full w-full cursor-crosshair"
          />

          {/* Bottom-left giant specimen overlay (Bleed Fonts specimen feel) */}
          {focused && (
            <div className="pointer-events-none absolute bottom-5 left-5 max-w-[420px] sm:bottom-7 sm:left-7">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-blue">
                {domainLabel(focused.domain)} · {focused.id}
              </div>
              <div className="mt-1 font-serif text-2xl font-medium leading-tight tracking-tight text-mathua-primary sm:text-4xl">
                {focused.label}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-mathua-secondary">
                <span>
                  <span className="text-mathua-muted">prereqs: </span>
                  {prereqNames.length > 0 ? prereqNames.join(', ') : 'entry node'}
                </span>
                <span>
                  <span className="text-mathua-muted">unlocks: </span>
                  {unlockNames.length > 0 ? unlockNames.join(', ') : 'capstone'}
                </span>
              </div>
            </div>
          )}

          <div className="pointer-events-none absolute right-5 top-4 font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
            {stars.length > 0 ? `${stars.length.toLocaleString()} live concepts · sweep loupe to inspect` : `loading ${conceptCount.toLocaleString()} concepts…`}
          </div>
        </div>
      </CropFrame>
    </section>
  )
}
