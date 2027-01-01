# DeepTutor adoption review

Date: 2026-12-30
Scope: Phase 0 review of which DeepTutor patterns Mathua can adopt natively before implementation.
Baseline: `33f9cc28e` on `main`, after the Phase 0 documentation reconciliation in `c0e26dd75..33f9cc28e`.

This is an internal engineering review, not a commercial, legal or pedagogical sign-off. It records the decisions that let implementation proceed without copying DeepTutor wholesale or quietly weakening Mathua's free learning loop.

## Decision summary

Mathua adopts five foundations from DeepTutor as native Go, TypeScript, SQLite and Postgres work: durable AI turns with replayable events, private model history separated from public evidence, a central tools and capabilities gateway, preview-based idempotent imports and evidence-based architecture and test gates. These are correctness and safety infrastructure and are never sold.

Mathua also evaluates five optional product directions from the same study: Agent-Skills-compatible playbooks, daily wrong-question review, exports, persistent AI memory and interactive HTML learning pages. The first is reduced to a safe importable playbook format. The second is explicitly rejected in the DeepTutor form. Exports, memory, curated playbooks and interactive pages are candidates for a later Plus decision, not automatic premium routes.

The hard non-goal is unchanged: Mathua will not add a DeepTutor-style daily wrong-question queue, overdue counter, reminder or notification, permanent wrong-question debt or SM-2 cold-start scheduler for failed items. Mathua keeps FSRS-6 concept review, its two-miss remedial queue and its passive `/history` mistake log.

## Implementation status

All implemented workstreams below landed on `main` after this baseline review:

- **Workstream 5 gates:** architecture boundary checker with a shrink-only baseline, generated turn and model history contracts and `docs/change-to-evidence.md`.
- **Workstream 1 turns:** durable AI turns, public event sequencing and replay, worker leases and fencing, cancellation, replies and quota reservation. Legacy `/api/agent/ask` and `/api/socratic/turn` are compatibility wrappers over the shared capabilities.
- **Workstream 2 private history:** private model turns, tool calls and snapshots with an allowlisted public projection and owner cascade deletion.
- **Workstream 3 tools and capabilities:** immutable JSON-schema tool registry, fail-closed mount policy, capability pipelines and migration of the agent and MCP tools.
- **Workstream 4 imports:** persisted Course Mapper previews with checksums, issue lists, expiry, atomic commits and idempotent receipts, covering local OCR outcomes.
- **Workstream 6 playbooks:** safe `SKILL.md` and archive import with traversal, symlink, executable and zip-bomb rejection, always-on flag stripping, provenance and deletion.
- **Workstream 8 exports:** free raw privacy export at `/api/me/export` and formatted JSON reports and CSV transcripts under the `export` capability. Formatted export payloads expire after 24 hours and expiry clears the stored payload.
- **Workstream 9 memory:** opt-in persistent AI memory separate from mastery, with secret and answer-key rejection, revisions, forget and purge controls, account cascade and a `DataIdentified` provider policy gate for context.
- **Workstream 10 pages:** owner-scoped HTML validation, sandboxed `allow-scripts` without same-origin, strict inner and outer CSP and delete and account cascade.
- **Workstream 7:** intentionally not built. No daily wrong-question queue, overdue counter, reminder, notification or SM-2 scheduler exists. An optional on-demand Revisit still requires a separate review.

## Reference project and license boundary

The reference is `chuma-beep/DeepTutor`, an unmodified fork of `HKUDS/DeepTutor` under Apache-2.0. The studied snapshot is release 1.8.0 at `514d192b`. DeepTutor is an agent-native learning workspace built around `TurnApplicationService`, `TurnEngine`, `ChatOrchestrator`, capability manifests and a local-first Python and SQLite runtime.

Mathua remains MIT and keeps its existing open-core boundary. No DeepTutor code is copied into Mathua for this work. Patterns are reimplemented against Mathua's Go backend, Next.js frontend and SQLite or Postgres storage. If a future change does copy Apache-2.0 code, it must carry the upstream notice, a copy of the Apache-2.0 license and a statement of changes. The DeepTutor name, logo and branding are not used and no endorsement is implied.

