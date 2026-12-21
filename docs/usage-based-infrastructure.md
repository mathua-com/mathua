# Usage-based infrastructure and cost control

Status: metering, resource policies, cost reporting and protection are
implemented and deployed to production. Provider billing imports and
provider-native spending alerts remain explicit operator actions.

## Deployment state, verified 2026-12-19

| Component | State |
|---|---|
| Fly production `mathua` | `ams`, 16 web `performance-2x` 4 GB machines configured as an on-demand ceiling with autostop and minimum 1 running, 1 worker `shared-cpu-2x` 2 GB |
| Fly SymPy | `mathua-sympy`, `ams`, 1 `performance-2x` 4 GB scale-to-zero machine, reached over public HTTPS with bearer auth |
| Fly staging | `mathua-staging`, `fra`, 1 web `performance-2x` 4 GB and 1 worker |
| Neon | PostgreSQL 18, Launch plan, production and staging branches |
| Neon compute | Both production and staging endpoints `0.25` to `8` CU max, `pooler_enabled = false`, `suspend_timeout_seconds = 0` |
| Database pool | 20 open and 5 idle per process in production; SQLite uses 8 open connections |
| Background work | Worker process drains outbox, warms leaderboard, generates and delivers notifications and runs extraction jobs |
| AI | Shared provider chain with per-identity and global daily request caps; BYOK records estimated spend |
| Cost visibility | Admin Finance pages at `/admin/billing` and `/admin/billing/costs`; Neon and Upstash usage imported daily by GitHub Actions, while Fly and Cloudflare bills remain manual imports |
| Live provider status | Admin page at `/admin/infrastructure`; read-only Fly, Neon and Upstash metadata; no live provider token env for these variables is configured in production yet |

Fixed costs are dominated by always-running Fly machines, especially the
duplicate staging topology. Variable costs are Neon compute and transfer, AI
tokens, SymPy and extraction CPU, R2 storage and operations, Redis commands,
email and external integration calls. The earlier list-price estimate of about
$380 to $450 per month is an estimate, not a provider invoice. At the full
16-web-machine ceiling if all machines ran continuously, the list-price rate
card would be about $1,056 per month for web machines; the full production
compute ceiling with 8 Neon CU running continuously adds about $701 per month,
plus $79 for worker and SymPy before storage, AI and egress. The autostop
configuration keeps the idle floor near one web machine and minimum Neon
compute instead of that full ceiling.

## Metering design

The hot path records only in-memory sharded counters. A flusher writes bounded
batches every 30 seconds and on graceful shutdown. A store failure restores the
unflushed batch and never fails a learning request. The buffer is bounded by
`MATHUA_METERING_MAX_KEYS` (default 400000) and drops new keys rather than
growing without limit.

Subjects are pseudonymous:

- A registered account uses a keyed digest of its account id.
- A guest or anonymous caller uses a keyed digest of the trusted client
  address. Raw addresses are not stored.
- System rows hold application-wide totals.
- Plan is recorded as `free`, `plus`, `anonymous` or `system`.

The meter records API requests, response bandwidth bytes, AI requests and
provider-reported prompt, output and reasoning tokens, database query count and
execution time, background job count and duration, symbolic grading count and
duration, storage bytes, quota denials and abuse flags. It never stores prompt
text, answers, email addresses or raw IP addresses.

### Tables

All tables are additive and mirrored in SQLite and PostgreSQL:

- `usage_daily`: `(day, subject_kind, subject_hash, plan, metric)` to value.
- `usage_monthly`: the same shape keyed by `YYYY-MM`.
- `usage_gauges`: point-in-time values such as storage bytes.
- `infra_usage_samples`: operator-imported provider usage such as Neon CU
  seconds, Upstash Redis daily and month-to-date snapshots or Fly machine
  hours.
- `infra_billing_records`: operator-imported actual provider billing records.

Existing `ai_usage`, `ai_usage_events` and `product_events` remain in place.

## Resource policies

Policies use the existing `internal/entitlements` resolver. There is no second
subscription or entitlement system. Core learning has no plan quota: lessons,
practice, answers, reviews, quizzes, mastery, spaced repetition, XP, streaks,
history and reports remain Free.

| Resource | Free | Plus |
|---|---|---|
| Shared AI requests | 5 per day, 100 per month | 50 per day, 1000 per month |
| Shared AI tokens | 20,000 per day | 200,000 per day |
| Course Mapper uploads | Capability-gated | 20 per day |
| Course Mapper extraction jobs | Capability-gated | 100 per month |
| Course Mapper AI mapping | Capability-gated | 20 per day, 100 per month |
| Exports | Capability-gated | 20 per day |
| BYOK AI | Not available unless granted | Existing per-connection monthly spending cap |

Every limit is overridable with environment variables using the
`MATHUA_QUOTA_FREE_*` and `MATHUA_QUOTA_PLUS_*` prefixes. Expensive operations
use an atomic reservation transaction in `usage_daily` and `usage_monthly`.
Daily keys reset at UTC midnight and monthly keys reset at the first UTC day of
the month. Exhausted quotas return HTTP 429. A quota-store failure on an
expensive operation returns HTTP 503; ordinary learning routes do not depend on
the quota store.

The global shared AI daily cap remains in force. A shared AI call reserves a
conservative token estimate before the provider call and reconciles the
provider-reported prompt and output tokens afterwards. A failed provider call
releases the reservation.

The shared token ceiling applies to assistant, goal scope, Socratic Tutor,
Course Mapper mapping, the document agent and the shared fallback inside BYOK
routing. BYOK provider calls bypass the shared token ceiling and still record
tokens for reporting.

## User payments and revenue

The admin Finance section has two dedicated pages: `/admin/billing` shows user
payments and revenue, and `/admin/billing/costs` shows infrastructure bills and
resource usage. User payment records live in `billing_transactions` and contain
provider transaction ids, learner link, kind, status, currency and minor-unit
amounts. They never contain card data or a raw provider payload.

