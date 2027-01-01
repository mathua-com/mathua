'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import dynamic from 'next/dynamic'
import {
	askAssistant,
	askAssistantStream,
	getConfig,
	rateAssistant,
	type AIConnectionView,
	type AssistantPart,
	type AssistantReply,
	type AssistantTurn,
} from '../lib/api'
import { splitMath } from '../lib/assistantMath'
import { splitStreamingMath } from '../lib/streamingMathBuffer'
import { useSmartAutoScroll } from '../lib/useSmartAutoScroll'
import {
	parseSavedHistory,
	sanitizeInternalMathuaHref,
	type SafeHistoryMessage,
	type SafeHistoryPart,
} from '../lib/historyValidation'
import { SlopeFieldTrace, type AssistantTracePhase } from './SlopeFieldTrace'
import {
	ArrowDown,
	ArrowUp,
	Bell,
	CircleStop,
	Close,
	Copy,
	CopyCheck,
	Expand,
	MessagesSquare,
	RotateCcw,
	Scan,
	Shrink,
	Sparkles,
	ThumbsDown,
	ThumbsUp,
} from './icons'
import { useAnnouncementsFeed } from './announcements/useAnnouncementsFeed'
import AIModelButton from './ai/AIModelButton'

const AssistantMath = dynamic(() => import('./AssistantMath'), { ssr: false })

function AssistantText({ text }: { text: string }) {
	const parts = splitMath(text)
	if (parts.length === 1 && parts[0].kind === 'text') return <>{text}</>
	return (
		<>
			{parts.map((p, i) =>
				p.kind === 'math' ? (
					<AssistantMath key={i} tex={p.tex} display={p.display} />
				) : (
					<span key={i}>{p.text}</span>
				),
			)}
		</>
	)
}

type Bubble = AssistantTurn & {
	id?: string
	parts?: AssistantPart[]
	providerLabel?: string
	providerId?: string
	providerName?: string
	modelId?: string
	usingUserModel?: boolean
	streaming?: boolean
	stopped?: boolean
	rating?: 'up' | 'down' | null
	phase?: AssistantTracePhase
	traceCollapsed?: boolean
	createdAt?: number
	startedAt?: number
	durationMs?: number
}

type Status = 'loading' | 'on' | 'off'

const SUGGESTIONS = ['What is Mathua?', 'Where should I start?']
const BYOK_SUGGESTIONS = ['Explain derivatives intuitively', 'Walk through integration by parts', 'Where should I start?']

function suggestionsForPath(pathname: string, hasModel: boolean): string[] {
	if (hasModel) {
		if (pathname.startsWith('/learn') || pathname.startsWith('/study')) {
			return ['Explain this concept in simple terms', 'Give me a worked example', 'What should I review next?']
		}
		if (pathname.startsWith('/review')) return ['Explain the idea behind this card', 'Give me a hint without the answer', 'How do I remember this?']
		if (pathname.startsWith('/plan')) return ['Help me plan this week', 'What should I focus on first?', 'How do I catch up?']
		if (pathname.startsWith('/graph') || pathname.startsWith('/concept')) return ['What depends on this concept?', 'What should I learn before this?', 'Where does this fit in the graph?']
		if (pathname.startsWith('/course-mapper') || pathname.startsWith('/documents')) return ['Summarise this document', 'What should I study first?', 'Explain this topic simply']
		return BYOK_SUGGESTIONS
	}
	if (pathname.startsWith('/learn') || pathname.startsWith('/study')) return ['Where should I start?', 'What is Mathua?']
	if (pathname.startsWith('/review')) return ['How does review work?', 'Where should I start?']
	if (pathname.startsWith('/plan')) return ['How do I make a study plan?', 'Where should I start?']
	return SUGGESTIONS
}

const AREAS = [
	{ label: 'Start learning', href: '/learn' },
	{ label: 'Socratic reasoning', href: '/reasoning' },
	{ label: 'Take the diagnostic', href: '/diagnose' },
	{ label: 'Plan a goal', href: '/plan' },
	{ label: 'Concept graph', href: '/graph' },
	{ label: 'Glossary', href: '/glossary' },
]

export const ASSISTANT_CONSENT_KEY = 'mathua.assistant-consent'
export const ASSISTANT_CONSENT_VERSION = 'v2'
export const ASSISTANT_EXPANDED_KEY = 'mathua.assistant-expanded'
export const ASSISTANT_HISTORY_KEY = 'mathua.assistant-history'

type Consent = 'unknown' | 'given' | 'needed'

function failureCopy(e: unknown, isConnected: boolean): string {
	const message = e instanceof Error ? e.message : ''
	if (message.includes('429')) {
		return 'That is today\u2019s limit for the assistant. The rest of Mathua works as usual.'
	}
	if (isConnected && (message === 'ai request failed' || message === 'ai unavailable')) {
		return 'Your connected AI provider did not answer. Try again or choose another model in settings.'
	}
	if (isConnected && message && !message.startsWith('Assistant unavailable:') && !message.includes('did not finish')) {
		return message
	}
	return 'The assistant is unavailable right now. Everything else still works.'
}

