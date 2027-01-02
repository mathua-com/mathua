# Mathua Plus privacy and retention

Status: implemented controls plus a retention proposal updated 2026-12-30. Not
a legal opinion and not a claim of GDPR, NDPR or other compliance. The owner
approved the public policy package on 2026-12-20, including retaining billing
events and transactions after account deletion for tax, accounting, dispute
handling and financial audit. The exact retention periods below remain open for
counsel and tax advice.

## Data classes

| Data | Where | Purpose | Current deletion |
|---|---|---|---|
| Uploaded PDF/DOCX | `course_documents.original` | extraction for this learner | document delete, account delete |
| Extracted JSON | `course_documents.extracted_json` | review and mapping | document delete, account delete |
| Course map and topics | `course_maps`, `course_topics` | review, diagnostic, plan | map delete, document delete, account delete |
| Diagnostic result | `course_mapper_diagnostics` | scope and plan | document delete, account delete |
| Plan and revisions | `course_plans`, items, revisions | schedule and history | map delete, account delete |
| Learner corrections | `course_topics` | preserve the learner's review | map/document/account delete |
| Contributor record | `contributors`, `contributor_audit` | access evidence and audit | account deletion detaches and revokes; record kept for audit |
| Billing subscription | `billing_subscriptions` | entitlement source and paid-through date | account deletion is refused while `active`, `trialing` or `past_due`; after cancellation, account delete removes the subscription row |
| Billing events | `billing_events` | idempotency and audit | retained after account deletion for tax, accounting, dispute handling and financial audit; no automatic deletion job |
| Billing transactions | `billing_transactions` | provider-reported payments, refunds, chargebacks, fees and earnings | retained after account deletion for tax, accounting, dispute handling and financial audit; no automatic deletion job |
| Product events | `product_events` | first-party product analytics | account delete removes |
| Session and auth | existing tables | sign-in and security | existing account delete |
| Durable AI turns and events | `ai_turns`, `ai_turn_submissions`, `ai_turn_events` | idempotent turns, leases, cancellation and public event replay | account delete |
| Private model history | `ai_model_turns`, `ai_tool_calls`, `ai_history_snapshots` | private model replay and audit evidence | account delete |
| Import previews and receipts | `import_previews`, `import_commits` | validate uploads before visible records exist and replay commit receipts | preview expiry sweep, account delete |
| Playbooks | `playbooks` | learner-imported reference playbooks and provenance | delete, account delete |
| Persistent AI memory | `learner_memory_preferences`, `learner_memories`, `learner_memory_revisions` | opt-in learner context and revisions | forget clears content, purge or account delete |
| Formatted exports | `data_exports` | short-lived formatted downloads plus optional cloud upload metadata | expiry sweep clears payload, delete, account delete; remote provider copy remains with the learner |
| Notion publication mappings | `external_note_mappings` | remote page link and publication status for chosen Notion pages | unlink, account delete; the Notion page is kept |
| Personal access tokens | `personal_access_tokens` | SHA-256 token hash, scopes and last-used metadata | revoke, expiry, account delete |
| Interactive pages | `learning_pages` | learner-authored sandboxed HTML | delete, account delete |

## Implemented controls

- Every Course Mapper query filters by the authenticated student id.
- A row owned by another learner returns 404.
- No route serves an uploaded document by public URL.
- Course Mapper responses send `Cache-Control: private, no-store` and
  `Pragma: no-cache`.
- Document deletion cascades to map, topics, plan, items, revisions and
  diagnostic references.
- Map deletion removes the map and derived rows while keeping the uploaded
  document.
- Account deletion is refused with 409 while a subscription is `active`,
  `trialing` or `past_due`; the learner must cancel first. After cancellation,
  account deletion removes learning data, entitlement rows and the subscription
  row. It detaches and revokes a contributor record instead of deleting the
  audit evidence.
- `billing_events` and `billing_transactions` are retained after account
  deletion for tax, accounting, dispute handling and financial audit.
  `billing_transactions` stores provider transaction ids, amounts, provider fee
  and earnings, status and timestamps, with no card data and no raw provider
  payload.
- Uploaded text is not written to application logs or product events.
- OCR runs locally on the server with `pdftoppm` and `tesseract` using
  temporary files removed after extraction. No external OCR service receives an
  uploaded document. Course Mapper AI assistance is off unless the operator
  enables AI.
- When it is on, the first mapping pass sends a compact structural digest of at
  most 18 KiB: the first pages, the table of contents and the unit headings. It
  never sends the file, the original bytes, the learner id or the full
  extraction. The provider contract requires zero data retention, so the
  request is not stored or used for training, and `AI_ZDR_CONFIRMED` records the
  operator's confirmation of that contract.
- The match assistant behind **Ask AI for a better match** sends only the
  selected line, its section heading, the course title and a shortlist of
  candidate concept labels.
- Every AI request is classified as pseudonymous. A provider failure, a quota
  limit or a missing key falls back to the deterministic lexical mapper, and the
  map records which path produced it.
