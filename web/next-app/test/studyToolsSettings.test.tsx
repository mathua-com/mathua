import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import StudyToolsSettings from '../components/settings/StudyToolsSettings'

const {
  commitNotionPages,
  commitObsidianVault,
  consolidateMemories,
  createExport,
  createMemory,
  createPage,
  deleteExport,
  deleteExternalNoteMapping,
  deletePage,
  deletePlaybook,
  downloadExport,
  forgetMemory,
  getMemory,
  getPage,
  getPlaybook,
  getRawPrivacyExport,
  importPlaybook,
  listCloudDriveAccounts,
  listExports,
  listExternalNoteMappings,
  listNotionAccounts,
  listNotionPages,
  listPages,
  listPlaybooks,
  listPublishCourses,
  previewNotionPages,
  previewObsidianVault,
  publishExternalNote,
  setMemoryEnabled,
  uploadExport,
} = vi.hoisted(() => ({
  commitNotionPages: vi.fn(),
  commitObsidianVault: vi.fn(),
  consolidateMemories: vi.fn(),
  createExport: vi.fn(),
  createMemory: vi.fn(),
  createPage: vi.fn(),
  deleteExport: vi.fn(),
  deleteExternalNoteMapping: vi.fn(),
  deletePage: vi.fn(),
  deletePlaybook: vi.fn(),
  downloadExport: vi.fn(),
  forgetMemory: vi.fn(),
  getMemory: vi.fn(),
  getPage: vi.fn(),
  getPlaybook: vi.fn(),
  getRawPrivacyExport: vi.fn(),
  importPlaybook: vi.fn(),
  listCloudDriveAccounts: vi.fn(),
  listExports: vi.fn(),
  listExternalNoteMappings: vi.fn(),
  listNotionAccounts: vi.fn(),
  listNotionPages: vi.fn(),
  listPages: vi.fn(),
  listPlaybooks: vi.fn(),
  listPublishCourses: vi.fn(),
  previewNotionPages: vi.fn(),
  previewObsidianVault: vi.fn(),
  publishExternalNote: vi.fn(),
  setMemoryEnabled: vi.fn(),
  uploadExport: vi.fn(),
}))

vi.mock('../lib/learnerFeatures', () => ({
  commitNotionPages,
  commitObsidianVault,
  consolidateMemories,
  createExport,
  createMemory,
  createPage,
  deleteExport,
  deleteExternalNoteMapping,
  deletePage,
  deletePlaybook,
  downloadExport,
  forgetMemory,
  getMemory,
  getPage,
  getPlaybook,
  getRawPrivacyExport,
  importPlaybook,
  listCloudDriveAccounts,
  listExports,
  listExternalNoteMappings,
  listNotionAccounts,
  listNotionPages,
  listPages,
  listPlaybooks,
  listPublishCourses,
  previewNotionPages,
  previewObsidianVault,
  publishExternalNote,
  setMemoryEnabled,
  uploadExport,
}))

const memoryNote = {
  id: 'mem_1',
  kind: 'preference',
  key: 'style',
  content: 'I prefer worked examples before formal proofs.',
  sensitivity: 'normal',
  source: 'learner',
  version: 1,
  forgotten: false,
  created_at: '2026-12-31T00:00:00Z',
  updated_at: '2026-12-31T00:00:00Z',
}

const playbookSummary = {
  id: 'pbk_1',
  slug: 'socratic-tutor',
  name: 'Socratic tutor',
  description: 'Ask guiding questions instead of giving the answer.',
  version: '1.0.0',
  checksum: 'abc',
  created_at: '2026-12-31T00:00:00Z',
  updated_at: '2026-12-31T00:00:00Z',
}

const pageSummary = {
  id: 'page_1',
  title: 'Unit circle explorer',
  description: 'Drag around the circle.',
  version: 1,
  sha256: 'def',
  created_at: '2026-12-31T00:00:00Z',
  updated_at: '2026-12-31T00:00:00Z',
}

const pageDetail = {
  ...pageSummary,
  html: '<!doctype html><html><body><p>Unit circle</p></body></html>',
}

