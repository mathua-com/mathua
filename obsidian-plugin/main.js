const {
  Modal,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  normalizePath,
  requestUrl,
} = require('obsidian')

const DEFAULT_SETTINGS = {
  baseUrl: 'https://mathua.com',
  token: '',
  exportFolder: 'Mathua',
  importFolder: 'Mathua Import',
}

function cleanBaseUrl(value) {
  return String(value || '').trim().replace(/\/+$/, '')
}

function messageFromResponse(response, fallback) {
  try {
    const text = response && typeof response.text === 'string' ? response.text : ''
    if (!text) return fallback
    const data = JSON.parse(text)
    if (data && typeof data.error === 'string') return data.error
    if (data && data.error && typeof data.error.message === 'string') return data.error.message
  } catch (_) {
    // Use the fallback below.
  }
  return fallback
}

function newIdempotencyKey(prefix) {
  const suffix = Math.random().toString(36).slice(2, 10)
  return `${prefix}-${Date.now()}-${suffix}`
}

function safeRelativePath(value) {
  const raw = String(value || '').replace(/\\/g, '/').trim()
  const normalized = normalizePath(raw).replace(/^\/+/, '')
  if (
    !normalized ||
    normalized === '.' ||
    normalized === '..' ||
    normalized.startsWith('../') ||
    /^[a-zA-Z]:/.test(normalized)
  ) {
    throw new Error(`Unsafe path in export: ${raw}`)
  }
  return normalized
}

