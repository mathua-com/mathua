import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'

const getConfigMock = vi.fn()
const askAgentMock = vi.fn()
const listPlaybooksMock = vi.fn()
const listAIConnectionsMock = vi.fn()
const listByokKeysMock = vi.fn()

vi.mock('../lib/api', () => ({
  getConfig: (...a: unknown[]) => getConfigMock(...a),
  askAgent: (...a: unknown[]) => askAgentMock(...a),
  listPlaybooks: (...a: unknown[]) => listPlaybooksMock(...a),
  listAIConnections: (...a: unknown[]) => listAIConnectionsMock(...a),
  listByokKeys: (...a: unknown[]) => listByokKeysMock(...a),
}))

vi.mock('../lib/auth', () => ({
  isLoggedIn: () => true,
}))

vi.mock('../components/app-shell', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('../components/Footer', () => ({ default: () => <div data-testid="footer-stub" /> }))

import AgentPage from '../app/agent/page'

describe('Assistant page', () => {
  beforeEach(() => {
    getConfigMock.mockReset().mockResolvedValue({ agent_enabled: true })
    askAgentMock.mockReset()
    listPlaybooksMock.mockReset().mockResolvedValue([])
    listAIConnectionsMock.mockReset().mockResolvedValue({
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
    listByokKeysMock.mockReset().mockResolvedValue({ enabled: true, providers: [], keys: [] })
  })

  it('explains when the deployment has no assistant', async () => {
    getConfigMock.mockResolvedValue({ agent_enabled: false })
    render(<AgentPage />)
    expect(await screen.findByText('The assistant is not enabled here.')).toBeInTheDocument()
    expect(screen.queryByLabelText('Your question')).toBeNull()
  })

  it('enables the assistant when a modern AI connection is configured', async () => {
    getConfigMock.mockResolvedValue({
      agent_enabled: false,
      byok_enabled: true,
      documents_enabled: true,
      extractions_enabled: true,
    })
    listAIConnectionsMock.mockResolvedValue({
      enabled: true,
      connections: [{ id: 'conn_aimlapi', provider_id: 'aimlapi' }],
      routing: {
        default_connection_id: 'conn_aimlapi',
        default_model: 'google/gemini-2.5-flash',
        task_routes: {},
        explicit_fallback_enabled: false,
        fallback_connection_ids: [],
      },
      usage: [],
    })
    render(<AgentPage />)
    expect(await screen.findByLabelText('Your question')).toBeInTheDocument()
    expect(listByokKeysMock).not.toHaveBeenCalled()
  })

  it('falls back to legacy BYOK keys for older AI setups', async () => {
    getConfigMock.mockResolvedValue({
      agent_enabled: false,
      byok_enabled: true,
      documents_enabled: true,
      extractions_enabled: true,
    })
    listByokKeysMock.mockResolvedValue({
      enabled: true,
      providers: [],
      keys: [{ provider: 'openai', label: 'OpenAI', key_hint: 'sk-...1234', model: 'gpt-4o-mini' }],
    })
    render(<AgentPage />)
    expect(await screen.findByLabelText('Your question')).toBeInTheDocument()
    expect(listAIConnectionsMock).toHaveBeenCalled()
  })

  it('answers with the passages the server collected', async () => {
    askAgentMock.mockResolvedValue({
      answer: 'Week 1 covers limits.',
      citations: [
        {
          document_id: 'doc-1',
          document_name: 'syllabus.pdf',
          extraction_version: 1,
          page: 2,
          ordinal: 2,
          heading: 'Week 1',
          sha256: 'a'.repeat(64),
        },
      ],
      truncated: false,
      tool_calls: 1,
    })
    render(<AgentPage />)
    fireEvent.change(await screen.findByLabelText('Your question'), {
      target: { value: 'Which week covers limits?' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))

    expect(await screen.findByText('Week 1 covers limits.')).toBeInTheDocument()
    expect(askAgentMock).toHaveBeenCalledWith('Which week covers limits?')
    expect(screen.getByText('syllabus.pdf')).toBeInTheDocument()
    expect(screen.getByText(/page 2 · Week 1 · text v1/)).toBeInTheDocument()
  })

  it('names a section when the file does not paginate', async () => {
    askAgentMock.mockResolvedValue({
      answer: 'Derivatives are in week 2.',
      citations: [
        {
          document_id: 'doc-2',
          document_name: 'notes.md',
          extraction_version: 2,
          page: 0,
          ordinal: 3,
          sha256: 'b'.repeat(64),
        },
      ],
      truncated: false,
      tool_calls: 1,
    })
    render(<AgentPage />)
    fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'Where are derivatives?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))

    expect(await screen.findByText(/section 3 · text v2/)).toBeInTheDocument()
  })

  it('reports a refusal without inventing an answer', async () => {
    askAgentMock.mockRejectedValue(new Error('integrations are paused'))
    render(<AgentPage />)
    fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'anything' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))

    await waitFor(() => expect(screen.getByText('integrations are paused')).toBeInTheDocument())
    expect(screen.queryByText('Answer')).toBeNull()
  })

  it('says so plainly when no passage was used', async () => {
    askAgentMock.mockResolvedValue({ answer: 'I could not find that in your documents.', citations: [], truncated: false, tool_calls: 0 })
    render(<AgentPage />)
    fireEvent.change(await screen.findByLabelText('Your question'), { target: { value: 'anything' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))

    expect(await screen.findByText('No passage was used for this answer.')).toBeInTheDocument()
  })

  it('sends a selected reference playbook with the question', async () => {
    listPlaybooksMock.mockResolvedValue([
      {
        id: 'pbk_1',
        slug: 'proof-guide',
        name: 'Proof Guide',
        checksum: 'checksum',
        created_at: '2026-12-31T00:00:00Z',
        updated_at: '2026-12-31T00:00:00Z',
      },
    ])
    askAgentMock.mockResolvedValue({
      answer: 'Use the triangle inequality.',
      citations: [],
      truncated: false,
      tool_calls: 0,
    })
    render(<AgentPage />)
    fireEvent.change(await screen.findByLabelText('Reference playbook'), { target: { value: 'pbk_1' } })
    fireEvent.change(screen.getByLabelText('Your question'), { target: { value: 'How do I prove this?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))

    expect(await screen.findByText('Use the triangle inequality.')).toBeInTheDocument()
    expect(askAgentMock).toHaveBeenCalledWith('How do I prove this?', 'pbk_1')
  })

  it('names the plan when the assistant is refused on a Free account', async () => {
    askAgentMock.mockRejectedValue(new Error('capability not available on this plan'))
    render(<AgentPage />)
    fireEvent.change(await screen.findByLabelText(/Your question/i), { target: { value: 'Which week covers limits?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(await screen.findByText(/The assistant needs Mathua Plus/)).toBeInTheDocument()
  })
})
