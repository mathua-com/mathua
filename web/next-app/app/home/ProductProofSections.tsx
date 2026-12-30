'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { Play } from '../../components/icons'
import { conceptCount, connectionCount, domainCount } from './data'
import { CropFrame } from './gallery/CropFrame'
import { LaunchFilmModal } from './LaunchFilmSection'
import { isEquivalentExpression } from './mathEval'

const REASONING_DRILL_COUNT = 466

// ---------------------------------------------------------------------------
// Compact Live Symbolic Equivalence Check (gallery aesthetic, zero card clutter)
// ---------------------------------------------------------------------------

type CheckResult = 'idle' | 'correct' | 'mistake' | 'other'

interface CheckSample {
  id: 'calculus' | 'algebra' | 'linalg'
  tab: string
  prompt: string
  placeholder: string
  rightExample: string
  mistakeExample: string
  prereq: string
  concept: string
  unlocks: string
  working: string
  mistakeDiagnosis: string
  fallbackHint: string
  allowVariable: boolean
  expected: (x: number) => number
  misconception: (x: number) => number
}

const SAMPLES: readonly CheckSample[] = [
  {
    id: 'calculus',
    tab: 'Calculus',
    prompt: 'Differentiate with respect to x',
    placeholder: 'Type an expression in x',
    rightExample: '2 + 3(x^2)',
    mistakeExample: '3x^2 + 2x',
    prereq: 'Constant multiple rule',
    concept: 'Power rule derivatives',
    unlocks: 'Chain rule',
    working: 'd/dx(x^3) = 3x^2 and d/dx(2x) = 2. Any algebraically equivalent form verifies.',
    mistakeDiagnosis: 'You differentiated x^3 correctly, but left 2x unchanged. The derivative of cx is c.',
    fallbackHint: 'Apply the power rule term by term: bring down the exponent on x^3 and take the coefficient of 2x.',
    allowVariable: true,
    expected: (x) => 3 * x * x + 2,
    misconception: (x) => 3 * x * x + 2 * x,
  },
  {
    id: 'algebra',
    tab: 'Algebra',
    prompt: 'Solve for x',
    placeholder: 'Type a number or x = …',
    rightExample: '16/2',
    mistakeExample: '6.5',
    prereq: 'Distributive property',
    concept: 'Linear equations with parentheses',
    unlocks: 'Multi-step inequalities',
    working: 'Expand 2(x - 3) = 2x - 6 = 10, add 6 to get 2x = 16 and divide by 2. Any form equal to 8 verifies.',
    mistakeDiagnosis: 'You distributed 2 onto x but left -3 untouched (solving 2x - 3 = 10). Multiply every term inside the parentheses.',
    fallbackHint: 'Expand 2(x - 3) into 2x - 6 first, or divide both sides by 2.',
    allowVariable: false,
    expected: () => 8,
    misconception: () => 6.5,
  },
  {
    id: 'linalg',
    tab: 'Linear Algebra',
    prompt: 'Compute the 2×2 determinant',
    placeholder: 'Type a value or expression',
    rightExample: '2*3 - 1*1',
    mistakeExample: '7',
    prereq: 'Matrix entries and indexing',
    concept: '2×2 determinants',
    unlocks: '2×2 matrix inverses',
    working: 'Multiply the main diagonal (2·3 = 6) and subtract the off-diagonal product (1·1 = 1) to get 5.',
    mistakeDiagnosis: 'You added the diagonal products (6 + 1 = 7). A 2×2 determinant subtracts the off-diagonal product: ad - bc.',
    fallbackHint: 'Use det = ad - bc with a = 2, b = 1, c = 1 and d = 3.',
    allowVariable: false,
    expected: () => 5,
    misconception: () => 7,
  },
] as const