- Persistent AI memory is off until the learner enables it. Stored entries reject
  credentials and answer keys, keep a revision for each change and clear the
  content while hiding the entry on forget. `?purge=1` hard-deletes the row.
  Account deletion cascades preferences, entries and revisions. Memory is never
  read or written by mastery, grading or review. Context is returned only when
  memory is enabled and the learner's provider chain permits `DataIdentified`.
- Durable AI turns keep public events separate from private model history.
  Private requests, responses, provider replay fields, tool arguments and tool
  results stay in `ai_model_turns`, `ai_tool_calls` and `ai_history_snapshots`.
  Public turn events and the `/history` endpoint use an allowlist projection
  that omits hidden reasoning, sensitive arguments and private provider fields.
- Formatted study exports are created under the `export` capability and stored
  in `data_exports` for 24 hours. Downloads are owner-scoped, no-store,
  attachment-only and rejected with 410 after expiry. Expiry clears the payload,
  filename, content type, byte size and digest. Deleting an export or account
  removes the row. Optional cloud upload metadata stores the provider, account
  id, remote file id, file name, URL and upload time on the same row; deleting
  an export or account removes that metadata, while the learner-owned copy at
  the provider remains. Exports exclude credentials, access tokens and private
  model history. The raw privacy export at `GET /api/me/export` stays free.
- Personal access tokens are stored as SHA-256 hashes with a declared scope set
  (`read:study`, `vault:export` or `vault:import`), expiry and revocation.
  Tokens are shown once, cannot be recovered and are deleted on account delete.
  Obsidian plugin export and import reuse the same export, document and import
  preview controls as the web app.
- Interactive learning pages are owner-scoped HTML validated before storage.
  Validation rejects external URLs, network APIs, forms, cookies, storage access
  and parent or top-window access. Pages render inside an iframe with
  `sandbox="allow-scripts"`, never `allow-same-origin`, an inner CSP that denies
  connections and frames, and an outer CSP that allows only the same-origin
  frame. Page deletion and account deletion remove the stored HTML.
- Playbooks are read-only text imported from `SKILL.md` or a bounded archive.
  Import rejects path traversal, symlinks, executables, unsupported entries and
  zip bombs, strips always-on activation flags into provenance and records the
  source filename, checksum and stripped entries. Playbooks never execute code,
  never grant permissions and never become system policy. Deletion and account
  deletion remove them.

## Retention proposal

The owner approved retention of billing audit rows for tax, accounting,
dispute handling and financial audit on 2026-12-20. The specific periods below
remain proposals for counsel and tax advice. They are not implemented as an
automatic job in this build.

| Data | Proposed retention | Reason |
|---|---|---|
| Original document | 90 days after last access, or until deleted | long enough for a term, short enough to limit exposure |
| Extracted JSON | same as the document | derived from the same content |
| Map, topics, plan, revisions | until the learner deletes the course or account | the plan is useful across a term |
| Diagnostic result | until map deletion or account deletion | bound to the map |
| Billing subscription | 7 years after account closure or as tax law requires | financial record |
| Billing events | 7 years, or provider/audit requirement | dispute and reconciliation |
| Billing transactions | 7 years, or tax/provider requirement | payment, refund and chargeback audit |
| Contributor record and audit | life of the programme plus 7 years | evidence of a grant and revocation |
| Product events | 24 months | product reporting, not learner history |
| Application logs | 30 days | incident response, no document content |
| Durable AI turns and public events | while the parent turn or account exists | idempotent execution and replay |
| Private model history | while the parent turn or account exists | private replay and audit evidence, never public |
| Import previews | previews expire after 24 hours and are swept; committed receipts remain until account deletion | bounded upload previews and idempotent commit evidence |
| Persistent AI memory | until forgotten, purged, deleted with the account or disabled | learner-controlled context; forgotten revisions have content cleared and revisions remain until account deletion |
| Formatted exports | payload cleared at 24-hour expiry, row deleted on request or account deletion | short-lived download artifact |
| Interactive pages and playbooks | until deleted or account deletion | learner-authored workspace artifacts |

The server janitor sweeps expired formatted exports and import previews. No
automatic job deletes documents, course maps or other learner data. A future
deletion job must be idempotent, must not delete an active plan and must write
an audit outcome. A failed run must not delete partial data.

## Open policy questions

- Does keeping billing event and billing transaction history after account
  deletion conflict with the deletion promise? A tax or dispute obligation may
  require it; counsel must decide.
- Does keeping contributor identity after account deletion require a separate
  notice and a lawful basis?
- Should a learner be able to export extracted text before deletion?
- Which retention period applies to a deleted document that is still referenced
  by an active plan? The current implementation deletes the plan with the map.
- Are uploaded documents education records under FERPA if a school later uses
  Mathua? That is a separate institutional question.

## Operations

- Backups must be encrypted and access-controlled. A restore test is required
  before launch.
- Support must never ask for a full card number or a password.
- Incident response must preserve `billing_events`, `billing_transactions` and
  `contributor_audit` while limiting access to uploaded documents.
- Secret rotation is documented in `docs/mathua-paddle-integration.md`.