- Paddle transaction and approved adjustment webhooks record payment and
  refund facts on the verified webhook path.
- `GET /api/admin/billing/revenue?days=30` returns actual payment totals,
  refunds, chargebacks, fees, net revenue, a daily series, previous-period
  totals, recent records and an estimated MRR based on active or trialing
  subscriptions and the price list.
- The same revenue response carries a read-only `reconciliation` section with
  webhook event outcomes, transaction counts by source and kind/status,
  subscriptions without a recorded payment and factual warnings. The Finance
  revenue page shows this in the "Revenue reconciliation and webhook health"
  card. It reads stored rows only and makes no provider API call.
- Unpaid Paddle ready and draft checkouts are not stored in the Mathua database
  and remain in the Paddle dashboard. Captured payments, approved refunds and
  chargebacks recorded through verified webhooks or operator imports are the
  database totals. A subscription without a recorded payment is a warning to
  check the provider dashboard and reconciliation command, not proof that money
  is missing.
- `POST /api/admin/billing/transactions` imports or backfills one payment,
  refund or chargeback record idempotently.
- Estimated MRR is labelled as an estimate. It is not collected cash.
- Provider-reported payment totals are labelled as actual only when they come
  from a verified webhook or an operator import.

## Cost reporting

Admin routes require the existing admin permission:

- `GET /api/admin/infrastructure?range=30d` returns usage, active users,
  Free versus Plus consumption, AI tokens, database and storage measurements,
  background work, imported provider usage, actual billing records, estimated
  monthly cost and per-user allocation.
- `POST /api/admin/infrastructure/billing` imports an actual provider billing
  record. The body carries provider, period, currency, amount in minor units,
  category, source and an optional note.
- `POST /api/admin/infrastructure/usage` imports a provider usage sample such as
  Neon `compute_cu_seconds` or Fly machine hours.

The response labels three different quantities:

- **Actual provider-reported**: imported billing records. Empty until imported.
- **Estimated**: configured rate card multiplied by measured or configured
  usage. Not a provider invoice.
- **Allocated per user**: estimated total divided by active users. It is an
  allocation, not a provider charge per learner.

The rate card is configured by `MATHUA_COST_*` environment variables. Defaults
are documented list-price estimates and must not be presented as billed
amounts. `MATHUA_MONTHLY_BUDGET_USD` enables the budget-exceeded flag when set
above zero. No default budget is invented; when the variable is unset or zero
the budget section reports `not_configured`.

### Budget burn-down and monthly clarity

The cost report keeps `monthly_budget_usd` and `budget_exceeded` for backward
compatibility and adds `cost.budget_tracking`:

- `configured` and `status`: `not_configured`, `within_budget` or
  `over_budget`.
- `monthly_budget_usd` and `estimated_monthly_usd`: the configured limit and
  the estimated monthly run-rate projection from the rate card and measured or
  imported usage. The projection is not a provider invoice or actual bill.
- `remaining_usd`, `over_budget_usd` and `used_percent`: the projected gap to
  the budget. `remaining_usd` is zero when over budget. `over_budget_usd` is
  zero when within budget.
- `calendar_month`, `month_start`, `month_end`, `days_in_month`,
  `days_elapsed`, `days_remaining` and `calendar_progress_percent`: the current
  UTC month and day-based progress. The Finance costs page labels the budget
  comparison as a projected full-month run rate against the full monthly
  budget, not month-to-date spend or actual invoices; calendar progress is
  shown separately as a reference.
- `imported_records_current_month`: the sum and count of imported provider
  billing records whose periods fall fully inside the current UTC month. It is
  labelled as imported records only rather than complete provider spend. It
  remains separate from the projected run rate.

Month-to-date provider usage snapshots such as Upstash
`month_to_date_billing_usd` stay in `imported_usage` only. They are never summed
into actual provider bills, the budget estimate or the current-month imported
records sum.

Owner actions: set `MATHUA_MONTHLY_BUDGET_USD` to a value approved by the owner
when budget tracking is required. The owner set the production value to `100`
on 2026-12-20, so the production budget card is configured at USD 100 per
month. Import provider invoices or billing records through
`POST /api/admin/infrastructure/billing` for actual provider-reported amounts,
and import provider usage samples for usage that the rate-card estimate cannot
measure. Budget tracking never replaces provider spending alerts or the
provider dashboard.

### Live provider status

The admin page `/admin/infrastructure` shows read-only live provider inventory
from three provider APIs. It is an operations inventory, not a cost report.
The page calls `GET /api/admin/infrastructure/live`, which requires
`admin.access`, accepts only `GET`, returns `Cache-Control: private, no-store`
and writes nothing to the database. It does not change provider resources,
plans or billing settings, and it adds no schema.

The response contains `generated_at`, three notes keys (`scope`, `not_billing`
and `credentials`) and `providers.fly`, `providers.neon` and
`providers.upstash`. Each provider section carries `configured`, `available`,
`error` and only allowlisted metadata fields. A missing credential set produces
HTTP 200 with `configured: false`, `available: false` and empty arrays. The
page renders a Not configured state for each provider.

Provider errors use safe classification codes (`timeout`, `canceled`,
`network_error`, `unauthorized`, `not_found`, `rate_limited`,
`upstream_error`, `http_error`, `invalid_response`, `response_too_large`,
`invalid_configuration` and `partial_failure`) rather than raw provider
response bodies or request URLs.

All provider requests run server-side with a five-second overall timeout and a
four-second per-provider timeout. The three providers fetch concurrently, and
Fly app requests also run concurrently. The browser receives no provider
credentials. Responses omit raw provider payloads and include only the fields
listed below.

Configuration is server-side environment only. No live provider token for
these new variables is configured in the production runtime today, so the page
shows the not-configured state instead of failing.