The existing Mathua code already public in MIT cannot be moved behind a private or paid boundary merely because DeepTutor inspires a related feature. Paid surfaces may only add new hosted value, and no paid surface receives NC-licensed lesson content. OCR, Reasoning Lab, Readiness and the Course Mapper remain free of NC content under the current provenance review.

## Baseline facts that constrain the design

- Mathua already has local OCR in `internal/coursemapper/ocr.go` and `internal/extract/ocr.go`. Both use local `pdftoppm` and `tesseract` with a default cap of 24 pages, 150 DPI, a 45-second timeout, four workers, temporary cleanup and the `MATHUA_COURSE_MAPPER_OCR` disable switch. Public claims already match this behavior after `33f9cc28e`. The two OCR paths are parallel implementations and Workstream 4 must cover both or factor a shared helper without changing their public error behavior.
- Postgres concurrency uses transaction-scoped `pg_advisory_xact_lock` in `internal/storage/diagnostic_lock.go` with a 15-second lock timeout. New durable tables and jobs must use transaction-scoped row locks or advisory locks safe for PgBouncer transaction pooling. Session-scoped advisory locks are forbidden.
- The AI provider registry had 31 providers at this review, including `aimlapi` as a fixed-base-URL aggregator with special discovery attribution. Workstream 3 must preserve provider manifest invariants and discovery filtering. Open issue `#1572` was a MartLLM provider request and has since been accepted, bringing the registry to 32 providers with `martllm` as a fixed-base-URL aggregator.
- `internal/jobs` already supplies durable queued, running, succeeded and dead jobs with leases, retries, idempotency keys and a payload cap. `background_jobs` is the existing storage table. Workstream 1 extends that execution model to user-visible AI turns rather than replacing it.
- `internal/server/agent.go` exposes `POST /api/agent/ask` as a synchronous single-shot request with an 8 KiB body, `{question}` only, a read-only tool registry and an optional proposal-only approval tool. It has no turn identity, cursor or replay. `internal/server/socratic.go` exposes `/api/socratic/turn` with sessions but no shared durable turn layer.
- At the baseline commit `internal/entitlements/policy.go` enforced `reasoning_lab`, `readiness_retention`, `course_mapper` and `integrations`. `advanced_analytics`, `unlimited_practice` and `export` were declared seams without an active route; the `export` seam now gates formatted exports implemented in Workstream 8 while raw privacy export stays free.
- Existing learning behavior is concept-based. `/history` is a mistake log. `/review` serves mastered concepts due or decayed under FSRS-6. Two consecutive misses queue the concept and key prerequisites in the persistent remedial queue; a quiz miss queues immediate Study remediation. FSRS currently emits `Again` and `Good`, not `Hard` or `Easy`.
- The landing page and footer were rechecked on `c0e26dd75`. The footer is original generated WebGL/canvas inverse-surface art in `components/Footer.tsx`, not the deleted photo prints. At that commit, Landing, upgrade and README claims for 466 Reasoning exercises, 43 domains, 31 providers, 4,035 concepts, 64 MB uploads and 24-page OCR matched the code; provider counts now say 32 after MartLLM `#1572` was merged. The six unrelated untracked user files must remain untouched.

## Workstream 1: Durable AI turns and replayable streaming

**DeepTutor reference.** `deeptutor/app/service.py` owns submission digests, admission and replacement. `runtime/orchestrator.py` owns capability execution and terminal state. `runtime/stream_bus.py` owns sequenced public events. `runtime/coordination/` and `docs-for-dev/EVENTS_AND_PROGRESS.md` define leases, recovery and the rule that a browser disconnect is not proof of failure.

**Mathua gap and owners.** `internal/server/agent.go`, `internal/server/socratic.go`, `internal/server/ai.go`, `internal/server/extraction_jobs.go`, `internal/jobs` and `internal/storage` have no shared turn lifecycle. `POST /api/agent/ask` is synchronous, has no persisted event cursor and cannot replay or cancel a detached turn.

