import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react'
import AssistantDock, {
	ASSISTANT_CONSENT_KEY,
	ASSISTANT_CONSENT_VERSION,
	ASSISTANT_EXPANDED_KEY,
	ASSISTANT_HISTORY_KEY,
} from '../components/AssistantDock'

const getConfigMock = vi.fn()
const askAssistantMock = vi.fn()
const askAssistantStreamMock = vi.fn(async (...args: unknown[]) => {
	const body = args[0] as { message: string; history?: unknown[] }
	const handlers = args[1] as { onDelta?: (text: string) => void } | undefined
	const res = await askAssistantMock(body)
	handlers?.onDelta?.(res.reply)
	return res
})
const rateAssistantMock = vi.fn()
let currentPath = '/'
let mockedModelSelection: { connection: { id: string; label: string; default_model: string } | null; model: string } = {
	connection: null,
	model: '',
}

vi.mock('../lib/api', () => ({
	getConfig: (...a: unknown[]) => getConfigMock(...a),
	askAssistant: (...a: unknown[]) => askAssistantMock(...a),
	askAssistantStream: (...a: unknown[]) => askAssistantStreamMock(...a),
	rateAssistant: (...a: unknown[]) => rateAssistantMock(...a),
}))

vi.mock('next/navigation', () => ({
	usePathname: () => currentPath,
}))

vi.mock('../components/ai/AIModelButton', async () => {
	const React = await import('react')
	function MockAIModelButton({
		taskKey,
		onChanged,
	}: {
		taskKey: string
		onChanged?: (state: typeof mockedModelSelection) => void
	}) {
		React.useEffect(() => {
			onChanged?.(mockedModelSelection)
		}, [onChanged])
		if (!mockedModelSelection.connection) return null
		return (
			<button type="button" data-testid="assistant-model-button" data-task-key={taskKey}>
				{mockedModelSelection.connection.label} · {mockedModelSelection.model}
			</button>
		)
	}
	return { default: MockAIModelButton }
})

vi.mock('next/link', () => ({
	default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
		<a href={href} {...rest}>
			{children}
		</a>
	),
}))

// next/dynamic would load the real KaTeX chunk asynchronously, which this test
// is not about. The stub records that the dock routed mathematics to the math
// component instead of printing the delimiters as text.
vi.mock('next/dynamic', () => ({
	default: () => ({ tex, display }: { tex: string; display: boolean }) => (
		<span data-testid="math" data-display={String(display)}>
			{tex}
		</span>
	),
}))

// The icon wrapper renders animated SVG through @animateicons/react, which is
// not what this test is about. A plain span keeps the assertions about copy and
// links, so a change to the icon set does not fail a behaviour test.
vi.mock('../components/icons', () => ({
	ArrowDown: () => <span aria-hidden="true">down</span>,
	ArrowUp: () => <span aria-hidden="true">up</span>,
	Bell: () => <span aria-hidden="true">bell</span>,
	CircleStop: () => <span aria-hidden="true">stop</span>,
	Close: () => <span aria-hidden="true">close</span>,
	Copy: () => <span aria-hidden="true">copy</span>,
	CopyCheck: () => <span aria-hidden="true">copied</span>,
	Expand: () => <span aria-hidden="true">expand</span>,
	MessagesSquare: () => <span aria-hidden="true">chat</span>,
	RotateCcw: () => <span aria-hidden="true">reset</span>,
	Scan: () => <span aria-hidden="true">fullscreen</span>,
	Shrink: () => <span aria-hidden="true">shrink</span>,
	Sparkles: () => <span aria-hidden="true">sparkles</span>,
	ThumbsDown: () => <span aria-hidden="true">down</span>,
	ThumbsUp: () => <span aria-hidden="true">up</span>,
}))

function openPanel() {
	fireEvent.click(screen.getByRole('button', { name: 'Open assistant' }))
}

