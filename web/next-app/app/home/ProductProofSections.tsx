'use client'

import katex from 'katex'
import 'katex/dist/katex.min.css'
import Link from 'next/link'
import { useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronDown,
  FileText,
  Layers,
  Lightbulb,
  Network,
  Play,
  RotateCcw,
} from '../../components/icons'
import { conceptCount, connectionCount, domainCount } from './data'
import { CropFrame } from './gallery/CropFrame'
import { LaunchFilmModal } from './LaunchFilmSection'
import { evaluateExpression, isEquivalentExpression } from './mathEval'

const REASONING_DRILL_COUNT = 466

// ---------------------------------------------------------------------------
// Live Symbolic Equivalence Check (KaTeX typeset + live preview + DAG chain)
// ---------------------------------------------------------------------------

type CheckResult = 'idle' | 'correct' | 'mistake' | 'other'

interface CheckSample {
  id: 'calculus' | 'algebra' | 'linalg'
  tab: string
  prompt: string
  promptLatex: string
  canonicalLatex: string
  placeholder: string
  rightExample: string
  mistakeExample: string
  domainTag: string
  prereq: string
  prereqId: string
  concept: string
  conceptId: string
  unlocks: string
  unlocksId: string
  working: string
  mistakeDiagnosis: string
  fallbackHint: string
  allowVariable: boolean
  probePoints: readonly number[]
  keypad: readonly { label: string; insert: string }[]
  expected: (x: number) => number
  misconception: (x: number) => number
}

const SAMPLES: readonly CheckSample[] = [
  {
    id: 'calculus',
    tab: 'Calculus',
    prompt: 'Differentiate with respect to x',
    promptLatex: String.raw`\frac{d}{dx}\left(x^{3} + 2x\right)`,
    canonicalLatex: String.raw`3x^{2} + 2`,
    placeholder: 'Type an expression in x (e.g. 2 + 3x^2)',
    rightExample: '2 + 3(x^2)',
    mistakeExample: '3x^2 + 2x',
    domainTag: 'Calculus I',
    prereq: 'Constant multiple rule',
    prereqId: 'calc.deriv.const_multiple',
    concept: 'Power rule derivatives',
    conceptId: 'calc.deriv.power_rule',
    unlocks: 'Chain rule',
    unlocksId: 'calc.deriv.chain_rule',
    working: 'd/dx(x^3) = 3x^2 and d/dx(2x) = 2. Any algebraically equivalent form verifies.',
    mistakeDiagnosis: 'You differentiated x^3 correctly, but left 2x unchanged. The derivative of cx is c.',
    fallbackHint: 'Apply the power rule term by term: bring down the exponent on x^3 and take the coefficient of 2x.',
    allowVariable: true,
    probePoints: [-1, 0, 2],
    keypad: [
      { label: 'x²', insert: 'x^2' },
      { label: 'x³', insert: 'x^3' },
      { label: '^', insert: '^' },
      { label: '( )', insert: '()' },
      { label: '+', insert: ' + ' },
      { label: '−', insert: ' - ' },
    ],
    expected: (x) => 3 * x * x + 2,
    misconception: (x) => 3 * x * x + 2 * x,
  },
  {
    id: 'algebra',
    tab: 'Algebra',
    prompt: 'Solve for x',
    promptLatex: String.raw`2(x - 3) = 10`,
    canonicalLatex: String.raw`x = 8`,
    placeholder: 'Type a number or equivalent expression (e.g. 16/2)',
    rightExample: '16/2',
    mistakeExample: '6.5',
    domainTag: 'Algebra I',
    prereq: 'Distributive property',
    prereqId: 'alg.prop.distributive',
    concept: 'Linear equations with parentheses',
    conceptId: 'alg.eq.linear_parens',
    unlocks: 'Multi-step inequalities',
    unlocksId: 'alg.ineq.multistep',
    working: 'Expand 2(x - 3) = 2x - 6 = 10, add 6 to get 2x = 16 and divide by 2. Any form equal to 8 verifies.',
    mistakeDiagnosis: 'You distributed 2 onto x but left -3 untouched (solving 2x - 3 = 10). Multiply every term inside the parentheses.',
    fallbackHint: 'Expand 2(x - 3) into 2x - 6 first, or divide both sides by 2.',
    allowVariable: false,
    probePoints: [0],
    keypad: [
      { label: '/', insert: '/' },
      { label: '( )', insert: '()' },
      { label: '+', insert: ' + ' },
      { label: '−', insert: ' - ' },
      { label: '×', insert: '*' },
    ],
    expected: () => 8,
    misconception: () => 6.5,
  },
  {
    id: 'linalg',
    tab: 'Linear Algebra',
    prompt: 'Compute the 2×2 determinant',
    promptLatex: String.raw`\det\begin{pmatrix} 2 & 1 \\ 1 & 3 \end{pmatrix}`,
    canonicalLatex: String.raw`2 \cdot 3 - 1 \cdot 1 = 5`,
    placeholder: 'Type a value or arithmetic form (e.g. 2*3 - 1*1)',
    rightExample: '2*3 - 1*1',
    mistakeExample: '7',
    domainTag: 'Linear Algebra',
    prereq: 'Matrix entries and indexing',
    prereqId: 'linalg.matrix.indexing',
    concept: '2×2 determinants',
    conceptId: 'linalg.det.2x2',
    unlocks: '2×2 matrix inverses',
    unlocksId: 'linalg.inv.2x2',
    working: 'Multiply the main diagonal (2·3 = 6) and subtract the off-diagonal product (1·1 = 1) to get 5.',
    mistakeDiagnosis: 'You added the diagonal products (6 + 1 = 7). A 2×2 determinant subtracts the off-diagonal product: ad - bc.',
    fallbackHint: 'Use det = ad - bc with a = 2, b = 1, c = 1 and d = 3.',
    allowVariable: false,
    probePoints: [0],
    keypad: [
      { label: '×', insert: '*' },
      { label: '−', insert: ' - ' },
      { label: '+', insert: ' + ' },
      { label: '/', insert: '/' },
      { label: '( )', insert: '()' },
    ],
    expected: () => 5,
    misconception: () => 7,
  },
] as const