- **Fly Machines.** Set `MATHUA_LIVE_FLY_TOKEN` to a read-only token. Use an
  organization-scoped or app-scoped read-only token when Fly supports one.
  `MATHUA_LIVE_FLY_APPS` optionally sets a comma-separated app list and
  defaults to `mathua,mathua-sympy`. The server calls
  `GET https://api.machines.dev/v1/apps/{app}/machines` with Bearer
  authentication. Safe fields are machine id, state, region, process group
  from `config.metadata.fly_process_group`, release version from
  `config.metadata.fly_release_version`, image tag as the last path segment and
  guest CPU kind, CPU count and memory when present. The response omits
  machine environment variables, registry hosts and the rest of machine
  metadata. `mathua-sympy` machines classify as role `sympy`. Other apps use
  process groups `web`, `worker` or `other`. Summaries report total, started,
  stopped and other counts plus unique regions, release versions and image tags
  per app and by role. If one Fly app request fails while another succeeds, the
  provider reports `available: true`, an error code of `partial_failure` and the
  failed app row carries its own error code.
- **Neon.** Set `MATHUA_LIVE_NEON_API_KEY` and
  `MATHUA_LIVE_NEON_PROJECT_ID`. `MATHUA_LIVE_NEON_BRANCHES` optionally filters
  the returned endpoints to a comma-separated list of branch ids. The server
  calls `GET https://console.neon.tech/api/v2/projects/{project_id}/endpoints`
  with Bearer authentication. Safe fields are endpoint id, branch id, type,
  current state, region id, autoscaling minimum and maximum CU,
  `suspend_timeout_seconds`, `pooler_enabled` and `disabled`. The response
  omits connection URIs, hosts, passwords and the rest of the endpoint payload.
  The summary reports total, active, suspended and other endpoint counts and
  the minimum and maximum configured CU range. Setting optional
  `MATHUA_LIVE_NEON_ORG_ID` adds a `consumption` object for the returned
  branches. The server calls
  `GET https://console.neon.tech/api/v2/consumption_history/v2/branches` with
  `granularity=hourly` and `metrics=compute_unit_seconds`. The object reports
  the latest complete hourly timeframe, total compute unit seconds, average CU,
  configured maximum CU, utilization permille against that maximum and data
  lag seconds. This metric is provider-reported and delayed, not live CPU
  percentage. Consumption errors use the same safe codes and do not hide the
  endpoint inventory. The response omits branch ids, project ids and raw
  consumption payloads.
- **Upstash Redis.** Use the same `UPSTASH_EMAIL`, `UPSTASH_API_KEY` and
  `UPSTASH_DATABASE_ID` variables as the usage importer. The Developer API key
  is read-only. The server calls
  `GET https://api.upstash.com/v2/redis/database/{id}?credentials=hide` with
  HTTP Basic authentication. Safe fields are database name, database type,
  type, plan, state, region, TLS, max requests limit, max bandwidth, max
  clients, max entry size, budget, eviction and production pack flag when
  present. The response omits REST tokens, the read-only REST token, password,
  account email, endpoint host and raw payload. The owner created a read-only
  Developer API key for the usage importer, but the live status card still
  requires these variables on the Fly app itself; until they are added there,
  the card shows not configured.

Live provider status is separate from imported provider usage, actual provider
bills, estimated costs and per-user allocations. None of the live fields are
stored in `infra_usage_samples` or `infra_billing_records`, and they do not feed
the cost report. Actual provider bills and cost estimates remain on the Finance
pages `/admin/billing` and `/admin/billing/costs`. The automated tests use
`httptest` servers and injected base URLs, never live provider APIs.

### Dashboard history samples

The admin Operations page reads bounded sampled history alongside its live
snapshot. Each web replica writes one process-local sample per minute, and the
worker writes one database aggregate sample per minute with pool usage, outbox
counts and background job counts. Process samples store interval deltas and
derived cache hit rate so a replica restart does not create a false spike.
Rows are retained for 24 hours and returned as 1-hour, 6-hour and 24-hour
buckets.

The Live Infrastructure page records aggregate Fly, Neon and Upstash inventory
counts every 15 minutes using the existing read-only provider requests and
retains 7 days. History rows contain only aggregate counts and state. They do
not store credentials, resource IDs, learner identity or raw provider payloads,
and the sampler does not poll providers more often than every 15 minutes.

### Guarded Neon auto-raise

The worker includes an optional Neon range controller, disabled unless
`MATHUA_NEON_AUTORAISE_ENABLED=1` and a write-capable Neon API key are
configured. It keeps production at `0.25-8` CU normally and temporarily raises
the endpoint to `8-16` CU only after sustained database-capacity pressure.
Only load-shed rejections for database-backed learning API paths count toward
`MATHUA_NEON_AUTORAISE_REJECTION_THRESHOLD` rejections in the lookback window,
defaulting to 25 rejections over 2 minutes. A rejection qualifies only when
successful database query p95 latency is at least
`MATHUA_NEON_AUTORAISE_DB_LATENCY_THRESHOLD_MS`, defaulting to 100 ms. Failed
queries, connection pool exhaustion, application errors and unrelated HTTP
paths do not contribute to the threshold.

The raised range has a hard maximum of 20 minutes, a minimum active period of 2
minutes, a 5 minute quiet period before early restore, a 10 minute cooldown and
a 1 hour monthly raised-time budget. State and budget accrual are persisted in
`neon_autoraise_state` on every controller cycle so a worker restart cannot
reset the monthly budget or lose an active raise. A durable lease, configured
with `MATHUA_NEON_AUTORAISE_LEASE_DURATION` and defaulting to 2 minutes,
serializes controller cycles and rejects stale worker writes. The controller
reads the Neon endpoint before every decision, verifies every PATCH with a GET,
and reconciles persisted state against the actual endpoint range after crashes
or partial transitions. When state or the database is unavailable, the worker
checks the endpoint directly and restores the default range rather than leaving
an elevated range unbounded.