const crcTable = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i += 1) {
    let c = i
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes) {
  let crc = 0xffffffff
  for (let i = 0; i < bytes.length; i += 1) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function writeUint16(view, offset, value) {
  view.setUint16(offset, value, true)
}

function writeUint32(view, offset, value) {
  view.setUint32(offset, value >>> 0, true)
}

function buildStoreZip(files) {
  const encoder = new TextEncoder()
  const prepared = files.map((file) => {
    const pathBytes = encoder.encode(file.path)
    const dataBytes = encoder.encode(file.content)
    return { pathBytes, dataBytes, crc: crc32(dataBytes) }
  })

  let localSize = 0
  let centralSize = 0
  for (const file of prepared) {
    localSize += 30 + file.pathBytes.length + file.dataBytes.length
    centralSize += 46 + file.pathBytes.length
  }
  const totalSize = localSize + centralSize + 22
  const buffer = new ArrayBuffer(totalSize)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  let offset = 0
  const localOffsets = []

  for (const file of prepared) {
    localOffsets.push(offset)
    writeUint32(view, offset, 0x04034b50)
    writeUint16(view, offset + 4, 20)
    writeUint16(view, offset + 6, 0x0800)
    writeUint16(view, offset + 8, 0)
    writeUint16(view, offset + 10, 0)
    writeUint16(view, offset + 12, 0)
    writeUint32(view, offset + 14, file.crc)
    writeUint32(view, offset + 18, file.dataBytes.length)
    writeUint32(view, offset + 22, file.dataBytes.length)
    writeUint16(view, offset + 26, file.pathBytes.length)
    writeUint16(view, offset + 28, 0)
    bytes.set(file.pathBytes, offset + 30)
    bytes.set(file.dataBytes, offset + 30 + file.pathBytes.length)
    offset += 30 + file.pathBytes.length + file.dataBytes.length
  }

  const centralOffset = offset
  for (let i = 0; i < prepared.length; i += 1) {
    const file = prepared[i]
    writeUint32(view, offset, 0x02014b50)
    writeUint16(view, offset + 4, 20)
    writeUint16(view, offset + 6, 20)
    writeUint16(view, offset + 8, 0x0800)
    writeUint16(view, offset + 10, 0)
    writeUint16(view, offset + 12, 0)
    writeUint16(view, offset + 14, 0)
    writeUint32(view, offset + 16, file.crc)
    writeUint32(view, offset + 20, file.dataBytes.length)
    writeUint32(view, offset + 24, file.dataBytes.length)
    writeUint16(view, offset + 28, file.pathBytes.length)
    writeUint16(view, offset + 30, 0)
    writeUint16(view, offset + 32, 0)
    writeUint16(view, offset + 34, 0)
    writeUint16(view, offset + 36, 0)
    writeUint32(view, offset + 38, 0)
    writeUint32(view, offset + 42, localOffsets[i])
    bytes.set(file.pathBytes, offset + 46)
    offset += 46 + file.pathBytes.length
  }

  writeUint32(view, offset, 0x06054b50)
  writeUint16(view, offset + 4, 0)
  writeUint16(view, offset + 6, 0)
  writeUint16(view, offset + 8, prepared.length)
  writeUint16(view, offset + 10, prepared.length)
  writeUint32(view, offset + 12, centralSize)
  writeUint32(view, offset + 16, centralOffset)
  writeUint16(view, offset + 20, 0)
  return bytes
}

function buildMultipartVault(zipBytes, filename, boundary) {
  const encoder = new TextEncoder()
  const profileHead = encoder.encode(
    `--${boundary}\r\nContent-Disposition: form-data; name="profile"\r\n\r\nobsidian\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="vault"; filename="${filename}"\r\n` +
    'Content-Type: application/zip\r\n\r\n',
  )
  const tail = encoder.encode(`\r\n--${boundary}--\r\n`)
  const body = new Uint8Array(profileHead.length + zipBytes.length + tail.length)
  body.set(profileHead, 0)
  body.set(zipBytes, profileHead.length)
  body.set(tail, profileHead.length + zipBytes.length)
  return body
}

class ImportPreviewModal extends Modal {
  constructor(app, preview) {
    super(app)
    this.preview = preview
    this.resolver = null
  }

  ask() {
    return new Promise((resolve) => {
      this.resolver = resolve
      this.open()
    })
  }

  finish(value) {
    if (this.resolver) {
      const resolve = this.resolver
      this.resolver = null
      resolve(value)
    }
    this.close()
  }

  onOpen() {
    const { contentEl } = this
    contentEl.empty()
    contentEl.createEl('h2', { text: 'Import notes into Mathua' })
    const counts = this.preview.counts || { new: 0, revision: 0, unchanged: 0 }
    const summary = contentEl.createDiv({ cls: 'mathua-companion-summary' })
    summary.createEl('p', {
      text: `${counts.new || 0} new, ${counts.revision || 0} changed and ${counts.unchanged || 0} unchanged notes.`,
    })
    summary.createEl('p', {
      text: 'Imported notes join the Mathua document library as reference text. Importing does not change mastery, reviews or plans.',
    })
    const issues = Array.isArray(this.preview.issues) ? this.preview.issues : []
    if (issues.length > 0) {
      const list = summary.createEl('ul')
      for (const issue of issues) {
        list.createEl('li', { text: issue.message || issue.code || 'Import note' })
      }
    }
    const actions = contentEl.createDiv()
    const importButton = actions.createEl('button', { text: 'Import notes' })
    importButton.addEventListener('click', () => this.finish(true))
    const cancelButton = actions.createEl('button', { text: 'Cancel' })
    cancelButton.addEventListener('click', () => this.finish(false))
  }

  onClose() {
    if (this.resolver) {
      const resolve = this.resolver
      this.resolver = null
      resolve(false)
    }
  }
}

class MathuaCompanionSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin)
    this.plugin = plugin
  }

  display() {
    const { containerEl } = this
    containerEl.empty()

    new Setting(containerEl)
      .setName('Mathua URL')
      .setDesc('Base URL for your Mathua deployment.')
      .addText((text) =>
        text
          .setPlaceholder('https://mathua.com')
          .setValue(this.plugin.settings.baseUrl)
          .onChange(async (value) => {
            this.plugin.settings.baseUrl = cleanBaseUrl(value)
            await this.plugin.saveSettings()
          }),
      )

    new Setting(containerEl)
      .setName('Personal access token')
      .setDesc('Create a token in Mathua settings with the vault:export and/or vault:import scope.')
      .addText((text) => {
        text.inputEl.type = 'password'
        text
          .setPlaceholder('mth_pat_...')
          .setValue(this.plugin.settings.token)
          .onChange(async (value) => {
            this.plugin.settings.token = value.trim()
            await this.plugin.saveSettings()
          })
      })

    new Setting(containerEl)
      .setName('Export folder')
      .setDesc('Vault folder that receives the Mathua snapshot.')
      .addText((text) =>
        text
          .setPlaceholder('Mathua')
          .setValue(this.plugin.settings.exportFolder)
          .onChange(async (value) => {
            this.plugin.settings.exportFolder = value.trim()
            await this.plugin.saveSettings()
          }),
      )

    new Setting(containerEl)
      .setName('Import folder')
      .setDesc('Vault folder whose Markdown notes are previewed for import into Mathua.')
      .addText((text) =>
        text
          .setPlaceholder('Mathua Import')
          .setValue(this.plugin.settings.importFolder)
          .onChange(async (value) => {
            this.plugin.settings.importFolder = value.trim()
            await this.plugin.saveSettings()
          }),
      )
  }
}

