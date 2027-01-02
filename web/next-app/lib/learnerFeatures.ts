import { API_BASE } from './apiBase'
import { authedFetch } from './auth'

export interface PlaybookSummary {
  id: string
  slug: string
  name: string
  description?: string
  version?: string
  license?: string
  category?: string
  workspace_id?: string
  checksum: string
  created_at: string
  updated_at: string
}

export interface Playbook extends PlaybookSummary {
  instructions: string
  references: { path: string; content: string }[]
  provenance: Record<string, unknown>
}

export interface MemoryPreference {
  enabled: boolean
  updated_at?: string
}

export interface LearnerMemory {
  id: string
  kind: string
  key: string
  content: string
  sensitivity: string
  source: string
  version: number
  forgotten: boolean
  created_at: string
  updated_at: string
}

export interface MemoryOverview {
  enabled: boolean
  memories: LearnerMemory[]
  updated_at?: string
  egress_allowed?: boolean
}

export interface MemoryConsolidation {
  forgotten_ids: string[]
  memories: LearnerMemory[]
}

export interface MemoryContext {
  active: boolean
  memories: LearnerMemory[]
}

export interface LearningPageSummary {
  id: string
  workspace_id?: string
  title: string
  description?: string
  version: number
  sha256: string
  created_at: string
  updated_at: string
}

export interface LearningPage extends LearningPageSummary {
  html: string
}

export interface DataExport {
  id: string
  kind: string
  format: string
  status: string
  job_id?: string
  filename?: string
  content_type?: string
  byte_size: number
  sha256?: string
  last_error?: string
  expires_at?: string
  created_at: string
  updated_at: string
  completed_at?: string
  cloud_provider?: string
  cloud_account_id?: string
  cloud_file_id?: string
  cloud_file_name?: string
  cloud_file_url?: string
  cloud_uploaded_at?: string
}

export interface DataExportUploadInput {
  provider: string
  account?: string
  folder_id?: string
}

export interface ObsidianImportIssue {
  row?: number
  page?: number
  field?: string
  code: string
  message: string
  blocking?: boolean
}

export interface ObsidianImportNote {
  path: string
  sha256: string
  size: number
  change: string
  existing_document_id?: string
}

export interface ObsidianImportCounts {
  new: number
  unchanged: number
  revision: number
}

export interface ObsidianImportPreview {
  id: string
  kind: string
  scope: string
  status: string
  checksum?: string
  idempotency_key?: string
  expires_at?: string
  created_at?: string
  issues: ObsidianImportIssue[]
  archive_sha256?: string
  profile?: 'obsidian' | 'markdown' | 'logseq'
  notes?: ObsidianImportNote[]
  counts?: ObsidianImportCounts
}

export interface ObsidianImportResultDocument {
  id: string
  path: string
  revision: number
  sha256: string
  change: string
}

export interface ObsidianImportCommitResult {
  receipt_id: string
  preview_id: string
  idempotency_key: string
  committed_at: string
  archive_sha256?: string
  documents: ObsidianImportResultDocument[]
  counts?: ObsidianImportCounts
}

export interface NotionPage {
  id: string
  title: string
  url?: string
  last_edited_time?: string
}

export interface NotionPageList {
  pages: NotionPage[]
  next_cursor?: string
  has_more: boolean
}

export interface NotionAccount {
  id: string
  label: string
}

export interface NotionImportNote {
  page_id: string
  title: string
  url?: string
  sha256: string
  size: number
  change: string
  existing_document_id?: string
}

export interface NotionImportPreview {
  id: string
  kind: string
  scope: string
  status: string
  checksum?: string
  idempotency_key?: string
  expires_at?: string
  created_at?: string
  issues: ObsidianImportIssue[]
  bundle_sha256?: string
  notes?: NotionImportNote[]
  counts?: ObsidianImportCounts
}

export interface NotionImportResultDocument {
  id: string
  page_id: string
  title: string
  revision: number
  sha256: string
  change: string
}

export interface NotionImportCommitResult {
  receipt_id: string
  preview_id: string
  idempotency_key: string
  committed_at: string
  bundle_sha256?: string
  documents: NotionImportResultDocument[]
  counts?: ObsidianImportCounts
}

async function readFeatureJSON<T>(res: Response, fallback: string): Promise<T> {
  if (!res.ok) {
    let message = fallback
    try {
      const body = (await res.json()) as { error?: string }
      if (body.error) message = body.error
    } catch {
      // Keep the fallback when the error body is not JSON.
    }
    throw new Error(message)
  }
  return (await res.json()) as T
}

