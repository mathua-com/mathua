'use client'

import {
  Bar,
  BarChart,
  CartesianGrid,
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
} from '../../components/ui/chart'

interface EfficacyMetricRow {
  metric: string
  observed: number
  benchmark: number
  detail: string
}

// Mirrored from figures/efficacy_data.json (window 2026-06-01 to 2026-10-19)
const SNAPSHOT = {
  totalAttempts: 575,
  studentsTracked: 23,
  conceptsTouched: 217,
  avgAttemptsPerConcept: 2.65,
  windowStart: '2026-06-01',
  windowEnd: '2026-10-19',
} as const

const DATA: readonly EfficacyMetricRow[] = [
  {
    metric: 'First-pass rate',
    observed: 44.2,
    benchmark: 85.0,
    detail: 'Share of concepts answered accurately on the very first attempt.',
  },
  {
    metric: 'Second-pass rate',
    observed: 48.8,
    benchmark: 95.0,
    detail: 'Share answered accurately by the second attempt after feedback.',
  },
]

const CHART_CONFIG: ChartConfig = {
  observed: {
    label: 'Mathua observed (early cohort)',
    color: 'var(--accent-blue)',
  },
  benchmark: {
    label: 'Mastery target benchmark',
    color: 'var(--border-strong)',
  },
}

function EfficacyTooltip({ active, payload }: Partial<TooltipContentProps<number, string>>) {
  if (!active || !payload?.length) return null
  const row = payload[0]?.payload as EfficacyMetricRow | undefined
  if (!row) return null

  const gap = Number((row.benchmark - row.observed).toFixed(1))

  return (
    <div className="min-w-[230px] border border-mathua-border-strong bg-white p-3 font-mono text-[11px] text-mathua-primary shadow-[0_10px_28px_rgba(15,23,42,0.12)] dark:bg-[#181a20] dark:shadow-[0_12px_32px_rgba(0,0,0,0.6)]">
      <p className="border-b border-mathua-division pb-1.5 font-medium text-mathua-primary">{row.metric}</p>
      <div className="mt-2 space-y-1.5 text-[10px]">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-mathua-secondary">
            <span className="inline-block h-2 w-2 bg-mathua-blue" aria-hidden="true" />
            Observed
          </span>
          <span className="font-medium tabular-nums text-mathua-blue">{row.observed.toFixed(1)}%</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-mathua-muted">
            <span className="inline-block h-2 w-2 bg-mathua-border-strong" aria-hidden="true" />
            Target benchmark
          </span>
          <span className="tabular-nums text-mathua-secondary">{row.benchmark.toFixed(1)}%</span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-mathua-division pt-1.5">
          <span className="text-mathua-muted">Headroom to target</span>
          <span className="tabular-nums text-mathua-secondary">{gap.toFixed(1)} pp</span>
        </div>
      </div>
      <p className="mt-2 border-t border-mathua-division pt-1.5 text-[10px] leading-relaxed text-mathua-muted">
        {row.detail}
      </p>
    </div>
  )
}

export default function EfficacyOverviewChart() {
  return (
    <div className="border border-mathua-border bg-mathua-surface p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-mathua-division pb-3 font-mono">
        <div>
          <p className="text-[10px] uppercase tracking-[0.16em] text-mathua-blue">
            Observational cohort snapshot · {SNAPSHOT.windowStart} to {SNAPSHOT.windowEnd}
          </p>
          <p className="mt-1 text-xs text-mathua-secondary">
            {SNAPSHOT.totalAttempts} attempts · {SNAPSHOT.studentsTracked} learners · {SNAPSHOT.conceptsTouched} concepts ·{' '}
            {SNAPSHOT.avgAttemptsPerConcept} avg attempts/concept
          </p>
        </div>
        <span className="text-[10px] uppercase tracking-[0.14em] text-mathua-muted">
          Hover bars for details
        </span>
      </div>

      <div className="mt-4 border border-mathua-division bg-mathua-bg px-2 py-3 sm:px-4 sm:py-4">
        <ChartContainer config={CHART_CONFIG} className="h-[240px] w-full sm:h-[260px]">
          <BarChart data={[...DATA]} margin={{ top: 14, right: 16, left: -8, bottom: 4 }} barGap={8}>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis dataKey="metric" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickLine={false}
              axisLine={false}
              width={44}
              tickFormatter={(v: number) => `${v}%`}
            />
            <ReferenceLine
              y={85}
              stroke="var(--accent-blue)"
              strokeDasharray="4 4"
              strokeOpacity={0.65}
              label={{
                value: '85% first-pass target',
                position: 'insideBottomRight',
                dy: -4,
                fill: 'var(--accent-blue)',
                fontSize: 10,
                fontFamily: 'var(--font-jetbrains-mono), monospace',
              }}
            />
            <ChartTooltip
              wrapperStyle={{ zIndex: 30, outline: 'none' }}
              cursor={{ fill: 'var(--surface-elevated)', opacity: 0.45 }}
              content={(props) => <EfficacyTooltip {...props} />}
            />
            <ChartLegend content={<ChartLegendContent />} />
            <Bar dataKey="observed" fill="var(--color-observed)" barSize={36} isAnimationActive={false} />
            <Bar dataKey="benchmark" fill="var(--color-benchmark)" barSize={36} isAnimationActive={false} />
          </BarChart>
        </ChartContainer>
      </div>
    </div>
  )
}