function FormulaPrompt({ id }: { id: CheckSample['id'] }) {
  if (id === 'calculus') {
    return (
      <div className="flex items-center gap-3 font-serif text-3xl text-mathua-primary sm:text-4xl">
        <span className="inline-flex flex-col items-center leading-none">
          <span className="border-b border-mathua-primary px-1 pb-0.5 text-xl italic">d</span>
          <span className="pt-0.5 text-xl italic">dx</span>
        </span>
        <span>
          (<i>x</i>
          <sup className="text-lg">3</sup> + 2<i>x</i>)
        </span>
      </div>
    )
  }
  if (id === 'algebra') {
    return (
      <div className="font-serif text-3xl text-mathua-primary sm:text-4xl">
        2(<i>x</i> − 3) = 10
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2 font-serif text-3xl text-mathua-primary sm:text-4xl">
      <span>det</span>
      <span className="inline-flex items-center">
        <span className="text-5xl font-light leading-none text-mathua-muted">(</span>
        <span className="grid grid-cols-2 gap-x-5 gap-y-1 px-2 text-center font-mono text-2xl">
          <span>2</span>
          <span>1</span>
          <span>1</span>
          <span>3</span>
        </span>
        <span className="text-5xl font-light leading-none text-mathua-muted">)</span>
      </span>
    </div>
  )
}

export function SymbolicCheckBand() {
  const [sampleIndex, setSampleIndex] = useState(0)
  const [input, setInput] = useState('')
  const [result, setResult] = useState<CheckResult>('idle')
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
          Symbolic equivalence · misconception diagnosis
        </span>
      </div>

      <CropFrame className="mt-6">
        <div
          id="check-panel"
          role="tabpanel"
          aria-labelledby={`check-tab-${sample.id}`}
          className="grid gap-10 border border-mathua-division bg-mathua-surface p-6 sm:p-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.85fr)]"
        >
          <div className="min-w-0">
            <h2 id="symbolic-heading" className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
              {sample.prompt}
            </h2>
            <div className="mt-5">
              <FormulaPrompt id={sample.id} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                runCheck(input)
              }}
              className="mt-6 flex max-w-[540px] flex-col gap-2 sm:flex-row"
            >
              <label htmlFor="landing-check-input" className="sr-only">
                Your answer
              </label>
              <input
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

            <div className="mt-3 flex flex-wrap items-center gap-5 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => runCheck(sample.rightExample)}
                className="text-mathua-blue hover:underline"
              >
                ▸ try equivalent form
              </button>
              <button
                type="button"
                onClick={() => runCheck(sample.mistakeExample)}
                className="text-mathua-secondary hover:text-mathua-red hover:underline"
              >
                ▸ try common mistake
              </button>
            </div>

            <div aria-live="polite" className="mt-5 min-h-[48px] max-w-[58ch] font-mono text-xs leading-relaxed">
              {result === 'idle' && (
                <p className="text-mathua-muted">
                  Type any algebraically equivalent form — Mathua verifies mathematical equivalence with SymPy rather than matching rigid strings.
                </p>
              )}
              {result === 'correct' && (
                <p className="text-mathua-primary">
                  <span className="mr-2 font-medium uppercase text-mathua-green">✓ Verified</span>
                  {sample.working}
                </p>
              )}
              {result === 'mistake' && (
                <p className="text-mathua-primary">
                  <span className="mr-2 font-medium uppercase text-mathua-red">✗ Misconception</span>
                  {sample.mistakeDiagnosis}
                </p>
              )}
              {result === 'other' && (
                <p className="text-mathua-secondary">
                  <span className="mr-2 font-medium uppercase text-mathua-red">✗ Not equivalent</span>
                  {sample.fallbackHint}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-col justify-between border-t border-mathua-division pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-muted">
                Live prerequisite chain
              </p>
              <ol className="mt-5 space-y-4 font-mono text-xs">
                <li className="flex items-baseline justify-between gap-3">
                  <span className="text-mathua-primary">{sample.prereq}</span>
                  <span className={result === 'mistake' ? 'text-mathua-red' : 'text-mathua-blue'}>
                    {result === 'mistake' ? 'reinforce' : 'mastered'}
                  </span>
                </li>
                <li className="flex items-baseline justify-between gap-3">
                  <span className="text-mathua-primary">{sample.concept}</span>
                  <span
                    className={
                      result === 'correct'
                        ? 'text-mathua-green'
                        : result === 'mistake' || result === 'other'
                          ? 'text-mathua-red'
                          : 'text-mathua-muted'
                    }
                  >
                    {result === 'correct'
                      ? 'verified'
                      : result === 'mistake'
                        ? 'review'
                        : result === 'other'
                          ? 'retry'
                          : 'in progress'}
                  </span>
                </li>
                <li className="flex items-baseline justify-between gap-3">
                  <span className={result === 'correct' ? 'text-mathua-primary' : 'text-mathua-muted'}>
                    {sample.unlocks}
                  </span>
                  <span className={result === 'correct' ? 'text-mathua-blue' : 'text-mathua-muted'}>
                    {result === 'correct' ? 'unlocked' : 'locked'}
                  </span>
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
// Free Forever vs Mathua Plus + Compact FAQ + Closing CTA
// ---------------------------------------------------------------------------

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
    q: 'Is Mathua really free?',
    a: `Yes. All ${conceptCount.toLocaleString()} concepts across ${domainCount} domains, the diagnostic, worked lessons, generated practice, mastery checks and FSRS-6 reviews are free forever under MIT.`,
  },
  {
    q: 'Does AI grade my answers or write the lessons?',
    a: 'No. Every concept, prerequisite and grade is owned by Mathua’s verified curriculum and SymPy symbolic grader. In Mathua Plus, AI powers Course Mapper, Socratic coaching without answer leaks and page-cited search over your uploaded textbooks.',
  },
] as const

