import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { SlopeFieldTrace } from '../components/SlopeFieldTrace'

function mockCanvasContext() {
	return {
		setTransform: vi.fn(),
		clearRect: vi.fn(),
		beginPath: vi.fn(),
		moveTo: vi.fn(),
		lineTo: vi.fn(),
		stroke: vi.fn(),
		globalAlpha: 1,
		strokeStyle: '#000',
		lineWidth: 1,
		lineCap: 'butt',
	} as unknown as CanvasRenderingContext2D
}

function mockMatchMedia(matches: boolean, listeners?: { add?: unknown; remove?: unknown }) {
	const query = {
		matches,
		media: '(prefers-reduced-motion: reduce)',
		onchange: null,
		addListener: vi.fn(),
		removeListener: vi.fn(),
		addEventListener: listeners?.add ?? vi.fn(),
		removeEventListener: listeners?.remove ?? vi.fn(),
		dispatchEvent: vi.fn(),
	}
	vi.stubGlobal(
		'matchMedia',
		vi.fn(() => query),
	)
	return query
}

beforeEach(() => {
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(mockCanvasContext())
})

afterEach(() => {
	vi.restoreAllMocks()
	vi.unstubAllGlobals()
})

describe('SlopeFieldTrace', () => {
	it('animates while thinking and locks into a flat field on the first token handoff', () => {
		const ctx = mockCanvasContext()
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
		mockMatchMedia(false)

		let nextId = 0
		const frames = new Map<number, FrameRequestCallback>()
		vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
			const id = ++nextId
			frames.set(id, cb)
			return id
		})
		vi.stubGlobal('cancelAnimationFrame', (id: number) => {
			frames.delete(id)
		})

		const onLockComplete = vi.fn()
		const { rerender } = render(<SlopeFieldTrace phase="thinking" onLockComplete={onLockComplete} />)
		expect(screen.getByTestId('slope-field-trace')).toHaveAttribute('data-phase', 'thinking')
		expect(frames.size).toBeGreaterThan(0)

		act(() => {
			const entries = Array.from(frames.entries())
			frames.clear()
			for (const [, callback] of entries) callback(performance.now() + 16)
		})
		expect(ctx.stroke).toHaveBeenCalled()
		expect(onLockComplete).not.toHaveBeenCalled()

		rerender(<SlopeFieldTrace phase="streaming" onLockComplete={onLockComplete} />)
		expect(screen.getByTestId('slope-field-trace')).toHaveAttribute('data-phase', 'streaming')

		act(() => {
			let timestamp = performance.now() + 16
			for (let step = 0; step < 80 && frames.size > 0; step++) {
				const entries = Array.from(frames.entries())
				frames.clear()
				timestamp += 16
				for (const [, callback] of entries) callback(timestamp)
			}
		})

		expect(onLockComplete).toHaveBeenCalledTimes(1)
		expect(frames.size).toBe(0)
	})

	it('draws a static snapshot and completes the handoff immediately with reduced motion', () => {
		const ctx = mockCanvasContext()
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
		mockMatchMedia(true)

		const raf = vi.fn(() => 1)
		vi.stubGlobal('requestAnimationFrame', raf)
		vi.stubGlobal('cancelAnimationFrame', vi.fn())

		const onLockComplete = vi.fn()
		const { rerender } = render(<SlopeFieldTrace phase="thinking" onLockComplete={onLockComplete} />)
		expect(raf).not.toHaveBeenCalled()
		expect(ctx.stroke).toHaveBeenCalled()
		expect(onLockComplete).not.toHaveBeenCalled()

		rerender(<SlopeFieldTrace phase="streaming" onLockComplete={onLockComplete} />)
		expect(raf).not.toHaveBeenCalled()
		expect(onLockComplete).toHaveBeenCalledTimes(1)
	})

	it('clears the canvas and stops scheduling frames when the reply errors', () => {
		const ctx = mockCanvasContext()
		vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx)
		mockMatchMedia(false)
		const raf = vi.fn(() => 1)
		vi.stubGlobal('requestAnimationFrame', raf)
		vi.stubGlobal('cancelAnimationFrame', vi.fn())

		render(<SlopeFieldTrace phase="error" />)
		expect(ctx.clearRect).toHaveBeenCalled()
		expect(raf).not.toHaveBeenCalled()
		expect(ctx.stroke).not.toHaveBeenCalled()
	})
})
