'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceDot,
  ReferenceLine,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  type ChartConfig,
} from '../../../components/ui/chart'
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

interface CurveDatum {
  day: number
  displayDay: number
  withFsrs: number
  noReview: number
  stability: number
  elapsedSinceReview: number
  eventLabel?: string
  isPreReview?: boolean
}

const INITIAL_HISTORY: readonly ReviewPoint[] = [
  { day: 0, stability: 2.31, rating: 'initial' },
  { day: 3, stability: 8.6, rating: 'good' },
  { day: 12, stability: 25.4, rating: 'good' },
]

const RATING_LABEL: Record<ReviewPoint['rating'], string> = {
  initial: 'Initial mastery',
  good: 'Review · Good',
  easy: 'Review · Easy',
  again: 'Lapse · Again',
}

const FSRS_CHART_CONFIG: ChartConfig = {
  withFsrs: {
    label: 'With FSRS-6',
    color: 'var(--accent-blue)',
  },
  noReview: {
    label: 'Without review',
    color: 'var(--text-muted)',
  },
}

interface FireNode {
  id: string
  label: string
  shortLabel: string
  tier: 0 | 1 | 2
  baseDueDays: number
  creditPerSolve: number
}

interface FireBarDatum {
  id: string
  label: string
  shortLabel: string
  tier: 0 | 1 | 2
  tierLabel: string
  multiplier: string
  baseDays: number
  fireGainDays: number
  totalDays: number
  credit: number
}

const FIRE_NODES: readonly FireNode[] = [
  { id: 'chain', label: 'Chain rule', shortLabel: 'Chain rule', tier: 0, baseDueDays: 1, creditPerSolve: 1.0 },
  { id: 'power', label: 'Power rule derivatives', shortLabel: 'Power rule', tier: 1, baseDueDays: 2, creditPerSolve: 0.5 },
  { id: 'comp', label: 'Function composition', shortLabel: 'Composition', tier: 1, baseDueDays: 3, creditPerSolve: 0.5 },
  { id: 'const', label: 'Constant multiple rule', shortLabel: 'Const. multiple', tier: 2, baseDueDays: 4, creditPerSolve: 0.25 },
  { id: 'deriv', label: 'Derivative as a limit', shortLabel: 'Limit def.', tier: 2, baseDueDays: 5, creditPerSolve: 0.25 },
]

const FIRE_CHART_CONFIG: ChartConfig = {
  baseDays: {
    label: 'Base FSRS-6 interval',
    color: 'var(--border-strong)',
  },
  fireGainDays: {
    label: 'FIRe implicit extension',
    color: 'var(--accent-blue)',
  },
}

function FsrsHoverTooltip({
  active,
  payload,
  nextDueDay,
}: Partial<TooltipContentProps<number, string>> & { nextDueDay: number }) {
  if (!active || !payload?.length) return null
  const datum = payload[0]?.payload as CurveDatum | undefined
  if (!datum) return null

  const gain = Number((datum.withFsrs - datum.noReview).toFixed(1))
  const isDue = datum.withFsrs <= TARGET_RETENTION * 100 + 0.05
  const statusText = datum.eventLabel
    ? datum.eventLabel
    : datum.displayDay === nextDueDay
      ? 'Next scheduled review'
      : isDue
        ? 'Below 90% · review due'
        : 'Above 90% target'

  return (
    <div className="min-w-[228px] border border-mathua-border-strong bg-white p-3 font-mono text-[11px] text-mathua-primary shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:bg-[#181a20] dark:shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
      <div className="flex items-center justify-between gap-3 border-b border-mathua-division pb-2">
        <span className="font-medium text-mathua-primary">Day {datum.displayDay}</span>
        <span
          className={`text-[10px] uppercase tracking-[0.12em] ${
            datum.eventLabel?.includes('Lapse')
              ? 'text-mathua-red'
              : isDue
                ? 'text-mathua-secondary'
                : 'text-mathua-blue'
          }`}
        >
          {statusText}
        </span>
      </div>

      <div className="mt-2 space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-mathua-secondary">
            <span className="inline-block h-2 w-2 bg-mathua-blue" aria-hidden="true" />
            With FSRS-6
          </span>
          <span className="font-medium tabular-nums text-mathua-primary">{datum.withFsrs.toFixed(1)}%</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-mathua-muted">
            <span
              className="inline-block h-0 w-2.5 border-t border-dashed border-mathua-muted"
              aria-hidden="true"
            />
            Without review
          </span>
          <span className="tabular-nums text-mathua-muted">{datum.noReview.toFixed(1)}%</span>
        </div>
      </div>

      <div className="mt-2.5 space-y-1 border-t border-mathua-division pt-2 text-[10px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-mathua-muted">Retention saved</span>
          <span className={`tabular-nums font-medium ${gain > 0 ? 'text-mathua-blue' : 'text-mathua-muted'}`}>
            {gain > 0 ? `+${gain.toFixed(1)}%` : `${gain.toFixed(1)}%`}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-mathua-muted">Active stability S</span>
          <span className="tabular-nums text-mathua-secondary">{datum.stability.toFixed(1)}d</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-mathua-muted">Since last review</span>
          <span className="tabular-nums text-mathua-secondary">{datum.elapsedSinceReview}d</span>
        </div>
      </div>
    </div>
  )
}

function FireHoverTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload?.length) return null
  const datum = payload[0]?.payload as FireBarDatum | undefined
  if (!datum) return null

  return (
    <div className="min-w-[236px] border border-mathua-border-strong bg-white p-3 font-mono text-[11px] text-mathua-primary shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:bg-[#181a20] dark:shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
      <div className="border-b border-mathua-division pb-2">
        <p className="font-medium text-mathua-primary">{datum.label}</p>
        <p className="mt-0.5 text-[10px] uppercase tracking-[0.12em] text-mathua-muted">
          {datum.tierLabel} · {datum.multiplier}
        </p>
      </div>
      <div className="mt-2 space-y-1.5 text-[10px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-mathua-muted">Base FSRS-6 due</span>
          <span className="tabular-nums text-mathua-secondary">in {datum.baseDays}d</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-mathua-muted">Implicit credit</span>
          <span className="tabular-nums text-mathua-blue">
            {datum.credit > 0 ? `+${datum.credit} rep` : '0 rep'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-mathua-muted">FIRe extension</span>
          <span className="tabular-nums font-medium text-mathua-blue">
            {datum.fireGainDays > 0 ? `+${datum.fireGainDays}d (due in ${datum.totalDays}d)` : 'click Solve below'}
          </span>
        </div>
      </div>
      <p className="mt-2 border-t border-mathua-division pt-2 text-[10px] text-mathua-muted">
        Extends review schedule only · never forges XP or mastery.
      </p>
    </div>
  )
}

type RetentionTab = 'fsrs' | 'fire'

