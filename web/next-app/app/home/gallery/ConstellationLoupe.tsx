'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Close, Search } from '../../../components/icons'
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
  const railRef = useRef<HTMLDivElement | null>(null)
  const [stars, setStars] = useState<ConceptStar[]>([])
  const [edges, setEdges] = useState<[number, number][]>([])
  const [filter, setFilter] = useState<string>('all')
  const [focused, setFocused] = useState<ConceptStar | null>(null)
  const [pinned, setPinned] = useState(false)
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)

  const pointerRef = useRef({ x: 0.64, y: 0.44, tx: 0.64, ty: 0.44, active: false, pinned: false })
  pointerRef.current.pinned = pinned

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

  const selectFilter = (domainId: string) => {
    setFilter(domainId)
    setPinned(false)
    pointerRef.current.active = false
    if (domainId === 'all' || stars.length === 0) return
    const matching = stars.filter((s) => s.domain === domainId)
    if (matching.length === 0) return
    const best = matching.reduce((a, b) => (b.importance > a.importance ? b : a), matching[0])
    pointerRef.current.tx = best.nx
    pointerRef.current.ty = best.ny
    setFocused(best)
  }

  const jumpToStar = (star: ConceptStar) => {
    if (filter !== 'all' && filter !== star.domain) {
      setFilter('all')
    }
    pointerRef.current.active = false
    pointerRef.current.tx = star.nx
    pointerRef.current.ty = star.ny
    setFocused(star)
    setPinned(true)
    setSearchOpen(false)
    setQuery('')
  }

  const scrollRail = (dir: -1 | 1) => {
    railRef.current?.scrollBy({ left: dir * 280, behavior: 'smooth' })
  }

  const searchMatches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || stars.length === 0) return []
    const hits: ConceptStar[] = []
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i]
      if (s.label.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) || domainLabel(s.domain).toLowerCase().includes(q)) {
        hits.push(s)
        if (hits.length >= 6) break
      }
    }
    return hits
  }, [query, stars])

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

      const p = pointerRef.current
      const driftX = p.active || p.pinned ? p.tx : p.tx + Math.sin(t * 0.4) * 0.015
      const driftY = p.active || p.pinned ? p.ty : p.ty + Math.cos(t * 0.35) * 0.015
      p.x += (driftX - p.x) * 0.14
      p.y += (driftY - p.y) * 0.14

      const lx = p.x * w
      const ly = p.y * h
      const loupeR = Math.min(144, Math.max(92, Math.min(w, h) * 0.25))

      ctx.fillStyle = dark ? '#0c0d0f' : '#f6f7f9'
      ctx.fillRect(0, 0, w, h)

      // Faint structural filaments across the starfield
      ctx.lineWidth = 0.65
      ctx.strokeStyle = dark ? 'rgba(130, 175, 220, 0.065)' : 'rgba(20, 45, 95, 0.10)'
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

      // Draw all 4,035 concepts as crisp circular stars with subtle glow on major hubs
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
        const isHub = matches && s.importance > 6
        const radius = matches ? (isHub ? (dark ? 1.55 : 1.75) : (dark ? 0.95 : 1.15)) : (dark ? 0.6 : 0.75)
        const col = matches ? domainColor(s.domain, dark ? 'dark' : 'light') : (dark ? '#7a8494' : '#8b95a5')

        if (isHub) {
          ctx.globalAlpha = dark ? 0.2 : 0.16
          ctx.fillStyle = col
          ctx.beginPath()
          ctx.arc(sx, sy, radius * 2.4, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.globalAlpha = matches ? twinkle * (dark ? 0.9 : 0.94) : (dark ? 0.12 : 0.26)
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(sx, sy, radius, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      if (!p.pinned && nearestIdx !== -1 && nearestIdx !== lastFocusIdx) {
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
        grad.addColorStop(0, '#111723')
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
          ctx.lineWidth = 1.35
          ctx.stroke()
        }
        for (const pre of centerStar.prereqs) drawLink(pre, dark ? 'rgba(232, 196, 136, 0.78)' : 'rgba(180, 118, 28, 0.78)')
        for (const nxt of centerStar.unlocks) drawLink(nxt, dark ? 'rgba(73, 166, 235, 0.88)' : 'rgba(37, 99, 235, 0.88)')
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
        ctx.arc(mx, my, isNearest ? 4.5 : 2.6, 0, Math.PI * 2)
        ctx.fillStyle = isNearest ? '#2d7be5' : col
        ctx.fill()

        if (isNearest) {
          ctx.beginPath()
          ctx.arc(mx, my, p.pinned ? 11 : 9, 0, Math.PI * 2)
          ctx.strokeStyle = p.pinned ? 'rgba(73, 166, 235, 0.95)' : 'rgba(73, 166, 235, 0.75)'
          ctx.lineWidth = p.pinned ? 1.5 : 1
          ctx.stroke()
        }

        const maxLabels = narrow ? 6 : 11
        if (placedBoxes.length < maxLabels) {
          const maxChars = narrow ? 16 : 25
          const text = star.label.length > maxChars ? star.label.slice(0, maxChars - 1) + '…' : star.label
          const tw = ctx.measureText(text).width + 6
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
              : (dark ? 'rgba(235, 238, 245, 0.86)' : 'rgba(18, 22, 28, 0.86)')
            ctx.fillText(text, tx, ty)
          }
        }
      }

      ctx.beginPath()
      ctx.arc(lx, ly, loupeR - 1.5, Math.PI * 1.12, Math.PI * 1.48)
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.88)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()

      const rings: [number, number, string][] = [
        [-1.3, 0, 'rgba(73, 166, 235, 0.65)'],
        [1.3, 0, 'rgba(232, 168, 73, 0.45)'],
        [0, 0, p.pinned ? '#49a6eb' : (dark ? 'rgba(255, 255, 255, 0.52)' : 'rgba(17, 18, 20, 0.46)')],
      ]
      for (const [ox, oy, stroke] of rings) {
        ctx.beginPath()
        ctx.arc(lx + ox, ly + oy, loupeR, 0, Math.PI * 2)
        ctx.strokeStyle = stroke
        ctx.lineWidth = p.pinned && ox === 0 ? 1.6 : 1.2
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
      {/* Scrollable 43-domain filter rail with explicit scroll controls and fade cue */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex min-w-0 flex-1 items-center gap-1">
          <button
            type="button"
            onClick={() => scrollRail(-1)}
            aria-label="Scroll domains left"
            className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center border border-mathua-division text-mathua-muted transition-colors hover:border-mathua-blue hover:text-mathua-primary sm:inline-flex"
          >
            <ChevronLeft size={14} />
          </button>

          <div className="relative min-w-0 flex-1">
            <div
              ref={railRef}
              className="flex min-w-0 flex-nowrap items-center gap-x-5 overflow-x-auto pb-1 pr-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-mathua-bg to-transparent"
            />
          </div>

          <button
            type="button"
            onClick={() => scrollRail(1)}
            aria-label="Scroll domains right"
            className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center border border-mathua-division text-mathua-muted transition-colors hover:border-mathua-blue hover:text-mathua-primary sm:inline-flex"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        <Link href="/graph" className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-mathua-blue hover:underline sm:ml-4">
          Open 3D graph ↗
        </Link>
      </div>

      {/* Full-bleed 4,035-concept starfield + chromatic loupe */}
      <CropFrame className="mt-6">
        <div
          className="relative h-[470px] w-full overflow-hidden sm:h-[560px]"
          onPointerMove={(e) => {
            if (pointerRef.current.pinned) return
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
            onClick={() => {
              if (!focused) return
              setPinned((prev) => {
                const next = !prev
                if (next) {
                  pointerRef.current.tx = focused.nx
                  pointerRef.current.ty = focused.ny
                }
                return next
              })
            }}
            aria-label="Interactive 4,035-concept constellation with chromatic magnifying loupe"
            className="block h-full w-full cursor-crosshair"
          />

          {/* Top-left inline concept search jump */}
          <div className="absolute left-3 top-3 z-20 w-[230px] sm:left-4 sm:top-4 sm:w-[270px]">
            <div className="flex items-center gap-2 border border-mathua-border bg-white/95 px-2.5 py-1.5 font-mono text-[11px] text-mathua-primary shadow-sm backdrop-blur-sm dark:bg-[#111318]/95">
              <Search size={13} className="shrink-0 text-mathua-muted" />
              <input
                type="text"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setSearchOpen(true)
                }}
                placeholder={`Jump to any of ${conceptCount.toLocaleString()}…`}
                aria-label="Search concepts in the constellation"
                className="min-w-0 flex-1 bg-transparent text-[11px] text-mathua-primary placeholder:text-mathua-muted focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setSearchOpen(false)
                  }}
                  aria-label="Clear concept search"
                  className="cursor-pointer text-mathua-muted hover:text-mathua-primary"
                >
                  <Close size={12} />
                </button>
              )}
            </div>

            {searchOpen && searchMatches.length > 0 && (
              <ul
                role="listbox"
                aria-label="Matching concepts"
                className="mt-1 border border-mathua-border-strong bg-white font-mono text-[11px] shadow-md dark:bg-[#14161c]"
              >
                {searchMatches.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => jumpToStar(item)}
                      className="flex w-full cursor-pointer items-baseline justify-between gap-2 border-b border-mathua-division px-2.5 py-2 text-left transition-colors last:border-b-0 hover:bg-mathua-surface"
                    >
                      <span className="truncate text-mathua-primary">{item.label}</span>
                      <span className="shrink-0 text-[9px] uppercase tracking-[0.12em] text-mathua-muted">
                        {domainLabel(item.domain)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Top-right legend & interaction hint */}
          <div className="pointer-events-none absolute right-4 top-3.5 hidden items-center gap-4 border border-mathua-division bg-white/90 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-mathua-muted backdrop-blur-sm dark:bg-[#111318]/90 md:flex">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#e8c488]" aria-hidden="true" />
              prereqs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-mathua-blue" aria-hidden="true" />
              unlocks
            </span>
            <span className="text-mathua-secondary">
              {pinned ? 'pinned · click to release' : 'click to pin'}
            </span>
          </div>

          {/* Bottom-left frosted specimen plate so bright stars never obscure typography */}
          {focused && (
            <div className="absolute bottom-3 left-3 z-10 max-w-[min(440px,calc(100%-24px))] border border-mathua-division bg-white/95 px-4 py-3 backdrop-blur-sm dark:bg-[#0e1015]/95 sm:bottom-5 sm:left-5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="text-mathua-blue">
                  {domainLabel(focused.domain)} · {focused.id}
                </span>
                {pinned && (
                  <button
                    type="button"
                    onClick={() => setPinned(false)}
                    className="cursor-pointer text-mathua-muted hover:text-mathua-primary"
                  >
                    unpin ✕
                  </button>
                )}
              </div>
              <div className="mt-1 font-serif text-xl font-medium leading-tight tracking-tight text-mathua-primary sm:text-3xl">
                {focused.label}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-mathua-secondary">
                <span>
                  <span className="text-mathua-muted">prereqs: </span>
                  {prereqNames.length > 0 ? prereqNames.join(', ') : 'entry node'}
                </span>
                <span>
                  <span className="text-mathua-muted">unlocks: </span>
                  {unlockNames.length > 0 ? unlockNames.join(', ') : 'capstone'}
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-4 border-t border-mathua-division pt-2 font-mono text-[10px]">
                <Link
                  href={`/learn?concept=${encodeURIComponent(focused.id)}`}
                  className="text-mathua-blue hover:underline"
                >
                  Open concept lesson ↗
                </Link>
                <span className="text-mathua-muted">
                  {focused.prereqs.length} in · {focused.unlocks.length} out
                </span>
              </div>
            </div>
          )}
        </div>
      </CropFrame>
    </section>
  )
}
