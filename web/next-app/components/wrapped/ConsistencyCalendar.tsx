'use client'

import { useMemo, useState } from 'react'
import type { WrappedDailyPoint } from '../../lib/wrappedApi'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export interface CalendarCell {
  date: string
  inYear: boolean
  attempts: number
  correct: number
  level: 0 | 1 | 2 | 3 | 4
  inLongestStreak: boolean
}

export interface YearCalendarGrid {
  weeks: CalendarCell[][]
  monthLabels: { weekIndex: number; label: string }[]
  maxAttempts: number
  activeDays: number
}

// buildYearCalendarGrid aligns Jan 1..Dec 31 UTC onto Sunday-first columns
// (matching GitHub's contribution calendar) with deterministic intensity buckets.
export function buildYearCalendarGrid(
  year: number,
  heatmap: WrappedDailyPoint[],
  longestStreakStart?: string,
  longestStreakEnd?: string,
): YearCalendarGrid {
  const byDate = new Map<string, WrappedDailyPoint>()
  let maxAttempts = 0
  for (const pt of heatmap) {
    byDate.set(pt.date, pt)
    if (pt.attempts > maxAttempts) maxAttempts = pt.attempts
  }

  const jan1 = new Date(Date.UTC(year, 0, 1))
  const dec31 = new Date(Date.UTC(year, 11, 31))
  const gridStart = new Date(jan1)
  gridStart.setUTCDate(gridStart.getUTCDate() - gridStart.getUTCDay())

  const weeks: CalendarCell[][] = []
  const monthLabels: { weekIndex: number; label: string }[] = []
  const seenMonth = new Set<number>()
  let activeDays = 0

  const cursor = new Date(gridStart)
  while (cursor <= dec31 || cursor.getUTCDay() !== 0) {
    if (cursor.getUTCDay() === 0) {
      weeks.push([])
    }
    const weekIdx = weeks.length - 1
    const inYear = cursor.getUTCFullYear() === year
    const iso = cursor.toISOString().slice(0, 10)
    const pt = inYear ? byDate.get(iso) : undefined
    const attempts = pt?.attempts ?? 0
    const correct = pt?.correct ?? 0
    if (inYear && attempts > 0) activeDays++

    if (inYear && cursor.getUTCDate() <= 7 && !seenMonth.has(cursor.getUTCMonth())) {
      seenMonth.add(cursor.getUTCMonth())
      monthLabels.push({ weekIndex: weekIdx, label: MONTHS[cursor.getUTCMonth()] })
    }

    let level: 0 | 1 | 2 | 3 | 4 = 0
    if (attempts > 0 && maxAttempts > 0) {
      const ratio = attempts / maxAttempts
      if (ratio >= 0.75) level = 4
      else if (ratio >= 0.45) level = 3
      else if (ratio >= 0.2) level = 2
      else level = 1
    }

    const inLongestStreak = Boolean(
      inYear &&
        attempts > 0 &&
        longestStreakStart &&
        longestStreakEnd &&
        iso >= longestStreakStart &&
        iso <= longestStreakEnd,
    )

    weeks[weekIdx].push({
      date: iso,
      inYear,
      attempts,
      correct,
      level,
      inLongestStreak,
    })
    cursor.setUTCDate(cursor.getUTCDate() + 1)
    if (weeks.length > 54) break
  }

  return { weeks, monthLabels, maxAttempts, activeDays }
}

const HEAT_DARK = ['#1e222b', '#17385c', '#1f5a99', '#388ae0', '#63c5ff']
const HEAT_LIGHT = ['#ebeff4', '#c0dafc', '#7daeec', '#2d74ca', '#0c54a0']

interface ConsistencyCalendarProps {
  year: number
  heatmap: WrappedDailyPoint[]
  theme: 'dark' | 'light'
  activeDays: number
  consistencyPct?: number
  longestStreakDays: number
  longestStreakStart?: string
  longestStreakEnd?: string
}