**Native design.** Add `internal/turns` for submission identity, admission, durable state, event sequencing, leases, fencing, cancellation and recovery. Keep `internal/jobs` for background work with no user-visible turn. Add SQLite and Postgres tables `ai_turns` for owner, workspace, capability, request digest, state, lease and fencing token, cancellation and usage; `ai_turn_events` for monotonic sequence, kind and allowlisted public payload; and `ai_turn_submissions` for idempotency keys and request digests. States are queued, running, completed, failed, cancelled and lost. A final answer event is distinct from the terminal `turn_finished` event because post-turn metadata can arrive after the answer. Duplicate submissions and reconnects never call the model twice. Lease expiry marks a turn lost; a new attempt is explicit and fenced.

**API compatibility.** Add `/api/ai/turns` create and status endpoints, `/api/ai/turns/{id}/events?after=`, `/cancel` and `/reply`. Keep `POST /api/agent/ask` and `/api/socratic/turn` as synchronous compatibility wrappers while internal callers migrate. Every route stays owner-scoped and fail-closed behind the existing auth, kill switch and entitlement middleware stream.

**Tests and acceptance.** Test duplicate and concurrent submissions, reconnect from a cursor, replay after completion, cancellation before and during a model call, lease expiry and stale-worker fencing, worker restart, post-answer metadata, provider timeout, partial output, quota refusal, kill switch and two-worker coordination. Every new table needs SQLite and Postgres parity coverage. Use transaction-scoped locks compatible with PgBouncer.

**Classification.** Free core infrastructure. Never gated.

## Workstream 2: Private model history and allowlisted public evidence

**DeepTutor reference.** `services/session/model_history.py` keeps versioned private `model_turn` records with snapshots, tool calls and results. Public APIs and exports redact them. `ToolEventProjection` separates server-owned public trace metadata from execution arguments and sensitive parameters. Provider usage counters are the evidence for cost and cache claims; fingerprint diagnostics alone are not proof of a cache hit.

**Mathua gap and owners.** `internal/agent` returns model text and citations and `internal/server/agent.go` records a small audit. There is no versioned private model ledger, no public event allowlist and no snapshot or replay policy. `internal/ai` has policy and provider code but not private history storage.

**Native design.** Add `ai_model_turns`, `ai_tool_calls` and `ai_history_snapshots`. Store provider request and response metadata, replay fields, tool calls and results and named context snapshots privately. Public endpoints, events and exports use an allowlist projection that omits hidden reasoning, credentials, private provider fields and sensitive arguments. Sensitive tool arguments such as expected answers are marked at definition and never emitted in traces. Model output cannot alter trace visibility. Compaction keeps a tool call and result together. An interrupted tool gets an explicit unavailable result. A route or provider change drops incompatible replay fields while keeping public evidence. Account and workspace deletion cascades through all private history rows.

**Tests and acceptance.** Redaction tests over public JSON, events, logs and exports; isolation tests across owners and workspaces; deletion cascade tests; compaction and interrupted-tool tests; route-change replay tests; quota and usage attribution tests. Prompt-cache diagnostics stay diagnostic and never replace provider usage counters.

**Classification.** Free core security and privacy infrastructure. Never gated.

## Workstream 3: Tools and capabilities gateway

**DeepTutor reference.** `core/tool_protocol.py` defines `BaseTool`, `ToolDefinition` and `ToolResult`. `core/capability_protocol.py` defines multi-stage capabilities. `agents/_shared/tool_composition.py` owns `ToolMountFlags` and resource predicates. `runtime/registry/` and module manifests own discovery.

**Mathua gap and owners.** `internal/agent` has an immutable read-only registry but `internal/server` chooses tools in request-specific code. MCP, Socratic, Document Q&A and Course Mapper do not share one mount policy. There is no general capability manifest or stage contract.