function cleanStreamingText(text: string): string {
	return text.replace(/\[\[[A-Za-z0-9_-]+\]\]/g, '').replace(/\[\[[A-Za-z0-9_-]*$/, '')
}

function newTurnId(): string {
	if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
	return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function phaseOf(turn: Bubble): AssistantTracePhase {
	if (turn.phase) return turn.phase
	if (turn.streaming) return turn.content ? 'streaming' : 'thinking'
	if (turn.stopped) return 'stopped'
	return 'done'
}

function isActivePhase(phase: AssistantTracePhase): boolean {
	return phase === 'thinking' || phase === 'streaming'
}

function safePartHref(part: AssistantPart): string | null {
	if (!part.link) return null
	return sanitizeInternalMathuaHref(part.link.href)
}

function historyParts(turn: Bubble): SafeHistoryPart[] {
	if (turn.parts && turn.parts.length > 0) {
		const parts: SafeHistoryPart[] = []
		for (const part of turn.parts) {
			if (part.link) {
				const href = sanitizeInternalMathuaHref(part.link.href)
				if (href) parts.push({ type: 'link', label: part.link.label.slice(0, 200), href })
				else if (part.link.label) parts.push({ type: 'text', text: part.link.label.slice(0, 200) })
			} else if (typeof part.text === 'string' && part.text !== '') {
				parts.push({ type: 'text', text: part.text.slice(0, 32_000) })
			}
		}
		if (parts.length > 0) return parts
	}
	const content = turn.content.trim()
	if (!content) return []
	return [{ type: 'text', text: content.slice(0, 32_000) }]
}

function bubbleFromSaved(message: SafeHistoryMessage): Bubble {
	const parts: AssistantPart[] = message.parts.map(part =>
		part.type === 'link'
			? { link: { id: 'history-link', label: part.label, href: part.href } }
			: { text: part.text },
	)
	const content = message.parts.map(part => (part.type === 'text' ? part.text : part.label)).join('')
	return {
		id: message.id,
		role: message.role,
		content,
		parts,
		createdAt: message.createdAt,
		providerName: message.provider,
		providerId: message.provider,
		modelId: message.model,
		providerLabel: message.provider ? [message.provider, message.model].filter(Boolean).join(' · ') : undefined,
		rating: message.rating ?? null,
		phase: 'done',
		streaming: false,
	}
}

function loadHistory(raw: string): Bubble[] {
	if (!raw) return []
	return parseSavedHistory(raw).slice(-40).map(bubbleFromSaved)
}

function historyForRequest(turns: Bubble[], limit = 8): AssistantTurn[] {
	return turns
		.filter(t => !t.streaming && t.content.trim() !== '')
		.slice(-limit)
		.map(t => ({ role: t.role, content: t.content }))
}

function modelLabel(model: { label: string; model: string } | null): string {
	if (!model) return ''
	return [model.label, model.model].filter(Boolean).join(' · ')
}

function ReplyBody({ turn, onNavigate }: { turn: Bubble; onNavigate?: () => void }) {
	const phase = phaseOf(turn)
	const streaming = phase === 'streaming'
	const text = streaming ? cleanStreamingText(turn.content) : turn.content
	const settledParts = !streaming && turn.parts && turn.parts.length > 0 ? turn.parts : null

	if (settledParts) {
		return (
			<div className="mathua-prose-stream">
				<p className="whitespace-pre-wrap break-words">
					{settledParts.map((part, index) => {
						if (part.link) {
							const href = safePartHref(part)
							if (!href) return <span key={index}>{part.link.label}</span>
							return (
								<Link
									key={index}
									href={href}
									onClick={onNavigate}
									className="text-mathua-blue underline decoration-mathua-border underline-offset-2 hover:decoration-mathua-blue"
								>
									{part.link.label}
								</Link>
							)
						}
						return <AssistantText key={index} text={part.text ?? ''} />
					})}
				</p>
			</div>
		)
	}

	if (streaming) {
		const { stableContent, pendingMath } = splitStreamingMath(text, true)
		return (
			<div className="mathua-prose-stream">
				{stableContent ? (
					<p className="whitespace-pre-wrap break-words">
						<AssistantText text={stableContent} />
						{!pendingMath ? <span className="mathua-stream-caret" aria-hidden="true" /> : null}
						{pendingMath?.kind === 'inline' ? (
							<>
								<span className="mathua-math-pending-inline" aria-label="Rendering equation">
									…
								</span>
								<span className="mathua-stream-caret" aria-hidden="true" />
							</>
						) : null}
					</p>
				) : null}
				{pendingMath?.kind === 'display' ? (
					<div className="mathua-math-pending-block">
						<span>Rendering equation</span>
						<span className="mathua-stream-caret" aria-hidden="true" />
					</div>
				) : null}
				{!stableContent && pendingMath?.kind === 'inline' ? (
					<p>
						<span className="mathua-math-pending-inline" aria-label="Rendering equation">
							…
						</span>
						<span className="mathua-stream-caret" aria-hidden="true" />
					</p>
				) : null}
				{!stableContent && !pendingMath ? (
					<p>
						<span className="mathua-stream-caret" aria-hidden="true" />
					</p>
				) : null}
			</div>
		)
	}

	if (!text.trim()) return null
	return (
		<div className="mathua-prose-stream">
			<p className="whitespace-pre-wrap break-words">
				<AssistantText text={text} />
			</p>
		</div>
	)
}

export default function AssistantDock() {
	const pathname = usePathname() ?? '/'
	const [status, setStatus] = useState<Status>('loading')
	const [byokEnabled, setByokEnabled] = useState(false)
	const [open, setOpen] = useState(false)
	const [expanded, setExpanded] = useState(false)
	const [fullscreen, setFullscreen] = useState(false)
	const [consent, setConsent] = useState<Consent>('unknown')
	const [consentChecked, setConsentChecked] = useState(false)
	const [turns, setTurns] = useState<Bubble[]>([])
	const [draft, setDraft] = useState('')
	const [busy, setBusy] = useState(false)
	const [streamingNow, setStreamingNow] = useState(false)
	const [error, setError] = useState('')
	const [lastFailed, setLastFailed] = useState<{ message: string; history: AssistantTurn[] } | null>(null)
	const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
	const [activeModel, setActiveModel] = useState<{ label: string; model: string } | null>(null)
	const [clock, setClock] = useState(() => Date.now())
	const inputRef = useRef<HTMLTextAreaElement>(null)
	const panelRef = useRef<HTMLElement>(null)
	const launcherRef = useRef<HTMLButtonElement>(null)
	const abortRef = useRef<AbortController | null>(null)
	const wasOpenRef = useRef(false)

	const lastTurn = turns[turns.length - 1]
	const scrollDependency = useMemo(
		() => `${open}:${turns.length}:${lastTurn?.content.length ?? 0}:${lastTurn ? phaseOf(lastTurn) : ''}:${error}`,
		[open, turns.length, lastTurn, error],
	)
	const {
		containerRef: listRef,
		isDetached,
		handleScroll: handleListScroll,
		scrollToBottom,
	} = useSmartAutoScroll<HTMLDivElement>(scrollDependency, busy && streamingNow)

	const thinkingActive = turns.some(turn => phaseOf(turn) === 'thinking')

	useEffect(() => {
		if (!thinkingActive) return
		setClock(Date.now())
		const id = window.setInterval(() => setClock(Date.now()), 1000)
		return () => window.clearInterval(id)
	}, [thinkingActive])

	const handleModelChanged = useCallback(
		(state: { connection: AIConnectionView | null; model: string }) => {
			if (state.connection) {
				setActiveModel({
					label: state.connection.label,
					model: state.model || state.connection.default_model,
				})
			} else {
				setActiveModel(null)
			}
		},
		[],
	)

	useEffect(() => {
		let alive = true
		const loadConfig = () => {
			getConfig()
				.then(c => {
					if (!alive) return
					setByokEnabled(c?.byok_enabled === true)
					setStatus(c?.ai_enabled ? 'on' : 'off')
				})
				.catch(() => {
					if (alive) setStatus('off')
				})
		}
		loadConfig()
		window.addEventListener('mathua:ai-connections-changed', loadConfig)
		return () => {
			alive = false
			window.removeEventListener('mathua:ai-connections-changed', loadConfig)
		}
	}, [])

	useEffect(() => {
		let stored = ''
		let storedExpanded = ''
		let storedHistory = ''
		try {
			stored = window.localStorage.getItem(ASSISTANT_CONSENT_KEY) ?? ''
			storedExpanded = window.localStorage.getItem(ASSISTANT_EXPANDED_KEY) ?? ''
			storedHistory = window.localStorage.getItem(ASSISTANT_HISTORY_KEY) ?? ''
		} catch {
			stored = ''
			storedExpanded = ''
			storedHistory = ''
		}
		const given = stored === ASSISTANT_CONSENT_VERSION
		setConsent(given ? 'given' : 'needed')
		setExpanded(storedExpanded === '1')
		if (given) setTurns(loadHistory(storedHistory))
	}, [])

	useEffect(() => {
		if (consent !== 'given') return
		try {
			const stored: SafeHistoryMessage[] = turns
				.filter(turn => {
					const phase = phaseOf(turn)
					return phase !== 'thinking' && phase !== 'streaming'
				})
				.slice(-40)
				.map(turn => {
					const parts = historyParts(turn)
					return {
						id: turn.id ?? newTurnId(),
						role: turn.role,
						parts,
						createdAt: turn.createdAt ?? Date.now(),
						provider: turn.providerId || turn.providerName || undefined,
						model: turn.modelId || undefined,
						rating: turn.rating ?? null,
					}
				})
				.filter(turn => turn.parts.length > 0)
			if (stored.length === 0) {
				window.localStorage.removeItem(ASSISTANT_HISTORY_KEY)
				return
			}
			window.localStorage.setItem(ASSISTANT_HISTORY_KEY, JSON.stringify(stored))
		} catch {
			// Ignore storage failures in private browsing.
		}
	}, [turns, consent])

	const toggleExpanded = useCallback(() => {
		setExpanded(prev => {
			const next = !prev
			try {
				window.localStorage.setItem(ASSISTANT_EXPANDED_KEY, next ? '1' : '0')
			} catch {
				// Ignore storage failures in private browsing.
			}
			return next
		})
	}, [])

	const closePanel = useCallback(() => {
		abortRef.current?.abort()
		setOpen(false)
		setFullscreen(false)
	}, [])

	const clearConversation = useCallback(() => {
		abortRef.current?.abort()
		setTurns([])
		setError('')
		setLastFailed(null)
		setCopiedIndex(null)
		setDraft('')
		try {
			window.localStorage.removeItem(ASSISTANT_HISTORY_KEY)
		} catch {
			// Ignore storage failures in private browsing.
		}
		inputRef.current?.focus()
	}, [])

	const copyReply = useCallback(async (index: number, text: string) => {
		try {
			await navigator.clipboard?.writeText(text)
			setCopiedIndex(index)
			window.setTimeout(() => {
				setCopiedIndex(curr => (curr === index ? null : curr))
			}, 1500)
		} catch {
			// Ignore clipboard permission denials.
		}
	}, [])

	useEffect(() => {
		const el = inputRef.current
		if (!el) return
		el.style.height = 'auto'
		el.style.height = `${Math.min(el.scrollHeight, expanded || fullscreen ? 160 : 120)}px`
	}, [draft, expanded, fullscreen, open])

	const acceptConsent = useCallback(() => {
		try {
			window.localStorage.setItem(ASSISTANT_CONSENT_KEY, ASSISTANT_CONSENT_VERSION)
		} catch {
			// Not persisting only means this visitor is asked again next time.
		}
		setConsent('given')
	}, [])

	useEffect(() => {
		if (open) {
			inputRef.current?.focus()
		}
	}, [open, consent])

	useEffect(() => {
		if (!open) {
			if (wasOpenRef.current) {
				wasOpenRef.current = false
				window.setTimeout(() => launcherRef.current?.focus(), 0)
			}
			return
		}
		wasOpenRef.current = true
		const previousOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		return () => {
			document.body.style.overflow = previousOverflow
		}
	}, [open])

	const jumpToLatest = useCallback(() => {
		scrollToBottom('smooth')
	}, [scrollToBottom])

	useEffect(() => {
		if (!open) return
		const onKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				if (fullscreen) setFullscreen(false)
				else closePanel()
				return
			}
			if (e.key !== 'Tab') return
			const panel = panelRef.current
			if (!panel) return
			const focusables = Array.from(
				panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
			).filter(el => el.getAttribute('aria-hidden') !== 'true')
			if (focusables.length === 0) return
			const first = focusables[0]
			const last = focusables[focusables.length - 1]
			if (!panel.contains(document.activeElement)) {
				e.preventDefault()
				first.focus()
				return
			}
			if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault()
				first.focus()
			} else if (e.shiftKey && document.activeElement === first) {
				e.preventDefault()
				last.focus()
			}
		}
		window.addEventListener('keydown', onKey)
		return () => window.removeEventListener('keydown', onKey)
	}, [open, fullscreen, closePanel])

	const markTraceLocked = useCallback((turnId: string) => {
		setTurns(prev => prev.map(t => (t.id === turnId ? { ...t, traceCollapsed: true } : t)))
	}, [])

	const activeProviderLabel = useMemo(() => modelLabel(activeModel), [activeModel])

	const runRequest = useCallback(
		async (message: string, history: AssistantTurn[], appendUser: boolean) => {
			if (!message || busy || status !== 'on' || consent !== 'given') return
			setError('')
			setLastFailed(null)
			setDraft('')
			const assistantId = newTurnId()
			const startedAt = Date.now()
			if (appendUser) {
				const user: Bubble = { id: newTurnId(), role: 'user', content: message, createdAt: startedAt, phase: 'done' }
				const placeholder: Bubble = {
					id: assistantId,
					role: 'assistant',
					content: '',
					streaming: true,
					phase: 'thinking',
					traceCollapsed: false,
					createdAt: startedAt,
					startedAt,
				}
				setTurns(prev => [...prev, user, placeholder])
			} else {
				const placeholder: Bubble = {
					id: assistantId,
					role: 'assistant',
					content: '',
					streaming: true,
					phase: 'thinking',
					traceCollapsed: false,
					createdAt: startedAt,
					startedAt,
				}
				setTurns(prev => [...prev, placeholder])
			}
			setClock(startedAt)
			setBusy(true)
			setStreamingNow(true)
			const controller = new AbortController()
			abortRef.current = controller
			try {
				const onDelta = (text: string) => {
					setTurns(prev =>
						prev.map(t =>
							t.id === assistantId
								? {
										...t,
										content: t.content + text,
										phase: 'streaming',
										streaming: true,
									}
								: t,
						),
					)
				}
				let res: AssistantReply
				if (typeof askAssistantStream === 'function') {
					res = await askAssistantStream({ message, history }, { onDelta, signal: controller.signal })
				} else {
					res = await askAssistant({ message, history })
				}
				const providerLabel = res.using_user_model
					? [res.provider_name || res.provider_id, res.model_id].filter(Boolean).join(' · ')
					: undefined
				const finishedAt = Date.now()
				setTurns(prev =>
					prev.map(t =>
						t.id === assistantId
							? {
									...t,
									content: res.reply,
									parts: res.segments,
									providerLabel,
									providerId: res.provider_id,
									providerName: res.provider_name || res.provider_id,
									modelId: res.model_id,
									usingUserModel: res.using_user_model,
									streaming: false,
									phase: 'done',
									traceCollapsed: true,
									durationMs: Math.max(0, finishedAt - (t.startedAt ?? startedAt)),
								}
							: t,
					),
				)
			} catch (e) {
				const aborted = controller.signal.aborted || (e instanceof DOMException && e.name === 'AbortError')
				if (aborted) {
					setTurns(prev => {
						const target = prev.find(t => t.id === assistantId)
						if (!target) return prev
						const partial = cleanStreamingText(target.content).trim()
						return prev.map(t =>
							t.id === assistantId
								? {
										...t,
										content: partial,
										streaming: false,
										stopped: true,
										phase: 'stopped',
										traceCollapsed: partial !== '' ? true : Boolean(t.traceCollapsed),
									}
								: t,
						)
					})
				} else {
					setTurns(prev => prev.filter(t => t.id !== assistantId))
					setDraft(current => current || message)
					setLastFailed({ message, history })
					setError(failureCopy(e, activeModel !== null))
				}
			} finally {
				abortRef.current = null
				setBusy(false)
				setStreamingNow(false)
			}
		},
		[busy, status, consent, activeModel],
	)

	const send = useCallback(
		async (text: string) => {
			const message = text.trim()
			if (!message) return
			const history = historyForRequest(turns)
			await runRequest(message, history, true)
		},
		[turns, runRequest],
	)

	const retryFailed = useCallback(() => {
		if (!lastFailed) return
		void runRequest(lastFailed.message, lastFailed.history, false)
	}, [lastFailed, runRequest])

	const stopStreaming = useCallback(() => {
		abortRef.current?.abort()
	}, [])

	const regenerate = useCallback(
		(index: number) => {
			if (busy) return
			let userIndex = -1
			for (let i = index - 1; i >= 0; i--) {
				if (turns[i].role === 'user') {
					userIndex = i
					break
				}
			}
			if (userIndex < 0) return
			const message = turns[userIndex].content
			const history = historyForRequest(turns.slice(0, userIndex))
			setTurns(prev => prev.slice(0, index))
			void runRequest(message, history, false)
		},
		[turns, busy, runRequest],
	)

	const sendFeedback = useCallback(async (turn: Bubble, kind: 'up' | 'down') => {
		if (!turn.id) return
		const previous = turn.rating ?? null
		const next = previous === kind ? null : kind
		setTurns(prev => prev.map(t => (t.id === turn.id ? { ...t, rating: next } : t)))
		try {
			if (typeof rateAssistant === 'function') {
				await rateAssistant({
					turnId: turn.id,
					rating: next ?? 'clear',
					provider: turn.providerId || turn.providerName || undefined,
					model: turn.modelId || undefined,
				})
			}
		} catch {
			setTurns(prev => prev.map(t => (t.id === turn.id ? { ...t, rating: previous } : t)))
		}
	}, [])

	const announcements = useAnnouncementsFeed()
	const unreadAnnouncement = announcements.newestUnread

	const statusDotClass = activeModel
		? 'bg-mathua-green'
		: status === 'on'
			? 'bg-mathua-blue'
			: status === 'loading'
				? 'bg-mathua-muted'
				: 'bg-mathua-red'

	const statusLabel =
		status === 'loading'
			? 'Checking'
			: activeModel
				? activeModel.label
				: status === 'on'
					? 'Shared AI'
					: byokEnabled
						? 'No provider connected'
						: 'Offline'

	const panelSizeClass = fullscreen
		? 'fixed inset-0 z-50 h-[100dvh] w-screen max-w-none border-0'
		: expanded
			? 'fixed inset-3 z-50 sm:inset-4 md:inset-y-5 md:right-5 md:left-auto md:w-[min(44rem,calc(100vw-2.5rem))] lg:inset-y-4 lg:right-4 lg:w-[min(48rem,54vw)] xl:w-[min(54rem,50vw)]'
			: activeModel
				? 'h-[min(36rem,78dvh)] w-[min(27rem,calc(100vw-2rem))]'
				: 'h-[min(30rem,72dvh)] w-[min(24rem,calc(100vw-2rem))]'

	const suggestions = useMemo(() => suggestionsForPath(pathname, activeModel !== null && activeModel.model !== ''), [pathname, activeModel])
	const lastAssistantIndex = useMemo(() => {
		for (let i = turns.length - 1; i >= 0; i--) if (turns[i].role === 'assistant') return i
		return -1
	}, [turns])

	return (
		<div className="fixed right-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-2 print:hidden lg:right-4 lg:bottom-6">
			{open && (expanded || fullscreen) && (
				<div
					aria-hidden="true"
					onClick={closePanel}
					className={`fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] ${fullscreen ? '' : 'lg:hidden'}`}
				/>
			)}
			{open && (
				<section
					ref={panelRef}
					role="dialog"
					aria-modal="true"
					aria-label="Mathua assistant"
					data-expanded={expanded ? 'true' : 'false'}
					data-fullscreen={fullscreen ? 'true' : 'false'}
					className={[
						'flex flex-col overflow-hidden rounded-none border border-mathua-border bg-mathua-bg shadow-2xl transition-[width,height] duration-150 motion-reduce:transition-none',
						panelSizeClass,
					].join(' ')}
				>
					<header className="shrink-0 flex items-center justify-between gap-2 border-b border-mathua-border bg-mathua-surface px-3.5 py-2.5">
						<div className="flex min-w-0 items-center gap-2">
							<span className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} aria-hidden="true" />
							<div className="min-w-0">
								<p className="shrink-0 font-mono text-[11px] font-medium tracking-wider text-mathua-primary uppercase">
									Ask Mathua
								</p>
								<p className="truncate font-mono text-[10px] text-mathua-muted" title={statusLabel}>
									{statusLabel}
								</p>
							</div>
							{(expanded || fullscreen) && turns.length > 0 && (
								<span className="hidden font-mono text-[10px] text-mathua-muted sm:inline">
									{Math.ceil(turns.length / 2)} {Math.ceil(turns.length / 2) === 1 ? 'turn' : 'turns'}
								</span>
							)}
						</div>
						<div className="flex min-w-0 items-center gap-1">
							<AIModelButton
								taskKey="assistant"
								taskLabel="Assistant"
								compact
								className={expanded || fullscreen ? 'max-w-[260px]' : 'max-w-[170px]'}
								onChanged={handleModelChanged}
							/>
							{turns.length > 0 && (
								<button
									type="button"
									onClick={clearConversation}
									title="New conversation"
									aria-label="New conversation"
									className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none text-mathua-muted hover:bg-mathua-surface-elevated hover:text-mathua-primary sm:h-9 sm:w-9"
								>
									<RotateCcw size={14} />
								</button>
							)}
							{!fullscreen && (
								<button
									type="button"
									onClick={toggleExpanded}
									title={expanded ? 'Collapse panel' : 'Expand panel'}
									aria-label={expanded ? 'Collapse assistant' : 'Expand assistant'}
									aria-pressed={expanded}
									className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-none text-mathua-muted hover:bg-mathua-surface-elevated hover:text-mathua-primary sm:inline-flex"
								>
									{expanded ? <Shrink size={14} /> : <Expand size={14} />}
								</button>
							)}
							<button
								type="button"
								onClick={() => setFullscreen(prev => !prev)}
								title={fullscreen ? 'Exit full screen' : 'Full screen'}
								aria-label={fullscreen ? 'Exit full screen' : 'Full screen assistant'}
								aria-pressed={fullscreen}
								className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-none hover:bg-mathua-surface-elevated hover:text-mathua-primary md:inline-flex ${fullscreen ? 'bg-mathua-surface-elevated text-mathua-blue' : 'text-mathua-muted'}`}
							>
								<Scan size={14} />
							</button>
							<button
								type="button"
								onClick={closePanel}
								title="Close assistant"
								aria-label="Close assistant"
								className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-none text-mathua-muted hover:bg-mathua-surface-elevated hover:text-mathua-primary sm:h-9 sm:w-9"
							>
								<Close size={14} />
							</button>
						</div>
					</header>

					{status !== 'on' && (
						<div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
							<div className={expanded || fullscreen ? 'mx-auto w-full max-w-2xl space-y-3' : 'space-y-3'}>
								<p className="text-[13px] leading-relaxed text-mathua-muted">
									{status === 'loading'
										? 'Connecting to the assistant…'
										: byokEnabled
											? 'The shared assistant is off on this server, but you can connect your own AI provider. These go to the same places:'
											: 'The assistant is unavailable right now. These go to the same places:'}
								</p>
								{status === 'off' && byokEnabled && (
									<Link
										href="/settings/integrations#setting-ai-providers"
										onClick={closePanel}
										className="inline-flex min-h-[36px] items-center rounded-none border border-mathua-blue px-3 py-1.5 font-mono text-[11px] text-mathua-blue hover:bg-mathua-blue-faint"
									>
										Connect AI provider
									</Link>
								)}
								{status === 'off' && (
									<div className="flex flex-wrap gap-2">
										{AREAS.map(a => (
											<Link
												key={a.href}
												href={a.href}
												onClick={closePanel}
												className="inline-flex min-h-[36px] items-center rounded-none border border-mathua-border px-2.5 py-1.5 font-mono text-[11px] text-mathua-blue hover:border-mathua-blue hover:bg-mathua-surface-elevated"
											>
												{a.label}
											</Link>
										))}
									</div>
								)}
							</div>
						</div>
					)}

					{status === 'on' && consent === 'needed' && (
						<div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
							<div className={expanded || fullscreen ? 'mx-auto w-full max-w-xl space-y-3.5 py-4' : 'space-y-3'}>
								<p className="font-mono text-[11px] tracking-wider text-mathua-muted uppercase">
									Before you send a message
								</p>
								<p className="text-[13px] leading-relaxed text-mathua-primary">
									Your text goes to an AI provider so it can answer, including while the reply
									streams back. Do not type names, email addresses, school details or anything
									about another person.
								</p>
								<p className="text-[12px] leading-relaxed text-mathua-muted">
									Your answers, progress and account details are not sent. This conversation is
									saved in this browser so you can return to it, and you can clear it at any
									time. Mathua&rsquo;s server does not keep the message text. Replies can be
									wrong.
								</p>
								<label className="flex cursor-pointer items-start gap-2 text-[12px] leading-relaxed text-mathua-primary">
									<input
										type="checkbox"
										checked={consentChecked}
										onChange={e => setConsentChecked(e.target.checked)}
										className="mt-0.5 accent-mathua-blue"
									/>
									<span>I am 13 or older, and I understand this.</span>
								</label>
								<div className="flex items-center gap-3 pt-1">
									<button
										type="button"
										onClick={acceptConsent}
										disabled={!consentChecked}
										className="min-h-[40px] rounded-none border border-mathua-blue bg-mathua-blue-faint px-3.5 py-1.5 font-mono text-[11px] text-mathua-blue disabled:border-mathua-border disabled:bg-transparent disabled:text-mathua-muted"
									>
										Start
									</button>
									<Link
										href="/privacy"
										onClick={closePanel}
										className="font-mono text-[11px] text-mathua-muted underline decoration-mathua-border underline-offset-2 hover:text-mathua-blue"
									>
										Privacy notice
									</Link>
								</div>
							</div>
						</div>
					)}

					{status === 'on' && consent === 'given' && (
						<>
							<div className="relative min-h-0 flex-1">
								<div
									ref={listRef}
									onScroll={handleListScroll}
									aria-live="polite"
									className={[
										'min-h-0 h-full overflow-y-auto',
										expanded || fullscreen ? 'px-5 py-3' : 'px-3.5 py-2',
									].join(' ')}
								>
									<div className={expanded || fullscreen ? 'mx-auto w-full max-w-3xl' : ''}>
										{turns.length === 0 && (
											<div className={expanded || fullscreen ? 'mt-3 space-y-4 border border-mathua-border bg-mathua-surface p-5' : 'mt-3 space-y-3'}>
												<div className="flex items-start gap-2">
													<Sparkles size={14} className="mt-0.5 shrink-0 text-mathua-blue" />
													<p className={expanded || fullscreen ? 'text-sm leading-relaxed text-mathua-secondary' : 'text-[13px] leading-relaxed text-mathua-muted'}>
														{activeModel
															? `Connected to ${activeModel.label}${activeModel.model ? ` · ${activeModel.model}` : ''}. Ask any math question, request step-by-step explanations or ask where to go in Mathua.`
															: 'Ask what Mathua is or where to begin. Answers are short, and you can follow the links.'}
													</p>
												</div>
												<div className="flex flex-wrap gap-2">
													{suggestions.map(s => (
														<button
															key={s}
															type="button"
															onClick={() => void send(s)}
															className="inline-flex min-h-[36px] items-center rounded-none border border-mathua-border bg-mathua-bg px-2.5 py-1.5 text-left font-mono text-[11px] text-mathua-blue hover:border-mathua-blue hover:bg-mathua-surface-elevated"
														>
															{s}
														</button>
													))}
												</div>
											</div>
										)}

										{turns.map((t, i) => {
											if (t.role === 'user') {
												return (
													<article key={t.id ?? i} className="border-b border-mathua-border py-4 last:border-b-0">
														<div className="mb-2 flex items-center font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
															<span>You</span>
														</div>
														<div className={expanded || fullscreen ? 'whitespace-pre-wrap break-words text-[14px] leading-[1.65] text-mathua-primary' : 'whitespace-pre-wrap break-words text-[13px] leading-[1.65] text-mathua-primary'}>
															{t.content}
														</div>
													</article>
												)
											}
											const phase = phaseOf(t)
											const active = isActivePhase(phase)
											const traceVisible =
												phase === 'thinking' || phase === 'streaming' || phase === 'stopped'
											const thinkingElapsed =
												phase === 'thinking' && t.startedAt ? Math.floor(Math.max(0, clock - t.startedAt) / 1000) : 0
											const statusText =
												phase === 'thinking'
													? activeProviderLabel
														? `Thinking with ${activeProviderLabel}`
														: 'Thinking'
													: phase === 'streaming'
														? 'Writing'
														: 'Stopped'
											const settledLabel = t.providerLabel ?? ''
											const durationSeconds =
												typeof t.durationMs === 'number' && t.durationMs > 0
													? `${(t.durationMs / 1000).toFixed(1)}s`
													: ''
											const contentReady = t.content.trim() !== '' || Boolean(t.parts && t.parts.length > 0)
											const canRegenerate = !busy && (phase === 'stopped' || i === lastAssistantIndex)

											return (
												<article key={t.id ?? i} className="border-b border-mathua-border py-4 last:border-b-0">
													<div className="mathua-active-rail" data-active={active ? 'true' : 'false'} />
													<div className="mt-2 flex min-w-0 items-center justify-between gap-2 font-mono text-[10px] text-mathua-muted">
														<div className="flex min-w-0 items-center gap-2">
															{traceVisible && (
																<div className="mathua-trace-slot" data-collapsed={t.traceCollapsed ? 'true' : 'false'}>
																	<SlopeFieldTrace
																		phase={phase}
																		onLockComplete={() => markTraceLocked(t.id ?? '')}
																	/>
																</div>
															)}
															{phase === 'stopped' ? (
																<>
																	<span className="border border-mathua-border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-mathua-muted">
																		Stopped
																	</span>
																</>
															) : active ? (
																<span role="status" aria-live="polite" className="truncate">
																	{statusText}
																</span>
															) : (
																<span className="flex min-w-0 items-center">
																	<span className="truncate">{settledLabel}</span>
																	{durationSeconds ? <span className="shrink-0"> · {durationSeconds}</span> : null}
																</span>
															)}
															{phase === 'thinking' && thinkingElapsed >= 3 ? (
																<span aria-hidden="true" className="shrink-0">
																	· {thinkingElapsed}s
																</span>
															) : null}
														</div>
														{active ? (
															<button
																type="button"
																onClick={stopStreaming}
																aria-label="Stop generating"
																title="Stop generating"
																className="inline-flex h-8 shrink-0 items-center justify-center rounded-none border border-mathua-border px-2 text-mathua-muted hover:border-mathua-red hover:text-mathua-red"
															>
																<CircleStop size={12} />
																<span className="ml-1 hidden sm:inline">Stop</span>
															</button>
														) : null}
													</div>

													{phase !== 'thinking' && contentReady ? (
														<div className={[
															'min-w-0 overflow-x-auto text-mathua-primary',
															expanded || fullscreen ? 'mt-2 text-[14px] leading-[1.65]' : 'mt-2 text-[13px] leading-[1.65]',
														].join(' ')}>
															<ReplyBody turn={t} onNavigate={closePanel} />
														</div>
													) : null}

													<div className="mt-3 flex min-h-[32px] items-center justify-end gap-1 font-mono text-[10px] text-mathua-muted">
														{!active && phase !== 'stopped' && contentReady && (
															<>
																<button
																	type="button"
																	onClick={() => void copyReply(i, t.content)}
																	aria-label={copiedIndex === i ? 'Copied reply' : 'Copy reply'}
																	className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-none px-1.5 text-mathua-muted opacity-80 transition-opacity hover:bg-mathua-surface-elevated hover:text-mathua-primary hover:opacity-100 focus-visible:opacity-100"
																>
																	{copiedIndex === i ? <CopyCheck size={12} /> : <Copy size={12} />}
																	<span>{copiedIndex === i ? 'Copied' : 'Copy'}</span>
																</button>
																<button
																	type="button"
																	onClick={() => void sendFeedback(t, 'up')}
																	title="Helpful reply"
																	aria-label="Helpful reply"
																	aria-pressed={t.rating === 'up'}
																	className={`inline-flex h-8 w-8 items-center justify-center rounded-none opacity-80 transition-opacity hover:bg-mathua-surface-elevated hover:text-mathua-primary hover:opacity-100 focus-visible:opacity-100 ${t.rating === 'up' ? 'text-mathua-green' : 'text-mathua-muted'}`}
																>
																	<ThumbsUp size={12} />
																</button>
																<button
																	type="button"
																	onClick={() => void sendFeedback(t, 'down')}
																	title="Not helpful reply"
																	aria-label="Not helpful reply"
																	aria-pressed={t.rating === 'down'}
																	className={`inline-flex h-8 w-8 items-center justify-center rounded-none opacity-80 transition-opacity hover:bg-mathua-surface-elevated hover:text-mathua-primary hover:opacity-100 focus-visible:opacity-100 ${t.rating === 'down' ? 'text-mathua-red' : 'text-mathua-muted'}`}
																>
																	<ThumbsDown size={12} />
																</button>
															</>
														)}
														{canRegenerate && (phase === 'stopped' || contentReady) && (
															<button
																type="button"
																onClick={() => regenerate(i)}
																title="Regenerate reply"
																aria-label="Regenerate reply"
																className="inline-flex h-8 items-center gap-1 rounded-none px-1.5 text-mathua-muted opacity-80 transition-opacity hover:bg-mathua-surface-elevated hover:text-mathua-primary hover:opacity-100 focus-visible:opacity-100"
															>
																<RotateCcw size={12} />
																{phase === 'stopped' ? <span>Regenerate</span> : null}
															</button>
														)}
													</div>
												</article>
											)
										})}

										{error && (
											<div className="my-3 flex flex-wrap items-center justify-between gap-2 border border-mathua-red bg-mathua-surface px-3 py-2">
												<p className="min-w-0 flex-1 text-[12px] text-mathua-red">{error}</p>
												{lastFailed && (
													<button
														type="button"
														onClick={retryFailed}
														className="inline-flex min-h-[32px] items-center gap-1 rounded-none border border-mathua-red px-2 font-mono text-[10px] text-mathua-red hover:bg-mathua-surface-elevated"
													>
														<RotateCcw size={11} />
														Retry
													</button>
												)}
											</div>
										)}
									</div>
								</div>
								{isDetached && busy && streamingNow && (
									<button
										type="button"
										onClick={jumpToLatest}
										aria-label="Jump to latest message"
										className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 border border-mathua-border bg-mathua-bg px-2.5 py-1.5 font-mono text-[10px] text-mathua-blue shadow-sm hover:border-mathua-blue"
									>
										<ArrowDown size={12} />
										Jump to live
									</button>
								)}
							</div>

							<form
								onSubmit={e => {
									e.preventDefault()
									void send(draft)
								}}
								className={[
									'shrink-0 border-t border-mathua-border bg-mathua-surface',
									expanded || fullscreen ? 'px-5 py-3' : 'px-2.5 py-2',
								].join(' ')}
							>
								<div className={expanded || fullscreen ? 'mx-auto w-full max-w-3xl space-y-1.5' : ''}>
									<div className="flex items-end gap-2 border border-mathua-border bg-mathua-bg px-2.5 py-1.5 focus-within:border-mathua-blue">
										<textarea
											ref={inputRef}
											rows={1}
											value={draft}
											onChange={e => setDraft(e.target.value)}
											onKeyDown={e => {
												if (e.key === 'Enter' && !e.shiftKey) {
													e.preventDefault()
													void send(draft)
												}
											}}
											maxLength={2000}
											placeholder={activeModel ? 'Ask your AI assistant anything about math' : 'Ask about Mathua'}
											aria-label="Your question"
											className="max-h-40 min-h-[34px] min-w-0 flex-1 resize-none bg-transparent py-1.5 text-sm sm:text-[13px] leading-snug text-mathua-primary outline-none placeholder:text-mathua-muted"
										/>
										<button
											type="submit"
											disabled={busy || !draft.trim()}
											aria-label="Send"
											className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-mathua-blue bg-mathua-blue-faint text-mathua-blue hover:bg-mathua-blue hover:text-white disabled:border-mathua-border disabled:bg-transparent disabled:text-mathua-muted sm:h-8 sm:w-8"
										>
											<ArrowUp size={15} />
										</button>
									</div>
									{expanded || fullscreen ? (
										<p className="hidden font-mono text-[10px] text-mathua-muted sm:block">
											Enter to send · Shift+Enter for new line · Esc to {fullscreen ? 'exit full screen' : 'close'}
										</p>
									) : null}
								</div>
							</form>
						</>
					)}
				</section>
			)}

			{!(open && (expanded || fullscreen)) && (
				<button
					ref={launcherRef}
					type="button"
					onClick={() => setOpen(v => !v)}
					aria-expanded={open}
					aria-label={open ? 'Close assistant' : 'Open assistant'}
					className="inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-none border border-mathua-border bg-mathua-bg px-3 text-mathua-primary shadow-lg hover:border-mathua-blue hover:text-mathua-blue sm:h-11 sm:px-3.5"
				>
					{open ? <Close size={18} /> : <MessagesSquare size={18} />}
					<span className="hidden font-mono text-[11px] font-medium sm:inline">Ask Mathua</span>
				</button>
			)}

			{unreadAnnouncement && !(open && (expanded || fullscreen)) ? (
				<Link
					href="/announcements"
					onClick={() => void announcements.markRead(unreadAnnouncement.id)}
					aria-label={`Unread announcement: ${unreadAnnouncement.title}`}
					title={unreadAnnouncement.title}
					className="relative flex h-11 w-11 items-center justify-center rounded-none border border-mathua-border bg-mathua-bg text-mathua-muted shadow-lg hover:border-mathua-blue hover:text-mathua-blue"
				>
					<Bell size={18} />
					<span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-mathua-red" aria-hidden="true" />
				</Link>
			) : null}
		</div>
	)
}