beforeEach(() => {
	getConfigMock.mockReset()
	askAssistantMock.mockReset()
	askAssistantStreamMock.mockReset()
	askAssistantStreamMock.mockImplementation(async (body: { message: string; history?: unknown[] }, handlers?: { onDelta?: (text: string) => void }) => {
		const res = await askAssistantMock(body)
		handlers?.onDelta?.(res.reply)
		return res
	})
	rateAssistantMock.mockReset().mockResolvedValue(undefined)
	currentPath = '/'
	mockedModelSelection = { connection: null, model: '' }
	// These tests are about what the panel does, not about the notice that comes
	// before it. Seeding the acceptance keeps that step out of their way, and the
	// consent block below removes the seed to test the step itself.
	window.localStorage.clear()
	window.localStorage.setItem(ASSISTANT_CONSENT_KEY, ASSISTANT_CONSENT_VERSION)
})

describe('AssistantDock', () => {
	it('offers the button when the server says AI is off', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: false })
		render(<AssistantDock />)

		const trigger = await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(trigger).toBeInTheDocument()
		expect(await screen.findByText(/assistant is unavailable right now/i)).toBeInTheDocument()
		// The panel still routes a visitor somewhere useful, without a provider.
		expect(screen.getByRole('link', { name: 'Start learning' })).toHaveAttribute('href', '/learn')
		// And it does not offer an input that cannot answer.
		expect(screen.queryByLabelText('Your question')).toBeNull()
	})

	it('still offers the button when the config read fails', async () => {
		getConfigMock.mockRejectedValue(new Error('offline'))
		render(<AssistantDock />)

		expect(await screen.findByRole('button', { name: 'Open assistant' })).toBeInTheDocument()
		openPanel()

		expect(await screen.findByText(/assistant is unavailable right now/i)).toBeInTheDocument()
	})

	it('answers, replays history and renders the reply as text', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockResolvedValue({
			reply: '<b>not markup</b> Learn',
			segments: [
				{ text: '<b>not markup</b> ' },
				{ link: { id: 'learn', label: 'Learn', href: '/learn' } },
			],
		})
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		const input = await screen.findByLabelText('Your question')
		fireEvent.change(input, { target: { value: 'Where do I start?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		expect(await screen.findByText('<b>not markup</b>')).toBeInTheDocument()
		expect(screen.queryByText('not markup', { selector: 'b' })).toBeNull()
		// The label is printed once, as the link itself: no chip repeats it under
		// the sentence, which is what made a reply read "start here: Calculus"
		// and then show a Calculus box.
		expect(screen.getAllByText('Learn')).toHaveLength(1)
		expect(screen.getByRole('link', { name: 'Learn' })).toHaveAttribute('href', '/learn')
		expect(askAssistantMock).toHaveBeenCalledWith({ message: 'Where do I start?', history: [] })
	})

	it('renders mathematics instead of printing its delimiters', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		// The exact shape a live reply used for "explain how to find a derivative".
		const reply = String.raw`Apply the limit definition \(f'(x)=\lim_{h\to0}\frac{f(x+h)-f(x)}{h}\).`
		askAssistantMock.mockResolvedValue({ reply, segments: [{ text: reply }] })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		fireEvent.change(await screen.findByLabelText('Your question'), {
			target: { value: 'how do i find a derivative' },
		})
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		const math = await screen.findByTestId('math')
		expect(math).toHaveTextContent(String.raw`f'(x)=\lim_{h\to0}\frac{f(x+h)-f(x)}{h}`)
		expect(math).toHaveAttribute('data-display', 'false')
		// The delimiter itself must not survive as visible text.
		expect(screen.queryByText(String.raw`\(`)).toBeNull()
		expect(screen.getByText(/Apply the limit definition/)).toBeInTheDocument()
	})

	it('sends earlier turns as history', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockResolvedValue({ reply: 'Yes.', segments: [] })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		const input = await screen.findByLabelText('Your question')
		fireEvent.change(input, { target: { value: 'What is Mathua?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))
		await screen.findByText('Yes.')

		fireEvent.change(input, { target: { value: 'And where do I start?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		await waitFor(() => expect(askAssistantMock).toHaveBeenCalledTimes(2))
		expect(askAssistantMock.mock.calls[1][0]).toEqual({
			message: 'And where do I start?',
			history: [
				{ role: 'user', content: 'What is Mathua?' },
				{ role: 'assistant', content: 'Yes.' },
			],
		})
	})

	it('names a spent quota differently from an outage', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockRejectedValue(new Error('429 Too Many Requests'))
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'hi' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		expect(await screen.findByText(/today’s limit/i)).toBeInTheDocument()
	})

	it('switches to personal math assistant mode and shows attribution when a BYOK model is connected', async () => {
		mockedModelSelection = {
			connection: { id: 'aic_1', label: 'DeepSeek', default_model: 'deepseek-chat' },
			model: 'deepseek-chat',
		}
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockResolvedValue({
			reply: 'By parts uses $\\int u\\,dv = uv - \\int v\\,du$.',
			segments: [{ text: 'By parts uses $\\int u\\,dv = uv - \\int v\\,du$.' }],
			provider_id: 'deepseek',
			provider_name: 'DeepSeek',
			model_id: 'deepseek-chat',
			using_user_model: true,
		})
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		const modelBtn = await screen.findByTestId('assistant-model-button')
		expect(modelBtn).toHaveAttribute('data-task-key', 'assistant')
		expect(screen.getByText(/Connected to DeepSeek · deepseek-chat/i)).toBeInTheDocument()
		expect(screen.getByPlaceholderText(/Ask your AI assistant anything about math/i)).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'Walk through integration by parts' }))
		expect(await screen.findByText(/By parts uses/i)).toBeInTheDocument()
		expect(screen.getAllByText('DeepSeek · deepseek-chat').length).toBeGreaterThanOrEqual(2)
	})

	it('expands and collapses for larger screens, persists preference and supports clearing turns', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockResolvedValue({ reply: 'Expanded reply.', segments: [] })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		const dialog = screen.getByRole('dialog', { name: 'Mathua assistant' })
		expect(dialog).toHaveAttribute('data-expanded', 'false')

		fireEvent.click(screen.getByRole('button', { name: 'Expand assistant' }))
		expect(dialog).toHaveAttribute('data-expanded', 'true')
		expect(window.localStorage.getItem(ASSISTANT_EXPANDED_KEY)).toBe('1')
		expect(screen.getByRole('button', { name: 'Collapse assistant' })).toBeInTheDocument()

		const input = screen.getByLabelText('Your question')
		fireEvent.change(input, { target: { value: 'Show proof' } })
		fireEvent.keyDown(input, { key: 'Enter', shiftKey: false })
		expect(await screen.findByText('Expanded reply.')).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'New conversation' }))
		expect(screen.queryByText('Expanded reply.')).toBeNull()

		fireEvent.click(screen.getByRole('button', { name: 'Collapse assistant' }))
		expect(dialog).toHaveAttribute('data-expanded', 'false')
		expect(window.localStorage.getItem(ASSISTANT_EXPANDED_KEY)).toBe('0')
	})

	it('separates a switched-off shared assistant from a missing BYOK connection', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: false, byok_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(await screen.findByText(/connect your own AI provider/i)).toBeInTheDocument()
		expect(screen.getByRole('link', { name: 'Connect AI provider' })).toHaveAttribute(
			'href',
			'/settings/integrations#setting-ai-providers',
		)
	})

	it('offers route-aware starter questions', async () => {
		currentPath = '/review'
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(await screen.findByRole('button', { name: 'How does review work?' })).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Where should I start?' })).toBeInTheDocument()
	})

	it('shows the thinking state while streaming and stops a reply with the stop action', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantStreamMock.mockImplementation(
			(_body: unknown, handlers?: { onDelta?: (text: string) => void; signal?: AbortSignal }) =>
				new Promise((_resolve, reject) => {
					handlers?.onDelta?.('Partial answer')
					handlers?.signal?.addEventListener('abort', () =>
						reject(new DOMException('Aborted', 'AbortError')),
					)
				}),
		)
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Explain limits' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		expect(await screen.findByText('Partial answer')).toBeInTheDocument()
		expect(screen.getByRole('status')).toHaveTextContent('Writing')
		fireEvent.click(screen.getByRole('button', { name: 'Stop generating' }))

		expect(await screen.findByText('Partial answer')).toBeInTheDocument()
		expect(await screen.findByText('Stopped')).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument()
	})

	it('renders streamed deltas and settles on the final reply', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		let emit: ((text: string) => void) | undefined
		let finish: ((reply: unknown) => void) | undefined
		askAssistantStreamMock.mockImplementation(
			(_body: unknown, handlers?: { onDelta?: (text: string) => void }) =>
				new Promise((resolve) => {
					emit = handlers?.onDelta
					finish = resolve
				}),
		)
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'What is a limit?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		await waitFor(() => expect(emit).toBeDefined())
		act(() => emit?.('Hel'))
		expect(await screen.findByText('Hel')).toBeInTheDocument()
		expect(screen.getByRole('status')).toHaveTextContent('Writing')
		await act(async () => {
			finish?.({
				reply: 'Hello there.',
				segments: [{ text: 'Hello there.' }],
				provider_id: 'deepseek',
				provider_name: 'DeepSeek',
				model_id: 'deepseek-chat',
				using_user_model: true,
			})
		})
		expect(await screen.findByText('Hello there.')).toBeInTheDocument()
	})

	it('toggles full screen on larger screens and exits it with Escape before closing', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		const dialog = screen.getByRole('dialog', { name: 'Mathua assistant' })
		expect(dialog).toHaveAttribute('data-fullscreen', 'false')

		fireEvent.click(screen.getByRole('button', { name: 'Full screen assistant' }))
		expect(dialog).toHaveAttribute('data-fullscreen', 'true')
		expect(screen.getByRole('button', { name: 'Exit full screen' })).toBeInTheDocument()

		fireEvent.keyDown(window, { key: 'Escape' })
		expect(dialog).toHaveAttribute('data-fullscreen', 'false')
		expect(screen.getByRole('dialog', { name: 'Mathua assistant' })).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'Full screen assistant' }))
		fireEvent.click(screen.getByRole('button', { name: 'Exit full screen' }))
		expect(dialog).toHaveAttribute('data-fullscreen', 'false')
	})

	it('stores history in this browser and clears it with a new conversation', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockResolvedValue({ reply: 'Remembered reply.', segments: [] })
		const first = render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Remember this' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))
		expect(await screen.findByText('Remembered reply.')).toBeInTheDocument()
		await waitFor(() =>
			expect(window.localStorage.getItem(ASSISTANT_HISTORY_KEY)).toContain('Remembered reply.'),
		)
		first.unmount()

		render(<AssistantDock />)
		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		expect(await screen.findByText('Remembered reply.')).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'New conversation' }))
		expect(screen.queryByText('Remembered reply.')).toBeNull()
		expect(window.localStorage.getItem(ASSISTANT_HISTORY_KEY)).toBeNull()
	})

	it('records helpful feedback and regenerates the last reply', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock
			.mockResolvedValueOnce({ reply: 'First answer.', segments: [] })
			.mockResolvedValueOnce({ reply: 'Second answer.', segments: [] })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Why?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))
		expect(await screen.findByText('First answer.')).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'Helpful reply' }))
		await waitFor(() =>
			expect(rateAssistantMock).toHaveBeenCalledWith(
				expect.objectContaining({ rating: 'up', turnId: expect.any(String) }),
			),
		)
		expect(screen.getByRole('button', { name: 'Helpful reply' })).toHaveAttribute('aria-pressed', 'true')

		fireEvent.click(screen.getByRole('button', { name: 'Regenerate reply' }))
		expect(await screen.findByText('Second answer.')).toBeInTheDocument()
		expect(askAssistantMock).toHaveBeenCalledTimes(2)
	})

	it('toggles feedback clear and rolls back a failed rating', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock.mockResolvedValue({
			reply: 'Answer with attribution.',
			segments: [],
			provider_id: 'deepseek',
			provider_name: 'DeepSeek',
			model_id: 'deepseek-chat',
			using_user_model: true,
		})
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Why?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))
		expect(await screen.findByText('Answer with attribution.')).toBeInTheDocument()

		fireEvent.click(screen.getByRole('button', { name: 'Helpful reply' }))
		await waitFor(() =>
			expect(rateAssistantMock).toHaveBeenCalledWith(
				expect.objectContaining({
					turnId: expect.any(String),
					rating: 'up',
					provider: 'deepseek',
					model: 'deepseek-chat',
				}),
			),
		)
		expect(screen.getByRole('button', { name: 'Helpful reply' })).toHaveAttribute('aria-pressed', 'true')

		// Clicking the active thumb again clears the saved rating.
		fireEvent.click(screen.getByRole('button', { name: 'Helpful reply' }))
		await waitFor(() =>
			expect(rateAssistantMock).toHaveBeenLastCalledWith(expect.objectContaining({ rating: 'clear' })),
		)
		expect(screen.getByRole('button', { name: 'Helpful reply' })).toHaveAttribute('aria-pressed', 'false')

		// A failed write rolls the optimistic state back.
		rateAssistantMock.mockRejectedValueOnce(new Error('offline'))
		fireEvent.click(screen.getByRole('button', { name: 'Not helpful reply' }))
		expect(screen.getByRole('button', { name: 'Not helpful reply' })).toHaveAttribute('aria-pressed', 'true')
		await waitFor(() =>
			expect(screen.getByRole('button', { name: 'Not helpful reply' })).toHaveAttribute(
				'aria-pressed',
				'false',
			),
		)

		fireEvent.click(screen.getByRole('button', { name: 'Not helpful reply' }))
		await waitFor(() =>
			expect(screen.getByRole('button', { name: 'Not helpful reply' })).toHaveAttribute('aria-pressed', 'true'),
		)
		expect(rateAssistantMock).toHaveBeenLastCalledWith(
			expect.objectContaining({ rating: 'down', provider: 'deepseek', model: 'deepseek-chat' }),
		)
	})

	it('holds incomplete LaTeX while streaming, shows a caret and renders math once closed', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		let emit: ((text: string) => void) | undefined
		let finish: ((reply: unknown) => void) | undefined
		askAssistantStreamMock.mockImplementation(
			(_body: unknown, handlers?: { onDelta?: (text: string) => void }) =>
				new Promise((resolve) => {
					emit = handlers?.onDelta
					finish = resolve
				}),
		)
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Derivative?' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		await waitFor(() => expect(emit).toBeDefined())
		expect(screen.getByTestId('slope-field-trace')).toHaveAttribute('data-phase', 'thinking')

		act(() => emit?.('The rule is $x'))
		expect(await screen.findByLabelText('Rendering equation')).toBeInTheDocument()
		expect(document.querySelector('.mathua-stream-caret')).not.toBeNull()
		expect(screen.getByTestId('slope-field-trace')).toHaveAttribute('data-phase', 'streaming')
		expect(screen.queryByTestId('math')).toBeNull()

		await act(async () => {
			emit?.('^2$')
		})
		expect(await screen.findByTestId('math')).toHaveTextContent('x^2')
		expect(screen.queryByLabelText('Rendering equation')).toBeNull()
		expect(document.querySelector('.mathua-stream-caret')).not.toBeNull()

		await act(async () => {
			finish?.({ reply: 'The rule is $x^2$.', segments: [] })
		})
		expect(await screen.findByTestId('math')).toHaveTextContent('x^2')
		expect(document.querySelector('.mathua-stream-caret')).toBeNull()
	})

	it('shows elapsed thinking seconds only after three seconds', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantStreamMock.mockImplementation(() => new Promise(() => {}))
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		vi.useFakeTimers()
		try {
			fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'Slow question' } })
			fireEvent.click(screen.getByRole('button', { name: 'Send' }))
			expect(screen.getByTestId('slope-field-trace')).toHaveAttribute('data-phase', 'thinking')
			expect(screen.queryByText(/· 2s/)).toBeNull()
			expect(screen.queryByText(/· 3s/)).toBeNull()

			await act(async () => {
				vi.advanceTimersByTime(2000)
			})
			expect(screen.queryByText(/· 2s/)).toBeNull()
			expect(screen.queryByText(/· 3s/)).toBeNull()

			await act(async () => {
				vi.advanceTimersByTime(1000)
			})
			expect(screen.getByText(/· 3s/)).toBeInTheDocument()
		} finally {
			vi.useRealTimers()
		}
	})

	it('drops unsafe saved links and legacy untyped saved history', async () => {
		window.localStorage.setItem(ASSISTANT_CONSENT_KEY, ASSISTANT_CONSENT_VERSION)
		window.localStorage.setItem(
			ASSISTANT_HISTORY_KEY,
			JSON.stringify([
				{ id: 'm1', role: 'user', parts: [{ type: 'text', text: 'Safe question' }], createdAt: 1 },
				{
					id: 'm2',
					role: 'assistant',
					parts: [
						{ type: 'text', text: 'Internal path ' },
						{ type: 'link', label: 'Learn', href: '/learn' },
						{ type: 'link', label: 'Evil', href: 'https://evil.example/steal' },
						{ type: 'link', label: 'Script', href: 'javascript:alert(1)' },
						{ type: 'link', label: 'Protocol relative', href: '//evil.example' },
					],
					createdAt: 2,
					provider: 'deepseek',
					model: 'deepseek-chat',
					rating: 'up',
				},
				{ id: 'legacy', role: 'assistant', content: 'Legacy reply' },
				{
					id: 'only-evil',
					role: 'assistant',
					parts: [{ type: 'link', label: 'Only evil', href: 'https://evil.example' }],
					createdAt: 3,
				},
			]),
		)
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(await screen.findByText('Safe question')).toBeInTheDocument()
		expect(screen.getByText(/Internal path/)).toBeInTheDocument()
		expect(screen.getByRole('link', { name: 'Learn' })).toHaveAttribute('href', '/learn')
		expect(screen.queryByRole('link', { name: 'Evil' })).toBeNull()
		expect(screen.queryByText('Evil')).toBeNull()
		expect(screen.queryByText('Script')).toBeNull()
		expect(screen.queryByText('Protocol relative')).toBeNull()
		expect(screen.queryByText('Legacy reply')).toBeNull()
		expect(screen.queryByText('Only evil')).toBeNull()
	})

	it('keeps the draft on failure and retries the same question', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		askAssistantMock
			.mockRejectedValueOnce(new Error('503 unavailable'))
			.mockResolvedValueOnce({ reply: 'Recovered answer.', segments: [] })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()
		fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Keep my draft' } })
		fireEvent.click(screen.getByRole('button', { name: 'Send' }))

		expect(await screen.findByText(/assistant is unavailable right now/i)).toBeInTheDocument()
		expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
		expect(screen.getByLabelText('Your question')).toHaveValue('Keep my draft')

		fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
		expect(await screen.findByText('Recovered answer.')).toBeInTheDocument()
		expect(screen.getByLabelText('Your question')).toHaveValue('')
	})
})