The controller uses `MATHUA_NEON_AUTORAISE_API_KEY`,
`MATHUA_NEON_AUTORAISE_PROJECT_ID` and `MATHUA_NEON_AUTORAISE_ENDPOINT_ID`.
No secret or provider response body is logged. All thresholds and budgets are
configurable with `MATHUA_NEON_AUTORAISE_*` environment variables. Operators
can inspect trigger count, qualifying rejections, observed and configured
ranges, raise and restore outcomes, raised duration, cooldown, remaining monthly
budget, lease state, database query latency and connection pool utilization at
`GET /api/admin/infrastructure/neon-autoraise` with admin access. The response
omits credentials, project IDs and endpoint IDs.

### Import Neon consumption history

`scripts/import_neon_usage.py` imports daily Neon project consumption for
`compute_unit_seconds`, `public_network_transfer_bytes` and
`root_branch_bytes_month` into `infra_usage_samples`. The script runs
`neon api /consumption_history/v2/projects`, so the Neon CLI reads
`NEON_API_KEY` from the environment or the operator's Neon credential profile.
The script does not place the token in the command line and does not print
tokens or connection strings.

1. Set `NEON_ORG_ID` and `NEON_PROJECT_ID`. Use `--org-id` and `--project-id`
   when the environment variables are not set. Repeat `--project-id` or pass a
   comma-separated list to import more than one project.
2. Pass `--from` and `--to` dates in UTC. The command is a dry run by default
   and prints the rows and record hashes without changing a database.
3. Run the same command with `--apply` to insert the rows.

```bash
NEON_ORG_ID=org-example NEON_PROJECT_ID=delicate-dawn-54854667 \
  python3 scripts/import_neon_usage.py --from 2026-12-14 --to 2026-12-19

NEON_ORG_ID=org-example NEON_PROJECT_ID=delicate-dawn-54854667 \
  python3 scripts/import_neon_usage.py --from 2026-12-14 --to 2026-12-19 --apply
```

`--apply` pipes the SQL to `neon psql production -- ...` by default. Use
`--branch` or `--target-project-id` to change the Neon target, or pass
`--psql-command` for another psql-compatible command that reads SQL from
standard input. The insert uses `ON CONFLICT (record_hash) DO NOTHING`, so a
rerun leaves existing rows unchanged. Values for the same metric and timeframe
are summed across projects because `infra_usage_samples` has no project column.

The workflow `.github/workflows/neon-usage-import.yml` runs this import daily at
04:17 UTC and on manual dispatch. It uses the org-scoped GitHub Actions secret
`NEON_API_KEY` and imports the last seven days into production with `--apply`.
Overlapping days are safe because the insert is idempotent. A workflow run
fails without writing if the Neon API key is missing or revoked.

### Import Upstash Redis usage

`scripts/import_upstash_usage.py` imports Upstash Redis usage for one
database into `infra_usage_samples` with `provider='upstash'`,
`resource='redis'` and `source='upstash_developer_api'`. The script calls the
Upstash Developer API over HTTPS with HTTP Basic authentication. It never
prints the account email, API key, Authorization header or raw provider
payload.

The Developer API key is read-only and is created in Upstash Console under
Account > Developer API. The Developer API works only for native Upstash
accounts, not databases created through a marketplace or Fly.io. Repository
secrets `UPSTASH_EMAIL` and `UPSTASH_API_KEY` are configured for the scheduled
import workflow; they are not stored in the Fly runtime.

Credentials and the database id come from the environment. Credentials are
never accepted as command-line arguments:

- `UPSTASH_EMAIL`: Upstash account email, used as the Basic auth username.
- `UPSTASH_API_KEY`: read-only Developer API key.
- `UPSTASH_DATABASE_ID`: Redis database id, or pass `--database-id`.

Dry-run command:

```bash
UPSTASH_EMAIL=owner@example.com UPSTASH_API_KEY=... \
UPSTASH_DATABASE_ID=96ad0856-03b1-4ee7-9666-e81abd0349e1 \
  python3 scripts/import_upstash_usage.py --period 1d
```

The database metadata request always passes `credentials=hide`, so the
response does not carry database passwords or REST tokens. `--period`
accepts `1h`, `3h`, `12h`, `1d`, `3d`, `7d` and `30d` with a default of
`1d`. `30d` also requires `--allow-30d-period` because Upstash offers it only
on Pro and Production Pack databases.

The importer stores documented scalar fields only. It does not convert time
series arrays into rows because their timestamp shape and bucket semantics
are not part of the scalar contract. The mapping is:

| Upstash field | Metric | Unit | Period |
|---|---|---|---|
| `daily_net_commands` | `daily_net_commands` | `commands` | current UTC day |
| `daily_read_requests` | `daily_read_requests` | `requests` | current UTC day |
| `daily_write_requests` | `daily_write_requests` | `requests` | current UTC day |
| `dailybandwidth` | `daily_bandwidth_bytes` | `bytes` | current UTC day |
| `total_monthly_requests` | `month_to_date_requests` | `requests` | month start through today |
| `total_monthly_read_requests` | `month_to_date_read_requests` | `requests` | month start through today |
| `total_monthly_write_requests` | `month_to_date_write_requests` | `requests` | month start through today |
| `total_monthly_bandwidth` | `month_to_date_bandwidth_bytes` | `bytes` | month start through today |
| `total_monthly_storage` | `month_to_date_storage_bytes` | `bytes` | month start through today |
| `total_monthly_billing` | `month_to_date_billing_usd` | `USD` | month start through today |
| `current_storage` | `current_storage_bytes` | `bytes` | current UTC day |

Daily fields are today's running totals and use `period_start` and
`period_end` equal to the current UTC date. Run the import once per UTC day.

