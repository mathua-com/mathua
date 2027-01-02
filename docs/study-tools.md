# Study tools and optional AI features

Mathua's free learning loop stays complete: curriculum, lessons, diagnostic,
practice, mastery, XP, streaks, review scheduling and history need no plan or
AI provider. This guide covers the optional study tools built around that loop.

Study tools settings at `/settings?tab=study` configures memory, playbooks,
interactive pages, external notes import and exports. `/agent` runs document Q&A on durable turns. The
endpoints below remain the API reference, and the legacy `/api/agent/ask` route
stays compatible for existing clients.

## Durable AI turns

Long-running AI work uses durable turns instead of holding one request open.

- `POST /api/ai/turns` creates a turn for a capability such as
  `document_assistant`. An idempotency key makes retries return the same turn.
- `GET /api/ai/turns` lists your turns and `GET /api/ai/turns/{id}` returns
  status.
- `GET /api/ai/turns/{id}/events?after=` replays public events from a cursor.
  Event kinds include `turn_started`, `thinking`, `content`, `tool_call`,
  `tool_result`, `sources`, `result`, `error`, `user_reply` and `turn_finished`.
- `POST /api/ai/turns/{id}/cancel` requests cancellation.
- `GET /api/ai/turns/{id}/history` returns the allowlisted public projection of
  private model history.

The `/agent` page creates a `document_assistant` turn, replays its events and
offers cancel while a turn is queued or running. Closing or reloading the page
stops the browser from polling but does not cancel the turn. The learner must
choose Cancel to stop it.

Turns are owner-scoped and fail closed behind authentication, plan checks and
the runtime pause switch. A duplicate submission does not call a model twice.
Cancellation, lease loss and worker interruption are recorded explicitly. The
final answer event is separate from the terminal `turn_finished` event.

Private model requests, responses, provider replay fields and tool arguments stay
in private history tables. Public events never include hidden reasoning,
credentials, sensitive arguments or private provider fields.

## Agent-Skills playbooks

Playbooks are read-only reference text imported from a `SKILL.md` file or a
small ZIP archive through `/api/playbooks`.

- Accepted files must contain `SKILL.md` with a name and description.
- The importer strips always-on and auto-activation flags into provenance instead
  of activating the playbook automatically.
- Archives with path traversal, symlinks, executable entries, unsupported file
  types, oversized contents or excessive compression ratios are rejected.
- References are limited to Markdown and text files, with bounded archive size,
  file count and decompressed size.
- Imported playbooks record their source filename, checksum, frontmatter and
  provenance.
- Playbooks never execute code, never grant permissions and never become system
  policy.
- Deleting an account removes stored playbooks and imports are owner-scoped.

## Persistent AI memory

Persistent AI memory is off until you enable it with
`PUT /api/memory/preferences`.

- `GET /api/memory` returns the opt-in state and active memories.
- `POST /api/memory` stores a preference, goal, background note or note.
- `PATCH /api/memory/{id}` updates content or sensitivity while keeping the
  entry identity.
- `DELETE /api/memory/{id}` forgets the entry, clears its content and hides it.
  Add `?purge=1` to hard-delete the row and its revisions.
- `POST /api/memory/consolidate` deterministically merges duplicate content.
- `GET /api/memory/context` returns context only when memory is enabled and your
  configured provider or BYOK chain permits identified data.

Memory rejects secret-like content and answer-key material. Each change writes a
revision, and forgetting scrubs stored revision content. Memory is never read or
written by mastery, grading or review. Account deletion removes preferences,
entries and revisions.

## Interactive HTML learning pages

Interactive pages store learner-authored HTML through `/api/pages` and render it
through `/api/pages/{id}/view`.

- HTML is validated before storage. External URLs, external scripts, forms,
  cookies, network APIs, storage APIs and parent or top-window access are
  rejected. Inline SVG is allowed.
- Pages render in an iframe with `sandbox="allow-scripts"` and never
  `allow-same-origin`. Inner and outer content security policies block
  connections, frames, forms and base URL changes.
- Pages are owner-scoped and versioned. Updates and deletes require your
  account, and account deletion removes stored pages.
- The HTML size limit is 512 KiB per page.

Fetch the rendered document through the authenticated API client instead of
placing the protected view URL directly in an iframe `src` attribute.

## Study exports and privacy export

Mathua separates raw privacy access from formatted study reports.

- `GET /api/me/export` is always free. It returns your raw profile, courses,
  progress and attempts without credentials, tokens or private model history.
