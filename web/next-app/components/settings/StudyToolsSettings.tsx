'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import SettingsCard from './SettingsCard'
import { Switch } from '../ui/switch'
import {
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
  type CloudDriveAccount,
  type DataExport,
  type ExternalNoteMapping,
  type LearnerMemory,
  type LearningPage,
  type LearningPageSummary,
  type MemoryOverview,
  type NotionAccount,
  type NotionImportCommitResult,
  type NotionImportPreview,
  type NotionPage,
  type ObsidianImportCommitResult,
  type ObsidianImportPreview,
  type Playbook,
  type PlaybookSummary,
  type PublishCourse,
} from '../../lib/learnerFeatures'

interface StudyToolsSettingsProps {
  highlightedId: string
}

const MEMORY_KINDS = ['preference', 'goal', 'background', 'note'] as const
const MEMORY_SENSITIVITIES = ['normal', 'sensitive'] as const

const DEFAULT_PAGE_HTML = `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; padding: 1rem">
    <h2>Interactive concept</h2>
    <p>Edit this HTML in the page form, then save and open the preview.</p>
  </body>
</html>`

function errorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message.trim()) return err.message
  return fallback
}

function newIdempotencyKey(prefix: string): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return `${prefix}-${cryptoObj.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function downloadBlob(blob: Blob, filename: string) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function errorLabel(error: string, fallback: string): string {
  return error || fallback
}

function publishResourceLabel(mapping: ExternalNoteMapping, courses: PublishCourse[]): string {
  if (mapping.resource_kind === 'study_report') return 'Study report'
  const course = courses.find((item) => item.id === mapping.resource_id)
  return course ? course.name : mapping.resource_id
}

function notionAccountLabel(id: string, accounts: NotionAccount[]): string {
  const account = accounts.find((item) => item.id === id)
  return account ? account.label : 'Notion account'
}

function cloudProviderLabel(provider: string): string {
  if (provider === 'google') return 'Google Drive'
  if (provider === 'onedrive') return 'OneDrive'
  return provider || 'cloud storage'
}

function cloudAccountKey(account: CloudDriveAccount): string {
  return `${account.provider}:${account.id}`
}

export default function StudyToolsSettings({ highlightedId }: StudyToolsSettingsProps) {
  const [memory, setMemory] = useState<MemoryOverview>({ enabled: false, memories: [] })
  const [memoryBusy, setMemoryBusy] = useState(false)
  const [memoryMessage, setMemoryMessage] = useState('')
  const [memoryKind, setMemoryKind] = useState<string>('preference')
  const [memoryKey, setMemoryKey] = useState('')
  const [memoryContent, setMemoryContent] = useState('')
  const [memorySensitivity, setMemorySensitivity] = useState<string>('normal')

  const [playbooks, setPlaybooks] = useState<PlaybookSummary[]>([])
  const [playbookBusy, setPlaybookBusy] = useState(false)
  const [playbookMessage, setPlaybookMessage] = useState('')
  const [playbookDetail, setPlaybookDetail] = useState<Playbook | null>(null)
  const [playbookFile, setPlaybookFile] = useState<File | null>(null)

  const [pages, setPages] = useState<LearningPageSummary[]>([])
  const [pageBusy, setPageBusy] = useState(false)
  const [pageMessage, setPageMessage] = useState('')
  const [pageDetail, setPageDetail] = useState<LearningPage | null>(null)
  const [pageTitle, setPageTitle] = useState('')
  const [pageDescription, setPageDescription] = useState('')
  const [pageHTML, setPageHTML] = useState(DEFAULT_PAGE_HTML)

  const [exports, setExports] = useState<DataExport[]>([])
  const [exportBusy, setExportBusy] = useState(false)
  const [exportMessage, setExportMessage] = useState('')
  const [exportsLocked, setExportsLocked] = useState(false)
  const [cloudAccounts, setCloudAccounts] = useState<CloudDriveAccount[]>([])
  const [cloudAccountKeyValue, setCloudAccountKeyValue] = useState('')
  const [vaultFile, setVaultFile] = useState<File | null>(null)
  const [vaultBusy, setVaultBusy] = useState(false)
  const [vaultMessage, setVaultMessage] = useState('')
  const [vaultPreview, setVaultPreview] = useState<ObsidianImportPreview | null>(null)
  const [vaultCommit, setVaultCommit] = useState<ObsidianImportCommitResult | null>(null)
  const [vaultLocked, setVaultLocked] = useState(false)
  const [vaultProfile, setVaultProfile] = useState<'obsidian' | 'markdown' | 'logseq'>('obsidian')
  const [notionQuery, setNotionQuery] = useState('')
  const [notionPages, setNotionPages] = useState<NotionPage[]>([])
  const [notionSelected, setNotionSelected] = useState<string[]>([])
  const [notionBusy, setNotionBusy] = useState(false)
  const [notionMessage, setNotionMessage] = useState('')
  const [notionPreview, setNotionPreview] = useState<NotionImportPreview | null>(null)
  const [notionCommit, setNotionCommit] = useState<NotionImportCommitResult | null>(null)
  const [notionLocked, setNotionLocked] = useState(false)
  const [notionAccounts, setNotionAccounts] = useState<NotionAccount[]>([])
  const [notionAccount, setNotionAccount] = useState('')
  const [publishCourses, setPublishCourses] = useState<PublishCourse[]>([])
  const [publishMappings, setPublishMappings] = useState<ExternalNoteMapping[]>([])
  const [publishKind, setPublishKind] = useState<'study_report' | 'course'>('study_report')
  const [publishCourseId, setPublishCourseId] = useState('')
  const [publishQuery, setPublishQuery] = useState('')
  const [publishPages, setPublishPages] = useState<NotionPage[]>([])
  const [publishDestination, setPublishDestination] = useState('')
  const [publishBusy, setPublishBusy] = useState(false)
  const [publishMessage, setPublishMessage] = useState('')
  const [publishLocked, setPublishLocked] = useState(false)

  const loadMemory = useCallback(async () => {
    try {
      setMemory(await getMemory())
    } catch (err) {
      setMemoryMessage(errorMessage(err, 'Could not load memory settings.'))
    }
  }, [])

  const loadPlaybooks = useCallback(async () => {
    try {
      setPlaybooks(await listPlaybooks())
    } catch (err) {
      setPlaybookMessage(errorMessage(err, 'Could not load playbooks.'))
    }
  }, [])

  const loadPages = useCallback(async () => {
    try {
      setPages(await listPages())
    } catch (err) {
      setPageMessage(errorMessage(err, 'Could not load interactive pages.'))
    }
  }, [])

  const loadExports = useCallback(async () => {
    try {
      setExports(await listExports())
      setExportsLocked(false)
    } catch (err) {
      const message = errorMessage(err, 'Could not load exports.')
      setExportMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) {
        setExportsLocked(true)
      }
    }
  }, [])

  const loadNotionAccounts = useCallback(async () => {
    try {
      const listed = await listNotionAccounts()
      const accounts = Array.isArray(listed) ? listed : []
      setNotionAccounts(accounts)
      setNotionAccount((current) => {
        if (current && accounts.some((account) => account.id === current)) return current
        return accounts[0]?.id ?? ''
      })
    } catch {
      setNotionAccounts([])
    }
  }, [])

  const loadCloudAccounts = useCallback(async () => {
    try {
      const listed = await listCloudDriveAccounts()
      const accounts = Array.isArray(listed) ? listed : []
      setCloudAccounts(accounts)
      setCloudAccountKeyValue((current) => {
        if (current && accounts.some((account) => cloudAccountKey(account) === current)) return current
        return accounts[0] ? cloudAccountKey(accounts[0]) : ''
      })
    } catch {
      setCloudAccounts([])
    }
  }, [])

  const loadPublishCourses = useCallback(async () => {
    try {
      setPublishCourses(await listPublishCourses())
    } catch {
      setPublishCourses([])
    }
  }, [])

  const loadPublishMappings = useCallback(async () => {
    try {
      setPublishMappings(await listExternalNoteMappings())
    } catch (err) {
      setPublishMessage(errorMessage(err, 'Could not load publication mappings.'))
    }
  }, [])

  useEffect(() => {
    void loadMemory()
    void loadPlaybooks()
    void loadPages()
    void loadExports()
    void loadNotionAccounts()
    void loadCloudAccounts()
    void loadPublishCourses()
    void loadPublishMappings()
  }, [loadMemory, loadPlaybooks, loadPages, loadExports, loadNotionAccounts, loadCloudAccounts, loadPublishCourses, loadPublishMappings])

  const handleMemoryToggle = async (enabled: boolean) => {
    setMemoryBusy(true)
    setMemoryMessage('')
    try {
      await setMemoryEnabled(enabled)
      await loadMemory()
      setMemoryMessage(enabled ? 'Persistent AI memory is enabled.' : 'Persistent AI memory is disabled.')
    } catch (err) {
      setMemoryMessage(errorMessage(err, 'Could not update memory settings.'))
    } finally {
      setMemoryBusy(false)
    }
  }

  const handleAddMemory = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!memoryContent.trim()) {
      setMemoryMessage('Enter memory content before adding a note.')
      return
    }
    setMemoryBusy(true)
    setMemoryMessage('')
    try {
      await createMemory({
        kind: memoryKind,
        key: memoryKey.trim() || undefined,
        content: memoryContent.trim(),
        sensitivity: memorySensitivity,
      })
      setMemoryKey('')
      setMemoryContent('')
      await loadMemory()
      setMemoryMessage('Memory note saved.')
    } catch (err) {
      setMemoryMessage(errorMessage(err, 'Could not save memory note.'))
    } finally {
      setMemoryBusy(false)
    }
  }

  const handleForgetMemory = async (memory: LearnerMemory) => {
    setMemoryBusy(true)
    setMemoryMessage('')
    try {
      await forgetMemory(memory.id)
      await loadMemory()
      setMemoryMessage('Memory note forgotten.')
    } catch (err) {
      setMemoryMessage(errorMessage(err, 'Could not forget memory note.'))
    } finally {
      setMemoryBusy(false)
    }
  }

  const handleConsolidate = async () => {
    setMemoryBusy(true)
    setMemoryMessage('')
    try {
      const result = await consolidateMemories()
      await loadMemory()
      setMemoryMessage(
        result.forgotten_ids.length
          ? `Consolidated ${result.forgotten_ids.length} duplicate memory note(s).`
          : 'No duplicate memory notes found.',
      )
    } catch (err) {
      setMemoryMessage(errorMessage(err, 'Could not consolidate memory notes.'))
    } finally {
      setMemoryBusy(false)
    }
  }

  const handleImportPlaybook = async () => {
    if (!playbookFile) {
      setPlaybookMessage('Choose a SKILL.md, Markdown file or zip archive to import.')
      return
    }
    setPlaybookBusy(true)
    setPlaybookMessage('')
    try {
      const result = await importPlaybook(playbookFile, newIdempotencyKey('playbook'))
      setPlaybookFile(null)
      await loadPlaybooks()
      setPlaybookDetail(result.playbook)
      setPlaybookMessage(result.created ? 'Playbook imported.' : 'Playbook was already imported.')
    } catch (err) {
      setPlaybookMessage(errorMessage(err, 'Could not import playbook.'))
    } finally {
      setPlaybookBusy(false)
    }
  }

  const handleOpenPlaybook = async (id: string) => {
    setPlaybookBusy(true)
    setPlaybookMessage('')
    try {
      setPlaybookDetail(await getPlaybook(id))
    } catch (err) {
      setPlaybookMessage(errorMessage(err, 'Could not open playbook.'))
    } finally {
      setPlaybookBusy(false)
    }
  }

  const handleDeletePlaybook = async (id: string) => {
    setPlaybookBusy(true)
    setPlaybookMessage('')
    try {
      await deletePlaybook(id)
      if (playbookDetail?.id === id) setPlaybookDetail(null)
      await loadPlaybooks()
      setPlaybookMessage('Playbook deleted.')
    } catch (err) {
      setPlaybookMessage(errorMessage(err, 'Could not delete playbook.'))
    } finally {
      setPlaybookBusy(false)
    }
  }

  const handleCreatePage = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!pageTitle.trim()) {
      setPageMessage('Enter a page title before creating a page.')
      return
    }
    setPageBusy(true)
    setPageMessage('')
    try {
      const result = await createPage({
        title: pageTitle.trim(),
        description: pageDescription.trim() || undefined,
        html: pageHTML,
        idempotency_key: newIdempotencyKey('page'),
      })
      setPageTitle('')
      setPageDescription('')
      setPageDetail(result.page)
      await loadPages()
      setPageMessage(result.created ? 'Interactive page created.' : 'Interactive page already exists.')
    } catch (err) {
      setPageMessage(errorMessage(err, 'Could not create interactive page.'))
    } finally {
      setPageBusy(false)
    }
  }

  const handleOpenPage = async (id: string) => {
    setPageBusy(true)
    setPageMessage('')
    try {
      setPageDetail(await getPage(id))
    } catch (err) {
      setPageMessage(errorMessage(err, 'Could not open interactive page.'))
    } finally {
      setPageBusy(false)
    }
  }

  const handleDeletePage = async (id: string) => {
    setPageBusy(true)
    setPageMessage('')
    try {
      await deletePage(id)
      if (pageDetail?.id === id) setPageDetail(null)
      await loadPages()
      setPageMessage('Interactive page deleted.')
    } catch (err) {
      setPageMessage(errorMessage(err, 'Could not delete interactive page.'))
    } finally {
      setPageBusy(false)
    }
  }

  const handleRawExport = async () => {
    setExportBusy(true)
    setExportMessage('')
    try {
      const data = await getRawPrivacyExport()
      const stamp = new Date().toISOString().slice(0, 10)
      downloadBlob(
        new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
        `mathua-privacy-export-${stamp}.json`,
      )
      setExportMessage('Privacy export downloaded.')
    } catch (err) {
      setExportMessage(errorMessage(err, 'Could not download privacy export.'))
    } finally {
      setExportBusy(false)
    }
  }

  const handleCreateExport = async (
    kind: 'study_report' | 'transcript_csv' | 'obsidian_vault' | 'markdown_vault' | 'logseq_vault' | 'anki_tsv',
  ) => {
    setExportBusy(true)
    setExportMessage('')
    try {
      const format =
        kind === 'study_report'
          ? 'json'
          : kind === 'transcript_csv'
            ? 'csv'
            : kind === 'anki_tsv'
              ? 'tsv'
              : 'zip'
      const result = await createExport(kind, format, newIdempotencyKey('export'))
      await loadExports()
      setExportMessage(
        result.export.status === 'ready' ? 'Export is ready.' : 'Export requested. Refresh status or download when ready.',
      )
    } catch (err) {
      const message = errorMessage(err, 'Could not request export.')
      setExportMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) {
        setExportsLocked(true)
      }
    } finally {
      setExportBusy(false)
    }
  }

  const selectedCloudAccount = cloudAccounts.find((account) => cloudAccountKey(account) === cloudAccountKeyValue) ?? null

  const handleUploadExport = async (item: DataExport) => {
    if (!selectedCloudAccount) {
      setExportMessage('Connect Google Drive or OneDrive in Connected apps first.')
      return
    }
    setExportBusy(true)
    setExportMessage('')
    try {
      await uploadExport(item.id, { provider: selectedCloudAccount.provider, account: selectedCloudAccount.id })
      await loadExports()
      setExportMessage(`Uploaded to ${cloudProviderLabel(selectedCloudAccount.provider)}.`)
    } catch (err) {
      const message = errorMessage(err, 'Could not upload export.')
      setExportMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) {
        setExportsLocked(true)
      }
    } finally {
      setExportBusy(false)
    }
  }

  const handleDownloadExport = async (item: DataExport) => {
    setExportBusy(true)
    setExportMessage('')
    try {
      const blob = await downloadExport(item.id)
      const fallback =
        item.kind === 'transcript_csv'
          ? 'mathua-transcript.csv'
          : item.kind === 'obsidian_vault'
            ? 'mathua-obsidian-vault.zip'
            : item.kind === 'markdown_vault'
              ? 'mathua-markdown-vault.zip'
              : item.kind === 'logseq_vault'
                ? 'mathua-logseq-vault.zip'
                : item.kind === 'anki_tsv'
                  ? 'mathua-anki.tsv'
                  : 'mathua-study-report.json'
      downloadBlob(blob, item.filename || fallback)
      setExportMessage('Export downloaded.')
    } catch (err) {
      setExportMessage(errorMessage(err, 'Could not download export.'))
    } finally {
      setExportBusy(false)
    }
  }

  const handlePreviewVault = async () => {
    if (!vaultFile) {
      setVaultMessage('Choose a vault ZIP before previewing.')
      return
    }
    setVaultBusy(true)
    setVaultMessage('')
    setVaultCommit(null)
    try {
      const key = newIdempotencyKey('vault-preview')
      const preview =
        vaultProfile === 'obsidian'
          ? await previewObsidianVault(vaultFile, key)
          : await previewObsidianVault(vaultFile, key, vaultProfile)
      setVaultPreview(preview)
      setVaultLocked(false)
      const counts = preview.counts
      if (preview.status === 'ready' && counts) {
        setVaultMessage(
          `Ready to review ${counts.new} new, ${counts.revision} changed and ${counts.unchanged} unchanged notes.`,
        )
      } else {
        const blocking = preview.issues.filter((issue) => issue.blocking).length
        setVaultMessage(
          blocking
            ? `This vault has ${blocking} blocking issue${blocking === 1 ? '' : 's'}. Fix them and upload it again.`
            : 'This vault could not be previewed.',
        )
      }
    } catch (err) {
      const message = errorMessage(err, 'Could not preview the vault.')
      setVaultPreview(null)
      setVaultMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) setVaultLocked(true)
    } finally {
      setVaultBusy(false)
    }
  }

  const handleCommitVault = async () => {
    if (!vaultPreview || vaultPreview.status !== 'ready') return
    setVaultBusy(true)
    setVaultMessage('')
    try {
      const result = await commitObsidianVault(vaultPreview.id, newIdempotencyKey('vault-commit'))
      setVaultCommit(result)
      setVaultPreview(null)
      setVaultFile(null)
      setVaultMessage(
        result.documents.length
          ? `Imported ${result.documents.length} note${result.documents.length === 1 ? '' : 's'} into your document library.`
          : 'No new notes were imported.',
      )
    } catch (err) {
      setVaultMessage(errorMessage(err, 'Could not import the vault.'))
    } finally {
      setVaultBusy(false)
    }
  }

  const handleNotionAccountChange = (next: string) => {
    setNotionAccount(next)
    setNotionPages([])
    setNotionSelected([])
    setNotionPreview(null)
    setNotionCommit(null)
    setNotionMessage('')
    setPublishPages([])
    setPublishDestination('')
    setPublishMessage('')
  }

  const handleNotionSearch = async () => {
    setNotionBusy(true)
    setNotionMessage('')
    setNotionCommit(null)
    try {
      const input: { q: string; account?: string } = { q: notionQuery.trim() }
      if (notionAccount) input.account = notionAccount
      const result = await listNotionPages(input)
      setNotionPages(result.pages)
      setNotionSelected([])
      setNotionPreview(null)
      setNotionLocked(false)
      setNotionMessage(
        result.pages.length
          ? `Found ${result.pages.length} shared page${result.pages.length === 1 ? '' : 's'}.`
          : 'No Notion pages matched that search.',
      )
    } catch (err) {
      const message = errorMessage(err, 'Could not search Notion pages.')
      setNotionPages([])
      setNotionPreview(null)
      setNotionMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) setNotionLocked(true)
    } finally {
      setNotionBusy(false)
    }
  }

  const toggleNotionPage = (id: string) => {
    setNotionPreview(null)
    setNotionCommit(null)
    if (notionSelected.includes(id)) {
      setNotionSelected(notionSelected.filter((value) => value !== id))
      setNotionMessage('')
      return
    }
    if (notionSelected.length >= 25) {
      setNotionMessage('Choose at most 25 Notion pages at a time.')
      return
    }
    setNotionSelected([...notionSelected, id])
    setNotionMessage('')
  }

  const handleNotionPreview = async () => {
    if (!notionSelected.length) {
      setNotionMessage('Choose at least one Notion page before previewing.')
      return
    }
    setNotionBusy(true)
    setNotionMessage('')
    setNotionCommit(null)
    try {
      const key = newIdempotencyKey('notion-preview')
      const preview = notionAccount
        ? await previewNotionPages(notionSelected, key, notionAccount)
        : await previewNotionPages(notionSelected, key)
      setNotionPreview(preview)
      setNotionLocked(false)
      const counts = preview.counts
      if (preview.status === 'ready' && counts) {
        setNotionMessage(
          `Ready to review ${counts.new} new, ${counts.revision} changed and ${counts.unchanged} unchanged pages.`,
        )
      } else {
        const blocking = preview.issues.filter((issue) => issue.blocking).length
        setNotionMessage(
          blocking
            ? `This import has ${blocking} blocking issue${blocking === 1 ? '' : 's'}.`
            : 'These Notion pages could not be previewed.',
        )
      }
    } catch (err) {
      const message = errorMessage(err, 'Could not preview Notion pages.')
      setNotionPreview(null)
      setNotionMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) setNotionLocked(true)
    } finally {
      setNotionBusy(false)
    }
  }

  const handleNotionCommit = async () => {
    if (!notionPreview || notionPreview.status !== 'ready') return
    setNotionBusy(true)
    setNotionMessage('')
    try {
      const result = await commitNotionPages(notionPreview.id, newIdempotencyKey('notion-commit'))
      setNotionCommit(result)
      setNotionPreview(null)
      setNotionSelected([])
      setNotionMessage(
        result.documents.length
          ? `Imported ${result.documents.length} Notion page${result.documents.length === 1 ? '' : 's'} into your document library.`
          : 'No Notion pages were imported.',
      )
    } catch (err) {
      const message = errorMessage(err, 'Could not import Notion pages.')
      setNotionMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) setNotionLocked(true)
    } finally {
      setNotionBusy(false)
    }
  }

  const handlePublishSearch = async () => {
    setPublishBusy(true)
    setPublishMessage('')
    try {
      const input: { q: string; account?: string } = { q: publishQuery.trim() }
      if (notionAccount) input.account = notionAccount
      const result = await listNotionPages(input)
      setPublishPages(result.pages)
      setPublishMessage(
        result.pages.length
          ? `Found ${result.pages.length} destination page${result.pages.length === 1 ? '' : 's'}.`
          : 'No Notion pages matched that search.',
      )
    } catch (err) {
      const message = errorMessage(err, 'Could not search Notion destinations.')
      setPublishPages([])
      setPublishMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) setPublishLocked(true)
    } finally {
      setPublishBusy(false)
    }
  }

  const handlePublish = async () => {
    if (!publishDestination) {
      setPublishMessage('Choose a Notion destination page first.')
      return
    }
    if (publishKind === 'course' && !publishCourseId) {
      setPublishMessage('Choose a course to publish.')
      return
    }
    setPublishBusy(true)
    setPublishMessage('')
    try {
      const input: {
        resource_kind: 'study_report' | 'course'
        resource_id: string
        destination_id: string
        account?: string
      } = {
        resource_kind: publishKind,
        resource_id: publishKind === 'study_report' ? 'latest' : publishCourseId,
        destination_id: publishDestination,
      }
      if (notionAccount) input.account = notionAccount
      await publishExternalNote(input)
      setPublishMessage('Publication queued. Refresh mappings when the job finishes.')
      await loadPublishMappings()
    } catch (err) {
      const message = errorMessage(err, 'Could not publish to Notion.')
      setPublishMessage(message)
      if (/plan|capability|upgrade|plus/i.test(message)) setPublishLocked(true)
    } finally {
      setPublishBusy(false)
    }
  }

  const handleUnlinkMapping = async (id: string) => {
    setPublishBusy(true)
    setPublishMessage('')
    try {
      await deleteExternalNoteMapping(id)
      await loadPublishMappings()
      setPublishMessage('Mapping removed. The Notion page was not deleted.')
    } catch (err) {
      setPublishMessage(errorMessage(err, 'Could not unlink the publication mapping.'))
    } finally {
      setPublishBusy(false)
    }
  }

  const handleDeleteExport = async (id: string) => {
    setExportBusy(true)
    setExportMessage('')
    try {
      await deleteExport(id)
      await loadExports()
      setExportMessage('Export deleted.')
    } catch (err) {
      setExportMessage(errorMessage(err, 'Could not delete export.'))
    } finally {
      setExportBusy(false)
    }
  }

  const inputClass =
    'w-full min-h-[42px] rounded-none border border-mathua-border bg-mathua-bg px-3 font-mono text-xs text-mathua-primary focus:border-mathua-blue focus:outline-none'
  const buttonClass =
    'min-h-[38px] rounded-none border border-mathua-blue px-3 font-mono text-xs text-mathua-blue hover:bg-mathua-blue-faint disabled:opacity-50'
  const secondaryButtonClass =
    'min-h-[34px] rounded-none border border-mathua-border px-3 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50'
  const cardSpan = highlightedId ? 'lg:col-span-2' : ''

  return (
    <div className="grid gap-5 lg:grid-cols-2 items-start">
      <div className={cardSpan}>
        <SettingsCard
          id="setting-persistent-memory"
          title="Persistent AI memory"
          description="Optional learner notes that cited AI answers may reference when your provider policy allows identified study data. Memory never changes mastery or grading."
          highlighted={highlightedId === 'setting-persistent-memory'}
        >
          <p className="mb-3 font-mono text-xs text-mathua-secondary">
            Memory is used when you ask the assistant about your documents.{' '}
            <Link href="/agent" className="text-mathua-blue hover:text-mathua-blue-hover">
              Open the assistant
            </Link>
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-xs text-mathua-primary">
                {memory.enabled ? 'Memory is enabled' : 'Memory is off by default'}
              </p>
              <p className="mt-1 text-xs text-mathua-muted">
                {memory.enabled
                  ? memory.egress_allowed
                    ? 'An eligible AI provider can use these notes in cited answers. Notes are passed as untrusted reference text.'
                    : 'No current AI provider permits identified data, so these notes stay out of AI prompts.'
                  : 'Turn memory on to store preferences, goals or background notes for your own AI answers.'}
              </p>
            </div>
            <Switch
              checked={memory.enabled}
              disabled={memoryBusy}
              onCheckedChange={(checked) => void handleMemoryToggle(checked)}
              aria-label="Enable persistent AI memory"
            />
          </div>

          {memoryMessage ? (
            <p role="status" className="mt-3 text-xs text-mathua-muted">
              {memoryMessage}
            </p>
          ) : null}

          <form onSubmit={(event) => void handleAddMemory(event)} className="mt-4 grid gap-2">
            <div className="grid gap-2 sm:grid-cols-[140px_1fr_130px]">
              <label className="min-w-0">
                <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">Kind</span>
                <select
                  aria-label="Memory kind"
                  value={memoryKind}
                  onChange={(event) => setMemoryKind(event.target.value)}
                  disabled={!memory.enabled || memoryBusy}
                  className={inputClass}
                >
                  {MEMORY_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {kind}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">
                  Key (optional)
                </span>
                <input
                  aria-label="Memory key"
                  value={memoryKey}
                  onChange={(event) => setMemoryKey(event.target.value)}
                  disabled={!memory.enabled || memoryBusy}
                  maxLength={128}
                  placeholder="exam-date"
                  className={inputClass}
                />
              </label>
              <label className="min-w-0">
                <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">
                  Sensitivity
                </span>
                <select
                  aria-label="Memory sensitivity"
                  value={memorySensitivity}
                  onChange={(event) => setMemorySensitivity(event.target.value)}
                  disabled={!memory.enabled || memoryBusy}
                  className={inputClass}
                >
                  {MEMORY_SENSITIVITIES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="min-w-0">
              <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">Content</span>
              <textarea
                aria-label="Memory content"
                value={memoryContent}
                onChange={(event) => setMemoryContent(event.target.value)}
                disabled={!memory.enabled || memoryBusy}
                maxLength={2000}
                rows={2}
                placeholder="I prefer worked examples before formal proofs."
                className={`${inputClass} py-2`}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={!memory.enabled || memoryBusy} className={buttonClass}>
                Add memory
              </button>
              <button
                type="button"
                disabled={!memory.enabled || memoryBusy}
                onClick={() => void handleConsolidate()}
                className={secondaryButtonClass}
              >
                Consolidate memories
              </button>
            </div>
          </form>

          <div className="mt-4 space-y-2">
            {memory.memories.length === 0 ? (
              <p className="text-xs text-mathua-muted">No saved memory notes.</p>
            ) : (
              memory.memories.map((note) => (
                <div key={note.id} className="flex items-start justify-between gap-3 border border-mathua-border px-3 py-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-mathua-blue">
                      {note.kind}
                      {note.key ? ` / ${note.key}` : ''}
                      {note.sensitivity === 'sensitive' ? ' / sensitive' : ''}
                    </p>
                    <p className="mt-1 break-words text-xs text-mathua-primary">{note.content}</p>
                  </div>
                  <button
                    type="button"
                    disabled={memoryBusy}
                    onClick={() => void handleForgetMemory(note)}
                    className={secondaryButtonClass}
                  >
                    Forget
                  </button>
                </div>
              ))
            )}
          </div>
        </SettingsCard>
      </div>

      <SettingsCard
        id="setting-playbooks"
        title="Playbooks"
        description="Import Agent-Skills playbooks as read-only reference text. Mathua never executes playbook code and strips self-activating flags on import."
        highlighted={highlightedId === 'setting-playbooks'}
      >
        <p className="mb-3 font-mono text-xs text-mathua-secondary">
          Choose a playbook as reference text when you ask the assistant about your documents.{' '}
          <Link href="/agent" className="text-mathua-blue hover:text-mathua-blue-hover">
            Open the assistant
          </Link>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Playbook file</span>
            <input
              aria-label="Playbook file"
              type="file"
              accept=".md,.markdown,.txt,.zip,text/markdown,text/plain,application/zip"
              onChange={(event) => setPlaybookFile(event.target.files?.[0] ?? null)}
              className="block w-full text-xs text-mathua-secondary"
            />
          </label>
          <button type="button" disabled={playbookBusy} onClick={() => void handleImportPlaybook()} className={buttonClass}>
            Import playbook
          </button>
        </div>
        {playbookMessage ? (
          <p role="status" className="mt-3 text-xs text-mathua-muted">
            {errorLabel(playbookMessage, '')}
          </p>
        ) : null}
        <div className="mt-4 space-y-2">
          {playbooks.length === 0 ? (
            <p className="text-xs text-mathua-muted">No playbooks imported yet.</p>
          ) : (
            playbooks.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 border border-mathua-border px-3 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-mathua-primary">{item.name}</p>
                  {item.description ? <p className="mt-1 text-xs text-mathua-muted">{item.description}</p> : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={playbookBusy}
                    onClick={() => void handleOpenPlaybook(item.id)}
                    className={secondaryButtonClass}
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    disabled={playbookBusy}
                    onClick={() => void handleDeletePlaybook(item.id)}
                    className={secondaryButtonClass}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {playbookDetail ? (
          <div className="mt-4 border border-mathua-border p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-xs text-mathua-primary">{playbookDetail.name}</p>
              <button type="button" onClick={() => setPlaybookDetail(null)} className={secondaryButtonClass}>
                Close
              </button>
            </div>
            <pre className="mt-3 max-h-64 overflow-auto whitespace-pre-wrap break-words bg-mathua-code p-3 font-mono text-[11px] text-mathua-primary">
              {playbookDetail.instructions}
            </pre>
            {playbookDetail.references?.length ? (
              <p className="mt-2 text-xs text-mathua-muted">
                {playbookDetail.references.length} reference file(s) stored with this playbook.
              </p>
            ) : null}
          </div>
        ) : null}
      </SettingsCard>

      <SettingsCard
        id="setting-interactive-pages"
        title="Interactive HTML pages"
        description="Create offline HTML learning pages validated for network, parent-access and storage restrictions. Previews render in an opaque sandbox without same-origin access."
        highlighted={highlightedId === 'setting-interactive-pages'}
      >
        <form onSubmit={(event) => void handleCreatePage(event)} className="grid gap-2">
          <label className="min-w-0">
            <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">Title</span>
            <input
              aria-label="Page title"
              value={pageTitle}
              onChange={(event) => setPageTitle(event.target.value)}
              maxLength={200}
              className={inputClass}
            />
          </label>
          <label className="min-w-0">
            <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">
              Description (optional)
            </span>
            <input
              aria-label="Page description"
              value={pageDescription}
              onChange={(event) => setPageDescription(event.target.value)}
              maxLength={1000}
              className={inputClass}
            />
          </label>
          <label className="min-w-0">
            <span className="mb-1 block font-mono text-[11px] uppercase tracking-wider text-mathua-muted">HTML</span>
            <textarea
              aria-label="Page HTML"
              value={pageHTML}
              onChange={(event) => setPageHTML(event.target.value)}
              rows={5}
              className={`${inputClass} py-2 font-mono`}
            />
          </label>
          <p className="text-[11px] text-mathua-muted">
            Up to 512 KiB. External links, forms, fetch, storage, cookies and parent-frame access are rejected.
          </p>
          <div>
            <button type="submit" disabled={pageBusy} className={buttonClass}>
              Create page
            </button>
          </div>
        </form>
        {pageMessage ? (
          <p role="status" className="mt-3 text-xs text-mathua-muted">
            {pageMessage}
          </p>
        ) : null}
        <div className="mt-4 space-y-2">
          {pages.length === 0 ? (
            <p className="text-xs text-mathua-muted">No interactive pages yet.</p>
          ) : (
            pages.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 border border-mathua-border px-3 py-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-mathua-primary">{item.title}</p>
                  {item.description ? <p className="mt-1 text-xs text-mathua-muted">{item.description}</p> : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    disabled={pageBusy}
                    onClick={() => void handleOpenPage(item.id)}
                    className={secondaryButtonClass}
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    disabled={pageBusy}
                    onClick={() => void handleDeletePage(item.id)}
                    className={secondaryButtonClass}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
        {pageDetail ? (
          <div className="mt-4 border border-mathua-border p-3">
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-xs text-mathua-primary">{pageDetail.title}</p>
              <button type="button" onClick={() => setPageDetail(null)} className={secondaryButtonClass}>
                Close
              </button>
            </div>
            <iframe
              title={`Interactive page preview: ${pageDetail.title}`}
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              srcDoc={pageDetail.html}
              className="mt-3 h-64 w-full border border-mathua-border bg-white"
            />
          </div>
        ) : null}
      </SettingsCard>

      <SettingsCard
        id="setting-external-notes"
        title="External notes"
        description="Preview an Obsidian vault ZIP, a plain Markdown folder ZIP, a Logseq graph ZIP or Notion pages and import their notes into your document library. Vault configuration, vault metadata and non-Markdown files are skipped. Imported notes stay reference text and never change mastery, reviews or plans."
        highlighted={highlightedId === 'setting-external-notes'}
      >
        {vaultLocked ? (
          <p className="font-mono text-xs text-mathua-secondary">
            Vault import uses the document library, which is part of Mathua Plus.{' '}
            <Link href="/upgrade" className="text-mathua-blue hover:text-mathua-blue-hover">See Plus</Link>
          </p>
        ) : (
          <div className="space-y-3">
            <div className="min-w-[220px]">
              <label htmlFor="vault-profile" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                Vault type
              </label>
              <select
                id="vault-profile"
                value={vaultProfile}
                onChange={(event) => {
                  setVaultProfile(event.target.value as 'obsidian' | 'markdown' | 'logseq')
                  setVaultFile(null)
                  setVaultPreview(null)
                  setVaultCommit(null)
                  setVaultMessage('')
                }}
                className={inputClass}
              >
                <option value="obsidian">Obsidian vault</option>
                <option value="markdown">Plain Markdown folder</option>
                <option value="logseq">Logseq graph</option>
              </select>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <label htmlFor="obsidian-vault-file" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                  {vaultProfile === 'markdown'
                    ? 'Markdown folder ZIP'
                    : vaultProfile === 'logseq'
                      ? 'Logseq graph ZIP'
                      : 'Obsidian vault ZIP'}
                </label>
                <input
                  id="obsidian-vault-file"
                  key={vaultProfile}
                  type="file"
                  accept=".zip,application/zip"
                  onChange={(event) => {
                    setVaultFile(event.target.files?.[0] ?? null)
                    setVaultPreview(null)
                    setVaultCommit(null)
                    setVaultMessage('')
                  }}
                  className="block w-full font-mono text-xs text-mathua-secondary file:mr-3 file:border file:border-mathua-border file:bg-mathua-bg file:px-3 file:py-2 file:font-mono file:text-xs file:text-mathua-primary"
                />
              </div>
              <button
                type="button"
                onClick={() => void handlePreviewVault()}
                disabled={vaultBusy || !vaultFile}
                className={buttonClass}
              >
                {vaultBusy && !vaultPreview ? 'Previewing…' : 'Preview vault'}
              </button>
            </div>
            <div role="status" aria-live="polite" className="min-h-[20px]">
              {vaultMessage ? (
                <p className="font-mono text-[11px] text-mathua-secondary break-words">{vaultMessage}</p>
              ) : null}
            </div>
            {vaultPreview ? (
              <div className="space-y-2 border-t border-mathua-border pt-3">
                {vaultPreview.issues.length > 0 ? (
                  <ul className="space-y-1">
                    {vaultPreview.issues.map((issue, index) => (
                      <li key={`${issue.code}:${index}`} className={`font-mono text-[11px] break-words ${issue.blocking ? 'text-mathua-red' : 'text-mathua-secondary'}`}>
                        {issue.blocking ? 'Blocking: ' : 'Warning: '}{issue.message}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {vaultPreview.notes && vaultPreview.notes.length > 0 ? (
                  <div>
                    <p className="font-mono text-[11px] text-mathua-secondary mb-1">
                      {vaultPreview.status === 'ready' ? 'Notes in this vault' : 'Notes inspected'}
                    </p>
                    <ul className="space-y-1 max-h-48 overflow-y-auto">
                      {vaultPreview.notes.slice(0, 50).map((note) => (
                        <li key={note.path} className="font-mono text-[11px] text-mathua-secondary break-words">
                          <span className="text-mathua-primary">{note.change === 'revision' ? 'changed' : note.change}</span> · {note.path}
                        </li>
                      ))}
                    </ul>
                    {vaultPreview.notes.length > 50 ? (
                      <p className="font-mono text-[11px] text-mathua-muted mt-1">Showing the first 50 of {vaultPreview.notes.length} notes.</p>
                    ) : null}
                  </div>
                ) : null}
                {vaultPreview.status === 'ready' ? (
                  <button type="button" onClick={() => void handleCommitVault()} disabled={vaultBusy} className={buttonClass}>
                    {vaultBusy ? 'Importing…' : 'Import notes'}
                  </button>
                ) : null}
              </div>
            ) : null}
            {vaultCommit ? (
              <p className="font-mono text-[11px] text-mathua-secondary">
                <Link href="/documents" className="text-mathua-blue hover:text-mathua-blue-hover">Open your documents</Link>
              </p>
            ) : null}
            <div className="space-y-3 border-t border-mathua-border pt-4">
              <p className="font-mono text-xs text-mathua-primary">Notion pages</p>
              <p className="font-mono text-[11px] text-mathua-secondary">
                <Link href="/settings/integrations" className="text-mathua-blue hover:text-mathua-blue-hover">Connect Notion in Connected apps</Link>{' '}
                then choose pages to preview and import.
              </p>
              {notionAccounts.length > 0 ? (
                <div className="min-w-[200px] max-w-xs">
                  <label htmlFor="notion-account" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                    Notion account
                  </label>
                  <select
                    id="notion-account"
                    value={notionAccount}
                    onChange={(event) => handleNotionAccountChange(event.target.value)}
                    className={inputClass}
                  >
                    {notionAccounts.map((account) => (
                      <option key={account.id} value={account.id}>{account.label}</option>
                    ))}
                  </select>
                </div>
              ) : null}
              {notionLocked ? (
                <p className="font-mono text-[11px] text-mathua-secondary">
                  Notion import uses the document library, which is part of Mathua Plus.{' '}
                  <Link href="/upgrade" className="text-mathua-blue hover:text-mathua-blue-hover">See Plus</Link>
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[220px] flex-1">
                      <label htmlFor="notion-page-search" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                        Notion page search
                      </label>
                      <input
                        id="notion-page-search"
                        type="search"
                        value={notionQuery}
                        onChange={(event) => setNotionQuery(event.target.value)}
                        placeholder="Search shared pages"
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleNotionSearch()}
                      disabled={notionBusy}
                      className={secondaryButtonClass}
                    >
                      Search Notion pages
                    </button>
                  </div>
                  <div role="status" aria-live="polite" className="min-h-[20px]">
                    {notionMessage ? (
                      <p className="font-mono text-[11px] text-mathua-secondary break-words">{notionMessage}</p>
                    ) : null}
                  </div>
                  {notionPages.length > 0 ? (
                    <fieldset className="space-y-1 border-0 p-0">
                      <legend className="font-mono text-[11px] text-mathua-secondary mb-1">Shared pages</legend>
                      {notionPages.map((page) => (
                        <label key={page.id} className="flex items-start gap-2 font-mono text-[11px] text-mathua-secondary">
                          <input
                            type="checkbox"
                            checked={notionSelected.includes(page.id)}
                            onChange={() => toggleNotionPage(page.id)}
                            className="mt-0.5"
                          />
                          <span className="break-words">{page.title}</span>
                        </label>
                      ))}
                    </fieldset>
                  ) : null}
                  {notionSelected.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-[11px] text-mathua-secondary">
                        {notionSelected.length} page{notionSelected.length === 1 ? '' : 's'} selected
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleNotionPreview()}
                        disabled={notionBusy}
                        className={buttonClass}
                      >
                        {notionBusy && !notionPreview ? 'Previewing…' : 'Preview Notion pages'}
                      </button>
                    </div>
                  ) : null}
                  {notionPreview ? (
                    <div className="space-y-2 border-t border-mathua-border pt-3">
                      {notionPreview.issues.length > 0 ? (
                        <ul className="space-y-1">
                          {notionPreview.issues.map((issue, index) => (
                            <li key={`${issue.code}:${index}`} className={`font-mono text-[11px] break-words ${issue.blocking ? 'text-mathua-red' : 'text-mathua-secondary'}`}>
                              {issue.blocking ? 'Blocking: ' : 'Warning: '}{issue.message}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {notionPreview.notes && notionPreview.notes.length > 0 ? (
                        <ul className="space-y-1 max-h-48 overflow-y-auto">
                          {notionPreview.notes.map((note) => (
                            <li key={note.page_id} className="font-mono text-[11px] text-mathua-secondary break-words">
                              <span className="text-mathua-primary">{note.change === 'revision' ? 'changed' : note.change}</span> · {note.title}
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {notionPreview.status === 'ready' ? (
                        <button
                          type="button"
                          onClick={() => void handleNotionCommit()}
                          disabled={notionBusy}
                          className={buttonClass}
                        >
                          {notionBusy ? 'Importing…' : 'Import Notion pages'}
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                  {notionCommit ? (
                    <p className="font-mono text-[11px] text-mathua-secondary">
                      <Link href="/documents" className="text-mathua-blue hover:text-mathua-blue-hover">Open your documents</Link>
                    </p>
                  ) : null}
                </div>
              )}
            </div>
            <div className="space-y-3 border-t border-mathua-border pt-4">
              <p className="font-mono text-xs text-mathua-primary">Publish to Notion</p>
              <p className="font-mono text-[11px] text-mathua-secondary">
                Publish an aggregate study report or course progress snapshot to a Notion page you choose. Only generated pages are updated.
              </p>
              {publishLocked ? (
                <p className="font-mono text-[11px] text-mathua-secondary">
                  Publishing to Notion uses Mathua Plus.{' '}
                  <Link href="/upgrade" className="text-mathua-blue hover:text-mathua-blue-hover">See Plus</Link>
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[180px]">
                      <label htmlFor="publish-resource" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                        Publication
                      </label>
                      <select
                        id="publish-resource"
                        value={publishKind}
                        onChange={(event) => {
                          setPublishKind(event.target.value as 'study_report' | 'course')
                          setPublishCourseId('')
                          setPublishDestination('')
                          setPublishMessage('')
                        }}
                        className={inputClass}
                      >
                        <option value="study_report">Study report</option>
                        <option value="course">Course progress</option>
                      </select>
                    </div>
                    {publishKind === 'course' ? (
                      <div className="min-w-[180px]">
                        <label htmlFor="publish-course" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                          Course
                        </label>
                        <select
                          id="publish-course"
                          value={publishCourseId}
                          onChange={(event) => {
                            setPublishCourseId(event.target.value)
                            setPublishMessage('')
                          }}
                          className={inputClass}
                        >
                          <option value="">Choose a course</option>
                          {publishCourses.map((course) => (
                            <option key={course.id} value={course.id}>{course.name}</option>
                          ))}
                        </select>
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="min-w-[220px] flex-1">
                      <label htmlFor="publish-destination-search" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                        Notion destination search
                      </label>
                      <input
                        id="publish-destination-search"
                        type="search"
                        value={publishQuery}
                        onChange={(event) => setPublishQuery(event.target.value)}
                        placeholder="Search shared destination pages"
                        className={inputClass}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePublishSearch()}
                      disabled={publishBusy}
                      className={secondaryButtonClass}
                    >
                      Find destination pages
                    </button>
                  </div>
                  {publishPages.length > 0 ? (
                    <div>
                      <label htmlFor="publish-destination" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                        Destination page
                      </label>
                      <select
                        id="publish-destination"
                        value={publishDestination}
                        onChange={(event) => {
                          setPublishDestination(event.target.value)
                          setPublishMessage('')
                        }}
                        className={inputClass}
                      >
                        <option value="">Choose a destination</option>
                        {publishPages.map((page) => (
                          <option key={page.id} value={page.id}>{page.title}</option>
                        ))}
                      </select>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handlePublish()}
                      disabled={publishBusy || !publishDestination || (publishKind === 'course' && !publishCourseId)}
                      className={buttonClass}
                    >
                      Publish to Notion
                    </button>
                    <button
                      type="button"
                      onClick={() => void loadPublishMappings()}
                      disabled={publishBusy}
                      className={secondaryButtonClass}
                    >
                      Refresh mappings
                    </button>
                  </div>
                  <div role="status" aria-live="polite" className="min-h-[20px]">
                    {publishMessage ? (
                      <p className="font-mono text-[11px] text-mathua-secondary break-words">{publishMessage}</p>
                    ) : null}
                  </div>
                  {publishMappings.length > 0 ? (
                    <ul className="space-y-2">
                      {publishMappings.map((mapping) => (
                        <li key={mapping.id} className="border border-mathua-border p-2 space-y-1">
                          <p className="font-mono text-[11px] text-mathua-primary">
                            {[
                              publishResourceLabel(mapping, publishCourses),
                              mapping.external_account_id ? notionAccountLabel(mapping.external_account_id, notionAccounts) : null,
                              mapping.status,
                            ].filter(Boolean).join(' · ')}
                          </p>
                          {mapping.last_error ? (
                            <p className="font-mono text-[11px] text-mathua-red break-words">{mapping.last_error}</p>
                          ) : null}
                          <div className="flex flex-wrap items-center gap-3">
                            {mapping.remote_url ? (
                              <a
                                href={mapping.remote_url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono text-[11px] text-mathua-blue hover:text-mathua-blue-hover"
                              >
                                Open in Notion
                              </a>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => void handleUnlinkMapping(mapping.id)}
                              disabled={publishBusy}
                              className={secondaryButtonClass}
                            >
                              Unlink
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="font-mono text-[11px] text-mathua-muted">No Notion publication mappings yet.</p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </SettingsCard>

      <SettingsCard
        id="setting-exports"
        title="Exports"
        description="Download raw privacy data for free or request formatted Plus study reports, transcript CSV, Obsidian vault, Markdown vault, Logseq graph and Anki TSV exports. Formatted exports expire after 24 hours."
        highlighted={highlightedId === 'setting-exports'}
      >
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={exportBusy} onClick={() => void handleRawExport()} className={buttonClass}>
            Download privacy export
          </button>
          <button
            type="button"
            disabled={exportBusy}
            onClick={() => void loadExports()}
            className={secondaryButtonClass}
          >
            Refresh
          </button>
        </div>
        <p className="mt-2 text-xs text-mathua-muted">
          Raw privacy export includes your profile, progress and answers. It never includes credentials, tokens or
          private model history.
        </p>

        {exportMessage ? (
          <p role="status" className="mt-3 text-xs text-mathua-muted">
            {exportMessage}
          </p>
        ) : null}

        <div className="mt-4 border-t border-mathua-border pt-4">
          <p className="font-mono text-xs text-mathua-primary">Formatted exports</p>
          {cloudAccounts.length > 0 ? (
            <div className="mt-2 min-w-[200px] max-w-xs">
              <label htmlFor="cloud-export-account" className="block font-mono text-[11px] text-mathua-secondary mb-1">
                Cloud destination
              </label>
              <select
                id="cloud-export-account"
                value={cloudAccountKeyValue}
                onChange={(event) => setCloudAccountKeyValue(event.target.value)}
                className={inputClass}
              >
                {cloudAccounts.map((account) => (
                  <option key={cloudAccountKey(account)} value={cloudAccountKey(account)}>
                    {account.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {exportsLocked ? (
            <p className="mt-2 text-xs text-mathua-muted">
              Formatted study reports, transcript CSV, Obsidian vault, Markdown vault, Logseq graph and Anki TSV exports are part of Mathua Plus.{' '}
              <Link href="/upgrade" className="text-mathua-blue hover:text-mathua-blue-hover">
                See Plus
              </Link>
              .
            </p>
          ) : (
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleCreateExport('study_report')}
                className={buttonClass}
              >
                Request study report
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleCreateExport('transcript_csv')}
                className={buttonClass}
              >
                Request transcript CSV
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleCreateExport('obsidian_vault')}
                className={buttonClass}
              >
                Request Obsidian vault
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleCreateExport('markdown_vault')}
                className={buttonClass}
              >
                Request Markdown vault
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleCreateExport('logseq_vault')}
                className={buttonClass}
              >
                Request Logseq vault
              </button>
              <button
                type="button"
                disabled={exportBusy}
                onClick={() => void handleCreateExport('anki_tsv')}
                className={buttonClass}
              >
                Request Anki TSV
              </button>
            </div>
          )}
          <div className="mt-4 space-y-2">
            {exports.length === 0 ? (
              <p className="text-xs text-mathua-muted">No formatted exports yet.</p>
            ) : (
              exports.map((item) => (
                <div key={item.id} className="flex items-start justify-between gap-3 border border-mathua-border px-3 py-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-mathua-primary">
                      {item.kind === 'transcript_csv'
                        ? 'Transcript CSV'
                        : item.kind === 'obsidian_vault'
                          ? 'Obsidian vault'
                          : item.kind === 'markdown_vault'
                            ? 'Markdown vault'
                            : item.kind === 'logseq_vault'
                              ? 'Logseq vault'
                              : item.kind === 'anki_tsv'
                                ? 'Anki TSV'
                                : 'Study report'} · {item.status}
                    </p>
                    <p className="mt-1 text-[11px] text-mathua-muted">
                      {item.filename ? `${item.filename} · ` : ''}
                      {item.byte_size ? `${item.byte_size} bytes` : 'Pending'}
                      {item.last_error ? ` · ${item.last_error}` : ''}
                    </p>
                    {item.cloud_provider || item.cloud_file_url ? (
                      <p className="mt-1 text-[11px] text-mathua-muted">
                        {cloudProviderLabel(item.cloud_provider ?? '')}
                        {item.cloud_file_name ? ` · ${item.cloud_file_name}` : ''}
                        {item.cloud_file_url ? (
                          <>
                            {' · '}
                            <a
                              href={item.cloud_file_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-mathua-blue hover:text-mathua-blue-hover"
                            >
                              Open cloud copy
                            </a>
                          </>
                        ) : null}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap justify-end gap-2">
                    {item.status === 'ready' && cloudAccounts.length > 0 ? (
                      <button
                        type="button"
                        disabled={exportBusy}
                        onClick={() => void handleUploadExport(item)}
                        className={secondaryButtonClass}
                      >
                        Upload to {selectedCloudAccount ? cloudProviderLabel(selectedCloudAccount.provider) : 'cloud'}
                      </button>
                    ) : null}
                    {item.status === 'ready' ? (
                      <button
                        type="button"
                        disabled={exportBusy}
                        onClick={() => void handleDownloadExport(item)}
                        className={secondaryButtonClass}
                      >
                        Download
                      </button>
                    ) : null}
                    <button
                      type="button"
                      disabled={exportBusy}
                      onClick={() => void handleDeleteExport(item.id)}
                      className={secondaryButtonClass}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </SettingsCard>
    </div>
  )
}
