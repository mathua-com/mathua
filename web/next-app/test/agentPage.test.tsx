import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import AgentPage from '../app/agent/page'

const mocks = vi.hoisted(() => ({
  getConfig: vi.fn(),
  listPlaybooks: vi.fn(),
  listAIConnections: vi.fn(),
  listByokKeys: vi.fn(),
  createAITurn: vi.fn(),
  getAITurn: vi.fn(),
  listAITurnEvents: vi.fn(),
  cancelAITurn: vi.fn(),
}))

vi.mock('../lib/api', () => ({
  getConfig: mocks.getConfig,
  listPlaybooks: mocks.listPlaybooks,
  listAIConnections: mocks.listAIConnections,
  listByokKeys: mocks.listByokKeys,
  createAITurn: mocks.createAITurn,
  getAITurn: mocks.getAITurn,
  listAITurnEvents: mocks.listAITurnEvents,
  cancelAITurn: mocks.cancelAITurn,
}))

vi.mock('../lib/auth', () => ({
  isLoggedIn: () => true,
}))

vi.mock('../components/app-shell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

vi.mock('../components/Footer', () => ({
  default: () => <div data-testid="footer-stub" />,
}))

function makeTurn(overrides: Record<string, unknown> = {}) {
  return {
    id: 'turn_1',
    capability: 'document_assistant',
    status: 'running',
    attempts: 1,
    cancel_requested: false,
    created_at: '2027-01-01T00:00:00Z',
    updated_at: '2027-01-01T00:00:01Z',
    ...overrides,
  }
}

function makeAnswer(overrides: Record<string, unknown> = {}) {
  return {
    answer: 'Week 1 covers limits.',
    citations: [],
    truncated: false,
    tool_calls: 0,
    ...overrides,
  }
}

function resultEvent(payload: unknown, seq = 1) {
  return {
    turn_id: 'turn_1',
    seq,
    kind: 'result',
    payload,
    created_at: '2027-01-01T00:00:02Z',
  }
}

function enableCompletedAnswer(payload: unknown) {
  mocks.createAITurn.mockResolvedValue({ turn: makeTurn({ status: 'running' }), created: true })
  mocks.getAITurn.mockResolvedValue({ turn: makeTurn({ status: 'completed' }) })
  mocks.listAITurnEvents.mockResolvedValue({ events: [resultEvent(payload)] })
}

async function askQuestion(question: string) {
  const input = await screen.findByLabelText('Your question')
  fireEvent.change(input, { target: { value: question } })
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
}

beforeEach(() => {
  mocks.getConfig.mockReset().mockResolvedValue({ agent_enabled: true })
  mocks.listPlaybooks.mockReset().mockResolvedValue([])
  mocks.listAIConnections.mockReset().mockResolvedValue({
    enabled: true,
    connections: [],
    routing: {
      default_connection_id: '',
      default_model: '',
      task_routes: {},
      explicit_fallback_enabled: false,
      fallback_connection_ids: [],
    },
    usage: [],
  })
  mocks.listByokKeys.mockReset().mockResolvedValue({ enabled: true, providers: [], keys: [] })
  mocks.createAITurn.mockReset().mockResolvedValue({ turn: makeTurn(), created: true })
  mocks.getAITurn.mockReset().mockResolvedValue({ turn: makeTurn({ status: 'completed' }) })
  mocks.listAITurnEvents.mockReset().mockResolvedValue({ events: [] })
  mocks.cancelAITurn.mockReset().mockResolvedValue({ turn: makeTurn({ status: 'cancelled', cancel_requested: true }) })
})

afterEach(() => {
  cleanup()
})

describe('AgentPage', () => {
  it('explains when the deployment has no assistant', async () => {
    mocks.getConfig.mockResolvedValue({ agent_enabled: false })
    render(<AgentPage />)
    expect(await screen.findByText('The assistant is not enabled here.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Your question')).not.toBeInTheDocument()
  })

  it('enables the assistant when a modern AI connection is configured', async () => {
    mocks.getConfig.mockResolvedValue({
      agent_enabled: false,
      byok_enabled: true,
      documents_enabled: true,
      extractions_enabled: true,
    })
    mocks.listAIConnections.mockResolvedValue({
      enabled: true,
      connections: [{ id: 'conn_1' }],
      routing: {
        default_connection_id: '',
        default_model: '',
        task_routes: {},
        explicit_fallback_enabled: false,
        fallback_connection_ids: [],
      },
      usage: [],
    })
    render(<AgentPage />)
    expect(await screen.findByLabelText('Your question')).toBeInTheDocument()
  })

  it('falls back to a legacy BYOK key when no modern connection exists', async () => {
    mocks.getConfig.mockResolvedValue({
      agent_enabled: false,
      byok_enabled: true,
      documents_enabled: true,
      extractions_enabled: true,
    })
    mocks.listAIConnections.mockResolvedValue({
      enabled: true,
      connections: [],
      routing: {
        default_connection_id: '',
        default_model: '',
        task_routes: {},
        explicit_fallback_enabled: false,
        fallback_connection_ids: [],
      },
      usage: [],
    })
    mocks.listByokKeys.mockResolvedValue({ enabled: true, providers: [], keys: [{ id: 'key_1' }] })
    render(<AgentPage />)
    expect(await screen.findByLabelText('Your question')).toBeInTheDocument()
  })

  it('creates a durable turn and renders the answer with a page citation', async () => {
    enableCompletedAnswer(
      makeAnswer({
        citations: [
          {
            document_id: 'doc_1',
            document_name: 'syllabus.pdf',
            extraction_version: 1,
            page: 2,
            ordinal: 1,
            heading: 'Week 1',
            sha256: 'abc',
          },
        ],
      }),
    )
    render(<AgentPage />)
    await askQuestion('Which week covers limits?')

    expect(await screen.findByText('Week 1 covers limits.')).toBeInTheDocument()
    expect(mocks.createAITurn).toHaveBeenCalledTimes(1)
    const [capability, request, key] = mocks.createAITurn.mock.calls[0]
    expect(capability).toBe('document_assistant')
    expect(request).toEqual({ question: 'Which week covers limits?' })
    expect(typeof key).toBe('string')
    expect(key.length).toBeGreaterThan(0)
    expect(screen.getByText('syllabus.pdf')).toBeInTheDocument()
    expect(screen.getByText(/page 2 · Week 1 · text v1/)).toBeInTheDocument()
  })

  it('renders a section citation for unpaginated text', async () => {
    enableCompletedAnswer(
      makeAnswer({
        citations: [
          {
            document_id: 'doc_2',
            document_name: 'notes.md',
            extraction_version: 2,
            page: 0,
            ordinal: 3,
            heading: '',
            sha256: 'def',
          },
        ],
      }),
    )
    render(<AgentPage />)
    await askQuestion('What is a limit?')

    expect(await screen.findByText(/section 3 · text v2/)).toBeInTheDocument()
  })

  it('shows a failed turn error without an answer', async () => {
    mocks.createAITurn.mockResolvedValue({ turn: makeTurn(), created: true })
    mocks.getAITurn.mockResolvedValue({
      turn: makeTurn({ status: 'failed', error: 'integrations are paused' }),
    })
    render(<AgentPage />)
    await askQuestion('Which week covers limits?')

    expect(await screen.findByText('integrations are paused')).toBeInTheDocument()
    expect(screen.queryByText('Answer')).not.toBeInTheDocument()
  })

  it('explains when no passage was used', async () => {
    enableCompletedAnswer(makeAnswer({ citations: [] }))
    render(<AgentPage />)
    await askQuestion('What is a limit?')

    expect(await screen.findByText('No passage was used for this answer.')).toBeInTheDocument()
  })

  it('sends the selected playbook with the question', async () => {
    mocks.listPlaybooks.mockResolvedValue([
      { id: 'pbk_1', name: 'Proof coach', slug: 'proof-coach', checksum: 'abc', created_at: '', updated_at: '' },
    ])
    enableCompletedAnswer(makeAnswer())
    render(<AgentPage />)

    const select = await screen.findByLabelText('Reference playbook')
    fireEvent.change(select, { target: { value: 'pbk_1' } })
    await askQuestion('How do I prove this?')

    expect(await screen.findByText('Week 1 covers limits.')).toBeInTheDocument()
    expect(mocks.createAITurn.mock.calls[0][1]).toEqual({
      question: 'How do I prove this?',
      playbook_id: 'pbk_1',
    })
  })

  it('maps a plan refusal to the upgrade guidance', async () => {
    mocks.createAITurn.mockRejectedValue(new Error('capability not available on this plan'))
    render(<AgentPage />)
    await askQuestion('Which week covers limits?')

    expect(await screen.findByText(/The assistant needs Mathua Plus/)).toBeInTheDocument()
    expect(screen.queryByText('Answer')).not.toBeInTheDocument()
  })

  it('shows a running turn with cancel and polls until the answer arrives', async () => {
    mocks.createAITurn.mockResolvedValue({ turn: makeTurn({ status: 'queued' }), created: true })
    let turnPolls = 0
    let eventPolls = 0
    mocks.getAITurn.mockImplementation(async () => {
      turnPolls += 1
      return { turn: makeTurn({ status: turnPolls === 1 ? 'running' : 'completed' }) }
    })
    mocks.listAITurnEvents.mockImplementation(async () => {
      eventPolls += 1
      return { events: eventPolls === 1 ? [] : [resultEvent(makeAnswer())] }
    })
    render(<AgentPage />)
    await askQuestion('Which week covers limits?')

    expect(await screen.findByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    expect(await screen.findByText('Week 1 covers limits.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Answer')).toBeInTheDocument()
  })

  it('cancels a running turn and shows the cancelled state', async () => {
    mocks.createAITurn.mockResolvedValue({ turn: makeTurn({ status: 'running' }), created: true })
    let cancelled = false
    mocks.getAITurn.mockImplementation(async () => ({
      turn: makeTurn(cancelled ? { status: 'cancelled', cancel_requested: true } : { status: 'running' }),
    }))
    mocks.cancelAITurn.mockImplementation(async () => {
      cancelled = true
      return { turn: makeTurn({ status: 'cancelled', cancel_requested: true }) }
    })
    render(<AgentPage />)
    await askQuestion('Which week covers limits?')

    fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(mocks.cancelAITurn).toHaveBeenCalledWith('turn_1')
    expect(await screen.findByText('This answer was cancelled.', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByText('Answer')).not.toBeInTheDocument()
  })

  it('reuses the submission idempotency key after a failed create request', async () => {
    mocks.createAITurn.mockRejectedValueOnce(new Error('network down'))
    mocks.getAITurn.mockResolvedValue({ turn: makeTurn({ status: 'completed' }) })
    mocks.listAITurnEvents.mockResolvedValue({ events: [resultEvent(makeAnswer())] })
    render(<AgentPage />)
    await askQuestion('Which week covers limits?')

    expect(await screen.findByText('network down')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText('Week 1 covers limits.')).toBeInTheDocument()
    expect(mocks.createAITurn.mock.calls[1][2]).toBe(mocks.createAITurn.mock.calls[0][2])
  })
})