function toPreviewLatex(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  // Convert simple algebraic inputs cleanly to readable KaTeX without throwing on partial edits
  let s = trimmed
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/−/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/\*\*/g, '^')
  // Strip unbalanced trailing operators so KaTeX renders cleanly while typing
  if (/[\^+\-*/(]$/.test(s)) return null
  // Simple fractions a/b -> \frac{a}{b}
  s = s.replace(/(\d+(?:\.\d+)?|[a-z](?:\^\d+)?)\s*\/\s*(\d+(?:\.\d+)?|[a-z](?:\^\d+)?)/gi, String.raw`\frac{$1}{$2}`)
  // Exponents x^12 -> x^{12}
  s = s.replace(/\^(\d+(?:\.\d+)?)/g, '^{$1}')
  // Multiplication * -> \cdot
  s = s.replace(/\*/g, String.raw` \cdot `)
  return s
}

function KatexFormula({
  latex,
  displayMode = false,
  className = '',
}: {
  latex: string
  displayMode?: boolean
  className?: string
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: true,
        output: 'html',
        strict: false,
        trust: false,
      })
    } catch {
      return null
    }
  }, [latex, displayMode])

  if (!html) {
    return <span className={`font-mono ${className}`}>{latex}</span>
  }
  return (
    <span
      className={className}
      // aislop-ignore-line security/dangerously-set-innerhtml -- KaTeX output tree built from TeX with trust:false, never raw HTML
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

function formatProbeNumber(n: number): string {
  if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n))
  return Number(n.toFixed(2)).toString()
}