**Native design.** Add `internal/ai/tools` with an immutable registry, JSON schema validation, argument bounds and server-owned public projections. Add `internal/ai/capabilities` with a manifest, request validation, staged execution, event emission and the existing usage and cost envelope. Add `internal/ai/mount.go` to resolve entitlement, authentication, workspace and document ownership, provider or BYOK chain, MCP grant, kill switch and approval policy at both discovery and dispatch. Migrate `internal/agent` tools and MCP into the same registry. Model Document Q&A and Socratic as capabilities; keep Course Mapper stages on `internal/jobs` or `internal/turns`. Write tools remain proposal-only and apply only through an explicit approval and audit path. Do not copy DeepTutor's dynamic Python module loader or its 24-manifest packaging machinery.

**Tests and acceptance.** Table-driven permission matrix tests across free, Plus, BYOK, MCP grant, workspace and kill-switch states. Assert absent tools are undiscoverable and undeliverable and immutable registries reject duplicate names. Schemas enforce required and nullable fields and bounds. Public projections never expose private arguments. Keep aimlapi discovery behavior covered.

**Classification.** Free core infrastructure. Never gated.

## Workstream 4: Preview, validation and idempotent imports

**DeepTutor reference.** `deeptutor/services/practice/importing.py`, `exam_import.py` and `docs-for-dev/PRACTICE.md` validate an entire upload before commit, return row errors, return the same result for a repeated idempotent request and keep imported source evidence separate from derived review state. Mathua applies the same contract to Course Mapper uploads, extraction, OCR and any future question or playbook import.

**Mathua gap and owners.** Course Mapper has its own upload and extraction routes in `internal/server/course_mapper*.go` and `internal/coursemapper`, while background extraction uses `internal/jobs`. There is no shared persisted preview with checksum and row-level errors or atomic candidate version swap for imports. The OCR behavior is local and must remain local; the two parallel OCR implementations must not diverge.

**Native design.** Add a shared import preview contract and tables `import_previews` and `import_commits`. Store uploaded bytes by checksum with an expiry. Validate every row or page before creating visible records. Return row or page error codes. Commit only when there are no blocking errors. Repeated commits with the same idempotency key return the same receipt. Deduplicate within the learner, workspace or course scope. Keep source evidence distinct from derived state. Publish candidate extraction or map versions atomically and leave the previous queryable version intact until the swap succeeds. Cover OCR enabled, disabled, unavailable and failed states, temp cleanup and `needs_ocr` fallback. The Course Mapper empty-state UI must stay truthful.

**Tests and acceptance.** Invalid row or page blocks commit, preview expiry, retry returns the same receipt, duplicate submissions, concurrent commit, crash before and after pointer swap, old active version remains queryable, archive or upload traversal and size limits, owner scoping with 404 across owners, deletion cascades, retention deletion and SQLite plus Postgres parity. Exercise the stored OCR error behavior in `internal/coursemapper` and `internal/server` without changing user-visible errors accidentally.

**Classification.** Free core import safety. Course Mapper itself remains under the existing `course_mapper` capability. OCR remains local and is not moved behind an external service.

## Workstream 5: Engineering discipline and evidence gates

**DeepTutor reference.** `docs-for-dev/TESTING.md` has a change-to-evidence matrix. `scripts/check_architecture.py` uses a shrink-only `scripts/architecture_baseline.json`. The web side uses dependency-cruiser and generated contracts. Disposable fixtures isolate learner data.

**Mathua gap and owners.** Mathua has strong lesson, documentation and CI checks but no architecture-boundary baseline, no generated frontend API contract check and no single change-to-evidence document. Existing gates include `go test`, `gofmt`, `go vet`, `make lint-go`, `aislop`, web typecheck, lint, vitest, Playwright and many lesson and safety scripts.

**Native design.** Add a Mathua architecture baseline and checker for package boundary rules with shrink-free and explicit growth approval. Generate frontend API types from the Go route and response definitions where practical and add a check that fails when generated contracts drift. Add a change-to-evidence matrix covering backend, storage parity, frontend, browser security and documentation. Keep a deterministic fast suite for local iteration and the full suite in CI. Add SQLite and Postgres parity and fresh disposable data for end-to-end tests.