// What a visitor types here is the only thing Mathua sends to another company,
// so the panel has to say so before it offers an input. The state that matters
// is the one before the first message: no acceptance, no form.
describe('AssistantDock consent', () => {
	beforeEach(() => {
		window.localStorage.clear()
	})

	it('asks before the first message and has no input until accepted', async () => {
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(await screen.findByText(/before you send a message/i)).toBeInTheDocument()
		expect(screen.queryByLabelText('Your question')).toBeNull()

		const start = screen.getByRole('button', { name: 'Start' })
		expect(start).toBeDisabled()
		fireEvent.click(start)
		expect(screen.queryByLabelText('Your question')).toBeNull()

		fireEvent.click(screen.getByRole('checkbox', { name: /13 or older/i }))
		expect(start).toBeEnabled()
		fireEvent.click(start)

		expect(await screen.findByLabelText('Your question')).toBeInTheDocument()
		expect(window.localStorage.getItem(ASSISTANT_CONSENT_KEY)).toBe(ASSISTANT_CONSENT_VERSION)
	})

	it('does not ask again once accepted', async () => {
		window.localStorage.setItem(ASSISTANT_CONSENT_KEY, ASSISTANT_CONSENT_VERSION)
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(await screen.findByLabelText('Your question')).toBeInTheDocument()
		expect(screen.queryByText(/before you send a message/i)).toBeNull()
	})

	it('asks again when the notice changes', async () => {
		// An old acceptance covers old wording. A changed version must re-ask, which
		// is the whole reason the stored value is a version and not a boolean.
		window.localStorage.setItem(ASSISTANT_CONSENT_KEY, 'v0')
		getConfigMock.mockResolvedValue({ ai_enabled: true })
		render(<AssistantDock />)

		await screen.findByRole('button', { name: 'Open assistant' })
		openPanel()

		expect(await screen.findByText(/before you send a message/i)).toBeInTheDocument()
		expect(screen.queryByLabelText('Your question')).toBeNull()
	})
})