export default function ConsistencyCalendar({
  year,
  heatmap,
  theme,
  activeDays,
  consistencyPct,
  longestStreakDays,
  longestStreakStart,
  longestStreakEnd,
}: ConsistencyCalendarProps) {
  const grid = useMemo(
    () => buildYearCalendarGrid(year, heatmap, longestStreakStart, longestStreakEnd),
    [year, heatmap, longestStreakStart, longestStreakEnd],
  )
  const [hovered, setHovered] = useState<CalendarCell | null>(null)
  const stops = theme === 'light' ? HEAT_LIGHT : HEAT_DARK

  const cellSize = 12
  const gap = 3
  const step = cellSize + gap
  const leftPad = 28
  const topPad = 20
  const svgW = leftPad + grid.weeks.length * step + 4
  const svgH = topPad + 7 * step + 4

  return (
    <div className="border border-mathua-border bg-mathua-bg p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-blue">
            {year} Consistency Map · 52-Week UTC Calendar
          </p>
          <p className="mt-0.5 font-mono text-xs text-mathua-secondary">
            {activeDays} active {activeDays === 1 ? 'day' : 'days'}
            {typeof consistencyPct === 'number' && consistencyPct > 0 ? ` · ${consistencyPct}% of period` : ''}
            {longestStreakDays > 0 ? ` · ${longestStreakDays}-day best streak` : ''}
          </p>
        </div>
        <p className="font-mono text-[11px] text-mathua-muted min-h-[16px]">
          {hovered && hovered.inYear
            ? hovered.attempts > 0
              ? `${hovered.date} UTC: ${hovered.attempts} ${hovered.attempts === 1 ? 'attempt' : 'attempts'} (${Math.round((hovered.correct / hovered.attempts) * 100)}% acc)${hovered.inLongestStreak ? ' · peak streak' : ''}`
              : `${hovered.date} UTC: no recorded attempts`
            : longestStreakStart && longestStreakEnd && longestStreakDays >= 2
              ? `Highlighted streak: ${longestStreakStart} to ${longestStreakEnd}`
              : 'Hover or focus a day to inspect UTC activity'}
        </p>
      </div>

      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full min-w-[680px] h-auto select-none"
          role="img"
          aria-label={`${year} yearly consistency calendar showing ${activeDays} active UTC days`}
        >
          {grid.monthLabels.map((m) => (
            <text
              key={`${m.label}-${m.weekIndex}`}
              x={leftPad + m.weekIndex * step}
              y={12}
              fontSize={9}
              fontFamily="var(--font-jetbrains-mono), monospace"
              fill={theme === 'light' ? '#6e6e6e' : '#8d929c'}
            >
              {m.label}
            </text>
          ))}

          {[
            { row: 1, label: 'Mon' },
            { row: 3, label: 'Wed' },
            { row: 5, label: 'Fri' },
          ].map((d) => (
            <text
              key={d.label}
              x={0}
              y={topPad + d.row * step + 9}
              fontSize={9}
              fontFamily="var(--font-jetbrains-mono), monospace"
              fill={theme === 'light' ? '#6e6e6e' : '#8d929c'}
            >
              {d.label}
            </text>
          ))}

          {grid.weeks.map((week, wIdx) =>
            week.map((cell, dIdx) => {
              if (!cell.inYear) return null
              const x = leftPad + wIdx * step
              const y = topPad + dIdx * step
              return (
                <rect
                  key={cell.date}
                  x={x}
                  y={y}
                  width={cellSize}
                  height={cellSize}
                  rx={2}
                  fill={stops[cell.level]}
                  stroke={cell.inLongestStreak ? (theme === 'light' ? '#d98a2b' : '#f5b84c') : 'none'}
                  strokeWidth={cell.inLongestStreak ? 1.5 : 0}
                  onMouseEnter={() => setHovered(cell)}
                  onMouseLeave={() => setHovered(null)}
                  className="cursor-pointer"
                >
                  <title>{`${cell.date}: ${cell.attempts} attempts`}</title>
                </rect>
              )
            }),
          )}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[10px] text-mathua-muted">
        <span>Daily activity calendar (Sunday to Saturday)</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {stops.map((c, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-[2px]"
              style={{ backgroundColor: c }}
            />
          ))}
          <span>More</span>
          {longestStreakDays >= 2 && (
            <span className="ml-2 inline-flex items-center gap-1">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-[2px]"
                style={{
                  backgroundColor: stops[3],
                  border: `1.5px solid ${theme === 'light' ? '#d98a2b' : '#f5b84c'}`,
                }}
              />
              Best streak
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