export async function listPlaybooks(workspaceId?: string): Promise<PlaybookSummary[]> {
  const query = workspaceId ? `?workspace_id=${encodeURIComponent(workspaceId)}` : ''
  const res = await authedFetch(`${API_BASE}/api/playbooks${query}`)
  const data = await readFeatureJSON<{ playbooks?: PlaybookSummary[] }>(res, `Playbook list failed: ${res.status}`)
  return data.playbooks ?? []
}

export async function importPlaybook(
  file: File,
  idempotencyKey: string,
  workspaceId?: string,
): Promise<{ playbook: Playbook; created: boolean }> {
  const form = new FormData()
  form.set('file', file)
  if (workspaceId) form.set('workspace_id', workspaceId)
  const res = await authedFetch(`${API_BASE}/api/playbooks`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: form,
  })
  return readFeatureJSON(res, `Playbook import failed: ${res.status}`)
}

export async function getPlaybook(id: string): Promise<Playbook> {
  const res = await authedFetch(`${API_BASE}/api/playbooks/${encodeURIComponent(id)}`)
  const data = await readFeatureJSON<{ playbook: Playbook }>(res, `Playbook fetch failed: ${res.status}`)
  return data.playbook
}

export async function deletePlaybook(id: string): Promise<void> {
  const res = await authedFetch(`${API_BASE}/api/playbooks/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!res.ok) await readFeatureJSON(res, `Playbook delete failed: ${res.status}`)
}

export async function getMemory(): Promise<MemoryOverview> {
  const res = await authedFetch(`${API_BASE}/api/memory`)
  return readFeatureJSON(res, `Memory fetch failed: ${res.status}`)
}

export async function setMemoryEnabled(enabled: boolean): Promise<MemoryPreference> {
  const res = await authedFetch(`${API_BASE}/api/memory/preferences`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ enabled }),
  })
  return readFeatureJSON<MemoryPreference>(res, `Memory preference update failed: ${res.status}`)
}

export async function createMemory(
  input: { kind: string; key?: string; content: string; sensitivity?: string },
): Promise<{ memory: LearnerMemory; created: boolean }> {
  const res = await authedFetch(`${API_BASE}/api/memory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readFeatureJSON(res, `Memory save failed: ${res.status}`)
}

export async function updateMemory(
  id: string,
  input: { content?: string; sensitivity?: string },
): Promise<LearnerMemory> {
  const res = await authedFetch(`${API_BASE}/api/memory/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = await readFeatureJSON<{ memory: LearnerMemory }>(res, `Memory update failed: ${res.status}`)
  return data.memory
}

export async function forgetMemory(id: string, purge = false): Promise<void> {
  const query = purge ? '?purge=1' : ''
  const res = await authedFetch(`${API_BASE}/api/memory/${encodeURIComponent(id)}${query}`, { method: 'DELETE' })
  if (!res.ok) await readFeatureJSON(res, `Memory forget failed: ${res.status}`)
}

export async function consolidateMemories(): Promise<MemoryConsolidation> {
  const res = await authedFetch(`${API_BASE}/api/memory/consolidate`, { method: 'POST' })
  return readFeatureJSON(res, `Memory consolidation failed: ${res.status}`)
}

export async function getMemoryContext(): Promise<MemoryContext> {
  const res = await authedFetch(`${API_BASE}/api/memory/context`)
  return readFeatureJSON(res, `Memory context failed: ${res.status}`)
}

export async function listPages(workspaceId?: string): Promise<LearningPageSummary[]> {
  const query = workspaceId ? `?workspace_id=${encodeURIComponent(workspaceId)}` : ''
  const res = await authedFetch(`${API_BASE}/api/pages${query}`)
  const data = await readFeatureJSON<{ pages?: LearningPageSummary[] }>(res, `Page list failed: ${res.status}`)
  return data.pages ?? []
}

export async function createPage(input: {
  title: string
  description?: string
  html: string
  workspace_id?: string
  idempotency_key?: string
}): Promise<{ page: LearningPage; created: boolean }> {
  const res = await authedFetch(`${API_BASE}/api/pages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readFeatureJSON(res, `Page create failed: ${res.status}`)
}

export async function getPage(id: string): Promise<LearningPage> {
  const res = await authedFetch(`${API_BASE}/api/pages/${encodeURIComponent(id)}`)
  const data = await readFeatureJSON<{ page: LearningPage }>(res, `Page fetch failed: ${res.status}`)
  return data.page
}

export async function updatePage(
  id: string,
  input: { title?: string; description?: string; html?: string },
): Promise<LearningPage> {
  const res = await authedFetch(`${API_BASE}/api/pages/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = await readFeatureJSON<{ page: LearningPage }>(res, `Page update failed: ${res.status}`)
  return data.page
}

export async function deletePage(id: string): Promise<void> {
  const res = await authedFetch(`${API_BASE}/api/pages/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!res.ok) await readFeatureJSON(res, `Page delete failed: ${res.status}`)
}

export async function fetchPageView(id: string): Promise<string> {
  const res = await authedFetch(`${API_BASE}/api/pages/${encodeURIComponent(id)}/view`)
  if (!res.ok) await readFeatureJSON(res, `Page view failed: ${res.status}`)
  return res.text()
}

export async function getRawPrivacyExport(): Promise<Record<string, unknown>> {
  const res = await authedFetch(`${API_BASE}/api/me/export`)
  return readFeatureJSON(res, `Privacy export failed: ${res.status}`)
}

export async function listExports(): Promise<DataExport[]> {
  const res = await authedFetch(`${API_BASE}/api/exports`)
  const data = await readFeatureJSON<{ exports?: DataExport[] }>(res, `Export list failed: ${res.status}`)
  return data.exports ?? []
}

export async function createExport(
  kind: string,
  format: string,
  idempotencyKey: string,
): Promise<{ export: DataExport; created: boolean }> {
  const res = await authedFetch(`${API_BASE}/api/exports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ kind, format, idempotency_key: idempotencyKey }),
  })
  return readFeatureJSON(res, `Export request failed: ${res.status}`)
}

export async function getExport(id: string): Promise<DataExport> {
  const res = await authedFetch(`${API_BASE}/api/exports/${encodeURIComponent(id)}`)
  const data = await readFeatureJSON<{ export: DataExport }>(res, `Export fetch failed: ${res.status}`)
  return data.export
}

export async function deleteExport(id: string): Promise<void> {
  const res = await authedFetch(`${API_BASE}/api/exports/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!res.ok) await readFeatureJSON(res, `Export delete failed: ${res.status}`)
}

export async function downloadExport(id: string): Promise<Blob> {
  const res = await authedFetch(`${API_BASE}/api/exports/${encodeURIComponent(id)}/download`)
  if (!res.ok) await readFeatureJSON(res, `Export download failed: ${res.status}`)
  return res.blob()
}

export async function uploadExport(id: string, input: DataExportUploadInput): Promise<DataExport> {
  const res = await authedFetch(`${API_BASE}/api/exports/${encodeURIComponent(id)}/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const data = await readFeatureJSON<{ export?: DataExport }>(res, `Export upload failed: ${res.status}`)
  if (!data.export) throw new Error('Export upload did not return an export.')
  return data.export
}

export async function previewObsidianVault(
  file: File,
  idempotencyKey: string,
  profile?: 'obsidian' | 'markdown' | 'logseq',
): Promise<ObsidianImportPreview> {
  const form = new FormData()
  form.set('vault', file)
  if (profile) form.set('profile', profile)
  const res = await authedFetch(`${API_BASE}/api/documents/import/preview`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: form,
  })
  const data = await readFeatureJSON<{ preview?: ObsidianImportPreview }>(
    res,
    `Vault preview failed: ${res.status}`,
  )
  if (!data.preview) throw new Error('Vault preview did not return a preview.')
  return data.preview
}

export async function commitObsidianVault(
  previewId: string,
  idempotencyKey: string,
): Promise<ObsidianImportCommitResult> {
  const res = await authedFetch(`${API_BASE}/api/documents/import/commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ preview_id: previewId, idempotency_key: idempotencyKey }),
  })
  return readFeatureJSON(res, `Vault import failed: ${res.status}`)
}

