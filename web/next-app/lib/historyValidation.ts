export interface SafeTextPart {
	type: 'text'
	text: string
}

export interface SafeLinkPart {
	type: 'link'
	label: string
	href: string
}

export type SafeHistoryPart = SafeTextPart | SafeLinkPart

export interface SafeHistoryMessage {
	id: string
	role: 'user' | 'assistant'
	parts: SafeHistoryPart[]
	createdAt: number
	provider?: string
	model?: string
	rating?: 'up' | 'down' | null
}

const MAX_HISTORY_MESSAGES = 100
const MAX_PART_TEXT_LEN = 32_000
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f]/

/**
 * Allows ONLY internal Mathua paths (root-relative `/...` or same-origin URLs
 * normalized to pathname + search + hash). Rejects protocol-relative `//`,
 * backslashes, `javascript:`, `data:`, and external origins.
 */
export function sanitizeInternalMathuaHref(rawHref: unknown, currentOrigin?: string): string | null {
	if (typeof rawHref !== 'string') return null
	const trimmed = rawHref.trim()
	if (!trimmed || CONTROL_CHARS_RE.test(trimmed) || trimmed.includes('\\')) {
		return null
	}

	if (trimmed.startsWith('/')) {
		if (trimmed.startsWith('//')) return null
		try {
			const parsed = new URL(trimmed, 'https://mathua.internal')
			if (parsed.origin !== 'https://mathua.internal') return null
			return `${parsed.pathname}${parsed.search}${parsed.hash}`
		} catch {
			return null
		}
	}

	const origin = currentOrigin ?? (typeof window !== 'undefined' ? window.location.origin : undefined)
	if (!origin) return null

	try {
		const parsed = new URL(trimmed)
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
			return null
		}
		if (parsed.origin !== origin) return null
		return `${parsed.pathname}${parsed.search}${parsed.hash}`
	} catch {
		return null
	}
}

function sanitizePart(raw: unknown, origin?: string): SafeHistoryPart | null {
	if (!raw || typeof raw !== 'object') return null
	const obj = raw as Record<string, unknown>

	if (obj.type === 'text' && typeof obj.text === 'string') {
		if (obj.text.length > MAX_PART_TEXT_LEN) {
			return { type: 'text', text: obj.text.slice(0, MAX_PART_TEXT_LEN) }
		}
		return { type: 'text', text: obj.text }
	}

	if (obj.type === 'link' && typeof obj.label === 'string' && typeof obj.href === 'string') {
		const safeHref = sanitizeInternalMathuaHref(obj.href, origin)
		if (!safeHref) return null
		return {
			type: 'link',
			label: obj.label.slice(0, 200),
			href: safeHref,
		}
	}

	return null
}

export function parseSavedHistory(rawJson: string, origin?: string): SafeHistoryMessage[] {
	let parsed: unknown
	try {
		parsed = JSON.parse(rawJson)
	} catch {
		return []
	}

	if (!Array.isArray(parsed)) return []

	const valid: SafeHistoryMessage[] = []

	for (const item of parsed.slice(-MAX_HISTORY_MESSAGES)) {
		if (!item || typeof item !== 'object') continue
		const rec = item as Record<string, unknown>

		if (typeof rec.id !== 'string' || !rec.id.trim()) continue
		if (rec.role !== 'user' && rec.role !== 'assistant') continue
		if (!Array.isArray(rec.parts)) continue

		const safeParts = rec.parts.map(p => sanitizePart(p, origin)).filter((p): p is SafeHistoryPart => p !== null)

		if (safeParts.length === 0) continue

		const createdAt =
			typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt) ? rec.createdAt : Date.now()

		const rating = rec.rating === 'up' || rec.rating === 'down' ? rec.rating : null

		valid.push({
			id: rec.id.slice(0, 128),
			role: rec.role,
			parts: safeParts,
			createdAt,
			provider: typeof rec.provider === 'string' ? rec.provider.slice(0, 64) : undefined,
			model: typeof rec.model === 'string' ? rec.model.slice(0, 64) : undefined,
			rating,
		})
	}

	return valid
}