function setupBaseMocks() {
  let enabled = false
  let memories: typeof memoryNote[] = []
  getMemory.mockImplementation(async () => ({
    enabled,
    memories: [...memories],
    egress_allowed: enabled,
  }))
  setMemoryEnabled.mockImplementation(async (next: boolean) => {
    enabled = next
    return { enabled, updated_at: '2026-12-31T00:00:00Z' }
  })
  createMemory.mockImplementation(async (input: { kind: string; key?: string; content: string; sensitivity?: string }) => {
    const note = { ...memoryNote, id: 'mem_2', kind: input.kind, key: input.key ?? '', content: input.content }
    memories = [note]
    return { memory: note, created: true }
  })
  forgetMemory.mockImplementation(async (id: string) => {
    memories = memories.filter((m) => m.id !== id)
  })
  consolidateMemories.mockResolvedValue({ forgotten_ids: [], memories: [] })
  listPlaybooks.mockResolvedValue([])
  listPages.mockResolvedValue([])
  listNotionAccounts.mockResolvedValue([])
  listExports.mockResolvedValue([])
  listCloudDriveAccounts.mockResolvedValue([])
  uploadExport.mockResolvedValue(undefined)
  listPublishCourses.mockResolvedValue([])
  listExternalNoteMappings.mockResolvedValue([])
  deleteExternalNoteMapping.mockResolvedValue(undefined)
  publishExternalNote.mockResolvedValue({
    mapping: {
      id: 'enm_base',
      provider: 'notion',
      destination_id: 'dest',
      resource_kind: 'study_report',
      resource_id: 'latest',
      status: 'pending',
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    },
    job_id: 'job_base',
  })
  getRawPrivacyExport.mockResolvedValue({ profile: { name: 'Ada' }, courses: [] })
  downloadExport.mockResolvedValue(new Blob(['report'], { type: 'application/json' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  setupBaseMocks()
})

describe('StudyToolsSettings', () => {
  it('enables memory, adds a note and forgets it', async () => {
    render(<StudyToolsSettings highlightedId="" />)
    await waitFor(() => expect(getMemory).toHaveBeenCalled())
    const toggle = screen.getByRole('switch', { name: 'Enable persistent AI memory' })
    expect(screen.getByText('Memory is off by default')).toBeInTheDocument()
    expect(screen.getByLabelText('Memory content')).toBeDisabled()

    fireEvent.click(toggle)
    await waitFor(() => expect(setMemoryEnabled).toHaveBeenCalledWith(true))
    expect(await screen.findByText('Memory is enabled')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Memory kind'), { target: { value: 'goal' } })
    fireEvent.change(screen.getByLabelText('Memory content'), {
      target: { value: 'Finish linear algebra review by Friday.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add memory' }))
    await waitFor(() =>
      expect(createMemory).toHaveBeenCalledWith({
        kind: 'goal',
        key: undefined,
        content: 'Finish linear algebra review by Friday.',
        sensitivity: 'normal',
      }),
    )
    expect(await screen.findByText('Finish linear algebra review by Friday.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Forget' }))
    await waitFor(() => expect(forgetMemory).toHaveBeenCalledWith('mem_2'))
    expect(await screen.findByText('No saved memory notes.')).toBeInTheDocument()
  })

  it('imports, opens and deletes a playbook', async () => {
    listPlaybooks.mockResolvedValueOnce([playbookSummary]).mockResolvedValue([playbookSummary])
    getPlaybook.mockResolvedValue({
      ...playbookSummary,
      instructions: 'Ask one guiding question at a time.',
      references: [{ path: 'references/questions.md', content: 'Examples' }],
      provenance: {},
    })
    importPlaybook.mockResolvedValue({
      playbook: {
        ...playbookSummary,
        instructions: 'Ask one guiding question at a time.',
        references: [],
        provenance: {},
      },
      created: true,
    })
    deletePlaybook.mockResolvedValue(undefined)

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByText('Socratic tutor')).toBeInTheDocument()

    const file = new File(['# Socratic tutor'], 'SKILL.md', { type: 'text/markdown' })
    fireEvent.change(screen.getByLabelText('Playbook file'), { target: { files: [file] } })
    fireEvent.click(screen.getByRole('button', { name: 'Import playbook' }))
    await waitFor(() => expect(importPlaybook).toHaveBeenCalled())
    expect(importPlaybook.mock.calls[0][0]).toBe(file)
    expect(importPlaybook.mock.calls[0][1]).toMatch(/^playbook-/)
    expect(await screen.findByText('Playbook imported.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(await screen.findByText('Ask one guiding question at a time.')).toBeInTheDocument()
    expect(screen.getByText('1 reference file(s) stored with this playbook.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(deletePlaybook).toHaveBeenCalledWith('pbk_1'))
  })

  it('creates an interactive page and renders it in an opaque script-only sandbox', async () => {
    listPages.mockResolvedValue([pageSummary])
    getPage.mockResolvedValue(pageDetail)
    createPage.mockResolvedValue({ page: pageDetail, created: true })

    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Page title'), { target: { value: 'Unit circle explorer' } })
    fireEvent.change(screen.getByLabelText('Page HTML'), {
      target: { value: '<!doctype html><html><body><p>Unit circle</p></body></html>' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Create page' }))
    await waitFor(() => expect(createPage).toHaveBeenCalled())
    expect(createPage.mock.calls[0][0]).toMatchObject({
      title: 'Unit circle explorer',
      html: '<!doctype html><html><body><p>Unit circle</p></body></html>',
    })
    expect(createPage.mock.calls[0][0].idempotency_key).toMatch(/^page-/)

    const frame = await screen.findByTitle('Interactive page preview: Unit circle explorer')
    expect(frame.tagName).toBe('IFRAME')
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts')
    expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
    expect(frame.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(frame.getAttribute('srcdoc')).toContain('Unit circle')
  })

  it('shows the Plus state for formatted exports and downloads the free privacy export', async () => {
    listExports.mockRejectedValue(new Error('capability not available on this plan'))

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByText(/part of Mathua Plus/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See Plus' })).toHaveAttribute('href', '/upgrade')

    fireEvent.click(screen.getByRole('button', { name: 'Download privacy export' }))
    await waitFor(() => expect(getRawPrivacyExport).toHaveBeenCalled())
    expect(await screen.findByText('Privacy export downloaded.')).toBeInTheDocument()
  })

  it('requests and downloads readable formatted exports', async () => {
    const ready = {
      id: 'exp_1',
      kind: 'transcript_csv',
      format: 'csv',
      status: 'ready',
      filename: 'mathua-transcript.csv',
      byte_size: 42,
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listExports.mockResolvedValue([ready])
    createExport.mockResolvedValue({ export: { ...ready, status: 'queued' }, created: true })

    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.click(screen.getByRole('button', { name: 'Request transcript CSV' }))
    await waitFor(() =>
      expect(createExport).toHaveBeenCalledWith('transcript_csv', 'csv', expect.stringMatching(/^export-/)),
    )

    fireEvent.click((await screen.findAllByRole('button', { name: 'Download' }))[0])
    await waitFor(() => expect(downloadExport).toHaveBeenCalledWith('exp_1'))
    expect(await screen.findByText('Export downloaded.')).toBeInTheDocument()
  })

  it('requests and labels an Obsidian vault ZIP export', async () => {
    const vault = {
      id: 'exp_2',
      kind: 'obsidian_vault',
      format: 'zip',
      status: 'ready',
      filename: 'mathua-obsidian-vault.zip',
      byte_size: 128,
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listExports.mockResolvedValue([vault])
    createExport.mockResolvedValue({ export: { ...vault, status: 'queued' }, created: true })

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByText(/Obsidian vault · ready/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Request Obsidian vault' }))
    await waitFor(() =>
      expect(createExport).toHaveBeenCalledWith('obsidian_vault', 'zip', expect.stringMatching(/^export-/)),
    )
  })

  it('requests and labels a Markdown vault ZIP export', async () => {
    const vault = {
      id: 'exp_md',
      kind: 'markdown_vault',
      format: 'zip',
      status: 'ready',
      filename: 'mathua-markdown-vault.zip',
      byte_size: 128,
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listExports.mockResolvedValue([vault])
    createExport.mockResolvedValue({ export: { ...vault, status: 'queued' }, created: true })

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByText(/Markdown vault · ready/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Request Markdown vault' }))
    await waitFor(() =>
      expect(createExport).toHaveBeenCalledWith('markdown_vault', 'zip', expect.stringMatching(/^export-/)),
    )
  })

  it('requests and labels a Logseq vault ZIP export', async () => {
    const vault = {
      id: 'exp_logseq',
      kind: 'logseq_vault',
      format: 'zip',
      status: 'ready',
      filename: 'mathua-logseq-vault.zip',
      byte_size: 128,
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listExports.mockResolvedValue([vault])
    createExport.mockResolvedValue({ export: { ...vault, status: 'queued' }, created: true })

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByText(/Logseq vault · ready/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Request Logseq vault' }))
    await waitFor(() =>
      expect(createExport).toHaveBeenCalledWith('logseq_vault', 'zip', expect.stringMatching(/^export-/)),
    )
  })

  it('uploads a ready export to a connected cloud drive account', async () => {
    const ready = {
      id: 'exp_drive',
      kind: 'study_report',
      format: 'json',
      status: 'ready',
      filename: 'mathua-study-report.json',
      byte_size: 42,
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    const uploaded = {
      ...ready,
      cloud_provider: 'google',
      cloud_account_id: 'drive-account',
      cloud_file_id: 'file_1',
      cloud_file_name: 'mathua-study-report.json',
      cloud_file_url: 'https://drive.example/file/1',
    }
    listCloudDriveAccounts.mockReset()
    listCloudDriveAccounts.mockResolvedValue([
      { id: 'drive-account', provider: 'google', label: 'Google Drive account count' },
    ])
    listExports.mockReset()
    listExports.mockResolvedValueOnce([ready]).mockResolvedValueOnce([uploaded])
    uploadExport.mockReset()
    uploadExport.mockResolvedValue(uploaded)

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByLabelText('Cloud destination')).toBeInTheDocument()
    expect(screen.getByRole('option', { name: 'Google Drive account count' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Upload to Google Drive' }))
    await waitFor(() =>
      expect(uploadExport).toHaveBeenCalledWith('exp_drive', {
        provider: 'google',
        account: 'drive-account',
      }),
    )
    expect(await screen.findByText(/Uploaded to Google Drive/)).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'Open cloud copy' })).toHaveAttribute(
      'href',
      'https://drive.example/file/1',
    )
  })

  it('requests and labels a static Anki TSV export', async () => {
    const anki = {
      id: 'exp_anki',
      kind: 'anki_tsv',
      format: 'tsv',
      status: 'ready',
      filename: 'mathua-anki.tsv',
      byte_size: 128,
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listExports.mockResolvedValue([anki])
    createExport.mockResolvedValue({ export: { ...anki, status: 'queued' }, created: true })

    render(<StudyToolsSettings highlightedId="" />)
    expect(await screen.findByText(/Anki TSV · ready/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Request Anki TSV' }))
    await waitFor(() =>
      expect(createExport).toHaveBeenCalledWith('anki_tsv', 'tsv', expect.stringMatching(/^export-/)),
    )
  })

  it('previews and imports an Obsidian vault into the document library', async () => {
    previewObsidianVault.mockReset()
    commitObsidianVault.mockReset()
    previewObsidianVault.mockResolvedValue({
      id: 'obs_prev_1',
      kind: 'obsidian_vault',
      scope: 'documents',
      status: 'ready',
      issues: [{ code: 'unsupported_file_skipped', message: 'Skipped 1 non-Markdown file.', blocking: false }],
      notes: [{ path: 'Notes/limits.md', sha256: 'a'.repeat(64), size: 12, change: 'revision' }],
      counts: { new: 0, unchanged: 0, revision: 1 },
    })
    commitObsidianVault.mockResolvedValue({
      receipt_id: 'rec_1',
      preview_id: 'obs_prev_1',
      idempotency_key: 'vault-commit-1',
      committed_at: '2026-12-31T00:00:00Z',
      documents: [
        { id: 'doc_2', path: 'Notes/limits.md', revision: 2, sha256: 'a'.repeat(64), change: 'revision' },
      ],
      counts: { new: 0, unchanged: 0, revision: 1 },
    })
    const vault = new File(['zip'], 'vault.zip', { type: 'application/zip' })
    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Obsidian vault ZIP'), { target: { files: [vault] } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview vault' }))
    await waitFor(() =>
      expect(previewObsidianVault).toHaveBeenCalledWith(vault, expect.stringMatching(/^vault-preview-/)),
    )
    expect(await screen.findByText(/1 changed and 0 unchanged notes/)).toBeInTheDocument()
    expect(screen.getByText(/Notes\/limits\.md/)).toBeInTheDocument()
    expect(screen.getByText(/Skipped 1 non-Markdown file/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Import notes' }))
    await waitFor(() =>
      expect(commitObsidianVault).toHaveBeenCalledWith('obs_prev_1', expect.stringMatching(/^vault-commit-/)),
    )
    expect(await screen.findByText(/Imported 1 note/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open your documents' })).toHaveAttribute('href', '/documents')
  })

  it('previews a plain Markdown vault with the markdown profile', async () => {
    previewObsidianVault.mockReset()
    previewObsidianVault.mockResolvedValue({
      id: 'md_prev_1',
      kind: 'obsidian_vault',
      scope: 'documents',
      status: 'ready',
      issues: [],
      notes: [{ path: 'notes/limits.md', sha256: 'c'.repeat(64), size: 10, change: 'new' }],
      counts: { new: 1, unchanged: 0, revision: 0 },
    })
    const vault = new File(['zip'], 'notes.zip', { type: 'application/zip' })
    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Vault type'), { target: { value: 'markdown' } })
    expect(screen.getByLabelText('Markdown folder ZIP')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Markdown folder ZIP'), { target: { files: [vault] } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview vault' }))
    await waitFor(() =>
      expect(previewObsidianVault).toHaveBeenCalledWith(vault, expect.stringMatching(/^vault-preview-/), 'markdown'),
    )
    expect(await screen.findByText(/1 new, 0 changed and 0 unchanged notes/)).toBeInTheDocument()
  })

  it('previews a Logseq graph with the logseq profile', async () => {
    previewObsidianVault.mockReset()
    previewObsidianVault.mockResolvedValue({
      id: 'logseq_prev_1',
      kind: 'obsidian_vault',
      scope: 'documents',
      status: 'ready',
      profile: 'logseq',
      issues: [{ code: 'logseq_config_ignored', message: 'Ignored 1 Logseq configuration entry.', blocking: false }],
      notes: [{ path: 'pages/limits.md', sha256: 'd'.repeat(64), size: 12, change: 'new' }],
      counts: { new: 1, unchanged: 0, revision: 0 },
    })
    const vault = new File(['zip'], 'graph.zip', { type: 'application/zip' })
    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Vault type'), { target: { value: 'logseq' } })
    expect(screen.getByLabelText('Logseq graph ZIP')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Logseq graph ZIP'), { target: { files: [vault] } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview vault' }))
    await waitFor(() =>
      expect(previewObsidianVault).toHaveBeenCalledWith(vault, expect.stringMatching(/^vault-preview-/), 'logseq'),
    )
    expect(await screen.findByText(/Ignored 1 Logseq configuration entry/)).toBeInTheDocument()
    expect(await screen.findByText(/1 new, 0 changed and 0 unchanged notes/)).toBeInTheDocument()
  })

  it('blocks a vault preview with a blocking issue', async () => {
    previewObsidianVault.mockReset()
    previewObsidianVault.mockResolvedValue({
      id: 'obs_prev_2',
      kind: 'obsidian_vault',
      scope: 'documents',
      status: 'invalid',
      issues: [{ code: 'executable_entry', message: 'The vault contains executable Markdown notes.', blocking: true }],
      notes: [],
    })
    const vault = new File(['zip'], 'vault.zip', { type: 'application/zip' })
    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Obsidian vault ZIP'), { target: { files: [vault] } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview vault' }))
    expect(await screen.findByText(/executable Markdown notes/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Import notes' })).not.toBeInTheDocument()
  })

  it('shows the Plus link when vault preview is unavailable', async () => {
    previewObsidianVault.mockReset()
    previewObsidianVault.mockRejectedValue(new Error('capability not available on this plan'))
    const vault = new File(['zip'], 'vault.zip', { type: 'application/zip' })
    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Obsidian vault ZIP'), { target: { files: [vault] } })
    fireEvent.click(screen.getByRole('button', { name: 'Preview vault' }))
    expect(await screen.findByText(/Vault import uses the document library/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See Plus' })).toHaveAttribute('href', '/upgrade')
  })

  it('searches, previews and imports Notion pages into the document library', async () => {
    listNotionPages.mockReset()
    previewNotionPages.mockReset()
    commitNotionPages.mockReset()
    listNotionPages.mockResolvedValue({
      pages: [{ id: 'notion-page-1', title: 'Limits' }],
      has_more: false,
    })
    previewNotionPages.mockResolvedValue({
      id: 'notion_prev_1',
      kind: 'notion_import',
      scope: 'documents',
      status: 'ready',
      issues: [],
      notes: [
        {
          page_id: 'notion-page-1',
          title: 'Limits',
          sha256: 'b'.repeat(64),
          size: 10,
          change: 'new',
        },
      ],
      counts: { new: 1, unchanged: 0, revision: 0 },
    })
    commitNotionPages.mockResolvedValue({
      receipt_id: 'rec_n1',
      preview_id: 'notion_prev_1',
      idempotency_key: 'notion-commit-1',
      committed_at: '2026-12-31T00:00:00Z',
      documents: [
        {
          id: 'doc_n1',
          page_id: 'notion-page-1',
          title: 'Limits',
          revision: 1,
          sha256: 'b'.repeat(64),
          change: 'new',
        },
      ],
      counts: { new: 1, unchanged: 0, revision: 0 },
    })

    render(<StudyToolsSettings highlightedId="" />)
    fireEvent.change(screen.getByLabelText('Notion page search'), { target: { value: 'limits' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search Notion pages' }))
    await waitFor(() => expect(listNotionPages).toHaveBeenCalledWith({ q: 'limits' }))

    fireEvent.click(await screen.findByRole('checkbox', { name: 'Limits' }))
    expect(await screen.findByText(/1 page selected/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Preview Notion pages' }))
    await waitFor(() =>
      expect(previewNotionPages).toHaveBeenCalledWith(
        ['notion-page-1'],
        expect.stringMatching(/^notion-preview-/),
      ),
    )
    expect(await screen.findByText(/1 new, 0 changed and 0 unchanged pages/)).toBeInTheDocument()
    expect(screen.getAllByText((_, element) => element?.textContent === 'new · Limits')[0]).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Import Notion pages' }))
    await waitFor(() =>
      expect(commitNotionPages).toHaveBeenCalledWith(
        'notion_prev_1',
        expect.stringMatching(/^notion-commit-/),
      ),
    )
    expect(await screen.findByText(/Imported 1 Notion page/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open your documents' })).toHaveAttribute('href', '/documents')
  })

  it('publishes the study report to a Notion destination and unlinks the mapping', async () => {
    const destinationID = '44444444-4444-4444-4444-444444444444'
    const pending = {
      id: 'enm_1',
      provider: 'notion',
      destination_id: destinationID,
      resource_kind: 'study_report',
      resource_id: 'latest',
      status: 'pending',
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listNotionPages.mockReset()
    listNotionPages.mockResolvedValue({
      pages: [{ id: destinationID, title: 'Mathua reports' }],
      has_more: false,
    })
    listPublishCourses.mockReset()
    listPublishCourses.mockResolvedValue([{ id: 'calc1', name: 'Calculus I' }])
    listExternalNoteMappings.mockReset()
    listExternalNoteMappings
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([pending])
      .mockResolvedValueOnce([])
    publishExternalNote.mockReset()
    publishExternalNote.mockResolvedValue({ mapping: pending, job_id: 'job_1' })
    deleteExternalNoteMapping.mockReset()
    deleteExternalNoteMapping.mockResolvedValue(undefined)

    render(<StudyToolsSettings highlightedId="" />)
    await waitFor(() => expect(listExternalNoteMappings).toHaveBeenCalledTimes(1))

    fireEvent.change(screen.getByLabelText('Notion destination search'), { target: { value: 'reports' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find destination pages' }))
    await waitFor(() => expect(listNotionPages).toHaveBeenCalledWith({ q: 'reports' }))
    fireEvent.change(screen.getByLabelText('Destination page'), { target: { value: destinationID } })
    fireEvent.click(screen.getByRole('button', { name: 'Publish to Notion' }))
    await waitFor(() =>
      expect(publishExternalNote).toHaveBeenCalledWith({
        resource_kind: 'study_report',
        resource_id: 'latest',
        destination_id: destinationID,
      }),
    )
    expect(await screen.findByText(/Publication queued/)).toBeInTheDocument()
    expect(await screen.findByText(/Study report · pending/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Unlink' }))
    await waitFor(() => expect(deleteExternalNoteMapping).toHaveBeenCalledWith('enm_1'))
    expect(await screen.findByText(/Mapping removed/)).toBeInTheDocument()
  })

  it('uses the selected Notion account for search, preview and publication', async () => {
    const pageID = '55555555-5555-5555-5555-555555555555'
    const accountA = { id: 'notion-a', label: 'Notion account 11111111' }
    const accountB = { id: 'notion-b', label: 'Notion account 22222222' }
    const mapping = {
      id: 'enm_account',
      provider: 'notion',
      external_account_id: 'notion-b',
      destination_id: 'dest-1',
      resource_kind: 'study_report',
      resource_id: 'latest',
      status: 'pending',
      created_at: '2026-12-31T00:00:00Z',
      updated_at: '2026-12-31T00:00:00Z',
    }
    listNotionAccounts.mockReset()
    listNotionAccounts.mockResolvedValue([accountA, accountB])
    listNotionPages.mockReset()
    listNotionPages.mockResolvedValue({
      pages: [{ id: pageID, title: 'Limits' }],
      has_more: false,
    })
    previewNotionPages.mockReset()
    previewNotionPages.mockResolvedValue({
      id: 'notion_prev_acct',
      kind: 'notion_import',
      scope: 'documents',
      status: 'ready',
      issues: [],
      notes: [],
      counts: { new: 0, unchanged: 0, revision: 0 },
    })
    listPublishCourses.mockReset()
    listPublishCourses.mockResolvedValue([])
    listExternalNoteMappings.mockReset()
    listExternalNoteMappings.mockResolvedValue([mapping])
    publishExternalNote.mockReset()
    publishExternalNote.mockResolvedValue({ mapping, job_id: 'job_account' })

    render(<StudyToolsSettings highlightedId="" />)
    const accountSelect = await screen.findByLabelText('Notion account')
    expect(screen.getByRole('option', { name: accountA.label })).toBeInTheDocument()
    expect(screen.getByRole('option', { name: accountB.label })).toBeInTheDocument()
    fireEvent.change(accountSelect, { target: { value: 'notion-b' } })
    expect(await screen.findByText('Study report · Notion account 22222222 · pending')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Notion page search'), { target: { value: 'limits' } })
    fireEvent.click(screen.getByRole('button', { name: 'Search Notion pages' }))
    await waitFor(() => expect(listNotionPages).toHaveBeenCalledWith({ q: 'limits', account: 'notion-b' }))
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Limits' }))
    fireEvent.click(screen.getByRole('button', { name: 'Preview Notion pages' }))
    await waitFor(() =>
      expect(previewNotionPages).toHaveBeenCalledWith(
        [pageID],
        expect.stringMatching(/^notion-preview-/),
        'notion-b',
      ),
    )

    fireEvent.change(screen.getByLabelText('Notion destination search'), { target: { value: 'reports' } })
    fireEvent.click(screen.getByRole('button', { name: 'Find destination pages' }))
    await waitFor(() => expect(listNotionPages).toHaveBeenLastCalledWith({ q: 'reports', account: 'notion-b' }))
    fireEvent.change(screen.getByLabelText('Destination page'), { target: { value: pageID } })
    fireEvent.click(screen.getByRole('button', { name: 'Publish to Notion' }))
    await waitFor(() =>
      expect(publishExternalNote).toHaveBeenCalledWith({
        resource_kind: 'study_report',
        resource_id: 'latest',
        destination_id: pageID,
        account: 'notion-b',
      }),
    )
  })
})