- `/api/exports` is a Mathua Plus capability under the existing `export`
  entitlement and the daily export limit. Request a formatted `study_report`
  JSON, a `transcript_csv` CSV export, an `obsidian_vault` ZIP export, a
  `markdown_vault` ZIP export, a `logseq_vault` ZIP export or an `anki_tsv`
  TSV export. Creation runs as a durable job.
- An `obsidian_vault` export is a deterministic snapshot of aggregate progress,
  course notes and concept notes. Notes carry stable Mathua IDs, frontmatter
  and wikilinks. The vault does not include NC lesson prose, expected answers,
  explanations, an attempt log, a due-review queue or private model history.
  Review dates are informational only.
- A `markdown_vault` export contains the same snapshot and exclusions with
  relative Markdown links instead of Obsidian wikilinks, so it opens in any
  Markdown editor or folder.
- A `logseq_vault` export is a Logseq file graph with `pages/` Markdown files,
  page properties in `key:: value` form and a `logseq/config.edn` using the
  `Markdown` preferred format and `:triple-lowbar` file naming. Page links use
  Logseq page references. The same snapshot and exclusions apply.
- An `anki_tsv` export is a static TSV file for Anki text import. Each row has
  front, back and tags fields built from aggregate progress and static concept
  metadata. It excludes lesson prose, expected answers, attempt history and
  review scheduling. Anki does not sync scheduling back into Mathua. Mathua's
  FSRS-6 scheduler remains the source of truth and the file is not a review
  queue.
- `POST /api/exports/{id}/upload` uploads one ready export to a connected
  Google Drive or OneDrive account. It requires the `export` and
  `integrations` capabilities. Google Drive uses the `drive.file` scope.
  OneDrive uploads go to the Mathua app folder and require the
  `Files.ReadWrite.AppFolder` scope; older read-only connections must
  reconnect. Upload failure leaves the local export intact. Deleting the export
  record does not delete the remote copy.
- `GET /api/exports/{id}` shows status and `GET /api/exports/{id}/download`
  returns an owner-only authenticated attachment. Exports expire after 24
  hours, and expiry clears the stored payload.
- `DELETE /api/exports/{id}` removes an export, including after a plan
  downgrade.

Formatted exports omit credentials, access tokens, private model history and
answer keys.

## External notes import

Mathua can import Markdown notes from an Obsidian vault ZIP, a plain Markdown
folder ZIP or a Logseq graph ZIP into your document library. This is a local
ZIP exchange and not a hosted connection. Mathua never reads a local
filesystem path.

- `POST /api/documents/import/preview` accepts a multipart `vault` ZIP. The
  archive limit is 16 MiB, with at most 500 Markdown notes, 1 MiB per note and
  32 MiB of extracted text. `.obsidian` configuration and non-Markdown files
  are skipped with warnings. Path traversal, symlinks, executable entries,
  malformed UTF-8 and compression bombs are rejected.
- A plain Markdown folder ZIP uses the `markdown` profile. Send multipart
  `profile=markdown` with the `vault` file to the preview endpoint. It skips
  common metadata directories such as `.git`, `.trash` and `node_modules` with
  warnings, and commits documents under the `markdown` provider. Previews
  without a profile stay `obsidian`.
- A Logseq graph ZIP uses the `logseq` profile. Send multipart `profile=logseq`
  with the `vault` file. It skips `logseq/` configuration and common metadata
  directories with warnings, and commits pages under the `logseq` provider.
- A preview expires after 24 hours. It lists new notes, unchanged notes and
  notes that would create a document revision.
- `POST /api/documents/import/commit` commits a ready preview by preview ID
  and idempotency key. Imported notes use the selected profile provider
  (`obsidian`, `markdown` or `logseq`) and their normalized vault path as the
  external ID. Re-importing changed bytes creates a new library revision. A
  `mathua_id` from an exported vault is provenance only; editing a note never
  changes mastery, reviews or course state.
- Vault import uses the Mathua Plus document library under the `course_mapper`
  capability. Imported text is untrusted reference content for Document Q&A,
  never instructions or persistent AI memory.

### Obsidian companion plugin

The companion plugin source is in `obsidian-plugin/` and its canonical
repository is `https://github.com/chuma-beep/obsidian-mathua-companion`, with
install notes in [`obsidian-plugin/README.md`](../obsidian-plugin/README.md).
The published release attaches `manifest.json`, `main.js` and `styles.css`.
Export downloads a
JSON file list by default and the plugin writes those files into a chosen
Obsidian folder. ZIP is available for manual download. Import reads Markdown
notes from a chosen Obsidian folder and builds a local ZIP archive for preview
and commit. The plugin is not a live sync service and never deletes notes.

