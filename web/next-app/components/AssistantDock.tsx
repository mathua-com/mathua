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
import {
	ArrowDown,
	ArrowUp,
	Bell,
	CircleStop,
	Close,
	Copy,
	CopyCheck,
	Expand,
	LoaderCircle,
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

// KaTeX is a large dependency and the dock is mounted in the root layout, so it
// would otherwise be pulled into every route's bundle. Loading it through a
// dynamic import means a reply with no mathematics, an orientation answer, which
// is most of them, never downloads it.
const AssistantMath = dynamic(() => import('./AssistantMath'), { ssr: false })

// AssistantText renders one prose segment of a reply. Mathematics inside it is
// split out and rendered; everything else is the characters the model wrote,
// including any Markdown it used despite being asked not to.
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

// The product assistant, as a dock in the corner.
//
// It is mounted once in the root layout rather than per page, so the conversation
// survives navigation within the app: a visitor who asks "where do I start" and
// then follows a link can come back to the answer.
//
// Three constraints are deliberate.
//
// **It always renders, and the server decides what it can do.** `/api/config`
// exposes whether a model is available at all. Hiding the button when AI is off
// made a switched-off feature indistinguishable from a missing one: the same
// page looked identical whether the assistant was unimplemented, unconfigured or
// broken. With a provider the panel answers; without one it says so once and
// offers the same destinations as links, which is what a visitor wanted anyway.
// It never pretends to answer, and it never leaves an empty box behind.
//
// **Replies are text, never HTML.** The server returns plain prose and a list of
// links whose hrefs it chose itself, so there is no markup to sanitise and no URL
// the model could have written. The links are rendered as Next `Link`s from that
// list, never parsed out of the reply.
//
// **A failed request is not an empty conversation.** A spent quota and an outage
// produce different copy, because "try again later" is wrong advice for a limit
// that resets tomorrow.

type Bubble = AssistantTurn & {
	id?: string
	parts?: AssistantPart[]
	providerLabel?: string
	providerId?: string
	modelId?: string
	usingUserModel?: boolean
	streaming?: boolean
	stopped?: boolean
	rating?: 1 | -1
}

type StoredBubble = Pick<
	Bubble,
	'id' | 'role' | 'content' | 'parts' | 'providerLabel' | 'providerId' | 'modelId' | 'usingUserModel' | 'rating'
>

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

// AREAS is what the panel offers when the assistant cannot answer. These are
// routes the app owns regardless of AI, so the dock is useful in a deployment
// with no provider, which is every fresh checkout until a key is set.
const AREAS = [
	{ label: 'Start learning', href: '/learn' },
	{ label: 'Socratic reasoning', href: '/reasoning' },
	{ label: 'Take the diagnostic', href: '/diagnose' },
	{ label: 'Plan a goal', href: '/plan' },
	{ label: 'Concept graph', href: '/graph' },
	{ label: 'Glossary', href: '/glossary' },
]

// Consent before the first message.
//
// The dock is the one surface where a visitor's own words leave the server, so it is the one
// place that has to say so before they type. The gate is deliberately small: a notice, one
// checkbox and a Start button, inside the panel they have already opened. Nothing is sent
// until it is accepted, and an unaccepted panel has no input at all rather than a dead one.
//
// It is an attestation, not a check. No account is required, because registration is the
// easiest thing for a minor to complete and would have made signing up the loophole. Email
// ownership shows that someone can receive mail, not how old they are.
//
// The key is versioned: if what leaves the server ever changes, bump the version and every
// visitor is asked again, instead of being covered by an acceptance of the old wording.
export const ASSISTANT_CONSENT_KEY = 'mathua.assistant-consent'
export const ASSISTANT_CONSENT_VERSION = 'v2'
export const ASSISTANT_EXPANDED_KEY = 'mathua.assistant-expanded'
export const ASSISTANT_HISTORY_KEY = 'mathua.assistant-history'

// 'unknown' is the first client render, before storage has been read. It is not 'needed',
// because that would flash the notice at every visitor who had already accepted it, and it
// is not 'given', because that would render an input nobody has agreed to yet.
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

function loadHistory(raw: string): Bubble[] {
	if (!raw) return []
	try {
		const parsed = JSON.parse(raw) as unknown
		if (!Array.isArray(parsed)) return []
		const out: Bubble[] = []
		for (const item of parsed) {
			if (!item || typeof item !== 'object') continue
			const record = item as Record<string, unknown>
			if (record.role !== 'user' && record.role !== 'assistant') continue
			if (typeof record.content !== 'string') continue
			const bubble: Bubble = {
				id: typeof record.id === 'string' ? record.id : newTurnId(),
				role: record.role,
				content: record.content.slice(0, 20000),
			}
			if (Array.isArray(record.parts)) bubble.parts = record.parts as AssistantPart[]
			if (typeof record.providerLabel === 'string') bubble.providerLabel = record.providerLabel
			if (typeof record.providerId === 'string') bubble.providerId = record.providerId
			if (typeof record.modelId === 'string') bubble.modelId = record.modelId
			if (typeof record.usingUserModel === 'boolean') bubble.usingUserModel = record.usingUserModel
			if (record.rating === 1 || record.rating === -1) bubble.rating = record.rating
			out.push(bubble)
		}
		return out.slice(-40)
	} catch {
		return []
	}
}

function historyForRequest(turns: Bubble[], limit = 8): AssistantTurn[] {
	return turns
		.filter(t => !t.streaming && t.content.trim() !== '')
		.slice(-limit)
		.map(t => ({ role: t.role, content: t.content }))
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
	const [showJump, setShowJump] = useState(false)
	const inputRef = useRef<HTMLTextAreaElement>(null)
	const listRef = useRef<HTMLDivElement>(null)
	const panelRef = useRef<HTMLElement>(null)
	const launcherRef = useRef<HTMLButtonElement>(null)
	const abortRef = useRef<AbortController | null>(null)
	const wasOpenRef = useRef(false)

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
					// A config read that fails is not a reason to show an assistant that
					// cannot answer, but it is also not a reason to hide a control the
					// page now always offers; the panel says it is unavailable instead.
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

	// Read the acceptance and browser-local history once, on mount. Storage can be
	// unavailable, a private window, blocked cookies and the safe failure is to show
	// the notice again, not to assume it was given.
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

	// Save the conversation locally only after consent. The server does not store
	// message text; keeping the copy here lets a learner return to it without
	// adding a server-side transcript.
	useEffect(() => {
		if (consent !== 'given') return
		try {
			if (turns.length === 0) {
				window.localStorage.removeItem(ASSISTANT_HISTORY_KEY)
				return
			}
			const stored: StoredBubble[] = turns.slice(-40).map(t => ({
				id: t.id,
				role: t.role,
				content: t.content,
				parts: t.parts,
				providerLabel: t.providerLabel,
				providerId: t.providerId,
				modelId: t.modelId,
				usingUserModel: t.usingUserModel,
				rating: t.rating,
			}))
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
		setShowJump(false)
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
			// Not persisting only means this visitor is asked again next time. The answer
			// they just gave is still the answer, so the panel opens either way.
		}
		setConsent('given')
	}, [])

	useEffect(() => {
		if (open) {
			inputRef.current?.focus()
		} else {
			setShowJump(false)
		}
	}, [open, consent])

	// Lock the page behind the panel and give focus back to the launcher when it
	// closes. Both matter on a phone: without the lock the page scrolls under a
	// full-height sheet, and without restore a keyboard user loses their place.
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

	useEffect(() => {
		const list = listRef.current
		if (list && !showJump) list.scrollTop = list.scrollHeight
	}, [turns, busy, error, showJump])

	const onListScroll = useCallback(() => {
		const list = listRef.current
		if (!list) return
		const distance = list.scrollHeight - list.scrollTop - list.clientHeight
		setShowJump(distance > 120)
	}, [])

	const jumpToLatest = useCallback(() => {
		const list = listRef.current
		if (list) list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
		setShowJump(false)
	}, [])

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

	const runRequest = useCallback(
		async (message: string, history: AssistantTurn[], appendUser: boolean) => {
			if (!message || busy || status !== 'on' || consent !== 'given') return
			setError('')
			setLastFailed(null)
			setDraft('')
			const assistantId = newTurnId()
			if (appendUser) {
				const user: Bubble = { id: newTurnId(), role: 'user', content: message }
				const placeholder: Bubble = { id: assistantId, role: 'assistant', content: '', streaming: true }
				setTurns(prev => [...prev, user, placeholder])
			} else {
				const placeholder: Bubble = { id: assistantId, role: 'assistant', content: '', streaming: true }
				setTurns(prev => [...prev, placeholder])
			}
			setBusy(true)
			setStreamingNow(true)
			const controller = new AbortController()
			abortRef.current = controller
			try {
				const onDelta = (text: string) => {
					setTurns(prev => prev.map(t => (t.id === assistantId ? { ...t, content: t.content + text } : t)))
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
				setTurns(prev =>
					prev.map(t =>
						t.id === assistantId
							? {
									...t,
									content: res.reply,
									parts: res.segments,
									providerLabel,
									providerId: res.provider_id,
									modelId: res.model_id,
									usingUserModel: res.using_user_model,
									streaming: false,
								}
							: t,
					),
				)
			} catch (e) {
				const aborted = controller.signal.aborted || (e instanceof DOMException && e.name === 'AbortError')
				if (aborted) {
					setTurns(prev => {
						const target = prev.find(t => t.id === assistantId)
						const partial = target ? cleanStreamingText(target.content).trim() : ''
						if (target && partial) {
							return prev.map(t => (t.id === assistantId ? { ...t, content: partial, streaming: false, stopped: true } : t))
						}
						return prev.filter(t => t.id !== assistantId)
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

	const sendFeedback = useCallback(async (turn: Bubble, rating: 1 | -1) => {
		if (!turn.id) return
		const nextRating = turn.rating === rating ? undefined : rating
		setTurns(prev => prev.map(t => (t.id === turn.id ? { ...t, rating: nextRating } : t)))
		if (nextRating === undefined) return
		try {
			if (typeof rateAssistant === 'function') {
				await rateAssistant({
					turn_id: turn.id,
					rating: nextRating,
					provider_id: turn.providerId,
					model_id: turn.modelId,
				})
			}
		} catch {
			// Feedback is best-effort and must never interrupt the conversation.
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
		// The mobile offset carries the safe-area inset for the same reason the tab
		// bar does: on a phone with a home indicator, a plain 5rem lands the trigger
		// on top of the tabs. On desktop the tab bar is gone, so the inset is too.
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
									onScroll={onListScroll}
									aria-live="polite"
									className={[
										'min-h-0 h-full overflow-y-auto',
										expanded || fullscreen ? 'px-5 py-5' : 'px-3.5 py-3.5',
									].join(' ')}
								>
									<div className={expanded || fullscreen ? 'mx-auto w-full max-w-3xl space-y-4' : 'space-y-3'}>
										{turns.length === 0 && (
											<div className={expanded || fullscreen ? 'space-y-4 border border-mathua-border bg-mathua-surface p-5' : 'space-y-3'}>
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

										{turns.map((t, i) => (
											<div key={t.id ?? i} className={t.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
												<div
													className={[
														'min-w-0 rounded-none whitespace-pre-wrap break-words',
														expanded || fullscreen ? 'px-4 py-3 text-[14px] leading-[1.65]' : 'px-3 py-2 text-[13px] leading-relaxed',
														t.role === 'user'
															? expanded || fullscreen
																? 'max-w-[78%] border border-mathua-border bg-mathua-surface-elevated text-mathua-primary'
																: 'max-w-[85%] bg-mathua-surface-elevated text-mathua-primary'
															: expanded || fullscreen
																? 'w-full overflow-x-auto border border-mathua-border bg-mathua-surface text-mathua-primary'
																: 'max-w-[94%] overflow-x-auto border border-mathua-border bg-mathua-surface text-mathua-primary',
													].join(' ')}
												>
													{t.role === 'assistant' && (
														<p className="mb-1 font-mono text-[9px] uppercase tracking-wider text-mathua-muted">Mathua</p>
													)}
													{t.parts && t.parts.length > 0
														? t.parts.map((p, j) =>
																p.link ? (
																	<Link
																		key={j}
																		href={p.link.href}
																		onClick={closePanel}
																		className="text-mathua-blue underline decoration-mathua-border underline-offset-2 hover:decoration-mathua-blue"
																	>
																		{p.link.label}
																	</Link>
																) : (
																	<AssistantText key={j} text={p.text ?? ''} />
																),
															)
														: t.role === 'assistant'
															? <AssistantText text={t.streaming ? cleanStreamingText(t.content) : t.content} />
															: t.content}
													{t.streaming && (
														<div className="mt-2 flex items-center gap-2 font-mono text-[10px] text-mathua-muted" role="status">
															<LoaderCircle size={12} className="motion-safe:animate-spin text-mathua-blue" />
															<span>{t.content ? 'Writing' : activeModel ? `Thinking with ${activeModel.label}` : 'Thinking'}</span>
															<span className="inline-flex items-center gap-0.5" aria-hidden="true">
																<span className="h-1 w-1 animate-pulse rounded-full bg-mathua-blue [animation-delay:0ms]" />
																<span className="h-1 w-1 animate-pulse rounded-full bg-mathua-blue [animation-delay:150ms]" />
																<span className="h-1 w-1 animate-pulse rounded-full bg-mathua-blue [animation-delay:300ms]" />
															</span>
														</div>
													)}
													{t.role === 'assistant' && !t.streaming && (t.content.trim() !== '' || (t.parts && t.parts.length > 0)) && (
														<div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-mathua-border pt-1.5 font-mono text-[10px] text-mathua-muted">
															<span className="truncate">{t.providerLabel ?? ''}</span>
															<div className="flex shrink-0 items-center gap-1">
																<button
																	type="button"
																	onClick={() => void sendFeedback(t, 1)}
																	title="Helpful reply"
																	aria-label="Helpful reply"
																	aria-pressed={t.rating === 1}
																	className={`inline-flex h-8 w-8 items-center justify-center rounded-none hover:bg-mathua-surface-elevated hover:text-mathua-primary ${t.rating === 1 ? 'text-mathua-green' : 'text-mathua-muted'}`}
																>
																	<ThumbsUp size={12} />
																</button>
																<button
																	type="button"
																	onClick={() => void sendFeedback(t, -1)}
																	title="Not helpful reply"
																	aria-label="Not helpful reply"
																	aria-pressed={t.rating === -1}
																	className={`inline-flex h-8 w-8 items-center justify-center rounded-none hover:bg-mathua-surface-elevated hover:text-mathua-primary ${t.rating === -1 ? 'text-mathua-red' : 'text-mathua-muted'}`}
																>
																	<ThumbsDown size={12} />
																</button>
																{i === lastAssistantIndex && !busy && (
																	<button
																		type="button"
																		onClick={() => regenerate(i)}
																		title="Regenerate reply"
																		aria-label="Regenerate reply"
																		className="inline-flex h-8 w-8 items-center justify-center rounded-none text-mathua-muted hover:bg-mathua-surface-elevated hover:text-mathua-primary"
																	>
																		<RotateCcw size={12} />
																	</button>
																)}
																<button
																	type="button"
																	onClick={() => void copyReply(i, t.content)}
																	aria-label={copiedIndex === i ? 'Copied reply' : 'Copy reply'}
																	className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-none px-1.5 text-mathua-muted hover:bg-mathua-surface-elevated hover:text-mathua-primary"
																>
																	{copiedIndex === i ? <CopyCheck size={12} /> : <Copy size={12} />}
																	<span>{copiedIndex === i ? 'Copied' : 'Copy'}</span>
																</button>
															</div>
														</div>
													)}
													{t.stopped && (
														<p className="mt-1 font-mono text-[10px] text-mathua-muted">Stopped.</p>
													)}
												</div>
											</div>
										))}

										{error && (
											<div className="flex flex-wrap items-center justify-between gap-2 border border-mathua-red bg-mathua-surface px-3 py-2">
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
								{showJump && (
									<button
										type="button"
										onClick={jumpToLatest}
										aria-label="Jump to latest message"
										className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 border border-mathua-border bg-mathua-bg px-2.5 py-1.5 font-mono text-[10px] text-mathua-blue shadow-sm hover:border-mathua-blue"
									>
										<ArrowDown size={12} />
										Latest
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
										{busy && streamingNow ? (
											<button
												type="button"
												onClick={stopStreaming}
												aria-label="Stop generating"
												title="Stop generating"
												className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-mathua-border bg-mathua-surface text-mathua-primary hover:border-mathua-red hover:text-mathua-red sm:h-8 sm:w-8"
											>
												<CircleStop size={15} />
											</button>
										) : (
											<button
												type="submit"
												disabled={busy || !draft.trim()}
												aria-label="Send"
												className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-none border border-mathua-blue bg-mathua-blue-faint text-mathua-blue hover:bg-mathua-blue hover:text-white disabled:border-mathua-border disabled:bg-transparent disabled:text-mathua-muted sm:h-8 sm:w-8"
											>
												<ArrowUp size={15} />
											</button>
										)}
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