export async function listNotionPages(
  input: { q?: string; cursor?: string; account?: string } = {},
): Promise<NotionPageList> {
  const params = new URLSearchParams()
  if (input.q) params.set('q', input.q)
  if (input.cursor) params.set('cursor', input.cursor)
  if (input.account) params.set('account', input.account)
  const query = params.toString()
  const res = await authedFetch(
    `${API_BASE}/api/integrations/notion/notes${query ? `?${query}` : ''}`,
    { cache: 'no-store' },
  )
  const data = await readFeatureJSON<Partial<NotionPageList>>(
    res,
    `Notion page search failed: ${res.status}`,
  )
  return {
    pages: Array.isArray(data.pages) ? data.pages : [],
    next_cursor: data.next_cursor,
    has_more: data.has_more === true,
  }
}

export async function previewNotionPages(
  pageIds: string[],
  idempotencyKey: string,
  account?: string,
): Promise<NotionImportPreview> {
  const res = await authedFetch(`${API_BASE}/api/documents/import/preview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ provider: 'notion', page_ids: pageIds, account: account || undefined }),
  })
  const data = await readFeatureJSON<{ preview?: NotionImportPreview }>(
    res,
    `Notion preview failed: ${res.status}`,
  )
  if (!data.preview) throw new Error('Notion preview did not return a preview.')
  return data.preview
}

export async function commitNotionPages(
  previewId: string,
  idempotencyKey: string,
): Promise<NotionImportCommitResult> {
  const res = await authedFetch(`${API_BASE}/api/documents/import/commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ preview_id: previewId, idempotency_key: idempotencyKey }),
  })
  return readFeatureJSON(res, `Notion import failed: ${res.status}`)
}