**Tests and acceptance.** A new boundary violation fails unless the baseline is updated with explicit approval. Removing a baseline entry never requires approval. Generated contract drift fails CI. The new gates run in the existing workflows without weakening current checks.

**Classification.** Free repository engineering infrastructure. Never gated.

## Optional product workstreams

### Workstream 6: Agent-Skills-compatible playbooks

DeepTutor's EduHub stores community skills as a folder with `SKILL.md` and `eduhub.json` and checks imported archives for traversal, size, compression ratio, symlink entries and executable bits. It strips executable bits and always-on flags, normalises frontmatter and writes provenance to a lock file.

Mathua should adapt only the safe format and import gate into `internal/playbooks`. A playbook is read-only reference text. It never becomes system policy, never grants permissions and never executes code. Import uses the Workstream 4 preview, validation, idempotency and provenance contract. The learner or workspace scope is explicit. `/api/playbooks` and a selector in chat or study can present it. Reject traversal, symlinks, zip bombs, malformed YAML, executable bits and self-activating flags. Test cross-user isolation, provenance, deletion and prompt injection resistance.

Classification remains open. Authoring and importing a local skill is a candidate free feature. A hosted curated library could be a Plus candidate if it carries recurring hosting or curation cost and passes the Plus criteria below.

### Workstream 7: Wrong-question review, explicitly limited

DeepTutor documents a daily wrong-question queue with due and overdue counts, a 20-question round cap and SM-2-style cold-start intervals. Mathua rejects that product shape. It turns every historical mistake into recurring daily obligation, measures memory of one failed item rather than concept mastery, duplicates FSRS concept review and the two-miss remedial queue and punishes productive exploration. This review records the rejection as a hard non-goal.

Mathua keeps `/history` as a passive searchable mistake log, keeps `/review` as FSRS-6 concept review and keeps the existing remedial queue. No new wrong-question storage, schedule or reminder is created by this project. A future optional learner-initiated Revisit session may be reviewed separately only if it uses fresh variants of weak or recently missed concepts, has no overdue counter or notifications, has no permanent backlog and is fully skippable. Until that separate review passes, Workstream 7 is not built.

### Workstream 8: Exports

Exports are not a direct DeepTutor feature. They borrow its public and private separation and its durable job discipline. Add `internal/exports` with asynchronous generation through `internal/jobs` or `internal/turns`, owner-scoped signed download tokens, expiry, no-store responses, audit records and deletion. Exports never include private model history, provider tokens, hidden reasoning or sensitive tool arguments.

Raw privacy or account data access remains free. Formatted study history reports, CSV progress summaries and transcript bundles can use the existing `export` capability seam and `ExportsDaily` limit if the owner approves the Plus decision. First verify the current README transcript export claim and existing route behavior. Test free raw export, owner isolation, idempotency, retry, expiry, deletion, audit and leak prevention.

Classification: raw privacy access is free. Formatted exports are a Plus candidate under the existing `export` seam and require owner approval before any `requireCapability` gate is added.

### Workstream 9: Persistent AI memory

DeepTutor's `deeptutor/services/memory/` uses layered recall, snapshots, consolidation, provenance and audit. Mathua memory, if built, lives in `internal/memory` and belongs only to AI experience. It is never mastery evidence and never alters the canonical concept graph.

Store opt-in facts or preferences with provenance, sensitivity class, revision history and last access. Provide view, edit, forget, delete and account deletion cascade. Provider egress is gated by `internal/ai/policy.go` data class and retention rules. Consolidation is idempotent with a deterministic fallback and never stores credentials, private model history or expected answers. `/api/memory` plus a settings view and a clear active-memory indicator expose the controls. Test default-off consent, policy refusal, isolation, edits, deletion cascade, idempotency and no mastery mutation.

Classification: consent, visibility and deletion are free. The memory feature itself is a Plus candidate only if recurring model or storage cost justifies it and the owner approves it. Never charge for forgetting or deleting memory.

