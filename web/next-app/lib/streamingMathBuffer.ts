export interface PendingMathSegment {
	kind: 'inline' | 'display'
	raw: string
}

export interface SplitStreamingMathResult {
	stableContent: string
	pendingMath: PendingMathSegment | null
}

const MAX_PENDING_INLINE_CHARS = 240
const MAX_PENDING_DISPLAY_CHARS = 1400

function isEscaped(src: string, idx: number): boolean {
	let backslashes = 0
	for (let i = idx - 1; i >= 0 && src[i] === '\\'; i--) {
		backslashes++
	}
	return backslashes % 2 === 1
}

function startsLikeCurrency(src: string, dollarIndex: number): boolean {
	const next = src[dollarIndex + 1]
	if (next === undefined) return false
	if (/[0-9]/.test(next)) return true
	if (next === '.' && dollarIndex + 2 < src.length && /[0-9]/.test(src[dollarIndex + 2])) return true
	return false
}

// A `$` immediately followed by a digit is usually a price ("$5 and $10"),
// not TeX. Treat it as currency unless a plausible closing `$` exists later.
function hasInlineMathClose(src: string, openIndex: number): boolean {
	for (let j = openIndex + 2; j < src.length; j++) {
		const ch = src[j]
		if (ch === '\\') {
			j++
			continue
		}
		if (j - openIndex > MAX_PENDING_INLINE_CHARS) return false
		if (ch === '\n' && src[j + 1] === '\n') return false
		if (ch === '$' && j > openIndex + 1 && !/\s/.test(src[j - 1])) return true
	}
	return false
}

/**
 * Splits streaming Markdown so incomplete LaTeX delimiters are held back cleanly
 * until closed, while ignoring code fences, inline code, escaped $, and currency.
 */
export function splitStreamingMath(input: string, isStreaming: boolean): SplitStreamingMathResult {
	if (!isStreaming || !input) {
		return { stableContent: input, pendingMath: null }
	}

	let i = 0
	const len = input.length

	let inCodeFence: '```' | '~~~' | null = null
	let inlineCodeTicks = 0

	type OpenMath =
		| { kind: 'display'; delim: '$$' | '\\['; start: number }
		| { kind: 'inline'; delim: '$' | '\\('; start: number }

	let openMath: OpenMath | null = null
	let trailingPending: PendingMathSegment | null = null

	while (i < len) {
		const ch = input[i]

		if (!openMath && inlineCodeTicks === 0) {
			const atLineStart = i === 0 || input[i - 1] === '\n'
			if (atLineStart) {
				const slice3 = input.slice(i, i + 3)
				if (slice3 === '```' || slice3 === '~~~') {
					if (inCodeFence === null) {
						inCodeFence = slice3
					} else if (inCodeFence === slice3) {
						inCodeFence = null
					}
					const nl = input.indexOf('\n', i + 3)
					i = nl === -1 ? len : nl + 1
					continue
				}
			}
		}

		if (inCodeFence !== null) {
			i++
			continue
		}

		if (!openMath && ch === '`' && !isEscaped(input, i)) {
			let ticks = 0
			while (i + ticks < len && input[i + ticks] === '`') ticks++
			if (inlineCodeTicks === 0) {
				inlineCodeTicks = ticks
			} else if (inlineCodeTicks === ticks) {
				inlineCodeTicks = 0
			}
			i += ticks
			continue
		}

		if (inlineCodeTicks > 0) {
			i++
			continue
		}

		if (openMath) {
			if (openMath.delim === '$$') {
				if (ch === '$' && input[i + 1] === '$' && !isEscaped(input, i)) {
					openMath = null
					i += 2
					continue
				}
				if (i - openMath.start > MAX_PENDING_DISPLAY_CHARS) {
					openMath = null
				}
			} else if (openMath.delim === '\\[') {
				if (ch === '\\' && input[i + 1] === ']' && !isEscaped(input, i)) {
					openMath = null
					i += 2
					continue
				}
				if (i - openMath.start > MAX_PENDING_DISPLAY_CHARS) {
					openMath = null
				}
			} else if (openMath.delim === '\\(') {
				if (ch === '\\' && input[i + 1] === ')' && !isEscaped(input, i)) {
					openMath = null
					i += 2
					continue
				}
				if (i - openMath.start > MAX_PENDING_INLINE_CHARS || (ch === '\n' && input[i + 1] === '\n')) {
					openMath = null
				}
			} else if (openMath.delim === '$') {
				if ((ch === '\n' && input[i + 1] === '\n') || i - openMath.start > MAX_PENDING_INLINE_CHARS) {
					openMath = null
					i++
					continue
				}
				if (ch === '$' && !isEscaped(input, i) && i > openMath.start + 1 && !/\s/.test(input[i - 1])) {
					openMath = null
					i++
					continue
				}
			}

			i++
			continue
		}

		if (ch === '$' && !isEscaped(input, i)) {
			if (input[i + 1] === '$') {
				openMath = { kind: 'display', delim: '$$', start: i }
				i += 2
				continue
			}
			const next = input[i + 1]
			if (next === undefined) {
				trailingPending = { kind: 'inline', raw: '$' }
				i++
				continue
			}
			if (!/\s/.test(next)) {
				if (startsLikeCurrency(input, i) && !hasInlineMathClose(input, i)) {
					i++
					continue
				}
				openMath = { kind: 'inline', delim: '$', start: i }
				i++
				continue
			}
		}

		if (ch === '\\' && !isEscaped(input, i)) {
			if (input[i + 1] === '[') {
				openMath = { kind: 'display', delim: '\\[', start: i }
				i += 2
				continue
			}
			if (input[i + 1] === '(') {
				openMath = { kind: 'inline', delim: '\\(', start: i }
				i += 2
				continue
			}
			if (input[i + 1] === undefined) {
				trailingPending = { kind: 'inline', raw: '\\' }
				i++
				continue
			}
		}

		i++
	}

	if (!openMath && trailingPending) {
		return {
			stableContent: input.slice(0, -1),
			pendingMath: trailingPending,
		}
	}

	if (!openMath) {
		return { stableContent: input, pendingMath: null }
	}

	return {
		stableContent: input.slice(0, openMath.start),
		pendingMath: {
			kind: openMath.kind,
			raw: input.slice(openMath.start),
		},
	}
}