Month-to-date fields are cumulative snapshots. They use the first UTC day of
the month as `period_start` and the current UTC day as `period_end`. Do not
sum multiple snapshot rows for the same metric and month.
`total_monthly_billing` is stored only as the `month_to_date_billing_usd`
usage sample. It is never inserted into `infra_billing_records`, so repeated
cumulative snapshots cannot be summed as actual provider billing records.
`current_storage_bytes` is a point-in-time storage snapshot.

The dry run prints the safe database summary (`database_type`, plan, state
and region), the planned rows, skipped malformed or missing fields and raw
field counts, without credentials or owner details. Pass `--apply` to pipe
the deterministic SQL to `neon psql production -- ...`. Use `--branch`,
`--target-project-id` or `--psql-command` to change the target. Apply runs in
one transaction: it replaces rows matching the same provider, resource,
metric, `period_start`, `period_end` and source, then inserts the new
snapshot. A rerun on the same UTC day therefore replaces that day's running
value instead of creating a second row, while historical days and other
sources remain untouched. Repeating with the same values is idempotent.

The workflow `.github/workflows/upstash-usage-import.yml` runs this import
daily at 23:45 UTC and on manual dispatch. It passes the `mathua-redis`
database id and uses repository secrets `UPSTASH_EMAIL`, `UPSTASH_API_KEY`
and `NEON_API_KEY` for the production apply. If any of the three secrets is
missing, the guard prints a warning and skips without failing the run. A
manual dispatch can set `dry_run` to `true` to print the summary without
writing rows.

The schedule runs near the end of the UTC day because Upstash returns the
daily scalar fields as running snapshots for the current day. A rerun after a
value changes replaces that day's snapshot rather than adding a duplicate row.
Never sum cumulative month-to-date snapshots into a bill. The admin cost
report reads imported Upstash rows through its `imported_usage` summary, which
shows the latest value per provider metric, including month-to-date snapshots,
without summing cumulative snapshots into actual provider bills. The Finance
page renders this as a separate imported provider usage table beside actual
bills and estimated costs.

## Protection changes

- Guest tokens carry a guest marker. Ordinary rate limits key registered
  accounts by account id and guests or anonymous callers by trusted client
  address. Minting a fresh guest row no longer resets the bucket.
- Slow AI and extraction requests keep the per-identity limit and gain a
  global `MATHUA_SLOW_MAX_CONCURRENCY` limit (default 16). When shared Redis is
  configured, per-user and global permits are expiring leases in Redis with
  atomic acquire and release scripts, so the limits hold across replicas. A
  Redis error falls back to the bounded in-process guard.
- Repeated HTTP 429 and 403 responses are counted with an atomic fixed-window
  Redis counter when shared Redis is configured and in a bounded local map
  otherwise. Crossing `MATHUA_ABUSE_THRESHOLD` (default 20 in 300 seconds)
  records one abuse flag and metric per identity per window. It does not block
  ordinary learning. Shared rate-limit and guard keys use a domain-separated
  keyed HMAC of the identity derived from the application secret, never a raw
  address, account id or unkeyed hash.
- Redis client operation counters expose attempted, succeeded and error counts
  by fixed command category for `/metrics`, without extra Redis commands.
  `/api/admin/operations` and `/admin/operations` also show the same
  process-local counters. They are client-level operations, exclude other
  replicas and are not provider-billed totals.
- Existing request timeouts, grading deadline, load shedding, database pool
  limits and graceful shutdown remain in force.
- Production web and staging shared one free Upstash database. The key prefix
  keeps cache entries and rate-limit buckets separate, but it does not separate
  the 500,000-command monthly quota. The worker warmed three leaderboard cache
  keys every 25 seconds, which is about 10,400 Redis commands per worker per
  day. With one production worker and one staging worker that is about 622,000
  commands per month before ordinary traffic, enough to exhaust the free
  quota. The worker now warms once at startup only. Public leaderboard
  requests fill and refresh the cache on demand. `MATHUA_LOADTEST=1` and
  `MATHUA_DISABLE_SHARED_REDIS=1` skip shared Redis entirely and use the
  bounded in-memory store, so load tests cannot spend production quota.
- The v797 production boot found the Upstash free quota exhausted
  (`ERR max requests limit exceeded. Limit: 500000, Usage: 500000`) and fell
  back to a bounded in-memory cache. The owner enabled Upstash Pay as You Go,
  and production web and worker machines were restarted: all active production
  machines then logged `cache enabled: Redis connected via REDIS_URL (shared
  cache and distributed rate limits)` with no fresh quota errors. Staging was
  redeployed to the same image and, with `MATHUA_LOADTEST=1`, logged that
  shared Redis is disabled for load-test mode. Upstash charges per command on
  this plan, so command usage needs monitoring. Shared Redis now carries the
  abuse window counters and slow-request concurrency leases across replicas.
  The local trackers remain as bounded fallback when Redis is unavailable.
  Application Redis operation counters and imported provider usage snapshots
  are approximate monitoring. Upstash `INFO` counters sampled from different
  connections were not monotonic, and provider billing usage requires a native
  Upstash Developer API key, which has not been created.
- The worker outbox poll backs off from 250 ms while effects are pending to a
  five-second idle maximum. The hourly prune also compacts stored study
  submission responses older than seven days in bounded batches.
- The notification delivery worker runs once at startup and polls every five
  seconds while due email or push deliveries are claimed, backing off on empty
  or failed passes to a 60-second idle maximum instead of querying every 30
  seconds while idle. A notification created by the generator is observed
  within one minute while the worker is idle.
- `scripts/check_deploy_limits.py` runs before deploy and rejects more than 16
  web replicas, more than one worker or a database connection budget above 400.
  The ceilings are configurable with `MATHUA_MAX_WEB_REPLICAS`,
  `MATHUA_MAX_WORKER_REPLICAS` and `MATHUA_DB_CONNECTION_BUDGET`.

