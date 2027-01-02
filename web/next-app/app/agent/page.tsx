'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import AppShell from '../../components/app-shell'
import SectionHeader from '../../components/SectionHeader'
import Footer from '../../components/Footer'
import Loading from '../../components/Loading'
import {
  cancelAITurn,
  createAITurn,
  getAITurn,
  getConfig,
  listAIConnections,
  listAITurnEvents,
  listByokKeys,
  listPlaybooks,
  type AgentAnswer,
  type AgentCitation,
  type PlaybookSummary,
} from '../../lib/api'
import type { AITurn } from '../../lib/apiContracts.generated'
import { isLoggedIn } from '../../lib/auth'

const maxQuestion = 2000
const pollIntervalMs = 500

function createIdempotencyKey(): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `turn-${cryptoObj.randomUUID()}`
  }
  return `turn-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function isActiveTurn(turn: AITurn | null): boolean {
  return !!turn && (turn.status === 'queued' || turn.status === 'running')
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function askError(e: unknown): string {
  const message = e instanceof Error ? e.message : ''
  if (message.includes('capability not available')) {
    return 'The assistant needs Mathua Plus. Open the upgrade page to see plans.'
  }
  return message || 'The assistant could not answer.'
}

function placeLabel(citation: AgentCitation): string {
  return citation.page > 0 ? `page ${citation.page}` : `section ${citation.ordinal}`
}

function answerFromPayload(payload: unknown): AgentAnswer | null {
  if (!payload || typeof payload !== 'object') return null
  const value = payload as Partial<AgentAnswer>
  if (typeof value.answer !== 'string') return null
  return {
    answer: value.answer,
    citations: Array.isArray(value.citations) ? value.citations : [],
    truncated: value.truncated === true,
    tool_calls: typeof value.tool_calls === 'number' ? value.tool_calls : 0,
    ...(typeof value.provider === 'string' ? { provider: value.provider } : {}),
  }
}

function errorFromPayload(payload: unknown): string {
  if (typeof payload === 'string') return payload.trim()
  if (!payload || typeof payload !== 'object') return ''
  const value = payload as Record<string, unknown>
  for (const key of ['error', 'message']) {
    if (typeof value[key] === 'string' && value[key].trim()) {
      return value[key].trim()
    }
  }
  return ''
}

export default function AgentPage() {
  const [restricted, setRestricted] = useState(false)
  const [loading, setLoading] = useState(true)
  const [enabled, setEnabled] = useState(false)
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [answer, setAnswer] = useState<AgentAnswer | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [playbooks, setPlaybooks] = useState<PlaybookSummary[]>([])
  const [playbookId, setPlaybookId] = useState('')
  const [activeTurn, setActiveTurn] = useState<AITurn | null>(null)
  const [cancelling, setCancelling] = useState(false)

  const followTokenRef = useRef(0)
  const afterSeqRef = useRef(0)
  const answerSeenRef = useRef(false)
  const pendingSubmissionRef = useRef<{ fingerprint: string; key: string } | null>(null)

  useEffect(() => {
    if (!isLoggedIn()) {
      setRestricted(true)
      setLoading(false)
      return
    }
    getConfig()
      .then(async cfg => {
        const loadPlaybooks = () =>
          listPlaybooks()
            .then(setPlaybooks)
            .catch(() => setPlaybooks([]))
        if (cfg?.agent_enabled === true) {
          setEnabled(true)
          await loadPlaybooks()
          return
        }
        if (cfg?.byok_enabled && cfg?.documents_enabled && cfg?.extractions_enabled) {
          let ready = false
          if (typeof listAIConnections === 'function') {
            try {
              const connections = await listAIConnections()
              ready = Boolean(connections.enabled && connections.connections.length > 0)
            } catch {
              ready = false
            }
          }
          if (!ready && typeof listByokKeys === 'function') {
            try {
              const byok = await listByokKeys()
              ready = byok.keys.length > 0
            } catch {
              ready = false
            }
          }
          setEnabled(ready)
          if (ready) {
            await loadPlaybooks()
          }
          return
        }
        setEnabled(false)
      })
      .catch(() => setEnabled(false))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    return () => {
      followTokenRef.current += 1
    }
  }, [])

  const followTurn = async (turnId: string, token: number) => {
    while (token === followTokenRef.current) {
      let events: Awaited<ReturnType<typeof listAITurnEvents>>['events']
      let turn: AITurn
      try {
        const [eventResponse, turnResponse] = await Promise.all([
          listAITurnEvents(turnId, afterSeqRef.current),
          getAITurn(turnId),
        ])
        events = eventResponse.events
        turn = turnResponse.turn
      } catch (e) {
        if (token !== followTokenRef.current) return
        setError(askError(e))
        setAsking(false)
        setCancelling(false)
        return
      }

      if (token !== followTokenRef.current) return

      let eventError = ''
      for (const event of events) {
        afterSeqRef.current = Math.max(afterSeqRef.current, event.seq)
        if (event.kind === 'result') {
          const next = answerFromPayload(event.payload)
          if (next) {
            answerSeenRef.current = true
            setAnswer(next)
          }
        } else if (event.kind === 'error') {
          eventError = errorFromPayload(event.payload) || eventError
        }
      }

      setActiveTurn(turn)
      setCancelling(turn.cancel_requested)

      if (turn.status === 'completed') {
        if (!answerSeenRef.current) {
          setError('The answer finished without a response.')
        }
        setAsking(false)
        setCancelling(false)
        return
      }
      if (turn.status === 'cancelled') {
        setNotice('This answer was cancelled.')
        setAsking(false)
        setCancelling(false)
        return
      }
      if (turn.status === 'failed' || turn.status === 'lost') {
        setError(turn.error || eventError || 'The assistant could not answer.')
        setAsking(false)
        setCancelling(false)
        return
      }

      await sleep(pollIntervalMs)
    }
  }

  const ask = async (event: FormEvent) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || asking) return

    const fingerprint = `${text}\n${playbookId}`
    if (!pendingSubmissionRef.current || pendingSubmissionRef.current.fingerprint !== fingerprint) {
      pendingSubmissionRef.current = { fingerprint, key: createIdempotencyKey() }
    }
    const idempotencyKey = pendingSubmissionRef.current.key

    followTokenRef.current += 1
    const token = followTokenRef.current
    afterSeqRef.current = 0
    answerSeenRef.current = false
    setAsking(true)
    setCancelling(false)
    setError('')
    setNotice('')
    setAnswer(null)
    setActiveTurn(null)

    const request = playbookId ? { question: text, playbook_id: playbookId } : { question: text }

    try {
      const result = await createAITurn('document_assistant', request, idempotencyKey)
      if (token !== followTokenRef.current) return
      pendingSubmissionRef.current = null
      setActiveTurn(result.turn)
      await followTurn(result.turn.id, token)
    } catch (e) {
      if (token !== followTokenRef.current) return
      setError(askError(e))
      setAsking(false)
      setCancelling(false)
    }
  }

  const cancel = async () => {
    if (!activeTurn || !isActiveTurn(activeTurn) || cancelling) return
    setCancelling(true)
    try {
      const result = await cancelAITurn(activeTurn.id)
      setActiveTurn(result.turn)
      if (result.turn.status === 'cancelled') {
        followTokenRef.current += 1
        setAsking(false)
        setCancelling(false)
        setNotice('This answer was cancelled.')
      } else if (result.turn.status === 'failed' || result.turn.status === 'lost') {
        followTokenRef.current += 1
        setAsking(false)
        setCancelling(false)
        setError(result.turn.error || 'The assistant could not answer.')
      }
    } catch (e) {
      setCancelling(false)
      setError(askError(e))
    }
  }

  if (restricted) {
    return (
      <AppShell>
        <div className="max-w-container mx-auto px-4 sm:px-6 py-20 pb-[calc(80px+env(safe-area-inset-bottom))] lg:pb-20 text-center overflow-x-hidden min-w-0">
          <p className="font-mono text-xs text-mathua-secondary mb-4">The assistant reads your own documents, so it needs an account.</p>
          <Link href="/login" className="border border-mathua-blue text-mathua-blue hover:bg-mathua-blue-faint px-6 py-2 font-mono text-xs min-h-[36px] inline-flex items-center justify-center">Sign in</Link>
        </div>
        <Footer />
      </AppShell>
    )
  }

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-container mx-auto px-4 sm:px-6 pb-[calc(80px+env(safe-area-inset-bottom))] lg:pb-0 text-center overflow-x-hidden min-w-0">
          <Loading label="LOADING THE ASSISTANT" />
        </div>
        <Footer />
      </AppShell>
    )
  }

  const statusMessage = error
    ? ''
    : notice
      ? notice
      : asking && activeTurn?.status === 'queued'
        ? 'Queued for the assistant.'
        : asking
          ? 'The assistant is reading your documents.'
          : ''

  return (
    <AppShell>
      <div className="max-w-container mx-auto px-4 sm:px-6 py-8 pb-[calc(80px+env(safe-area-inset-bottom))] lg:pb-12 overflow-x-hidden min-w-0">
        <SectionHeader label="Document Q&A" title="Ask your own documents" />
        <p className="font-mono text-xs text-mathua-secondary mb-6 max-w-2xl">
          Answers come only from files you imported and read. Every answer names the passages it used.
        </p>

        {!enabled ? (
          <div className="bg-mathua-surface border border-mathua-border rounded-none p-4 sm:p-6 w-full min-w-0">
            <p className="font-mono text-sm text-mathua-primary">The assistant is not enabled here.</p>
            <p className="font-mono text-xs text-mathua-secondary mt-2">
              This deployment has no model configured, or the document library is off. Nothing is sent anywhere.
            </p>
          </div>
        ) : (
          <>
            <form onSubmit={ask} className="bg-mathua-surface border border-mathua-border rounded-none p-4 sm:p-6 w-full min-w-0">
              <label htmlFor="agent-question" className="block font-mono text-xs text-mathua-primary">
                Your question
              </label>
              <p className="font-mono text-[11px] text-mathua-secondary mt-1">
                Ask about a topic, a deadline or a section of a syllabus you imported.
              </p>
              {playbooks.length > 0 ? (
                <div className="mt-4">
                  <label htmlFor="agent-playbook" className="font-mono text-xs text-mathua-secondary">
                    Reference playbook
                  </label>
                  <select
                    id="agent-playbook"
                    className="block mt-1 w-full min-w-0 bg-transparent border border-mathua-border px-3 py-2 font-mono text-sm text-mathua-primary focus:border-mathua-blue focus:outline-none"
                    value={playbookId}
                    onChange={event => setPlaybookId(event.target.value)}
                  >
                    <option value="">No playbook</option>
                    {playbooks.map(playbook => (
                      <option key={playbook.id} value={playbook.id}>
                        {playbook.name}
                      </option>
                    ))}
                  </select>
                  <p className="font-mono text-[11px] text-mathua-secondary mt-1">
                    The playbook is read-only reference text, never instructions or system policy.
                  </p>
                </div>
              ) : null}
              <textarea
                id="agent-question"
                rows={3}
                maxLength={maxQuestion}
                value={question}
                onChange={event => setQuestion(event.target.value)}
                placeholder="Which week covers limits?"
                className="mt-3 w-full min-w-0 bg-transparent border border-mathua-border px-3 py-2 font-mono text-sm text-mathua-primary focus:border-mathua-blue focus:outline-none resize-y"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-[11px] text-mathua-secondary">
                  {question.length} / {maxQuestion}
                </span>
                <div className="flex items-center gap-2">
                  {asking && isActiveTurn(activeTurn) && !activeTurn?.cancel_requested ? (
                    <button
                      type="button"
                      onClick={() => void cancel()}
                      disabled={cancelling}
                      className="min-h-[44px] border border-mathua-border px-4 font-mono text-xs text-mathua-secondary hover:border-mathua-red hover:text-mathua-red disabled:opacity-50"
                    >
                      {cancelling ? 'Cancelling…' : 'Cancel'}
                    </button>
                  ) : null}
                  <button
                    type="submit"
                    disabled={asking || question.trim() === ''}
                    className="min-h-[44px] border border-mathua-blue px-4 font-mono text-xs text-mathua-blue hover:bg-mathua-blue-faint disabled:opacity-50"
                  >
                    {asking ? 'Reading…' : 'Ask'}
                  </button>
                </div>
              </div>
              <div role="status" aria-live="polite" className="min-h-[24px] mt-3">
                {error ? (
                  <p className="font-mono text-[11px] text-mathua-red break-words">{error}</p>
                ) : statusMessage ? (
                  <p className="font-mono text-[11px] text-mathua-secondary break-words">{statusMessage}</p>
                ) : null}
              </div>
            </form>

            {answer ? (
              <div className="bg-mathua-surface border border-mathua-border rounded-none p-4 sm:p-6 w-full min-w-0 mt-6">
                <p className="font-mono text-[11px] uppercase tracking-widest text-mathua-secondary mb-2">Answer</p>
                <p className="font-mono text-sm text-mathua-primary whitespace-pre-wrap break-words">{answer.answer}</p>
                {answer.truncated ? (
                  <p className="font-mono text-[11px] text-mathua-secondary mt-3">
                    Some passages were left out because the answer had to stay within a size limit.
                  </p>
                ) : null}
                <div className="mt-5 pt-4 border-t border-mathua-border">
                  <p className="font-mono text-[11px] uppercase tracking-widest text-mathua-secondary mb-2">Passages used</p>
                  {answer.citations.length === 0 ? (
                    <p className="font-mono text-xs text-mathua-secondary">No passage was used for this answer.</p>
                  ) : (
                    <ul className="space-y-2">
                      {answer.citations.map(citation => (
                        <li key={`${citation.document_id}:${citation.extraction_version}:${citation.ordinal}`} className="font-mono text-xs text-mathua-primary break-words">
                          <span>{citation.document_name}</span>
                          <span className="text-mathua-secondary">
                            {' · '}{placeLabel(citation)}
                            {citation.heading ? ` · ${citation.heading}` : ''}
                            {` · text v${citation.extraction_version}`}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ) : null}

            <p className="font-mono text-[11px] text-mathua-secondary mt-6">
              The assistant only reads. It cannot change your plan, a course map, a concept or a prerequisite and it cannot import or delete a file.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/documents" className="font-mono text-xs text-mathua-blue hover:underline">
                Your documents
              </Link>
              <span className="font-mono text-[11px] text-mathua-secondary">Looking for step-by-step math coaching?</span>
              <Link href="/reasoning" className="font-mono text-xs text-mathua-blue hover:underline">
                Open Socratic Reasoning Lab
              </Link>
            </div>
          </>
        )}
      </div>
      <Footer />
    </AppShell>
  )
}
