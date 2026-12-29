'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { CropFrame } from './CropFrame'

// Exact FSRS-6 curve constants mirrored from internal/fsrs/fsrs.go (fsrs==6.3.2 defaults)
const FSRS_W20 = 0.1542
const FSRS_DECAY = -FSRS_W20
const FSRS_FACTOR = Math.pow(0.9, 1 / FSRS_DECAY) - 1
const TARGET_RETENTION = 0.9

function retrievability(elapsedDays: number, stability: number): number {
  if (elapsedDays <= 0) return 1
  return Math.pow(1 + FSRS_FACTOR * (elapsedDays / Math.max(0.01, stability)), FSRS_DECAY)
}

interface ReviewPoint {
  day: number
  stability: number
  rating: 'initial' | 'good' | 'easy' | 'again'
}

const INITIAL_HISTORY: readonly ReviewPoint[] = [
  { day: 0, stability: 2.31, rating: 'initial' },
  { day: 3, stability: 8.6, rating: 'good' },
  { day: 12, stability: 25.4, rating: 'good' },
]

interface FireNode {
  id: string
  label: string
  tier: 0 | 1 | 2
  baseDueDays: number
  creditPerSolve: number
}

const FIRE_NODES: readonly FireNode[] = [
  { id: 'chain', label: 'Chain rule', tier: 0, baseDueDays: 1, creditPerSolve: 1.0 },
  { id: 'power', label: 'Power rule derivatives', tier: 1, baseDueDays: 2, creditPerSolve: 0.5 },
  { id: 'comp', label: 'Function composition', tier: 1, baseDueDays: 3, creditPerSolve: 0.5 },
  { id: 'const', label: 'Constant multiple rule', tier: 2, baseDueDays: 4, creditPerSolve: 0.25 },
  { id: 'deriv', label: 'Derivative as a limit', tier: 2, baseDueDays: 5, creditPerSolve: 0.25 },
]

type RetentionTab = 'fsrs' | 'fire'