### Cloudflare Worker deploy in CI

The public apex and `www` hostnames are served by Cloudflare Worker `mathua-web`
(`web/next-app/cloudflare/worker.js`, `web/next-app/wrangler.toml`) from the
static export in `web/next-app/out`. A Fly deploy updates the Go origin and does
not update Worker static assets; public policy pages stayed on the old export
on 2026-12-20 until the Worker was redeployed.

The `Deploy to Fly.io` job now includes a guarded Worker deploy after the Fly
rollout. It runs only for a non-documentation push to `main` with
`vars.DEPLOY_ENABLED == 'true'`, the same conditions as the Fly deploy. It
requires three repository secrets:

- `CLOUDFLARE_API_TOKEN`: an account-scoped token with Workers Scripts:Edit and
  Workers Routes:Edit permission plus account and zone read access. It does not
  need billing permission.
- `CLOUDFLARE_ACCOUNT_ID`: the Cloudflare account holding the `mathua.com` zone.
- `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`: the production Paddle.js client token,
  which starts with `live_`. The value is public in the browser bundle but is
  kept as a secret so the production build does not depend on a developer
  checkout.

If any of the three secrets is missing, the guard prints a notice and skips
the Worker steps while the Fly deploy still runs. If a Paddle token is present
without the `live_` prefix, the guard fails the job before either deploy. Once
the secrets exist, the job installs Node 24.22.1, runs `npm ci` and
`npm run build` in `web/next-app` with `NEXT_PUBLIC_SAME_ORIGIN_API=1` and
`NEXT_PUBLIC_PADDLE_ENVIRONMENT=production`, and verifies that the export
exists, contains no e2e stub API URL, contains no draft policy label and
contains the production Paddle client token in a built chunk. It then runs
`./node_modules/.bin/wrangler deploy --keep-vars`. `--keep-vars` is required
because the Worker reads `EDGE_SECRET` from Cloudflare; without it a deploy
removes that secret.

Manual fallback: build `web/next-app` with the production Paddle environment
and token, then run `./node_modules/.bin/wrangler deploy --keep-vars` from
`web/next-app` with an authenticated Wrangler session. Do not build the
production export with a developer's `.env.local` sandbox token.

## Infrastructure defaults and rollout state

Applied to production through `deploy/fly.scale.toml` and the deploy guard:

- Production web: 16 configured machines as the on-demand ceiling, with
  `auto_stop_machines = "stop"`, `auto_start_machines = true` and
  `min_machines_running = 1`.
- Production worker: 1 replica. SymPy: 1 scale-to-zero machine with
  `min_machines_running = 0`. Stopping the machine and requesting
  `https://mathua-sympy.fly.dev/health` from a production web container
  auto-started it in 2.3 to 2.8 seconds; follow-up requests returned in
  0.06 seconds. `.internal` DNS disappears while stopped and private Flycast
  returned a connection reset without waking the machine, so production uses
  the public HTTPS hostname with `SYMPY_AUTH_TOKEN` and `force_https = true`;
  unauthenticated `POST /grade` returns 401. The remote grader uses 2-second
  attempts within a 6-second overall bound and retries only transport errors,
  timeouts, 502 and 504; `Unavailable` still writes no attempt or XP.
- `scripts/check_deploy_limits.py` rejects more than 16 web replicas, more
  than one worker or a database connection budget above 400 unless its ceilings
  are raised.

Staging validation completed:

- Staging is reduced to 1 web machine and 1 worker outside load tests.
  Scale back up for load runs.
- Neon scale-to-zero was validated on 2026-12-19: after manually suspending the
  staging endpoint, the first database-backed request returned HTTP 200 in
  1.19 seconds and the compute restarted. The endpoint timeout was restored to
  `0` (plan default) afterward.
- Fly autostart was validated on 2026-12-19: after stopping the single web
  machine, the first public request started it through the Fly proxy and
  returned HTTP 200 in 7.88 seconds. Follow-up health and database-backed
  requests returned in 0.4 to 0.6 seconds. Staging was restored to 1 web and
  1 worker.

Still pending before changing production defaults:

- Neon production: evaluate `0.25` to `4` CU with scale-to-zero enabled before
  applying a smaller cap. Current range is `0.25` to `8` CU max. On the Launch
  plan, the API rejected `0.25` to `16` CU with `max - min must be <= 8 CU`.
  Reaching the measured 16 CU requires raising the minimum to 8 CU (about $701
  per month at the list-price rate card if continuously active) or changing
  the plan; no production Neon change was made.
- Test transaction pooling in staging before enabling it in production. Keep
  the Go pool at 20 open and 5 idle per process until the connection budget
  shows a need for a change.

## Testing and load tests

Automated tests cover anonymous and authenticated metering, daily and monthly
quota enforcement, quota reset keys, Free and Plus policy differences,
concurrent reservations on SQLite and PostgreSQL when `TEST_POSTGRES_DSN` is
set, metering store failures, guest rate-limit identity, abuse thresholds,
cost estimation, storage and cost report endpoints and deployment ceilings.