export function PlusAndFaqBand() {
  const [filmOpen, setFilmOpen] = useState(false)
  const filmTriggerRef = useRef<HTMLButtonElement | null>(null)

  return (
    <section className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24">
      <div className="grid gap-12 border-t border-mathua-division pt-14 lg:grid-cols-2 lg:gap-16">
        {/* Left column: Free core vs Mathua Plus */}
        <div className="space-y-10">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-blue">
              Core · Free forever
            </span>
            <h2 className="mt-2 font-serif text-2xl tracking-tight text-mathua-primary sm:text-3xl">
              {conceptCount.toLocaleString()} concepts. {connectionCount.toLocaleString()} edges. MIT open source.
            </h2>
            <p className="mt-3 max-w-[54ch] font-mono text-xs leading-relaxed text-mathua-secondary">
              Adaptive CAT diagnostic, worked lessons, generated practice, SymPy symbolic grading, mastery checks and FSRS-6 spaced reviews stay free forever across all {domainCount} domains.
            </p>
          </div>

          <div className="border border-mathua-border bg-mathua-surface p-6 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-blue">
                Mathua Plus · Go further
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-mathua-muted">
                Course Mapper · Reasoning Lab · MCP
              </span>
            </div>
            <h3 className="mt-3 font-serif text-xl tracking-tight text-mathua-primary sm:text-2xl">
              Turn any syllabus, textbook or AI workflow into a mastery engine.
            </h3>
            <ul className="mt-4 space-y-3 font-mono text-xs leading-relaxed text-mathua-secondary">
              <li>
                <span className="font-medium text-mathua-primary">Course Mapper</span> — drop in any syllabus, PDF, DOCX, Markdown or URL (up to 64 MB, with automatic 24-page OCR for scanned PDFs) and map your exact course onto verified concept nodes.
              </li>
              <li>
                <span className="font-medium text-mathua-primary">Reasoning Lab &amp; Socratic Coaching</span> — {REASONING_DRILL_COUNT} proof, assumption, counterexample and formal Lean 4 drills across all {domainCount} domains with step-by-step coaching that never leaks the answer (4 free samplers).
              </li>
              <li>
                <span className="font-medium text-mathua-primary">Ask Docs, BYOK &amp; MCP</span> — page-cited answers over your uploaded textbooks, 30 supported AI providers (including Ollama and custom endpoints) and live read-only MCP for Claude, ChatGPT, Cursor and VS Code.
              </li>
            </ul>
            <div className="mt-6 flex flex-wrap items-center gap-4 font-mono text-xs">
              <Link
                href="/upgrade"
                className="inline-flex min-h-[38px] items-center border border-mathua-blue px-4 font-medium text-mathua-blue transition-colors hover:bg-mathua-blue hover:text-white dark:hover:text-[#0c0d0f]"
              >
                Unlock Mathua Plus →
              </Link>
              <Link href="/reasoning" className="text-mathua-secondary transition-colors hover:text-mathua-primary hover:underline">
                Try 4 free reasoning drills ↗
              </Link>
            </div>
          </div>
        </div>

        {/* Right column: Compact FAQ */}
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-mathua-muted">
            Questions, answered
          </span>
          <div className="mt-4 divide-y divide-mathua-division">
            {FAQS.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-base text-mathua-primary hover:text-mathua-blue">
                  <span>{item.q}</span>
                  <span aria-hidden="true" className="font-mono text-lg text-mathua-muted transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 max-w-[58ch] font-mono text-xs leading-relaxed text-mathua-secondary">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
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
