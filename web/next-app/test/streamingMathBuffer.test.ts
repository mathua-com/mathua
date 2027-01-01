import { describe, expect, it } from 'vitest'
import { splitStreamingMath } from '../lib/streamingMathBuffer'

describe('splitStreamingMath', () => {
	it('passes text through unchanged when not streaming', () => {
		expect(splitStreamingMath('A partial $x', false)).toEqual({
			stableContent: 'A partial $x',
			pendingMath: null,
		})
	})

	it('keeps complete inline and display math in the stable content', () => {
		const inline = 'The slope is $x^2$.'
		expect(splitStreamingMath(inline, true)).toEqual({ stableContent: inline, pendingMath: null })

		const display = 'Before\n$$\n\\frac{1}{2}\n$$\nAfter'
		expect(splitStreamingMath(display, true)).toEqual({ stableContent: display, pendingMath: null })
	})

	it('holds incomplete inline math until its closing delimiter arrives', () => {
		const partial = splitStreamingMath('The slope is $x^', true)
		expect(partial).toEqual({
			stableContent: 'The slope is ',
			pendingMath: { kind: 'inline', raw: '$x^' },
		})

		const closed = splitStreamingMath('The slope is $x^2$', true)
		expect(closed).toEqual({ stableContent: 'The slope is $x^2$', pendingMath: null })
	})

	it('holds incomplete display math delimited by dollars or brackets', () => {
		expect(splitStreamingMath('Then $$\n\\int_0^1', true)).toEqual({
			stableContent: 'Then ',
			pendingMath: { kind: 'display', raw: '$$\n\\int_0^1' },
		})
		expect(splitStreamingMath('Then \\[\n\\int_0^1', true)).toEqual({
			stableContent: 'Then ',
			pendingMath: { kind: 'display', raw: '\\[\n\\int_0^1' },
		})
		expect(splitStreamingMath('Use \\(x+1', true)).toEqual({
			stableContent: 'Use ',
			pendingMath: { kind: 'inline', raw: '\\(x+1' },
		})
	})

	it('does not treat escaped dollars, currency or code as math delimiters', () => {
		expect(splitStreamingMath('Costs \\$5 today', true)).toEqual({
			stableContent: 'Costs \\$5 today',
			pendingMath: null,
		})
		expect(splitStreamingMath('Costs $5 and $10', true)).toEqual({
			stableContent: 'Costs $5 and $10',
			pendingMath: null,
		})
		expect(splitStreamingMath('A price of $4.50 plus $2', true)).toEqual({
			stableContent: 'A price of $4.50 plus $2',
			pendingMath: null,
		})
		expect(splitStreamingMath('```\n$x', true)).toEqual({
			stableContent: '```\n$x',
			pendingMath: null,
		})
		expect(splitStreamingMath('Use `$x` here', true)).toEqual({
			stableContent: 'Use `$x` here',
			pendingMath: null,
		})
	})

	it('holds a trailing delimiter that may begin math on the next delta', () => {
		expect(splitStreamingMath('Then $', true)).toEqual({
			stableContent: 'Then ',
			pendingMath: { kind: 'inline', raw: '$' },
		})
		expect(splitStreamingMath('Then \\', true)).toEqual({
			stableContent: 'Then ',
			pendingMath: { kind: 'inline', raw: '\\' },
		})
		expect(splitStreamingMath('Then \\$', true)).toEqual({
			stableContent: 'Then \\$',
			pendingMath: null,
		})
	})

	it('releases runaway open math so a broken reply cannot hide the rest of the text', () => {
		const runaway = '$' + 'x'.repeat(300)
		expect(splitStreamingMath(runaway, true)).toEqual({
			stableContent: runaway,
			pendingMath: null,
		})

		const multiline = '$x\n\nnot math'
		expect(splitStreamingMath(multiline, true)).toEqual({
			stableContent: multiline,
			pendingMath: null,
		})
	})
})