Load tests run only against staging. Record requests per second, p50, p95 and
p99 latency, error rate, Neon compute and connections, memory and estimated
cost per test. `docs/capacity-plan.md` records a staging measurement at 100,000
simulated users using 16 web replicas and 16 Neon compute units when all
machines were already active. Production is configured with a 16-web-machine
on-demand ceiling and the current `0.25` to `8` Neon CU max with minimum 1 web
machine. Ten cold-start on-demand staging tests on 2026-12-20 stopped all web
machines
first. The first two runs exposed anchor persistence loss and 409 failures. The
third run on release v811 fixed 409 answers but still had 122 transport
failures, 21 guest HTTP 500s and only three replicas waking. The fourth run on
release v816 woke nine replicas and created all 100,000 guests, but the staging
branch had accumulated 3,049 MB and hit the shared Neon project 3,072 MB storage
limit (`SQLSTATE 53100`), causing 139,443 answer HTTP 500s. The fifth run
confirmed the limit prevented guest creation. After staging-only cleanup to 13
MB, the sixth run had zero answer HTTP 500s and zero HTTP 409s with 183,568 of
199,000 answers succeeding, but 15,432 transport failures, 79 guest HTTP 500s,
421 practice deadline failures and only six web replicas woke. The seventh run
on release v819 used open-loop HTTP/2 with 200,000 scheduled answers: all
100,000 guests and practice batches succeeded, but only 76,096 answers
succeeded, with 76 HTTP 500s, 1,862 HTTP 503s and 123,904 total failures. Its
server logs showed 28 PostgreSQL deadlocks, 36 administrator terminations and 11
shutdowns while Neon compute activation overlapped loading, and its generator
exhausted 28,232 local ephemeral ports. PostgreSQL startup migrations now
serialize baseline DDL once per database under a transaction-scoped advisory lock and
schema baseline version 0 marker instead of running on every replica boot, and
release v820 deployed that fix. The eighth run on release v820 waited for Neon
compute operations and ran 15,000 bounded HTTP/2 answer workers: all 100,000
guests and practice batches succeeded, and 159,932 of 200,000 answers returned
HTTP 200 with zero HTTP 500 or 409 responses, while 5,073 returned HTTP 503 and
34,995 ended in transport failures. Server logs were empty, only six web
replicas woke and transport counters recorded 365,005 HTTP/2 responses with
115,999 TCP dial attempts and 53,178 dial failures, so local connection churn
and port exhaustion in the generator still prevent a capacity result. A forced
HTTP/1.1 attempt failed before creating guests because the cloned transport
still advertised HTTP/2 in TLS ALPN; the harness was corrected to offer only
http/1.1, and the ninth run used it. That run woke up to 14 web replicas, but
answers succeeded only 382,552 times out of 499,360 requests. Of those requests,
20,825 returned HTTP 503 and 95,983 ended without an HTTP response, including
76,146 transport errors (76,140 local `cannot assign requested address`).
Transport counters recorded 350,974 TCP dial attempts and 238,768 failures, and
target dispatch lag reached p50 82.40 s. The
staging measurement also ran fixed 16 CU, and production cannot set a `0.25`
minimum with a 16 CU maximum on the Launch plan. The tenth run used a bounded
HTTP/2 client pool with `-connections 256`, 950 concurrent requests and a 60 s
request timeout, with all 16 web machines stopped before load. All 16 replicas
started. Guest creation and practice prefetch each succeeded 100,000 of 100,000,
and answer submissions succeeded 200,000 of 200,000 with HTTP 200 and zero HTTP
500, 409, 503 or transport failures. All 400,000 responses used 290 TCP dial
attempts with zero dial failures and no HTTP/1.1 fallback, removing the earlier
local port exhaustion. Guest creation finished in 43.40 s (p50 190.41 ms, p99
2,933.66 ms), practice prefetch in 25.43 s (p50 207.88 ms, p99 636.44 ms), and
the two answer waves in 65.06 s at 3,074.31 answers/s with p50 279.49 ms, p95
524.28 ms and p99 681.74 ms. Target dispatch lag was p50 14.27 s and p99 24.77 s
because 950 workers bounded offered concurrency. This closes the controlled
cold-transition gate without request errors. It is below the warm baseline
throughput, so production still needs an approved sizing and monthly cost
decision before claiming 100,000-user capacity. Staging was restored to one web
machine, one worker, a 13 MB empty database and Neon `0.25-8` CU afterward.

The eleventh cold run used the same bounded pool at the current production
Neon `0.25-8` CU range. All 16 replicas started and all 100,000 guest creations
and 100,000 practice prefetches succeeded. Answers succeeded 199,950 of 200,000
with HTTP 200 and 50 returned recoverable HTTP 409 replies, at 1,798.75/s over
111.16 s with p50 378.09 ms, p95 1,446.07 ms and p99 2,444.5 ms. All 400,000
responses used 289 TCP dial attempts with zero failures. Recommendation awaiting
owner approval: keep the 16-web on-demand ceiling and promote production Neon
from `0.25-8` to `8-16` CU. The configured rate-card minimum would rise by about
USD 679 per month to about USD 701 for Neon, with an estimated floor near USD
846 per month and a continuous full-ceiling estimate near USD 2,536 per month
before storage, AI and egress. Staying at `0.25-8` has an estimated floor near
USD 167 and full ceiling near USD 1,836 per month. No production change was made.

## Rollout and rollback

Production rollout completed after staging measurement and owner approval:

1. Storage and server tests ran, including the PostgreSQL parity job.
2. The additive migrations were applied without removing existing columns.
3. AI quota, upload quota, cost import and cost report routes were exercised.
4. The deployment-default guard passed before the production release.

Remaining capacity work is the owner decision on the production Neon
`8-16` CU sizing and monthly cost estimate before production depends on tighter
instance limits. Neon staging cold start
and Fly staging autostart have both been measured and are recorded above.

Production restore drill on 2026-12-19: a temporary Neon branch was created
from production, reached ready, matched production's public schema fingerprint
and matched row counts for six key tables (`answer_submissions` 141,597,
`diagnostic_sessions` 124, `infra_usage_samples` 15, `question_reports` 562,
`students` 41,030 and `usage_daily` 1,167). The temporary branch was deleted.
This restored the current production tip rather than a historical point in
time and did not run an application read test against the restored branch.

Rollback:

- Set `MATHUA_METERING_ENABLED=0` to disable metering and quotas without a
  schema change. The implementation also keeps routes working when the meter is
  nil.
- Revert `deploy/fly.scale.toml` and the deploy count if an elasticity default
  causes a regression.
