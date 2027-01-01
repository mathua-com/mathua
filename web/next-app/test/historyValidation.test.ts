import { describe, expect, it } from 'vitest'
import { parseSavedHistory, sanitizeInternalMathuaHref } from '../lib/historyValidation'

describe('sanitizeInternalMathuaHref', () => {
	it('allows root-relative and same-origin paths, normalized to pathname, search and hash', () => {
		expect(sanitizeInternalMathuaHref('/learn')).toBe('/learn')
		expect(sanitizeInternalMathuaHref('/concept/limits?tab=graph#definition')).toBe(
			'/concept/limits?tab=graph#definition',
		)
		expect(sanitizeInternalMathuaHref('https://mathua.org/plan?week=2#goal', 'https://mathua.org')).toBe(
			'/plan?week=2#goal',
		)
		expect(sanitizeInternalMathuaHref('https://mathua.org', 'https://mathua.org')).toBe('/')
	})

	it('rejects external, protocol-relative, script and malformed hrefs', () => {
		const origin = 'https://mathua.org'
		const rejected = [
			'https://evil.example/learn',
			'https://mathua.org.evil.example/learn',
			'http://mathua.org/learn',
			'//evil.example/learn',
			'///evil.example/learn',
			'javascript:alert(1)',
			'data:text/html,<script>alert(1)</script>',
			'https://mathua.org\\@evil.example',
			'/\\evil.example',
			'/learn\nnext',
			'',
			'   ',
			null,
			42,
		]
		for (const value of rejected) {
			expect(sanitizeInternalMathuaHref(value, origin), String(value)).toBeNull()
		}
	})
})

describe('parseSavedHistory', () => {
	it('drops malformed payloads and legacy entries without typed parts', () => {
		expect(parseSavedHistory('{')).toEqual([])
		expect(parseSavedHistory('{}')).toEqual([])
		expect(
			parseSavedHistory(
				JSON.stringify([
					{ id: 'legacy', role: 'assistant', content: 'Old reply' },
					{ id: '', role: 'user', parts: [{ type: 'text', text: 'No id' }] },
					{ id: 'x', role: 'system', parts: [{ type: 'text', text: 'Hidden' }] },
					{ id: 'y', role: 'assistant', parts: 'not-an-array' },
				]),
			),
		).toEqual([])
	})

	it('keeps safe parts, drops unsafe links and sanitizes metadata', () => {
		const longText = 'a'.repeat(33_000)
		const history = parseSavedHistory(
			JSON.stringify([
				{
					id: 'm1',
					role: 'assistant',
					parts: [
						{ type: 'text', text: longText },
						{ type: 'link', label: 'Learn', href: '/learn' },
						{ type: 'link', label: 'Evil', href: 'https://evil.example' },
						{ type: 'link', label: 'Script', href: 'javascript:alert(1)' },
						{ type: 'html', markup: '<b>unsafe</b>' },
					],
					createdAt: 123,
					provider: 'p'.repeat(80),
					model: 'm'.repeat(80),
					rating: 'down',
				},
				{
					id: 'm2',
					role: 'user',
					parts: [{ type: 'text', text: 'Question' }],
					createdAt: 'not-a-number',
					rating: 'sideways',
				},
			]),
		)

		expect(history).toHaveLength(2)
		expect(history[0].parts).toHaveLength(2)
		expect(history[0].parts[0]).toEqual({ type: 'text', text: 'a'.repeat(32_000) })
		expect(history[0].parts[1]).toEqual({ type: 'link', label: 'Learn', href: '/learn' })
		expect(history[0].provider).toHaveLength(64)
		expect(history[0].model).toHaveLength(64)
		expect(history[0].rating).toBe('down')
		expect(history[1].createdAt).toEqual(expect.any(Number))
		expect(history[1].rating).toBeNull()
	})

	it('caps stored history to the latest 100 messages', () => {
		const raw = JSON.stringify(
			Array.from({ length: 105 }, (_, i) => ({
				id: `m${i}`,
				role: 'user',
				parts: [{ type: 'text', text: `message ${i}` }],
				createdAt: i,
			})),
		)
		const history = parseSavedHistory(raw)
		expect(history).toHaveLength(100)
		expect(history[0].id).toBe('m5')
		expect(history[99].id).toBe('m104')
	})
})