export function SymbolicCheckBand() {
  const [sampleIndex, setSampleIndex] = useState(0)
  const [input, setInput] = useState('')
  const [result, setResult] = useState<CheckResult>('idle')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const sample = SAMPLES[sampleIndex]

  const selectSample = (idx: number) => {
    setSampleIndex(idx)
    setInput('')
    setResult('idle')
  }

  const runCheck = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) return
    setInput(trimmed)
    if (isEquivalentExpression(trimmed, sample.expected, sample.allowVariable)) {
      setResult('correct')
    } else if (isEquivalentExpression(trimmed, sample.misconception, sample.allowVariable)) {
      setResult('mistake')
    } else {
      setResult('other')
    }
  }

  const insertToken = (token: string) => {
    const el = inputRef.current
    if (!el) {
      setInput((prev) => prev + token)
      if (result !== 'idle') setResult('idle')
      return
    }
    const start = el.selectionStart ?? input.length
    const end = el.selectionEnd ?? input.length
    const next = input.slice(0, start) + token + input.slice(end)
    setInput(next)
    if (result !== 'idle') setResult('idle')
    const caret = token === '()' ? start + 1 : start + token.length
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(caret, caret)
    })
  }

  const previewLatex = useMemo(() => toPreviewLatex(input), [input])

  const probeRows = useMemo(() => {
    if (result === 'idle' || !input.trim()) return []
    return sample.probePoints.map((x) => {
      const actual = evaluateExpression(input, x, sample.allowVariable)
      const target = sample.expected(x)
      const ok = actual !== null && Math.abs(actual - target) <= 1e-6 * Math.max(1, Math.abs(target))
      return { x, actual, target, ok }
    })
  }, [input, result, sample])

  return (
    <section id="symbolic-check" aria-labelledby="symbolic-heading" className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6" role="tablist" aria-label="Symbolic check subject">
          {SAMPLES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`check-tab-${item.id}`}
              aria-selected={sampleIndex === idx}
              aria-controls="check-panel"
              onClick={() => selectSample(idx)}
              className={`cursor-pointer border-b-2 pb-1 font-serif text-lg tracking-tight transition-colors sm:text-2xl ${
                sampleIndex === idx
                  ? 'border-mathua-blue text-mathua-primary'
                  : 'border-transparent text-mathua-muted hover:text-mathua-primary'
              }`}
            >
              {item.tab}
            </button>
          ))}
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-mathua-muted">
          KaTeX typeset · SymPy symbolic equivalence · misconception diagnosis
        </span>
      </div>

      <CropFrame className="mt-6">
        <div
          id="check-panel"
          role="tabpanel"
          aria-labelledby={`check-tab-${sample.id}`}
          className="grid gap-10 border border-mathua-division bg-mathua-surface p-6 sm:p-10 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.85fr)]"
        >
          {/* Left: KaTeX prompt + live preview input + verification telemetry */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="symbolic-heading" className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                {sample.prompt}
              </h2>
              <span className="border border-mathua-division bg-mathua-bg px-2 py-0.5 font-mono text-[10px] text-mathua-muted">
                {sample.domainTag}
              </span>
            </div>

            {/* Real KaTeX prompt stage */}
            <div className="mt-4 flex min-h-[84px] flex-wrap items-center justify-between gap-4 border border-mathua-division bg-mathua-bg px-5 py-4">
              <KatexFormula
                latex={sample.promptLatex}
                className="text-2xl text-mathua-primary sm:text-3xl"
              />
              {previewLatex ? (
                <div className="flex items-center gap-2 border-l border-mathua-division pl-4">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mathua-muted">
                    parsed
                  </span>
                  <KatexFormula
                    latex={previewLatex}
                    className={`text-lg sm:text-xl ${
                      result === 'correct'
                        ? 'text-mathua-green'
                        : result === 'mistake' || result === 'other'
                          ? 'text-mathua-red'
                          : 'text-mathua-blue'
                    }`}
                  />
                </div>
              ) : (
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mathua-muted">
                  live preview ready
                </span>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                runCheck(input)
              }}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="landing-check-input" className="sr-only">
                Your answer
              </label>
              <input
                ref={inputRef}
                id="landing-check-input"
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value)
                  if (result !== 'idle') setResult('idle')
                }}
                placeholder={sample.placeholder}
                autoComplete="off"
                spellCheck={false}
                className="min-h-[44px] flex-1 border border-mathua-border-strong bg-mathua-bg px-3.5 font-mono text-sm text-mathua-primary placeholder:text-mathua-muted focus:border-mathua-blue focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center bg-mathua-blue px-6 font-mono text-xs font-medium text-white transition-colors hover:bg-mathua-blue-hover disabled:cursor-not-allowed disabled:border disabled:border-mathua-border disabled:bg-mathua-surface-elevated disabled:text-mathua-muted dark:text-[#08090c] dark:disabled:text-mathua-muted"
              >
                Check
              </button>
            </form>

            {/* Tactile symbol bar + instant preset demos */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5" aria-label="Math symbol keys">
                {sample.keypad.map((key) => (
                  <button
                    key={key.label}
                    type="button"
                    onClick={() => insertToken(key.insert)}
                    className="min-h-[28px] min-w-[30px] cursor-pointer border border-mathua-division bg-mathua-bg px-2 text-mathua-secondary transition-colors hover:border-mathua-blue hover:text-mathua-primary"
                  >
                    {key.label}
                  </button>
                ))}
                {input && (
                  <button
                    type="button"
                    onClick={() => {
                      setInput('')
                      setResult('idle')
                    }}
                    aria-label="Clear answer"
                    className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 px-2 text-mathua-muted hover:text-mathua-primary"
                  >
                    <RotateCcw size={12} />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => runCheck(sample.rightExample)}
                  className="cursor-pointer text-mathua-blue hover:underline"
                >
                  ▸ try equivalent form
                </button>
                <button
                  type="button"
                  onClick={() => runCheck(sample.mistakeExample)}
                  className="cursor-pointer text-mathua-secondary hover:text-mathua-red hover:underline"
                >
                  ▸ try common mistake
                </button>
              </div>
            </div>

            {/* Live verdict + sampled algebraic equivalence readout */}
            <div aria-live="polite" className="mt-5 border-t border-mathua-division pt-4 font-mono text-xs leading-relaxed">
              {result === 'idle' && (
                <p className="max-w-[60ch] text-mathua-muted">
                  Type any algebraically equivalent form — Mathua verifies mathematical equivalence with SymPy rather than matching rigid strings.
                </p>
              )}
              {result === 'correct' && (
                <div className="space-y-3">
                  <p className="text-mathua-primary">
                    <span className="mr-2 font-medium uppercase text-mathua-green">✓ Verified</span>
                    {sample.working}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    <span className="border border-mathua-division bg-mathua-bg px-2.5 py-1 text-mathua-secondary">
                      canonical:{' '}
                      <KatexFormula latex={sample.canonicalLatex} className="ml-1 text-xs text-mathua-primary" />
                    </span>
                    {probeRows.map((row) => (
                      <span
                        key={row.x}
                        className="border border-mathua-division bg-mathua-bg px-2.5 py-1 tabular-nums text-mathua-green"
                      >
                        {sample.allowVariable ? `x=${row.x}: ` : 'val: '}
                        {row.actual !== null ? formatProbeNumber(row.actual) : '?'} = {formatProbeNumber(row.target)} ✓
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {result === 'mistake' && (
                <div className="space-y-3">
                  <p className="text-mathua-primary">
                    <span className="mr-2 font-medium uppercase text-mathua-red">✗ Misconception</span>
                    {sample.mistakeDiagnosis}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[10px]">
                    {probeRows.map((row) => (
                      <span
                        key={row.x}
                        className={`border border-mathua-division bg-mathua-bg px-2.5 py-1 tabular-nums ${
                          row.ok ? 'text-mathua-secondary' : 'text-mathua-red'
                        }`}
                      >
                        {sample.allowVariable ? `x=${row.x}: ` : 'val: '}
                        {row.actual !== null ? formatProbeNumber(row.actual) : '?'} {row.ok ? '=' : '≠'}{' '}
                        {formatProbeNumber(row.target)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {result === 'other' && (
                <p className="text-mathua-secondary">
                  <span className="mr-2 font-medium uppercase text-mathua-red">✗ Not equivalent</span>
                  {sample.fallbackHint}
                </p>
              )}
            </div>
          </div>

          {/* Right: Visual Directed Prerequisite Chain Pipeline */}
          <div className="flex flex-col justify-between border-t border-mathua-division pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-muted">
                  Live prerequisite chain
                </p>
                <span className="font-mono text-[10px] text-mathua-muted">
                  {result === 'correct'
                    ? 'gate cleared'
                    : result === 'mistake'
                      ? 'prerequisite flagged'
                      : 'mastery gated'}
                </span>
              </div>

              <ol className="mt-5 font-mono text-xs">
                {/* Node 1: Prerequisite */}
                <li className="relative pl-6 pb-5">
                  <span
                    aria-hidden="true"
                    className={`absolute left-[5px] top-4 h-full w-px transition-colors ${
                      result === 'mistake' ? 'bg-mathua-red' : 'bg-mathua-blue'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-2.5 h-2.5 w-2.5 border transition-colors ${
                      result === 'mistake'
                        ? 'border-mathua-red bg-mathua-red'
                        : 'border-mathua-blue bg-mathua-blue'
                    }`}
                  />
                  <div
                    className={`border bg-mathua-bg px-3.5 py-2.5 transition-colors ${
                      result === 'mistake' ? 'border-mathua-red' : 'border-mathua-division'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-[0.12em] text-mathua-muted">Prerequisite</span>
                      <span className={`text-[10px] uppercase tracking-[0.12em] ${result === 'mistake' ? 'text-mathua-red' : 'text-mathua-blue'}`}>
                        {result === 'mistake' ? 'reinforce' : 'mastered'}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-mathua-primary">{sample.prereq}</p>
                  </div>
                </li>

                {/* Node 2: Active Concept */}
                <li className="relative pl-6 pb-5">
                  <span
                    aria-hidden="true"
                    className={`absolute left-[5px] top-4 h-full w-px transition-colors ${
                      result === 'correct' ? 'bg-mathua-green' : 'bg-mathua-division'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-2.5 h-2.5 w-2.5 border transition-colors ${
                      result === 'correct'
                        ? 'border-mathua-green bg-mathua-green'
                        : result === 'mistake' || result === 'other'
                          ? 'border-mathua-red bg-mathua-bg'
                          : 'border-mathua-blue bg-mathua-bg'
                    }`}
                  />
                  <div
                    className={`border bg-mathua-bg px-3.5 py-2.5 transition-colors ${
                      result === 'correct'
                        ? 'border-mathua-green'
                        : result === 'mistake' || result === 'other'
                          ? 'border-mathua-red'
                          : 'border-mathua-border-strong'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-[0.12em] text-mathua-muted">Active check</span>
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] ${
                          result === 'correct'
                            ? 'text-mathua-green'
                            : result === 'mistake' || result === 'other'
                              ? 'text-mathua-red'
                              : 'text-mathua-blue'
                        }`}
                      >
                        {result === 'correct'
                          ? 'verified'
                          : result === 'mistake'
                            ? 'review'
                            : result === 'other'
                              ? 'retry'
                              : 'in progress'}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-mathua-primary">{sample.concept}</p>
                    <div className="mt-2 h-1 w-full bg-mathua-surface">
                      <div
                        className={`h-full transition-all duration-300 ${
                          result === 'correct'
                            ? 'w-full bg-mathua-green'
                            : result === 'mistake' || result === 'other'
                              ? 'w-1/3 bg-mathua-red'
                              : 'w-2/3 bg-mathua-blue'
                        }`}
                      />
                    </div>
                  </div>
                </li>

                {/* Node 3: Unlocked Downstream */}
                <li className="relative pl-6">
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 top-2.5 h-2.5 w-2.5 border transition-colors ${
                      result === 'correct'
                        ? 'border-mathua-blue bg-mathua-blue'
                        : 'border-mathua-border bg-mathua-bg'
                    }`}
                  />
                  <div
                    className={`border px-3.5 py-2.5 transition-colors ${
                      result === 'correct'
                        ? 'border-mathua-blue bg-mathua-bg'
                        : 'border-mathua-division bg-mathua-surface'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-[0.12em] text-mathua-muted">Unlocks next</span>
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] ${
                          result === 'correct' ? 'text-mathua-blue' : 'text-mathua-muted'
                        }`}
                      >
                        {result === 'correct' ? 'unlocked' : 'locked'}
                      </span>
                    </div>
                    <p className={`mt-1 font-medium ${result === 'correct' ? 'text-mathua-primary' : 'text-mathua-muted'}`}>
                      {sample.unlocks}
                    </p>
                  </div>
                </li>
              </ol>
            </div>

            <Link
              href="/learn"
              className="mt-6 inline-block font-mono text-xs text-mathua-blue hover:underline"
            >
              Practice this for real in Mathua →
            </Link>
          </div>
        </div>
      </CropFrame>
    </section>
  )
}

// ---------------------------------------------------------------------------
// Free Forever vs Mathua Plus Showcase + Numbered Interactive FAQ + CTA
// ---------------------------------------------------------------------------

const CORE_PILLARS = [
  `All ${conceptCount.toLocaleString()} concepts & ${connectionCount.toLocaleString()} edges`,
  'Adaptive CAT placement diagnostic',
  'SymPy symbolic grading (12 answer types)',
  'FSRS-6 spaced repetition + FIRe credit',
  'MIT open source · zero account wall',
  'Optional API tools: playbooks, opt-in memory and sandboxed pages',
] as const

const PLUS_CAPABILITIES = [
  {
    icon: FileText,
    title: 'Course Mapper',
    metric: '64 MB · 24p OCR',
    detail:
      'Drop in any syllabus, PDF, DOCX, Markdown or URL. Scanned PDFs run through automatic 24-page OCR and map directly onto verified Mathua concepts.',
  },
  {
    icon: Lightbulb,
    title: 'Reasoning Lab & Socratic Coaching',
    metric: `${REASONING_DRILL_COUNT} drills · Lean 4`,
    detail: `Proof, assumption, counterexample and formal Lean 4 drills across all ${domainCount} domains, paired with step-by-step coaching that never leaks the answer.`,
  },
  {
    icon: Network,
    title: 'Ask Docs, BYOK & Live MCP',
    metric: '33 AI providers · MCP',
    detail:
      'Page-cited search over your uploaded textbooks, 33 supported AI providers (including Ollama and custom endpoints) and read-only MCP for Claude, ChatGPT, Cursor and VS Code.',
  },
  {
    icon: BookOpen,
    title: 'Study reports & exports',
    metric: 'JSON & CSV · 24h expiry',
    detail:
      'Build study reports and progress CSV summaries from your courses, mastery and attempts. Exports expire after 24 hours, download with your authenticated account and never include credentials or private model history.',
  },
] as const

const FAQS = [
  {
    q: 'Do I need an account?',
    a: 'No. Guest learning starts immediately in the browser and stays on your device. Create an account when you want sync across devices or reminders.',
  },
  {
    q: 'Why does speed count toward mastery?',
    a: 'A mastered concept is one you can use without stopping to rebuild it. Mastery checks measure a run of accurate answers at target pace across multiple forms.',
  },
  {
    q: 'How do FSRS-6 and FIRe keep reviews from piling up?',
    a: 'FSRS-6 schedules each concept right before recall dips below 90%, while FIRe flows fractional repetition credit backward when harder downstream problems exercise mastered prerequisites.',
  },
  {
    q: 'Is Mathua really free?',
    a: `Yes. All ${conceptCount.toLocaleString()} concepts across ${domainCount} domains, the diagnostic, worked lessons, generated practice, mastery checks and FSRS-6 reviews are free forever under MIT. Optional playbooks, opt-in memory, sandboxed pages and the raw privacy export are free too. Formatted study reports and CSV exports are part of Mathua Plus.`,
  },
  {
    q: 'Does AI grade my answers or write the lessons?',
    a: 'No. Every concept, prerequisite and grade is owned by Mathua’s verified curriculum and SymPy symbolic grader. Opt-in memory never feeds mastery or grading. In Mathua Plus, AI powers Course Mapper, Socratic coaching without answer leaks and page-cited search over your uploaded textbooks.',
  },
] as const

export function PlusAndFaqBand() {
  const [filmOpen, setFilmOpen] = useState(false)
  const filmTriggerRef = useRef<HTMLButtonElement | null>(null)

  return (
    <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24">
      <div className="border-t border-mathua-division pt-14">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-blue">
              Open core · Advanced workbench
            </span>
            <h2 className="mt-2 font-serif text-3xl tracking-tight text-mathua-primary sm:text-4xl">
              Free forever at the core. Built to scale with Mathua Plus.
            </h2>
          </div>
          <Link href="/upgrade" className="font-mono text-xs text-mathua-blue hover:underline">
            Compare Core and Plus →
          </Link>
        </div>

        {/* Two-tier editorial comparison grid */}
        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          {/* Free Core panel */}
          <div className="flex flex-col justify-between border border-mathua-division bg-mathua-surface p-6 sm:p-8">
            <div>
              <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="inline-flex items-center gap-2 text-mathua-secondary">
                  <Layers size={14} className="text-mathua-blue" />
                  Mathua Core
                </span>
                <span className="border border-mathua-division bg-mathua-bg px-2 py-0.5 text-mathua-muted">
                  MIT · $0 forever
                </span>
              </div>

              <h3 className="mt-4 font-serif text-2xl tracking-tight text-mathua-primary">
                {conceptCount.toLocaleString()} concepts across {domainCount} STEM domains.
              </h3>
              <p className="mt-2.5 font-mono text-xs leading-relaxed text-mathua-secondary">
                The entire mastery-gated curriculum, adaptive diagnostic, worked lessons, generated practice and FSRS-6 review engine stay free with no paywall.
              </p>

              <ul className="mt-6 space-y-2.5 border-t border-mathua-division pt-5 font-mono text-xs text-mathua-secondary">
                {CORE_PILLARS.map((pillar) => (
                  <li key={pillar} className="flex items-start gap-2.5">
                    <Check size={14} className="mt-0.5 shrink-0 text-mathua-blue" />
                    <span>{pillar}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4 font-mono text-xs">
              <Link
                href="/learn"
                className="inline-flex min-h-[40px] items-center border border-mathua-border-strong bg-mathua-bg px-4 font-medium text-mathua-primary transition-colors hover:border-mathua-blue hover:text-mathua-blue"
              >
                Start Core for free →
              </Link>
              <Link href="/how-it-works" className="text-mathua-muted transition-colors hover:text-mathua-primary hover:underline">
                Engine spec
              </Link>
            </div>
          </div>

          {/* Mathua Plus flagship workbench panel */}
          <div className="relative flex flex-col justify-between border border-mathua-border-strong bg-mathua-surface p-6 sm:p-8">
            <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2px] bg-mathua-blue" />
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.16em]">
                <span className="text-mathua-blue">Mathua Plus · Advanced workflow</span>
                <span className="border border-mathua-blue bg-mathua-bg px-2 py-0.5 text-mathua-primary">
                  4 free samplers included
                </span>
              </div>

              <h3 className="mt-4 font-serif text-2xl tracking-tight text-mathua-primary sm:text-[28px]">
                Turn any syllabus, textbook or AI workflow into a mastery engine.
              </h3>

              <div className="mt-6 grid gap-3">
                {PLUS_CAPABILITIES.map(({ icon: Icon, title, metric, detail }) => (
                  <div
                    key={title}
                    className="border border-mathua-division bg-mathua-bg p-4 transition-colors hover:border-mathua-border-strong"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 font-mono text-xs font-medium text-mathua-primary">
                        <Icon size={15} className="shrink-0 text-mathua-blue" />
                        <span>{title}</span>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-mathua-blue">
                        {metric}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xs leading-relaxed text-mathua-secondary">
                      {detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-4 font-mono text-xs">
              <Link
                href="/upgrade"
                className="inline-flex min-h-[40px] items-center bg-mathua-blue px-5 font-medium text-white transition-colors hover:bg-mathua-blue-hover dark:text-[#08090c]"
              >
                Unlock Mathua Plus →
              </Link>
              <Link href="/reasoning" className="text-mathua-secondary transition-colors hover:text-mathua-primary hover:underline">
                Try 4 free reasoning drills ↗
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Numbered Interactive FAQ Accordion */}
      <div className="mt-16 grid gap-8 border-t border-mathua-division pt-14 lg:grid-cols-[minmax(0,0.65fr)_minmax(0,1.35fr)] lg:gap-16">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-muted">
            Questions, answered
          </span>
          <h2 className="mt-2 font-serif text-2xl tracking-tight text-mathua-primary sm:text-3xl">
            How the mastery model works in practice.
          </h2>
          <p className="mt-3 max-w-[38ch] font-mono text-xs leading-relaxed text-mathua-secondary">
            Direct answers on guest progress, timed mastery checks, spaced repetition and where AI is (and is not) used.
          </p>
        </div>

        <div className="divide-y divide-mathua-division border-y border-mathua-division">
          {FAQS.map((item, idx) => (
            <details key={item.q} open={idx === 0} className="group">
              <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-4 py-4 text-left transition-colors hover:text-mathua-blue [&::-webkit-details-marker]:hidden">
                <span className="flex items-baseline gap-4">
                  <span className="font-mono text-[11px] tabular-nums text-mathua-muted">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="font-serif text-base text-mathua-primary sm:text-lg">
                    {item.q}
                  </span>
                </span>
                <ChevronDown
                  size={16}
                  className="shrink-0 text-mathua-muted transition-transform duration-200 group-open:rotate-180 group-open:text-mathua-blue"
                />
              </summary>
              <div className="pb-5 pl-9 pr-6">
                <p className="max-w-[62ch] font-mono text-xs leading-relaxed text-mathua-secondary">
                  {item.a}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>

      {/* Closing CTA strip */}
      <div className="mt-16 flex flex-wrap items-end justify-between gap-6 border-t border-mathua-division pt-12">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-blue">
            No account needed · Progress stays on this device
          </p>
          <h2 className="mt-2 font-serif text-3xl tracking-tight text-mathua-primary sm:text-5xl">
            Start with what you know.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <Link
            href="/learn"
            className="inline-flex min-h-[44px] items-center bg-mathua-blue px-6 font-medium text-white transition-colors hover:bg-mathua-blue-hover dark:text-[#08090c]"
          >
            Start learning for free →
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center border border-mathua-border px-5 text-mathua-primary transition-colors hover:border-mathua-blue hover:text-mathua-blue"
          >
            Create an account
          </Link>
          <button
            ref={filmTriggerRef}
            type="button"
            onClick={() => setFilmOpen(true)}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-3 text-mathua-secondary transition-colors hover:text-mathua-blue"
          >
            <Play size={13} />
            <span>Watch 26s film</span>
          </button>
        </div>
      </div>

      <LaunchFilmModal open={filmOpen} onClose={() => setFilmOpen(false)} returnFocusTo={filmTriggerRef} />
    </section>
  )
}
