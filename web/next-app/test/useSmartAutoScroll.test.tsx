import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useSmartAutoScroll } from '../lib/useSmartAutoScroll'

function Harness({ dependencyKey, isStreaming }: { dependencyKey: number; isStreaming: boolean }) {
	const { containerRef, isDetached, handleScroll, scrollToBottom } = useSmartAutoScroll<HTMLDivElement>(
		dependencyKey,
		isStreaming,
	)
	return (
		<div>
			<div data-testid="scroller" ref={containerRef} onScroll={handleScroll} />
			<span data-testid="detached">{String(isDetached)}</span>
			<button type="button" onClick={() => scrollToBottom('auto')}>
				Jump
			</button>
		</div>
	)
}

const originalScrollHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight')
const originalClientHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientHeight')

beforeEach(() => {
	Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => 1000 })
	Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 400 })
})

afterEach(() => {
	if (originalScrollHeight) Object.defineProperty(HTMLElement.prototype, 'scrollHeight', originalScrollHeight)
	else delete (HTMLElement.prototype as unknown as { scrollHeight?: unknown }).scrollHeight
	if (originalClientHeight) Object.defineProperty(HTMLElement.prototype, 'clientHeight', originalClientHeight)
	else delete (HTMLElement.prototype as unknown as { clientHeight?: unknown }).clientHeight
})

describe('useSmartAutoScroll', () => {
	it('pins to the bottom while the reader stays within the threshold', () => {
		const { rerender } = render(<Harness dependencyKey={0} isStreaming={false} />)
		const scroller = screen.getByTestId('scroller')
		expect(scroller.scrollTop).toBe(1000)

		scroller.scrollTop = 560 // 40px from the bottom, inside the 48px pin threshold
		fireEvent.scroll(scroller)
		expect(screen.getByTestId('detached')).toHaveTextContent('false')

		scroller.scrollTop = 0
		rerender(<Harness dependencyKey={1} isStreaming />)
		expect(scroller.scrollTop).toBe(1000)
	})

	it('detaches when the reader scrolls up and stops following new content', () => {
		const { rerender } = render(<Harness dependencyKey={0} isStreaming />)
		const scroller = screen.getByTestId('scroller')

		scroller.scrollTop = 200
		fireEvent.scroll(scroller)
		expect(screen.getByTestId('detached')).toHaveTextContent('true')

		rerender(<Harness dependencyKey={1} isStreaming />)
		expect(scroller.scrollTop).toBe(200)
		expect(screen.getByTestId('detached')).toHaveTextContent('true')
	})

	it('reattaches and scrolls to the bottom when jumped back to live', () => {
		render(<Harness dependencyKey={0} isStreaming />)
		const scroller = screen.getByTestId('scroller')
		const scrollTo = vi.fn(({ top }: ScrollToOptions) => {
			scroller.scrollTop = top ?? 0
		})
		Object.defineProperty(scroller, 'scrollTo', { value: scrollTo, configurable: true })

		scroller.scrollTop = 100
		fireEvent.scroll(scroller)
		expect(screen.getByTestId('detached')).toHaveTextContent('true')

		fireEvent.click(screen.getByRole('button', { name: 'Jump' }))
		expect(scrollTo).toHaveBeenCalledWith({ top: 1000, behavior: 'auto' })
		expect(scroller.scrollTop).toBe(1000)
		expect(screen.getByTestId('detached')).toHaveTextContent('false')
	})
})