export default function FsrsFireLab() {
  const [tab, setTab] = useState<RetentionTab>('fsrs')
  const [history, setHistory] = useState<ReviewPoint[]>([...INITIAL_HISTORY])
  const [fireSolves, setFireSolves] = useState(1)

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

  const { series, maxDay, ticks, gainAtDueDay } = useMemo(() => {
    const initialS = history[0]?.stability ?? 2.31
    const horizon = Math.max(60, Math.ceil((nextDueDay + Math.max(12, nextInterval * 0.45)) / 10) * 10)
    const stepDays = horizon <= 90 ? 1 : horizon <= 180 ? 2 : 3
    const pts: CurveDatum[] = []

    for (let i = 0; i < history.length; i++) {
      const seg = history[i]
      const endDay = i < history.length - 1 ? history[i + 1].day : horizon

      // Right before a new review, drop a pre-review point so the chart draws
      // a sharp sawtooth jump back to 100% without spline overshoot.
      if (i > 0) {
        const prevSeg = history[i - 1]
        const preDay = Math.max(prevSeg.day + 0.05, seg.day - 0.05)
        const preR = Math.max(50, retrievability(seg.day - prevSeg.day, prevSeg.stability) * 100)
        const preBase = Math.max(50, retrievability(seg.day, initialS) * 100)
        pts.push({
          day: Number(preDay.toFixed(2)),
          displayDay: seg.day,
          withFsrs: Number(preR.toFixed(1)),
          noReview: Number(preBase.toFixed(1)),
          stability: prevSeg.stability,
          elapsedSinceReview: seg.day - prevSeg.day,
          isPreReview: true,
        })
      }

      for (let d = seg.day; d <= endDay; d += stepDays) {
        if (i < history.length - 1 && d === endDay) continue
        const r = Math.max(50, retrievability(d - seg.day, seg.stability) * 100)
        const base = Math.max(50, retrievability(d, initialS) * 100)
        pts.push({
          day: d,
          displayDay: d,
          withFsrs: Number(r.toFixed(1)),
          noReview: Number(base.toFixed(1)),
          stability: seg.stability,
          elapsedSinceReview: d - seg.day,
          eventLabel: d === seg.day ? RATING_LABEL[seg.rating] : undefined,
        })
      }

      // Ensure the exact nextDueDay and horizon end are included cleanly in the final segment
      if (i === history.length - 1) {
        for (const keyDay of [nextDueDay, horizon]) {
          if (keyDay > seg.day && keyDay <= horizon && !pts.some((p) => p.day === keyDay)) {
            const r = Math.max(50, retrievability(keyDay - seg.day, seg.stability) * 100)
            const base = Math.max(50, retrievability(keyDay, initialS) * 100)
            pts.push({
              day: keyDay,
              displayDay: keyDay,
              withFsrs: Number(r.toFixed(1)),
              noReview: Number(base.toFixed(1)),
              stability: seg.stability,
              elapsedSinceReview: keyDay - seg.day,
            })
          }
        }
      }
    }

    pts.sort((a, b) => a.day - b.day)

    const tickStep = horizon <= 60 ? 15 : horizon <= 120 ? 30 : horizon <= 240 ? 60 : 90
    const axisTicks: number[] = []
    for (let d = 0; d <= horizon; d += tickStep) axisTicks.push(d)

    const baselineAtDue = Math.max(50, retrievability(nextDueDay, initialS) * 100)
    const savedAtDue = Math.max(0, Math.round(90 - baselineAtDue))

    return { series: pts, maxDay: horizon, ticks: axisTicks, gainAtDueDay: savedAtDue }
  }, [history, nextDueDay, nextInterval])

  const fireBars = useMemo<FireBarDatum[]>(() => {
    return FIRE_NODES.map((node) => {
      const credit = Number((fireSolves * node.creditPerSolve).toFixed(2))
      const gain = Math.round(credit * (node.tier === 0 ? 5 : 10))
      return {
        id: node.id,
        label: node.label,
        shortLabel: node.shortLabel,
        tier: node.tier,
        tierLabel:
          node.tier === 0
            ? 'Active concept solved'
            : node.tier === 1
              ? 'Direct prerequisite'
              : 'Deeper foundation',
        multiplier: node.tier === 0 ? '×1.00 direct' : node.tier === 1 ? '×0.50 implicit' : '×0.25 implicit',
        baseDays: node.baseDueDays,
        fireGainDays: gain,
        totalDays: node.baseDueDays + gain,
        credit,
      }
    })
  }, [fireSolves])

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
            ? 'Hover curve to inspect recall · 90% target retention'
            : 'Hover any concept · fractional credit flows backward'}
        </span>
      </div>

      <CropFrame className="mt-6">
        {tab === 'fsrs' ? (
          <div className="grid gap-10 border border-mathua-division bg-mathua-surface p-6 sm:p-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)]">
            {/* Left: Interactive shadcn/Recharts FSRS-6 Forgetting Curve */}
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="retention-heading" className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                  Live FSRS-6 forgetting curve · <span className="normal-case tracking-normal">R(t) = (1 + f · t / S)⁻ʷ²⁰</span>
                </h2>
                <span className="font-mono text-[10px] text-mathua-muted">
                  w₂₀ = {FSRS_W20} · target {Math.round(TARGET_RETENTION * 100)}%
                </span>
              </div>

              <div className="mt-4 w-full border border-mathua-division bg-mathua-bg px-2 py-3 sm:px-4 sm:py-4">
                <ChartContainer config={FSRS_CHART_CONFIG} className="h-[260px] w-full sm:h-[300px]">
                  <ComposedChart data={series} margin={{ top: 14, right: 16, left: -10, bottom: 4 }}>
                    <defs>
                      <linearGradient id="fsrs-retention-fill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--color-withFsrs)" stopOpacity={0.28} />
                        <stop offset="100%" stopColor="var(--color-withFsrs)" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="day"
                      type="number"
                      domain={[0, maxDay]}
                      ticks={ticks}
                      tickLine={false}
                      axisLine={false}
                      tickMargin={8}
                      tickFormatter={(v: number) => `Day ${v}`}
                    />
                    <YAxis
                      domain={[50, 100]}
                      ticks={[50, 70, 90, 100]}
                      tickLine={false}
                      axisLine={false}
                      width={46}
                      tickFormatter={(v: number) => `${v}%`}
                    />
                    <ReferenceLine
                      y={90}
                      stroke="var(--accent-blue)"
                      strokeDasharray="4 4"
                      strokeOpacity={0.75}
                      label={{
                        value: '90% target',
                        position: 'insideBottomRight',
                        dy: -4,
                        fill: 'var(--accent-blue)',
                        fontSize: 10,
                        fontFamily: 'var(--font-jetbrains-mono), monospace',
                      }}
                    />
                    {nextDueDay <= maxDay && (
                      <ReferenceLine
                        x={nextDueDay}
                        stroke="var(--accent-blue)"
                        strokeDasharray="2 3"
                        strokeOpacity={0.6}
                      />
                    )}
                    <ChartTooltip
                      wrapperStyle={{ zIndex: 30, outline: 'none' }}
                      cursor={{ stroke: 'var(--accent-blue)', strokeWidth: 1, strokeDasharray: '3 3' }}
                      content={(props) => (
                        <FsrsHoverTooltip {...props} nextDueDay={nextDueDay} />
                      )}
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Line
                      type="linear"
                      dataKey="noReview"
                      stroke="var(--color-noReview)"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      dot={false}
                      activeDot={{ r: 3.5, fill: 'var(--color-noReview)', stroke: 'var(--bg)', strokeWidth: 1.5 }}
                      isAnimationActive={false}
                    />
                    <Area
                      type="linear"
                      dataKey="withFsrs"
                      stroke="var(--color-withFsrs)"
                      strokeWidth={2.2}
                      fill="url(#fsrs-retention-fill)"
                      dot={false}
                      activeDot={{ r: 5, fill: 'var(--color-withFsrs)', stroke: 'var(--bg)', strokeWidth: 2 }}
                      isAnimationActive={false}
                    />
                    {history.map((pt, idx) => (
                      <ReferenceDot
                        key={`${pt.day}-${idx}`}
                        x={pt.day}
                        y={100}
                        r={idx === history.length - 1 ? 4.5 : 3}
                        fill={pt.rating === 'again' ? 'var(--accent-red)' : 'var(--accent-blue)'}
                        stroke="var(--bg)"
                        strokeWidth={1.5}
                      />
                    ))}
                    {nextDueDay <= maxDay && (
                      <ReferenceDot
                        x={nextDueDay}
                        y={90}
                        r={5}
                        fill="var(--bg)"
                        stroke="var(--accent-blue)"
                        strokeWidth={2}
                      />
                    )}
                  </ComposedChart>
                </ChartContainer>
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

            {/* Right: Telemetry + Review timeline + plain-language explanation */}
            <div className="flex flex-col justify-between border-t border-mathua-division pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5 font-mono">
                  <div className="border border-mathua-division bg-mathua-bg p-2.5 sm:p-3">
                    <p className="whitespace-nowrap text-[9px] uppercase tracking-[0.12em] text-mathua-muted sm:text-[10px] sm:tracking-[0.14em]">
                      Stability S
                    </p>
                    <p className="mt-1 whitespace-nowrap text-base font-medium tabular-nums text-mathua-primary sm:text-xl">
                      {latest.stability.toFixed(1)}d
                    </p>
                  </div>
                  <div className="border border-mathua-division bg-mathua-bg p-2.5 sm:p-3">
                    <p className="whitespace-nowrap text-[9px] uppercase tracking-[0.12em] text-mathua-muted sm:text-[10px] sm:tracking-[0.14em]">
                      Next due
                    </p>
                    <p className="mt-1 whitespace-nowrap text-base font-medium tabular-nums text-mathua-blue sm:text-xl">
                      Day {nextDueDay}
                    </p>
                  </div>
                  <div className="border border-mathua-division bg-mathua-bg p-2.5 sm:p-3">
                    <p className="whitespace-nowrap text-[9px] uppercase tracking-[0.12em] text-mathua-muted sm:text-[10px] sm:tracking-[0.14em]">
                      Saved
                    </p>
                    <p className="mt-1 whitespace-nowrap text-base font-medium tabular-nums text-mathua-primary sm:text-xl">
                      +{gainAtDueDay}%
                    </p>
                  </div>
                </div>

                {/* Review progression chips */}
                <div className="border border-mathua-division bg-mathua-bg px-3.5 py-2.5 font-mono text-[11px]">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-mathua-muted">Review sequence</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-mathua-secondary">
                    {history.map((pt, idx) => (
                      <span key={`${pt.day}-${idx}`} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <span className="text-mathua-muted" aria-hidden="true">→</span>}
                        <span
                          className={
                            pt.rating === 'again'
                              ? 'text-mathua-red'
                              : idx === history.length - 1
                                ? 'font-medium text-mathua-blue'
                                : 'text-mathua-primary'
                          }
                        >
                          D{pt.day} ({pt.stability.toFixed(1)}d)
                        </span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-3 font-mono text-xs leading-relaxed text-mathua-secondary">
                  <p>
                    <span className="font-medium text-mathua-primary">Evidence decides acquisition; FSRS-6 decides retention.</span>{' '}
                    Hover any day on the curve to compare FSRS-6 against an unreviewed forgetting trajectory. Every successful recall stretches stability so reviews arrive right before recall dips below 90%.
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
          <div className="grid gap-10 border border-mathua-division bg-mathua-surface p-6 sm:p-10 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.85fr)]">
            {/* Left: Interactive shadcn/Recharts FIRe Extension Bar Chart + Cascade */}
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

              <div className="mt-4 w-full border border-mathua-division bg-mathua-bg px-2 py-3 sm:px-4 sm:py-4">
                <ChartContainer config={FIRE_CHART_CONFIG} className="h-[240px] w-full sm:h-[260px]">
                  <BarChart
                    data={fireBars}
                    layout="vertical"
                    margin={{ top: 6, right: 16, left: 6, bottom: 4 }}
                  >
                    <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                    <XAxis
                      type="number"
                      domain={[0, 30]}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(v: number) => `${v}d`}
                    />
                    <YAxis
                      type="category"
                      dataKey="shortLabel"
                      width={106}
                      tickLine={false}
                      axisLine={false}
                    />
                    <ChartTooltip
                      wrapperStyle={{ zIndex: 30, outline: 'none' }}
                      cursor={{ fill: 'var(--surface-elevated)', opacity: 0.45 }}
                      content={(props) => <FireHoverTooltip {...props} />}
                    />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar
                      dataKey="baseDays"
                      stackId="due"
                      fill="var(--color-baseDays)"
                      barSize={18}
                      isAnimationActive={false}
                    />
                    <Bar
                      dataKey="fireGainDays"
                      stackId="due"
                      fill="var(--color-fireGainDays)"
                      barSize={18}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ChartContainer>
              </div>

              {/* Compact tier legend showing backward credit multipliers */}
              <div className="mt-3 grid gap-2 sm:grid-cols-3 font-mono text-[11px]">
                <div className="border border-mathua-division bg-mathua-bg px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-mathua-muted">Active solved</p>
                  <p className="mt-0.5 text-mathua-primary">Chain rule · <span className="text-mathua-blue">×1.00</span></p>
                </div>
                <div className="border border-mathua-division bg-mathua-bg px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-mathua-muted">↓ Direct prereqs</p>
                  <p className="mt-0.5 text-mathua-primary">Power, Comp. · <span className="text-mathua-blue">×0.50</span></p>
                </div>
                <div className="border border-mathua-division bg-mathua-bg px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.14em] text-mathua-muted">↓ Foundations</p>
                  <p className="mt-0.5 text-mathua-primary">Const., Limit · <span className="text-mathua-blue">×0.25</span></p>
                </div>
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
                  Hover any bar to inspect how banked implicit credit refreshes FSRS-6 review due dates on mastered foundations while never forging XP or mastery evidence. Explicit reviews always take precedence.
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