module.exports = class MathuaCompanionPlugin extends Plugin {
  async onload() {
    await this.loadSettings()
    this.addSettingTab(new MathuaCompanionSettingTab(this.app, this))
    this.addCommand({
      id: 'export-mathua-vault',
      name: 'Export Mathua vault',
      callback: () => {
        void this.exportVault()
      },
    })
    this.addCommand({
      id: 'import-markdown-notes',
      name: 'Import Markdown notes to Mathua',
      callback: () => {
        void this.importNotes()
      },
    })
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData())
  }

  async saveSettings() {
    await this.saveData(this.settings)
  }

  connection() {
    const baseUrl = cleanBaseUrl(this.settings.baseUrl)
    const token = String(this.settings.token || '').trim()
    if (!baseUrl) throw new Error('Set the Mathua URL in plugin settings.')
    if (!token) throw new Error('Set a Mathua personal access token in plugin settings.')
    return { baseUrl, token }
  }

  async ensureFolder(folderPath) {
    const adapter = this.app.vault.adapter
    const parts = normalizePath(folderPath).split('/').filter(Boolean)
    let current = ''
    for (const part of parts) {
      current = current ? `${current}/${part}` : part
      if (!(await adapter.exists(current))) {
        await adapter.mkdir(current)
      }
    }
  }

  async exportVault() {
    try {
      const { baseUrl, token } = this.connection()
      const exportFolder = safeRelativePath(this.settings.exportFolder || DEFAULT_SETTINGS.exportFolder)
      const response = await requestUrl({
        url: `${baseUrl}/api/vault/export?profile=obsidian&format=json`,
        method: 'GET',
        headers: { Authorization: `Bearer ${token}` },
        throw: false,
      })
      if (response.status < 200 || response.status >= 300) {
        throw new Error(messageFromResponse(response, `Mathua export failed (${response.status}).`))
      }
      const data = JSON.parse(response.text || '{}')
      const files = Array.isArray(data.files) ? data.files : []
      if (files.length === 0) {
        throw new Error('Mathua returned an empty vault export.')
      }
      await this.ensureFolder(exportFolder)
      const adapter = this.app.vault.adapter
      for (const file of files) {
        const relative = safeRelativePath(file.path)
        const target = normalizePath(`${exportFolder}/${relative}`)
        const parent = target.split('/').slice(0, -1).join('/')
        if (parent) await this.ensureFolder(parent)
        await adapter.write(target, String(file.content || ''))
      }
      new Notice(`Exported ${files.length} Mathua notes to ${exportFolder}.`)
    } catch (error) {
      new Notice(error instanceof Error ? error.message : String(error))
    }
  }

  async markdownFilesInImportFolder() {
    const importFolder = safeRelativePath(this.settings.importFolder || DEFAULT_SETTINGS.importFolder)
    const adapter = this.app.vault.adapter
    if (!(await adapter.exists(importFolder))) return []
    const entries = []
    const visit = async (folder, relativePrefix) => {
      const listing = await adapter.list(folder)
      const files = Array.isArray(listing.files) ? listing.files : []
      const folders = Array.isArray(listing.folders) ? listing.folders : []
      for (const path of files) {
        if (!/\.(md|markdown)$/i.test(path)) continue
        const name = path.split('/').pop()
        const relative = relativePrefix ? `${relativePrefix}/${name}` : name
        entries.push({ path: relative, filePath: normalizePath(path) })
      }
      for (const child of folders) {
        const childName = child.split('/').pop()
        const relative = relativePrefix ? `${relativePrefix}/${childName}` : childName
        await visit(normalizePath(child), relative)
      }
    }
    await visit(importFolder, '')
    entries.sort((a, b) => a.path.localeCompare(b.path))
    return entries
  }

  async importNotes() {
    try {
      const { baseUrl, token } = this.connection()
      const entries = await this.markdownFilesInImportFolder()
      if (entries.length === 0) {
        throw new Error(`No Markdown files found in ${this.settings.importFolder || DEFAULT_SETTINGS.importFolder}.`)
      }
      const files = []
      for (const entry of entries) {
        const file = this.app.vault.getAbstractFileByPath(entry.filePath)
        if (!file) throw new Error(`Could not read ${entry.path}.`)
        files.push({
          path: safeRelativePath(entry.path),
          content: await this.app.vault.cachedRead(file),
        })
      }
      const zipBytes = buildStoreZip(files)
      const boundary = `----mathua${Date.now().toString(16)}`
      const body = buildMultipartVault(zipBytes, 'obsidian-vault.zip', boundary)
      const response = await requestUrl({
        url: `${baseUrl}/api/vault/import/preview`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Idempotency-Key': newIdempotencyKey('plugin-preview'),
        },
        body: body.buffer,
        throw: false,
      })
      if (response.status < 200 || response.status >= 300) {
        throw new Error(messageFromResponse(response, `Mathua import preview failed (${response.status}).`))
      }
      const previewEnvelope = JSON.parse(response.text || '{}')
      const preview = previewEnvelope.preview
      if (!preview || preview.status !== 'ready') {
        throw new Error('Mathua could not preview these notes. Check the archive and try again.')
      }
      const confirmed = await new ImportPreviewModal(this.app, preview).ask()
      if (!confirmed) return
      const commitResponse = await requestUrl({
        url: `${baseUrl}/api/vault/import/commit`,
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          preview_id: preview.id,
          idempotency_key: newIdempotencyKey('plugin-commit'),
        }),
        throw: false,
      })
      if (commitResponse.status < 200 || commitResponse.status >= 300) {
        throw new Error(messageFromResponse(commitResponse, `Mathua import failed (${commitResponse.status}).`))
      }
      const result = JSON.parse(commitResponse.text || '{}')
      const count = result.counts || {}
      new Notice(
        `Imported ${count.new || 0} new, ${count.revision || 0} changed and ${count.unchanged || 0} unchanged notes into Mathua.`,
      )
    } catch (error) {
      new Notice(error instanceof Error ? error.message : String(error))
    }
  }
}