### Workstream 10: Interactive HTML learning pages

DeepTutor release 1.8 added interactive HTML pages and EduHub content in chat. Mathua can support versioned owner and workspace artifacts rendered in a sandboxed iframe with `sandbox="allow-scripts"` only. Never grant allow-same-origin, top navigation, forms, popups, downloads, cookies or network access. Apply a strict Content Security Policy, size and time limits, no server-side rendering of learner HTML, explicit ownership, deletion, export metadata and reduced-motion and accessibility support.

Add `/api/pages` and a viewer or generation flow only after the security tests exist: XSS, parent access, fetch blocked, cookie isolation, popup blocked, anchor blocked, oversized input, cross-owner access and deletion cascade. Use Playwright for the browser boundary.

Classification: candidate under Plus if model generation has recurring cost. The sandbox and safe viewing path are free core security and never gated.

## Cross-workstream implementation rules

- Every SQLite schema change must have a matching Postgres change and parity tests. New concurrency code must use transaction-scoped locks safe for PgBouncer.
- Every new route uses existing authentication, owner scoping, cache rules, rate limits, kill switch and fail-closed entitlement patterns. Legacy `/api/agent/ask` and `/api/socratic/turn` remain compatible until callers migrate.
- New storage requires an explicit privacy and retention entry in `docs/mathua-plus-privacy-retention.md` before release. Deletion cascades must cover every new table. Account deletion safeguards remain intact.
- Never add NC content to a paid surface. Never move existing MIT code behind a premium gate. Every Plus route change requires owner approval and explicit pricing and product documentation updates.
- The daily wrong-question queue, overdue counter, notification, permanent wrong-item debt and wrong-item SM-2 scheduler are rejected. Do not add them under another name.
- Every workstream gets a change-to-evidence entry, SQLite and Postgres tests, browser tests where applicable, documentation updates and a rollback or expiry path for partial data.

## Plus classification criteria

Charge only for additive value with variable cost. Never charge for correctness, privacy, security, raw data access or the existing free learning loop. Preserve the MIT boundary for existing code. A candidate must be server-enforced, fail-closed and reversible without deleting learner evidence. It must respect the NC content boundary and have owner approval for price, route and packaging.

Final classification applied on 2026-12-30:

- Workstreams 1 through 5: free core and repository infrastructure. Never Plus.
- Workstream 7 daily wrong-question review: not built.
- Workstream 8 formatted exports: Plus under the existing `export` capability and `ExportsDaily` limit. Raw privacy export at `/api/me/export` stays free.
- Workstream 9 persistent AI memory: free today. Consent, visibility, export and deletion stay free. A hosted or metered memory feature can be reviewed for Plus later if it carries recurring cost.
- Workstream 6 playbooks: local format and import are free. A hosted curated library could be Plus later if curation has real cost.
- Workstream 10 interactive pages: authoring, viewing and the sandbox are free. Model-assisted generation can be reviewed for Plus later if it carries recurring model cost.

The only new plan gate added is the existing `export` seam on `/api/exports`. No free learning route was gated.

## Implementation sequence and gates

1. Phase 0 documentation reconciliation: complete in `33f9cc28e`. It corrected OCR, Reasoning Lab counts, footer status, README banner and generated docs.
2. Phase 1a engineering gates: complete.
3. Phase 1b durable turns: complete.
4. Phase 1c private model history: complete.
5. Phase 1d tools and capabilities gateway: complete.
6. Phase 1e preview imports: complete.
7. Phase 2a playbooks: complete.
8. Phase 2b optional Revisit decision: remains excluded without a separate review.
9. Phase 2c exports: complete.
10. Phase 2d memory: complete.
11. Phase 2e interactive HTML pages: complete.
12. Phase 3 packaging and launch checks: owner pricing decision, privacy and commercial docs, full CI and browser checks.

Each implementation step is complete only when its tests, SQLite and Postgres parity, owner and entitlement checks, deletion checks, documentation updates and existing CI gates pass. No step may reduce the existing free learning experience or introduce the rejected wrong-question reminder.
