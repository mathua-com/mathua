'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import ChoiceOptions from '../../components/ChoiceOptions'
import KatexContent from '../../components/KatexContent'
import LessonDiagram from '../../components/LessonDiagram'
import SectionHeader from '../../components/SectionHeader'
import XPTaskSummary from '../../components/XPTaskSummary'
import { MathAnswerInput, type MathFocusHandle } from '../../components/math/MathInput'
import { formatForQuestion } from '../../lib/answerFormat'
import { stemWithoutChoices } from '../../lib/choices'
import ProofInput, { proofAnswerForOrder, proofInitialOrder, proofSeedAnswer } from '../../components/proof/ProofInput'
import {
  finalizeTimedQuiz,
  getTimedQuiz,
  getTimedQuizResult,
  startTimedQuizSession,
  submitTimedQuizAnswer,
  type TimedQuizResultRes,
  type TimedQuizSessionRes,
  type TimedQuizSummaryRes,
} from '../../lib/api'

type Phase = 'loading' | 'intro' | 'run' | 'done'

const PHONE_KEYPAD_STORAGE_KEY = 'mathua_timed_quiz_phone_keypad'

function formatDuration(startedAt?: number, completedAt?: number): string {
  if (!startedAt || !completedAt || completedAt < startedAt) return '—'
  const totalSec = Math.max(0, Math.round((completedAt - startedAt) / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  return min > 0 ? `${min}m ${String(sec).padStart(2, '0')}s` : `${sec}s`
}

function newSubmissionId(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return `timed-quiz-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export default function TimedQuizHost() {
  const [phase, setPhase] = useState<Phase>('loading')
  const [summary, setSummary] = useState<TimedQuizSummaryRes | null>(null)
  const [session, setSession] = useState<TimedQuizSessionRes | null>(null)
  const [result, setResult] = useState<TimedQuizResultRes | null>(null)
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState('')
  const [order, setOrder] = useState<string[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [remaining, setRemaining] = useState(0)
  // Mathua's keypad is the default because it carries the symbols a phone
  // keypad cannot. The learner can hand the answer field back to the device
  // keypad from the control above it, and that choice follows them to the next
  // quiz.
  const [phoneKeypad, setPhoneKeypad] = useState(false)
  const mathFocusRef = useRef<MathFocusHandle | null>(null)
  const phoneInputRef = useRef<HTMLInputElement | null>(null)
  const focusAfterKeypadSwitch = useRef(false)
  const offsetRef = useRef(0)
  const submissionIds = useRef<Record<string, string>>({})
  const questionShownAt = useRef(0)
  const expiredRef = useRef(false)

  // Seed a proof item's arrangement when it is served.
  const servedItem = session?.items[index]
  const servedProof = servedItem?.proof ?? null
  useEffect(() => {
    setOrder(proofInitialOrder(servedProof))
    setAnswer(proofSeedAnswer(servedProof))
  }, [servedItem?.item_id, servedProof])

  const loadSummary = useCallback(async () => {
    try {
      const data = await getTimedQuiz()
      setSummary(data)
      setPhase('intro')
    } catch {
      setError('Could not load the timed quiz. Try again.')
      setPhase('intro')
    }
  }, [])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])

  useEffect(() => {
    try {
      if (window.localStorage.getItem(PHONE_KEYPAD_STORAGE_KEY) === '1') setPhoneKeypad(true)
    } catch {
      // A blocked storage read leaves the math keypad as the default.
    }
  }, [])

  useEffect(() => {
    if (!focusAfterKeypadSwitch.current) return
    focusAfterKeypadSwitch.current = false
    if (phoneKeypad) phoneInputRef.current?.focus()
    else mathFocusRef.current?.focus()
  }, [phoneKeypad])

  const toggleKeypad = useCallback(() => {
    const next = !phoneKeypad
    focusAfterKeypadSwitch.current = true
    if (next) window.mathVirtualKeyboard?.hide()
    try {
      window.localStorage.setItem(PHONE_KEYPAD_STORAGE_KEY, next ? '1' : '0')
    } catch {
      // The choice still applies to this run when storage is unavailable.
    }
    setPhoneKeypad(next)
  }, [phoneKeypad])

  const finish = useCallback((data: TimedQuizResultRes) => {
    setResult(data)
    setSession(null)
    setPhase('done')
  }, [])

  const expire = useCallback(async (runId: string) => {
    if (expiredRef.current) return
    expiredRef.current = true
    try {
      finish(await finalizeTimedQuiz(runId))
    } catch {
      setError('The quiz time ran out, but the result could not be loaded. Try again.')
      setPhase('intro')
    }
  }, [finish])

  useEffect(() => {
    if (phase !== 'run' || !session) return
    const tick = () => {
      const left = session.deadline_at - (Date.now() + offsetRef.current)
      setRemaining(left)
      if (left <= 0) void expire(session.run_id)
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [phase, session, expire])

  async function start(retake = false) {
    setBusy(true)
    setError('')
    expiredRef.current = false
    try {
      const data = await startTimedQuizSession(retake ? { retake: true } : undefined)
      if ('expired' in data) {
        finish(data.result)
        return
      }
      offsetRef.current = data.server_now - Date.now()
      sessionStorage.setItem('timed_quiz_run', data.run_id)
      setSession(data)
      setIndex(0)
      setAnswer('')
      questionShownAt.current = Date.now()
      setPhase('run')
    } catch {
      setError(retake ? 'The retake quiz could not start. Complete any pending reviews and try again.' : 'The timed quiz could not start. Try again.')
    } finally {
      setBusy(false)
    }
  }

  async function viewLatest() {
    if (!summary?.latest) return
    setBusy(true)
    setError('')
    try {
      finish(await getTimedQuizResult(summary.latest.run_id))
    } catch {
      setError('The last timed quiz result could not be loaded.')
    } finally {
      setBusy(false)
    }
  }

  function advance() {
    if (!session) return
    const next = index + 1
    setAnswer('')
    questionShownAt.current = Date.now()
    if (next >= session.items.length) {
      void finalizeTimedQuiz(session.run_id).then(finish).catch(() => {
        setError('The quiz could not be finalized. Try again.')
      })
      return
    }
    setIndex(next)
  }

  async function submit(dontKnow: boolean) {
    if (!session) return
    const item = session.items[index]
    if (!item) return
    if (!dontKnow && !answer.trim()) return
    setBusy(true)
    setError('')
    const submissionId = submissionIds.current[item.item_id] ?? newSubmissionId()
    submissionIds.current[item.item_id] = submissionId
    try {
      const data = await submitTimedQuizAnswer(
        session.run_id,
        item.item_id,
        dontKnow ? '' : answer.trim(),
        Math.max(0.5, (Date.now() - questionShownAt.current) / 1000),
        submissionId,
        dontKnow,
      )
      if (data.expired && data.result) {
        finish(data.result)
        return
      }
      if (data.ungraded) {
        setError('Grading is temporarily unavailable. Try again.')
        return
      }
      if (data.completed && data.result) {
        finish(data.result)
        return
      }
      // Closed-book assessment: move directly to the next question without
      // showing solutions or expected answers mid-quiz.
      advance()
    } catch {
      setError('The answer could not be submitted. Try again.')
    } finally {
      setBusy(false)
    }
  }

  if (phase === 'loading') {
    return <p className="text-mathua-secondary text-sm font-mono text-center py-16">Loading timed quiz...</p>
  }

  if (phase === 'done' && result) {
    const resultAdjustment = result.items.reduce((sum, item) => sum + (item.xp_adjustment ?? 0), 0)
    const lastAdjustmentItem = result.items.slice().reverse().find(item => (item.xp_adjustment ?? 0) !== 0 || item.xp_note)
    const pendingFollowUps = result.retake_pending ?? result.remediation
    const missedCount = Math.max(0, result.question_count - result.correct_count)
    const elapsedText = formatDuration(result.started_at, result.completed_at)
    return (
      <div className="max-w-2xl mx-auto min-w-0">
        <SectionHeader label="Timed quiz result" title={`${result.score_percent}% correct`} />
        <div className="border border-mathua-border bg-mathua-surface rounded-none p-5 mb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <Stat label="Correct" value={`${result.correct_count}/${result.question_count}`} />
            <Stat label="Missed" value={String(missedCount)} />
            <Stat label="Time" value={elapsedText} />
            <Stat label="XP earned" value={`+${result.xp_earned}`} />
          </div>
        </div>

        <XPTaskSummary
          answerXP={result.xp_earned}
          adjustment={resultAdjustment}
          note={lastAdjustmentItem?.xp_note}
          source={lastAdjustmentItem?.xp_source}
          className="mb-6 text-left"
        />

        {result.retake_available && (
          <div className="mb-6 border border-mathua-blue bg-mathua-surface rounded-none p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-mathua-blue">Retake quiz unlocked</p>
              <p className="mt-1 text-sm text-mathua-secondary">
                You completed follow-up reviews for your missed concepts. Take a fresh retake quiz now.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void start(true)}
              disabled={busy}
              className="border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint rounded-none h-10 px-5 font-mono text-xs shrink-0 disabled:opacity-50"
            >
              Retake quiz →
            </button>
          </div>
        )}

        {pendingFollowUps.length > 0 && !result.retake_available && (
          <div className="mb-6 border border-mathua-border bg-mathua-surface rounded-none p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-mathua-muted mb-1">
              Follow-up reviews required ({pendingFollowUps.length})
            </p>
            <p className="text-xs text-mathua-secondary mb-3">
              Missed and unanswered topics are queued for review. Answer them correctly in Learn to unlock an earned retake quiz.
            </p>
            <div className="flex flex-wrap gap-2">
              {pendingFollowUps.map((entry) => (
                <Link key={entry.concept_id} href={entry.href} className="border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint px-3 py-1.5 font-mono text-xs rounded-none">
                  Review {entry.concept_name} →
                </Link>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {result.items.map((item, idx) => (
            <div key={item.item_id} className={`border bg-mathua-surface rounded-none p-4 ${item.correct ? 'border-mathua-green-faint' : 'border-mathua-red-faint'}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-mathua-muted">
                  Q{idx + 1} · {item.concept_name}
                </span>
                <span className={`font-mono text-[11px] uppercase tracking-wider ${item.correct ? 'text-mathua-green' : 'text-mathua-red'}`}>
                  {item.status !== 'answered' ? 'Unanswered' : item.correct ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              {item.diagram && (
                <figure className="my-3">
                  <LessonDiagram src={item.diagram} alt={`Diagram for ${item.concept_name}`} />
                </figure>
              )}
              <KatexContent className="text-mathua-primary text-sm whitespace-pre-wrap break-words">{stemWithoutChoices(item.question)}</KatexContent>
              {item.proof && item.score !== undefined && (
                <p className="mt-2 font-mono text-xs text-mathua-secondary">Score: {Math.round(item.score * 100)} / 100</p>
              )}
              {item.proof && item.grading_feedback && (
                <KatexContent className="mt-2 text-mathua-secondary text-sm whitespace-pre-wrap">{item.grading_feedback}</KatexContent>
              )}
              {!item.proof && (
                <p className="mt-2 font-mono text-xs text-mathua-secondary">
                  {item.status === 'answered' ? `Your answer: ${item.answer || 'None'}` : 'Not answered'}
                  {item.expected_answer ? ` · Expected: ${item.expected_answer}` : ''}
                </p>
              )}
              {item.explanation && (
                <div className="mt-3 border-t border-mathua-border pt-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted mb-1">Worked solution</p>
                  <KatexContent className="text-mathua-secondary text-sm whitespace-pre-wrap">{item.explanation}</KatexContent>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3 justify-center">
          <button type="button" onClick={() => { if (typeof window !== 'undefined') window.scrollTo(0, 0); void loadSummary() }} className="border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint rounded-none h-11 px-6 font-mono text-xs">
            Back to timed quiz
          </button>
          <Link href="/profile" className="border border-mathua-border text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue rounded-none h-11 px-6 font-mono text-xs inline-flex items-center">
            Back to profile
          </Link>
        </div>
      </div>
    )
  }

  if (phase === 'run' && session) {
    const item = session.items[index]
    if (!item) return null
    const isLast = index >= session.items.length - 1
    const answerFormat = formatForQuestion(item)
    const completedCount = session.questions_total - session.items.length + index
    return (
      <div className="max-w-2xl mx-auto min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <SectionHeader label={`Question ${completedCount + 1} of ${session.questions_total}`} title={item.concept_name} />
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted border border-mathua-border px-2 py-1">
              Closed-book
            </span>
            <span className={`font-mono text-sm tabular-nums ${remaining <= 60_000 ? 'text-mathua-red font-semibold' : 'text-mathua-secondary'}`}>
              {formatRemaining(remaining)}
            </span>
          </div>
        </div>
        <div className="w-full h-1 bg-mathua-border mb-4" aria-hidden="true">
          <div
            className="h-full bg-mathua-blue transition-all duration-200"
            style={{ width: `${Math.min(100, Math.round(((completedCount + 1) / Math.max(1, session.questions_total)) * 100))}%` }}
          />
        </div>
        <div className="border border-mathua-border bg-mathua-surface rounded-none p-4 sm:p-6 mb-6">
          {item.diagram && (
            <figure className="mb-4">
              <LessonDiagram src={item.diagram} alt={`Diagram for ${item.concept_name}`} />
            </figure>
          )}
          <div className="bg-mathua-code border border-mathua-border rounded-none p-4 sm:p-6 text-center mb-4">
            <KatexContent className="text-mathua-primary text-lg font-mono font-light whitespace-pre-wrap break-words">{servedProof ? servedProof.prompt : stemWithoutChoices(item.question)}</KatexContent>
          </div>
          {!servedProof && (
            <ChoiceOptions question={item.question} value={answer} onPick={setAnswer} disabled={busy} />
          )}
          {!servedProof && (
            <div className="mb-2 mt-3 flex justify-end">
              <button
                type="button"
                onClick={toggleKeypad}
                className="border border-mathua-border rounded-none px-2 py-1 font-mono text-[11px] text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue"
              >
                {phoneKeypad ? 'Use math keypad' : 'Use phone keypad'}
              </button>
            </div>
          )}
          <form onSubmit={(event) => { event.preventDefault(); void submit(false) }} className={`flex gap-3 ${servedProof ? 'flex-col' : 'flex-col sm:flex-row'}`}>
            <label htmlFor="timed-quiz-answer" className="sr-only">Your answer</label>
            {servedProof ? (
              <ProofInput
                proof={servedProof}
                order={order}
                onChange={ids => { setOrder(ids); setAnswer(proofAnswerForOrder(servedProof, ids)) }}
                disabled={busy}
              />
            ) : phoneKeypad ? (
              <input
                ref={phoneInputRef}
                id="timed-quiz-answer"
                value={answer}
                onChange={(event) => setAnswer(event.target.value)}
                inputMode={answerFormat.inputMode}
                enterKeyHint="go"
                autoComplete="off"
                placeholder="Your answer..."
                disabled={busy}
                className="min-h-[44px] w-full sm:flex-1 min-w-0 border border-mathua-border rounded-none bg-mathua-bg px-3 py-2.5 font-mono text-sm text-mathua-primary focus:border-mathua-blue focus:outline-none disabled:opacity-50"
              />
            ) : (
              <MathAnswerInput
                id="timed-quiz-answer"
                value={answer}
                onChange={setAnswer}
                onSubmit={() => void submit(false)}
                gradingType={item.grading_type}
                conceptId={item.concept_id}
                disabled={busy}
                placeholder="Your answer..."
                inputMode={answerFormat.inputMode}
                focusRef={mathFocusRef}
                className="flex-1 min-w-0"
              />
            )}
            <button type="submit" disabled={!answer.trim() || busy} className="border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint rounded-none h-11 px-6 font-mono text-xs disabled:opacity-50 shrink-0">
              {isLast ? 'Submit & finish' : 'Submit answer'}
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            {!servedProof ? <p className="font-mono text-[11px] text-mathua-muted">{answerFormat.hint}</p> : <span />}
            <div className="flex gap-3">
              <button type="button" onClick={() => void submit(true)} disabled={busy} className="font-mono text-[11px] text-mathua-muted hover:text-mathua-red underline underline-offset-2">
                I don&apos;t know
              </button>
            </div>
          </div>
          <p className="mt-3 font-mono text-[10px] text-mathua-muted">
            Full worked solutions and score appear after you submit the final question or the timer ends.
          </p>
        </div>
        {error && <p className="text-mathua-red text-sm font-mono text-center">{error}</p>}
      </div>
    )
  }

  const quizSize = summary?.quiz_size ?? 8
  const durationMinutes = Math.round((summary?.duration_seconds ?? 900) / 60)
  const pendingReviews = summary?.retake_pending ?? []

  return (
    <div className="max-w-2xl mx-auto">
      <SectionHeader label="Timed quiz" title="Closed-book mastery check" />
      <div className="border border-mathua-border bg-mathua-surface rounded-none p-5">
        <p className="text-mathua-secondary text-sm mb-4">
          Every {summary?.gate_xp ?? 150} XP unlocks a closed-book quiz of up to {quizSize} questions in {durationMinutes} minutes over your recently learned and mastered concepts. Solutions appear after submission. Passing earns spaced-review credit; misses queue follow-up reviews and unlock a free retake once cleared.
        </p>
        {summary && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5 border border-mathua-border p-3 bg-mathua-bg">
            <Stat label="Eligible XP" value={`${summary.eligible_xp}/${summary.gate_xp}`} />
            <Stat label="Format" value={`Up to ${quizSize} Q · ${durationMinutes}m`} />
            <Stat label="Status" value={summary.active ? 'In progress' : summary.due ? 'Due' : summary.retake_available ? 'Retake ready' : 'Not yet due'} />
            <Stat label="Last score" value={summary.latest ? `${summary.latest.correct_count}/${summary.latest.question_count}` : '—'} />
          </div>
        )}
        {summary?.active && (
          <button type="button" onClick={() => void start(false)} disabled={busy} className="w-full border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint rounded-none h-11 px-6 font-mono text-xs mb-3">
            Resume timed quiz →
          </button>
        )}
        {!summary?.active && summary?.due && (
          <button type="button" onClick={() => void start(false)} disabled={busy} className="w-full border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint rounded-none h-11 px-6 font-mono text-xs mb-3">
            Start timed quiz
          </button>
        )}
        {!summary?.active && summary?.retake_available && (
          <button type="button" onClick={() => void start(true)} disabled={busy} className="w-full border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint rounded-none h-11 px-6 font-mono text-xs mb-3">
            Retake quiz (follow-up reviews complete)
          </button>
        )}
        {!summary?.active && pendingReviews.length > 0 && !summary?.retake_available && (
          <div className="mb-4 border border-mathua-border bg-mathua-bg p-4">
            <p className="font-mono text-[11px] uppercase tracking-wider text-mathua-muted mb-1">
              Complete follow-up reviews to unlock a free retake
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {pendingReviews.map((entry) => (
                <Link key={entry.concept_id} href={entry.href} className="border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint px-3 py-1.5 font-mono text-xs">
                  Review {entry.concept_name} →
                </Link>
              ))}
            </div>
          </div>
        )}
        {!summary?.active && summary && !summary.due && !summary.retake_available && (
          <p className="font-mono text-xs text-mathua-muted mb-4">
            {pendingReviews.length > 0
              ? `Complete the follow-up reviews above to unlock a free retake, or earn ${Math.max(0, summary.gate_xp - summary.eligible_xp)} more eligible XP for your next timed quiz.`
              : `Earn ${Math.max(0, summary.gate_xp - summary.eligible_xp)} more eligible XP to unlock the next timed quiz.`}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-3">
          {summary?.latest && (
            <button type="button" onClick={() => void viewLatest()} disabled={busy} className="flex-1 border border-mathua-border text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue rounded-none h-11 px-6 font-mono text-xs">
              View last result ({summary.latest.correct_count}/{summary.latest.question_count})
            </button>
          )}
          <Link
            href="/learn"
            className={`flex-1 rounded-none h-11 px-6 font-mono text-xs inline-flex items-center justify-center transition-colors ${
              !summary?.active && !summary?.due && !summary?.retake_available
                ? 'border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint'
                : 'border border-mathua-border text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue'
            }`}
          >
            Go to Learn →
          </Link>
        </div>
        {error && <p className="mt-3 text-mathua-red text-sm font-mono">{error}</p>}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">{label}</p>
      <p className="text-lg font-semibold tabular-nums text-mathua-primary">{value}</p>
    </div>
  )
}