- Usage and billing tables are additive and can remain in place during a
  rollback.

## Remaining risks

- Fifteen daily samples covering 2026-12-14 through 2026-12-18 were backfilled
  into `infra_usage_samples`. The scheduled workflow now imports the last seven
  days daily, so future periods are covered without an operator command. No
  Neon invoice has been imported yet, and a failed workflow run does not retry
  on its own until the next scheduled run or manual dispatch.
  A `$25/month` notification-only spending threshold is configured with
  suspension disabled; Neon emails org admins at 80% and 100%.
- Fly organization spend alerts are configured at `$50/month`, with warning
  emails at 90% and 100%; it is a notification only and does not cap resources.
- The owner set `MATHUA_MONTHLY_BUDGET_USD=100` in production on 2026-12-20.
  The budget card reports the projected full-month run rate against that
  monthly budget; this is not month-to-date spend or a provider invoice. An
  unset or zero value still reports `not_configured`.
- Revenue reconciliation warnings describe stored rows only. A subscription
  without a recorded payment may need `mathua admin reconcile-paddle-transactions`
  or a webhook check. Unpaid ready and draft Paddle checkouts remain in the
  Paddle dashboard and are not stored in the application database.
- Cloudflare billing and budget-alert APIs returned 403 with the current OAuth
  token scopes. Cloudflare budget alerts and Workers spend policies still need
  an owner-configured Billing token or dashboard action.
- Per-user cost is an allocation by usage, not a metered provider bill.
- Inline extraction and queued extraction jobs both reserve against the monthly
  extraction quota. Course Mapper AI mapping reserves the durable daily and
  monthly mapping quota.
- The outbox drain, outbox prune, leaderboard warmer, notification generator,
  notification delivery and notification retention loops record background job
  counts and durations.
- The storage gauge counts database-backed document and image bytes plus the
  database size. R2 object bytes and provider edge egress still require an
  imported provider usage sample; the app does not call provider billing APIs.
- Cost reporting has deployed admin pages at `/admin/billing` and
  `/admin/billing/costs`.
- The cost estimate includes imported Neon compute samples for covered windows
  and warns when no Neon provider usage sample is present. The estimate also
  does not include R2 object bytes or edge egress until provider usage is
  imported.
- Fly autostop is observed in production with one web machine stopped while the
  other serves traffic. Staging manual-stop autostart was measured at 7.88
  seconds. Production now has 16 web machines configured as an on-demand
  ceiling with minimum 1 running. Nine controlled cold-start tests on staging on 2026-12-20 woke only 3-14 web replicas under the offered traffic. The tenth run used a bounded HTTP/2 pool with `-connections 256` and 950 concurrent requests: all 16 replicas started, all 100,000 guest creations and 100,000 practice prefetches succeeded, and all 200,000 answers returned HTTP 200 with zero 500, 409, 503 or transport failures. All 400,000 responses used 290 TCP dial attempts with zero failures; guest creation took 43.40 s, practice prefetch 25.43 s, and answers ran at 3,074.31/s with p50 279.49 ms, p95 524.28 ms and p99 681.74 ms. The third run on release v811 completed 199,836 of 199,958 answers with zero 409 failures but 122 transport failures and 21 guest HTTP 500s during wake-up. The fourth and fifth runs hit the shared Neon project 3,072 MB storage limit after staging accumulated 3,049 MB and writes failed with SQLSTATE 53100. The Neon Launch project storage limit of 3,072 MB applies across both production and staging branches, so staging load-test data must be truncated between runs; the production branch held 1,531 MB and stayed untouched with no matching errors. After staging-only cleanup to 13 MB, the sixth run had zero answer HTTP 500s and zero HTTP 409s with 183,568 of 199,000 answers succeeding, but still had 15,432 transport failures, 79 guest HTTP 500s, 421 practice deadline failures and only six replicas awake. The seventh run on release v819 returned 76 HTTP 500s, 1,862 HTTP 503s and 123,904 total answer failures, with only 76,096 of 200,000 answers succeeding while Neon compute activation overlapped load and local generator ports were exhausted. PostgreSQL startup migrations now serialize baseline DDL once per database under a session advisory lock and a schema baseline version 0 marker, and release v820 deployed that fix. On an already migrated database, startup now checks the baseline and all versioned data markers before entering the migration lock path, so normal replicas never touch the lock. Pending migrations hold a transaction-scoped advisory lock, which is released on commit or rollback and cannot leak through the transaction pooler. The eighth run on release v820 recorded zero answer HTTP 500s and zero HTTP 409s, with 159,932 of 200,000 answers succeeding, 5,073 HTTP 503s and 34,995 transport failures while only six web replicas woke; its transport counters recorded 365,005 HTTP/2 responses, 115,999 TCP dial attempts and 53,178 dial failures, exposing local connection churn and port exhaustion in the generator. The ninth run on release v820 used the corrected HTTP/1.1 transport and woke up to 14 web replicas, but answers succeeded only 382,552 times out of 499,360 requests, with 20,825 HTTP 503 responses, 95,983 requests producing no HTTP response and 350,974 TCP dial attempts (238,768 failures); target dispatch lag reached p50 82.40 s. The tenth run closed the all-16-replica clean cold-start gate but is below the warm baseline throughput; production still needs an owner-approved sizing and monthly cost decision before claiming 100,000-user capacity. Neon remains `0.25` to `8` CU max on the Launch plan, below the 16 CU measured staging ceiling. A $50 organization spend alert is notification-only and does not cap scale-out cost.
- Shared abuse counters and slow-request leases add one Redis operation per
  refused request and two per slow request (acquire and release) when shared
  Redis is configured. A Redis outage falls back to per-replica local guards
  with throttled warnings, so limits become per replica until Redis returns.
  Crashed replicas stop holding a slow-request permit when its three-minute
  lease TTL expires; a failed release holds capacity until the same expiry.
