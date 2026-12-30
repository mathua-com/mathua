'use client'

import { useId, useRef, useState } from 'react'

export interface ParameterDialProps {
  /** Display prefix (e.g. "--set glaze" or "Flow"). */
  label: string
  value: number
  min: number
  max: number
  step?: number
  defaultValue?: number
  /** Separator between label and formatted value (default "="). */
  separator?: string
  /** Optional unit suffix (e.g. "px"). */
  suffix?: string
  /** Decimal precision for readout (auto-derived from step when omitted). */
  decimals?: number
  onChange: (value: number) => void
  className?: string
  /** Optional track width class (default "w-32"). */
  trackWidthClass?: string
}

function decimalsFromStep(step: number): number {
  const s = String(step)
  const dot = s.indexOf('.')
  return dot === -1 ? 0 : s.length - dot - 1
}

function snapValue(raw: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, raw))
  const stepped = Math.round((clamped - min) / step) * step + min
  const fixed = Number(stepped.toFixed(6))
  return Math.min(max, Math.max(min, fixed))
}

/**
 * Tactile, studio-grade scrubbable parameter dial.
 * - Drag directly left/right on the `--set key=value` readout pill (`cursor-ew-resize`)
 * - Or drag/click/arrow-key the graduated cobalt-fill precision track
 * - Double-click the readout to snap back to defaultValue
 */
export function ParameterDial({
  label,
  value,
  min,
  max,
  step = 0.05,
  defaultValue,
  separator = '=',
  suffix = '',
  decimals,
  onChange,
  className = '',
  trackWidthClass = 'w-32',
}: ParameterDialProps) {
  const id = useId()
  const [scrubbing, setScrubbing] = useState(false)
  const scrubRef = useRef<{ pointerId: number; startX: number; startVal: number } | null>(null)

  const span = Math.max(1e-6, max - min)
  const pct = Math.max(0, Math.min(100, ((value - min) / span) * 100))
  const prec = decimals ?? decimalsFromStep(step)
  const formatted = `${value.toFixed(prec)}${suffix}`

  const commit = (next: number) => {
    if (!Number.isFinite(next)) return
    onChange(snapValue(next, min, max, step))
  }

  return (
    <div
      className={`inline-flex select-none items-center gap-2.5 font-mono text-xs ${className}`}
      data-scrubbing={scrubbing ? 'true' : undefined}
    >
      {/* Scrubbable readout pill: drag horizontally right on the value to dial it */}
      <label
        htmlFor={id}
        title={defaultValue !== undefined ? 'Drag horizontally to scrub · double-click to reset' : 'Drag horizontally to scrub'}
        onDoubleClick={() => {
          if (defaultValue !== undefined) commit(defaultValue)
        }}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          scrubRef.current = { pointerId: e.pointerId, startX: e.clientX, startVal: value }
          setScrubbing(true)
        }}
        onPointerMove={(e) => {
          const s = scrubRef.current
          if (!s || s.pointerId !== e.pointerId) return
          const dx = e.clientX - s.startX
          // 140px horizontal drag covers the full [min, max] range; Shift slows for fine control
          const sensitivity = e.shiftKey ? 420 : 140
          commit(s.startVal + (dx / sensitivity) * span)
        }}
        onPointerUp={(e) => {
          if (scrubRef.current?.pointerId === e.pointerId) {
            scrubRef.current = null
            setScrubbing(false)
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId)
            }
          }
        }}
        onPointerCancel={() => {
          scrubRef.current = null
          setScrubbing(false)
        }}
        className={`inline-flex cursor-ew-resize items-center gap-1 border px-2 py-1 text-[11px] tabular-nums transition-colors ${
          scrubbing
            ? 'border-mathua-blue bg-mathua-surface text-mathua-primary'
            : 'border-mathua-division bg-mathua-surface text-mathua-muted hover:border-mathua-border-strong hover:text-mathua-primary'
        }`}
      >
        <span>{label}</span>
        {separator && <span className="opacity-60">{separator}</span>}
        <span className={scrubbing ? 'font-medium text-mathua-blue' : 'text-mathua-primary'}>
          {formatted}
        </span>
      </label>

      {/* Precision graduated track with active cobalt fill + native range overlay for full a11y */}
      <div className={`relative flex h-6 items-center ${trackWidthClass}`}>
        {/* Graduated scale ticks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-[3px]"
        >
          {[0, 1, 2, 3, 4].map((tick) => (
            <span
              key={tick}
              className="h-2 w-px bg-mathua-border-strong opacity-60"
            />
          ))}
        </div>

        {/* Hairline base rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative h-[2px] w-full bg-mathua-border"
        >
          {/* Active cobalt fill */}
          <div
            className="h-full bg-mathua-blue"
            style={{ width: `${pct}%` }}
          />
          {/* Crisp square dial indicator thumb */}
          <span
            className={`absolute top-1/2 h-3.5 w-2.5 -translate-x-1/2 -translate-y-1/2 border border-mathua-blue transition-colors ${
              scrubbing ? 'bg-mathua-blue' : 'bg-mathua-bg'
            }`}
            style={{ left: `${pct}%` }}
          />
        </div>

        {/* Native accessible range overlay handles clicks, drags and keyboard arrows */}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(e) => commit(Number(e.target.value))}
          onDoubleClick={() => {
            if (defaultValue !== undefined) commit(defaultValue)
          }}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0 focus-visible:opacity-100 focus-visible:outline focus-visible:outline-1 focus-visible:outline-mathua-blue"
        />
      </div>
    </div>
  )
}