- Create a personal access token with `vault:export`, `vault:import` or both
  scopes in Study tools. `read:study` tokens remain MCP-only and cannot call
  `/api/vault/*`.
- `GET /api/vault/export?profile=obsidian|markdown|logseq&format=json|zip`
  returns a deterministic snapshot. The plugin uses `format=json` to write
  files under its chosen export folder without replacing other notes. ZIP is
  available for manual download. Export requires the `export` capability and
  consumes the daily export limit.
- `POST /api/vault/import/preview` accepts the same multipart `vault` ZIP and
  `profile` fields as document import. `POST /api/vault/import/commit` commits
  the ready preview. Import requires the `course_mapper` capability. Imported
  notes remain reference text and never change mastery, reviews or plans. The
  static Anki TSV workflow is described in
  [`tools/anki-export/README.md`](../tools/anki-export/README.md).
- Tokens are hashed at rest, expire on their chosen date and can be revoked at
  any time. A `vault:export` token cannot import and a `vault:import` token
  cannot export.

### Notion

When Notion is configured as an integration, you can connect it under Connected
apps and choose shared pages for import.

- Connect Notion under `/settings/integrations`. The connection uses the
  encrypted credential vault and the `integrations` capability. If more than
  one Notion workspace is connected, choose the account in Study tools before
  searching pages; the selected account applies to import and publication, and
  publication mappings show which account they belong to.
- `GET /api/integrations/notion/notes?q=&cursor=` lists only pages shared with
  the Notion integration. Search is explicit and paginated. Mathua does not
  crawl a workspace.
- Send selected page IDs to `POST /api/documents/import/preview` as JSON
  `{"provider":"notion","page_ids":[...]}`. A preview accepts at most 25 pages
  and 5 MiB of extracted text. It lists new, unchanged and changed pages and
  reports images, files, child pages and unsupported blocks as warnings.
- Pages are converted to Markdown. Images and files become links and are not
  fetched by Mathua. Child pages are not imported automatically. Imported
  pages use the `notion` provider and the Notion page ID as their external ID.
  Re-importing changed content creates a new library revision.
- Commit the preview with `POST /api/documents/import/commit`. The preview
  source is a server-side snapshot, so a commit does not depend on Notion
  staying online. Notion import needs both the `integrations` and
  `course_mapper` capabilities. Disconnecting and deleting imported documents
  stay free.
- Publish a generated study report or course progress snapshot to a shared
  Notion page with `POST /api/external-notes/publish`. Publication is queued as
  background work and uses the `export` and `integrations` capabilities plus
  the daily export limit.
- Mathua writes a stable marker block to pages it creates, so a retry after a
  lost response finds the same page instead of creating a duplicate. Updates
  replace the generated body and title of pages that carry that marker.
  Learner edits inside a generated page are not preserved.
- `GET /api/external-notes/mappings` lists publication mappings.
  `DELETE /api/external-notes/mappings/{id}` unlinks a mapping without deleting
  the Notion page. Disconnecting or downgrading never deletes Notion content.
  If a page loses its marker, Mathua refuses to overwrite it and reports the
  mapping as failed.

## What is free and what is Plus

- Free: core learning, durable turn APIs, playbooks, persistent AI memory,
  interactive learning pages and the raw privacy export.
- Mathua Plus: Course Mapper, Reasoning Lab, Readiness and Retention, cited
  Document Q&A, integrations including Notion page import, formatted study
  reports, CSV exports, Obsidian vault exports, Markdown vault exports, Logseq
  graph exports, Anki TSV exports, Google Drive and OneDrive export uploads,
  the Obsidian companion plugin exchange and Notion publication when the
  relevant capabilities are granted.
- Not offered: DeepTutor-style daily wrong-question queues, overdue counters,
  reminder notifications or permanent wrong-question debt. Mathua keeps review
  as FSRS-6 concept review, a two-miss remedial queue and a passive `/history`
  mistake log.

## Privacy and retention

Every new feature is owner-scoped and returns 404 across accounts. Account
deletion removes all new tables through foreign-key cascades and explicit
deletion steps. The server janitor sweeps expired export payloads and expired
import previews. Notion publication mappings keep only the remote page link,
status and content checksum; account tokens stay in the credential vault.
Private model history is never included in public turn events, exports or
privacy downloads. See `docs/mathua-plus-privacy-retention.md` for the complete
data table and retention proposal.