export interface PublishCourse {
  id: string
  name: string
}

export interface ExternalNoteMapping {
  id: string
  provider: string
  external_account_id?: string
  destination_id: string
  resource_kind: string
  resource_id: string
  remote_page_id?: string
  remote_url?: string
  checksum?: string
  status: string
  last_error?: string
  created_at: string
  updated_at: string
}

export interface ExternalNotePublishResult {
  mapping: ExternalNoteMapping
  job_id: string
}

export async function listPublishCourses(): Promise<PublishCourse[]> {
  const res = await authedFetch(`${API_BASE}/api/transcript`, { cache: 'no-store' })
  if (!res.ok) return []
  const data = (await res.json().catch(() => null)) as { courses?: { id?: string; name?: string }[] } | null
  if (!data || !Array.isArray(data.courses)) return []
  return data.courses
    .filter((course) => typeof course.id === 'string' && course.id.trim() !== '')
    .map((course) => ({ id: String(course.id), name: String(course.name || course.id) }))
}

export async function listExternalNoteMappings(): Promise<ExternalNoteMapping[]> {
  const res = await authedFetch(`${API_BASE}/api/external-notes/mappings`, { cache: 'no-store' })
  const data = await readFeatureJSON<{ mappings?: ExternalNoteMapping[] }>(
    res,
    `Could not load publication mappings: ${res.status}`,
  )
  return Array.isArray(data.mappings) ? data.mappings : []
}

export async function publishExternalNote(input: {
  resource_kind: 'study_report' | 'course'
  resource_id: string
  destination_id: string
  account?: string
}): Promise<ExternalNotePublishResult> {
  const res = await authedFetch(`${API_BASE}/api/external-notes/publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  return readFeatureJSON(res, `Could not publish to Notion: ${res.status}`)
}

export async function deleteExternalNoteMapping(id: string): Promise<void> {
  const res = await authedFetch(`${API_BASE}/api/external-notes/mappings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
  if (!res.ok) await readFeatureJSON(res, `Could not unlink publication mapping: ${res.status}`)
}


export async function listNotionAccounts(): Promise<NotionAccount[]> {
  const res = await authedFetch(`${API_BASE}/api/integrations`, { cache: 'no-store' })
  if (!res.ok) return []
  const data = (await res.json().catch(() => null)) as {
    connections?: { provider?: string; external_account_id?: string }[]
  } | null
  const seen = new Set<string>()
  const accounts: NotionAccount[] = []
  for (const connection of data?.connections ?? []) {
    if (connection.provider !== 'notion') continue
    const id = typeof connection.external_account_id === 'string' ? connection.external_account_id.trim() : ''
    if (!id || seen.has(id)) continue
    seen.add(id)
    const suffix = id.length > 8 ? id.slice(-8) : id
    accounts.push({ id, label: `Notion account ${suffix}` })
  }
  accounts.sort((a, b) => a.id.localeCompare(b.id))
  return accounts
}

export interface CloudDriveAccount {
  id: string
  provider: string
  label: string
}

export async function listCloudDriveAccounts(): Promise<CloudDriveAccount[]> {
  const res = await authedFetch(`${API_BASE}/api/integrations`, { cache: 'no-store' })
  if (!res.ok) return []
  const data = (await res.json().catch(() => null)) as {
    connections?: { provider?: string; external_account_id?: string }[]
  } | null
  const seen = new Set<string>()
  const accounts: CloudDriveAccount[] = []
  for (const connection of data?.connections ?? []) {
    const provider = typeof connection.provider === 'string' ? connection.provider : ''
    if (provider !== 'google' && provider !== 'onedrive') continue
    const id = typeof connection.external_account_id === 'string' ? connection.external_account_id.trim() : ''
    if (!id || seen.has(`${provider}:${id}`)) continue
    seen.add(`${provider}:${id}`)
    const suffix = id.length > 8 ? id.slice(-8) : id
    const label = provider === 'google' ? `Google Drive account ${suffix}` : `OneDrive account ${suffix}`
    accounts.push({ id, provider, label })
  }
  accounts.sort((a, b) => `${a.provider}:${a.id}`.localeCompare(`${b.provider}:${b.id}`))
  return accounts
}