export default function FsrsFireLab() {
  const [tab, setTab] = useState<RetentionTab>('fsrs')
  const [history, setHistory] = useState<ReviewPoint[]>([...INITIAL_HISTORY])
  const [fireSolves, setFireSolves] = useState(0)

  const latest = history[history.length - 1]
  const nextInterval = Math.max(1, Math.round(latest.stability))
  const nextDueDay = latest.day + nextInterval

  const recordReview = (rating: 'good' | 'easy' | 'again') => {
    setHistory((prev) => {
      const cur = prev[prev.length - 1]
      const dueDay = cur.day + Math.max(1, Math.round(cur.stability))
      let nextS: number
      if (rating === 'again') {
        nextS = Math.max(1.2, cur.stability * 0.28)
      } else if (rating === 'easy') {
        nextS = Math.min(365, cur.stability * 3.4)
      } else {
        nextS = Math.min(365, cur.stability * 2.55)
      }
      const next = [...prev, { day: dueDay, stability: Number(nextS.toFixed(1)), rating }]
      return next.length > 6 ? next.slice(next.length - 6) : next
    })
  }

  // Build crisp SVG forgetting-curve paths across all segments in the current history
  const chart = useMemo(() => {
    const W = 580
    const H = 236
    const padL = 48
    const padR = 20
    const padT = 18
    const padB = 34
    const plotW = W - padL - padR
    const plotH = H - padT - padB

    const maxDay = Math.max(60, Math.ceil((nextDueDay + nextInterval * 0.7) / 10) * 10)
    const xOf = (d: number) => padL + (d / maxDay) * plotW
    const yOf = (r: number) => padT + (1 - (r - 0.5) / 0.5) * plotH

    const segments: { path: string; area: string; isLatest: boolean }[] = []
    for (let i = 0; i < history.length; i++) {
      const seg = history[i]
      const endDay = i < history.length - 1 ? history[i + 1].day : maxDay
      const steps = 48
      const pts: string[] = []
      for (let s = 0; s <= steps; s++) {
        const d = seg.day + ((endDay - seg.day) * s) / steps
        const r = Math.max(0.5, retrievability(d - seg.day, seg.stability))
        pts.push(`${s === 0 ? 'M' : 'L'}${xOf(d).toFixed(1)},${yOf(r).toFixed(1)}`)
      }
      const path = pts.join(' ')
      const area = `${path} L${xOf(endDay).toFixed(1)},${yOf(0.5).toFixed(1)} L${xOf(seg.day).toFixed(1)},${yOf(0.5).toFixed(1)} Z`
      segments.push({ path, area, isLatest: i === history.length - 1 })
    }

    const ticks: number[] = []
    const step = maxDay <= 60 ? 15 : maxDay <= 120 ? 30 : 60
    for (let d = 0; d <= maxDay; d += step) ticks.push(d)

    return { W, H, padL, padR, padT, padB, plotW, plotH, maxDay, xOf, yOf, segments, ticks }
  }, [history, nextDueDay, nextInterval])

  return (
    <section
      id="spaced-repetition"
      aria-labelledby="retention-heading"
      className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2" role="tablist" aria-label="Retention engine mode">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'fsrs'}
            onClick={() => setTab('fsrs')}
            className={`cursor-pointer border-b-2 pb-1 font-serif text-lg tracking-tight transition-colors sm:text-2xl ${
              tab === 'fsrs'
                ? 'border-mathua-blue text-mathua-primary'
                : 'border-transparent text-mathua-muted hover:text-mathua-primary'
            }`}
          >
            FSRS-6 Spaced Repetition
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'fire'}
            onClick={() => setTab('fire')}
            className={`cursor-pointer border-b-2 pb-1 font-serif text-lg tracking-tight transition-colors sm:text-2xl ${
              tab === 'fire'
                ? 'border-mathua-blue text-mathua-primary'
                : 'border-transparent text-mathua-muted hover:text-mathua-primary'
            }`}
          >
            FIRe Implicit Repetition
          </button>
        </div>

        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
          {tab === 'fsrs'
            ? '90% target retention · 70/30 review balance'
            : 'Fractional credit flows backward through prerequisites'}
        </span>
      </div>

      <CropFrame className="mt-6">
        {tab === 'fsrs' ? (
          <div className="grid gap-10 border border-mathua-division bg-mathua-surface p-6 sm:p-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
            {/* Left: Interactive FSRS-6 Forgetting Curve */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="retention-heading" className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                  Live FSRS-6 forgetting curve · <span className="normal-case tracking-normal">R(t) = (1 + f · t / S)⁻ʷ²⁰</span>
                </h2>
                <span className="font-mono text-[10px] text-mathua-muted">
                  w₂₀ = {FSRS_W20} · target {Math.round(TARGET_RETENTION * 100)}%
                </span>
              </div>

              <div className="mt-4 w-full overflow-hidden border border-mathua-division bg-mathua-bg p-3 sm:p-4">
                <svg
                  viewBox={`0 0 ${chart.W} ${chart.H}`}
                  role="img"
                  aria-label="FSRS-6 forgetting curve showing memory stability expanding after each spaced review"
                  className="block h-auto w-full"
                >
                  {/* Horizontal gridlines: 100%, 90% target, 70%, 50% */}
                  {[1.0, 0.9, 0.7, 0.5].map((r) => {
                    const y = chart.yOf(r)
                    const isTarget = r === 0.9
                    return (
                      <g key={r}>
                        <line
                          x1={chart.padL}
                          x2={chart.W - chart.padR}
                          y1={y}
                          y2={y}
                          stroke={isTarget ? 'var(--accent-blue)' : 'var(--border)'}
                          strokeWidth={isTarget ? 1.2 : 0.75}
                          strokeDasharray={isTarget ? '4 4' : undefined}
                          opacity={isTarget ? 0.85 : 0.45}
                        />
                        <text
                          x={chart.padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fill={isTarget ? 'var(--accent-blue)' : 'var(--text-muted)'}
                          fontSize="12"
                          fontFamily="var(--font-jetbrains-mono), monospace"
                        >
                          {Math.round(r * 100)}%
                        </text>
                      </g>
                    )
                  })}

                  {/* X-axis day ticks */}
                  {chart.ticks.map((d) => (
                    <text
                      key={d}
                      x={chart.xOf(d)}
                      y={chart.H - 10}
                      textAnchor="middle"
                      fill="var(--text-muted)"
                      fontSize="12"
                      fontFamily="var(--font-jetbrains-mono), monospace"
                    >
                      Day {d}
                    </text>
                  ))}

                  {/* Curve segments */}
                  {chart.segments.map((seg, idx) => (
                    <g key={idx}>
                      <path
                        d={seg.area}
                        fill="var(--accent-blue)"
                        opacity={seg.isLatest ? 0.14 : 0.05}
                      />
                      <path
                        d={seg.path}
                        fill="none"
                        stroke="var(--accent-blue)"
                        strokeWidth={seg.isLatest ? 2.2 : 1.5}
                        opacity={seg.isLatest ? 1 : 0.55}
                      />
                    </g>
                  ))}

                  {/* Review event dots */}
                  {history.map((pt, idx) => (
                    <circle
                      key={idx}
                      cx={chart.xOf(pt.day)}
                      cy={chart.yOf(1.0)}
                      r={idx === history.length - 1 ? 4.5 : 3}
                      fill={pt.rating === 'again' ? 'var(--accent-red)' : 'var(--accent-blue)'}
                    />
                  ))}

                  {/* Next scheduled review point on the 90% retention threshold */}
                  {nextDueDay <= chart.maxDay && (
                    <g>
                      <line
                        x1={chart.xOf(nextDueDay)}
                        x2={chart.xOf(nextDueDay)}
                        y1={chart.yOf(0.9)}
                        y2={chart.yOf(0.5)}
                        stroke="var(--accent-blue)"
                        strokeWidth={1}
                        strokeDasharray="2 3"
                        opacity={0.7}
                      />
                      <circle
                        cx={chart.xOf(nextDueDay)}
                        cy={chart.yOf(0.9)}
                        r={5}
                        fill="var(--bg)"
                        stroke="var(--accent-blue)"
                        strokeWidth={2}
                      />
                    </g>
                  )}
                </svg>
              </div>

              {/* Interactive FSRS-6 review simulator buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => recordReview('good')}
                  className="min-h-[38px] cursor-pointer bg-mathua-blue px-3.5 font-medium text-white transition-colors hover:bg-mathua-blue-hover dark:text-[#0c0d0f]"
                >
                  Recall · Good
                </button>
                <button
                  type="button"
                  onClick={() => recordReview('easy')}
                  className="min-h-[38px] cursor-pointer border border-mathua-border bg-mathua-bg px-3.5 text-mathua-primary transition-colors hover:border-mathua-blue hover:text-mathua-blue"
                >
                  Recall · Easy
                </button>
                <button
                  type="button"
                  onClick={() => recordReview('again')}
                  className="min-h-[38px] cursor-pointer border border-mathua-border bg-mathua-bg px-3.5 text-mathua-secondary transition-colors hover:border-mathua-red hover:text-mathua-red"
                >
                  Lapse · Again
                </button>
                <button
                  type="button"
                  onClick={() => setHistory([...INITIAL_HISTORY])}
                  className="min-h-[38px] cursor-pointer px-2.5 text-mathua-muted transition-colors hover:text-mathua-primary"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Right: Telemetry + plain-language explanation */}
            <div className="flex flex-col justify-between border-t border-mathua-division pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 font-mono">
                  <div className="border border-mathua-division bg-mathua-bg p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-mathua-muted">Stability S</p>
                    <p className="mt-1 text-xl font-medium text-mathua-primary">{latest.stability.toFixed(1)}d</p>
                  </div>
                  <div className="border border-mathua-division bg-mathua-bg p-3.5">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-mathua-muted">Next due</p>
                    <p className="mt-1 text-xl font-medium text-mathua-blue">Day {nextDueDay}</p>
                  </div>
                </div>

                <div className="space-y-3 font-mono text-xs leading-relaxed text-mathua-secondary">
                  <p>
                    <span className="font-medium text-mathua-primary">Evidence decides acquisition; FSRS-6 decides retention.</span>{' '}
                    Every mastered concept gets its own stability curve in days so reviews return right before your recall probability dips below 90%.
                  </p>
                  <p>
                    <span className="font-medium text-mathua-primary">70/30 session balance.</span>{' '}
                    Mathua mixes roughly 70% new or practicing concepts with 30% due reviews, and decayed concepts return immediately without re-locking your graph.
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setTab('fire')}
                  className="cursor-pointer text-mathua-blue hover:underline"
                >
                  See how FIRe skips redundant reviews →
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-10 border border-mathua-division bg-mathua-surface p-6 sm:p-10 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
            {/* Left: Interactive FIRe Fractional Implicit Repetition Cascade */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="retention-heading" className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                  FIRe · Fractional Implicit Repetition cascade
                </h2>
                <span className="font-mono text-[10px] text-mathua-muted">
                  {fireSolves === 0
                    ? 'click below to propagate credit'
                    : `${fireSolves} downstream solve${fireSolves > 1 ? 's' : ''} banked`}
                </span>
              </div>

              <div className="mt-4 space-y-3 border border-mathua-division bg-mathua-bg p-4 sm:p-5">
                {[0, 1, 2].map((tier) => {
                  const nodes = FIRE_NODES.filter((n) => n.tier === tier)
                  const tierLabel =
                    tier === 0
                      ? 'Active concept you solve'
                      : tier === 1
                        ? '↓ Direct prerequisites (×0.50 implicit credit)'
                        : '↓ Deeper foundations (×0.25 implicit credit)'
                  return (
                    <div key={tier}>
                      <p
                        className={`font-mono text-[10px] uppercase tracking-[0.15em] ${
                          tier > 0 && fireSolves > 0 ? 'text-mathua-blue' : 'text-mathua-muted'
                        }`}
                      >
                        {tierLabel}
                      </p>
                      <div className={`mt-2 grid gap-2.5 ${nodes.length > 1 ? 'sm:grid-cols-2' : ''}`}>
                        {nodes.map((node) => {
                          const credit = Number((fireSolves * node.creditPerSolve).toFixed(2))
                          const boostedDue = Math.round(node.baseDueDays + credit * (tier === 0 ? 5 : 10))
                          const active = fireSolves > 0
                          return (
                            <div
                              key={node.id}
                              className={`flex items-center justify-between gap-3 border px-3.5 py-2.5 font-mono text-xs transition-[border-color] ${
                                active
                                  ? 'border-mathua-blue bg-mathua-surface'
                                  : 'border-mathua-division bg-mathua-surface'
                              }`}
                            >
                              <span className="text-mathua-primary">{node.label}</span>
                              <span className="shrink-0 text-[11px]">
                                {active ? (
                                  <span className="text-mathua-blue">
                                    +{credit} rep · due in {boostedDue}d
                                  </span>
                                ) : (
                                  <span className="text-mathua-muted">due in {node.baseDueDays}d</span>
                                )}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => setFireSolves((n) => Math.min(4, n + 1))}
                  className="min-h-[38px] cursor-pointer bg-mathua-blue px-4 font-medium text-white transition-colors hover:bg-mathua-blue-hover dark:text-[#0c0d0f]"
                >
                  Solve a Chain rule problem →
                </button>
                <button
                  type="button"
                  onClick={() => setFireSolves(0)}
                  className="min-h-[38px] cursor-pointer px-3 text-mathua-muted transition-colors hover:text-mathua-primary"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Right: Why FIRe matters */}
            <div className="flex flex-col justify-between border-t border-mathua-division pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <div className="space-y-4 font-mono text-xs leading-relaxed text-mathua-secondary">
                <p className="text-[10px] uppercase tracking-[0.18em] text-mathua-muted">
                  No redundant flashcard grind
                </p>
                <p>
                  <span className="font-medium text-mathua-primary">Harder problems exercise their prerequisites.</span>{' '}
                  When you pass Chain rule, you already used Power rule and Function composition — so FIRe flows fractional repetition credit backward down the prerequisite graph.
                </p>
                <p>
                  <span className="font-medium text-mathua-primary">Schedules extend without faking mastery.</span>{' '}
                  Banked implicit credit refreshes FSRS-6 review due dates on mastered foundations while never forging XP or mastery evidence. Explicit reviews always take precedence.
                </p>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
                <Link href="/how-it-works" className="text-mathua-blue hover:underline">
                  Read the full engine architecture →
                </Link>
              </div>
            </div>
          </div>
        )}
      </CropFrame>
    </section>
  )
}
