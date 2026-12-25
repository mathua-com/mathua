'use client'

import { useCallback, useEffect, useState } from 'react'
import AdminShell from '@/components/admin/AdminShell'
import Loading from '@/components/Loading'
import SectionHeader from '@/components/SectionHeader'
import WrappedDeck from '@/components/wrapped/WrappedDeck'
import { useAdminMe } from '@/hooks/useAdminMe'
import { getErrorMessage } from '@/lib/api'
import {
  freezeAdminWrapped,
  getAdminWrapped,
  previewAdminWrapped,
  publishAdminWrapped,
  runAdminLeaderboardSnapshot,
  type AdminLeaderboardSnapshotResult,
  type AdminWrappedOverview,
  type WrappedPayload,
} from '@/lib/wrappedApi'

function formatTimestamp(value?: string): string {
  if (!value) return 'Not yet recorded'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
}

export default function AdminWrappedPage() {
  const { can, loading: meLoading } = useAdminMe()
  const [year, setYear] = useState(2026)
  const [overview, setOverview] = useState<AdminWrappedOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')
  const [busyAction, setBusyAction] = useState<string | null>(null)
  const [confirmRefreeze, setConfirmRefreeze] = useState(false)
  const [snapshotResult, setSnapshotResult] = useState<AdminLeaderboardSnapshotResult | null>(null)

  const [previewQuery, setPreviewQuery] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [previewResult, setPreviewResult] = useState<{ student_id: string; wrapped: WrappedPayload } | null>(null)

  const load = useCallback(async (targetYear: number) => {
    setLoading(true)
    setError('')
    try {
      const data = await getAdminWrapped(targetYear)
      setOverview(data)
    } catch (e) {
      setError(getErrorMessage(e))
      setOverview(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!meLoading) void load(year)
  }, [load, meLoading, year])

  const canManage = can('content.manage')
  const campaign = overview?.campaign ?? null
  const isFrozen = campaign !== null && (campaign.status === 'frozen' || campaign.status === 'published')
  const isPublished = campaign?.status === 'published'

  const handleFreeze = async (refreeze: boolean) => {
    setBusyAction(refreeze ? 'refreeze' : 'freeze')
    setError('')
    setStatusMessage('')
    try {
      const res = await freezeAdminWrapped(year, refreeze)
      setConfirmRefreeze(false)
      setStatusMessage(
        `Frozen ${year} at v${res.campaign.calculation_version}: ${res.ranked_learners} ranked learners, ${res.eligible_learners} eligible and ${res.annual_titles_awarded} annual title(s) awarded.`
      )
      await load(year)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setBusyAction(null)
    }
  }

  const handleTogglePublish = async () => {
    setBusyAction('publish')
    setError('')
    setStatusMessage('')
    try {
      const nextPublished = !isPublished
      await publishAdminWrapped(year, nextPublished)
      setStatusMessage(
        nextPublished
          ? `Mathua Wrapped ${year} is now published for learners.`
          : `Mathua Wrapped ${year} was unpublished and returned to frozen state.`
      )
      await load(year)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setBusyAction(null)
    }
  }

  const handleRunLeaderboardSnapshot = async () => {
    setBusyAction('snapshot')
    setError('')
    setStatusMessage('')
    try {
      const res = await runAdminLeaderboardSnapshot()
      setSnapshotResult(res)
      setStatusMessage(
        `Recorded ${res.snapshots_inserted} leaderboard snapshots for ${res.snapshot_date} and awarded ${res.titles_awarded} title(s).`
      )
      await load(year)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setBusyAction(null)
    }
  }

  const handlePreview = async (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = previewQuery.trim()
    if (!trimmed) {
      setPreviewError('Enter a student ID, username or email to preview.')
      return
    }
    setPreviewLoading(true)
    setPreviewError('')
    try {
      const res = await previewAdminWrapped(year, trimmed)
      setPreviewResult({ student_id: res.student_id, wrapped: res.wrapped })
    } catch (e) {
      setPreviewError(getErrorMessage(e))
      setPreviewResult(null)
    } finally {
      setPreviewLoading(false)
    }
  }

  const selectableYears = Array.from(
    new Set([2026, 2025, ...(overview?.campaigns.map((c) => c.year) ?? [])])
  ).sort((a, b) => b - a)

  return (
    <AdminShell>
      <main className="mx-auto w-full max-w-[1200px] min-w-0 px-4 sm:px-6 py-8 sm:py-12 overflow-x-hidden">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeader label="Administration" title="Mathua Wrapped" />
          <div className="mb-6 flex items-center gap-2">
            <label htmlFor="wrapped-year-select" className="font-mono text-[11px] uppercase tracking-wider text-mathua-muted">
              Campaign year
            </label>
            <select
              id="wrapped-year-select"
              value={year}
              onChange={(e) => {
                setYear(Number(e.target.value))
                setConfirmRefreeze(false)
                setPreviewResult(null)
                setStatusMessage('')
              }}
              className="border border-mathua-border bg-mathua-code px-3 h-9 font-mono text-xs text-mathua-primary"
            >
              {selectableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <p role="alert" className="mb-4 border border-mathua-red bg-mathua-surface p-4 font-mono text-xs text-mathua-red">
            {error}
          </p>
        )}

        {statusMessage && (
          <p role="status" className="mb-4 border border-mathua-green bg-mathua-surface p-4 font-mono text-xs text-mathua-green">
            {statusMessage}
          </p>
        )}

        {loading && <Loading label="LOADING WRAPPED STATUS" />}

        {!loading && overview && (
          <div className="space-y-6">
            <section className="border border-mathua-border bg-mathua-surface p-5" aria-labelledby="campaign-heading">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 id="campaign-heading" className="font-mono text-xs uppercase tracking-wider text-mathua-muted">
                    Campaign status · {overview.year}
                  </h2>
                  <p className="mt-2 font-mono text-lg text-mathua-primary">
                    {campaign ? campaign.status.toUpperCase() : 'UNINITIALIZED'}
                    {campaign ? ` · v${campaign.calculation_version}` : ''}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-mathua-secondary">
                    UTC window:{' '}
                    {campaign
                      ? `${formatTimestamp(campaign.window_start)} → ${formatTimestamp(campaign.window_end)}`
                      : `${overview.year}-01-01 00:00:00 UTC → ${overview.year + 1}-01-01 00:00:00 UTC`}
                  </p>
                  {campaign?.frozen_at && (
                    <p className="mt-1 font-mono text-[11px] text-mathua-muted">
                      Frozen {formatTimestamp(campaign.frozen_at)}
                      {campaign.frozen_by ? ` by ${campaign.frozen_by}` : ''}
                    </p>
                  )}
                  {campaign?.published_at && (
                    <p className="mt-1 font-mono text-[11px] text-mathua-muted">
                      Published {formatTimestamp(campaign.published_at)}
                      {campaign.published_by ? ` by ${campaign.published_by}` : ''}
                    </p>
                  )}
                </div>

                {canManage ? (
                  <div className="flex flex-wrap items-center gap-2">
                    {!isFrozen ? (
                      <button
                        type="button"
                        onClick={() => void handleFreeze(false)}
                        disabled={busyAction !== null}
                        className="border border-mathua-blue bg-mathua-blue px-3 h-10 font-mono text-xs text-white disabled:opacity-50"
                      >
                        {busyAction === 'freeze' ? 'Freezing...' : `Freeze ${overview.year}`}
                      </button>
                    ) : !confirmRefreeze ? (
                      <button
                        type="button"
                        onClick={() => setConfirmRefreeze(true)}
                        disabled={busyAction !== null}
                        className="border border-mathua-border px-3 h-10 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
                      >
                        Re-freeze (bump version)
                      </button>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 border border-mathua-yellow bg-mathua-bg px-3 py-2">
                        <span className="font-mono text-[11px] text-mathua-primary">
                          Bump to v{(campaign?.calculation_version ?? 0) + 1} and recompute cohort?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleFreeze(true)}
                          disabled={busyAction !== null}
                          className="border border-mathua-blue bg-mathua-blue px-2.5 h-8 font-mono text-[11px] text-white disabled:opacity-50"
                        >
                          {busyAction === 'refreeze' ? 'Re-freezing...' : 'Confirm re-freeze'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRefreeze(false)}
                          className="border border-mathua-border px-2.5 h-8 font-mono text-[11px] text-mathua-secondary"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleTogglePublish()}
                      disabled={!isFrozen || busyAction !== null}
                      className="border border-mathua-border px-3 h-10 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-40"
                    >
                      {busyAction === 'publish'
                        ? 'Updating...'
                        : isPublished
                          ? 'Unpublish'
                          : 'Publish to learners'}
                    </button>
                  </div>
                ) : (
                  <p className="font-mono text-[11px] text-mathua-muted">
                    Read-only access: freezing, publishing and snapshot runs require content.manage.
                  </p>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="border border-mathua-border bg-mathua-surface p-5">
                <h2 className="font-mono text-xs uppercase tracking-wider text-mathua-muted">
                  Snapshot coverage
                </h2>
                <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Snapshots</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.total_snapshots}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Full tier</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.full_count}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Light tier</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.light_count}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Ineligible</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.ineligible_count}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Guest recaps</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.guest_count}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Active shares</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.shared_count}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Version</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">v{overview.coverage.current_version}</dd>
                  </div>
                  <div className="border border-mathua-border bg-mathua-bg p-3">
                    <dt className="font-mono text-[10px] uppercase text-mathua-muted">Stale rows</dt>
                    <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.coverage.stale_version_rows}</dd>
                  </div>
                </dl>
              </div>

              <div className="border border-mathua-border bg-mathua-surface p-5">
                <h2 className="font-mono text-xs uppercase tracking-wider text-mathua-muted">
                  Cohort distribution (registered students)
                </h2>
                {overview.cohort ? (
                  <div className="mt-4 space-y-3">
                    <dl className="grid grid-cols-3 gap-3">
                      <div className="border border-mathua-border bg-mathua-bg p-3">
                        <dt className="font-mono text-[10px] uppercase text-mathua-muted">Eligible</dt>
                        <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.cohort.eligible_learners}</dd>
                      </div>
                      <div className="border border-mathua-border bg-mathua-bg p-3">
                        <dt className="font-mono text-[10px] uppercase text-mathua-muted">Active</dt>
                        <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.cohort.active_learners}</dd>
                      </div>
                      <div className="border border-mathua-border bg-mathua-bg p-3">
                        <dt className="font-mono text-[10px] uppercase text-mathua-muted">Ranked (XP &gt; 0)</dt>
                        <dd className="mt-1 font-mono text-lg text-mathua-primary">{overview.cohort.ranked_learners}</dd>
                      </div>
                    </dl>
                    <p className="font-mono text-xs text-mathua-secondary">
                      XP percentiles · P50 {overview.cohort.median_xp.toLocaleString()} · P75 {overview.cohort.p75_xp.toLocaleString()} · P90 {overview.cohort.p90_xp.toLocaleString()} · P95 {overview.cohort.p95_xp.toLocaleString()} · P99 {overview.cohort.p99_xp.toLocaleString()}
                    </p>
                    <p className="font-mono text-[11px] text-mathua-muted">
                      Platform totals: {overview.cohort.total_platform_attempts.toLocaleString()} attempts · {overview.cohort.total_platform_xp.toLocaleString()} XP · {overview.cohort.total_platform_mastered.toLocaleString()} concepts mastered. Guests and staff are excluded from cohort denominators.
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-mathua-secondary">
                    Freeze {overview.year} to lock cohort percentiles and annual rankings.
                  </p>
                )}
              </div>
            </section>

            <section className="border border-mathua-border bg-mathua-surface p-5" aria-labelledby="leaderboard-history-heading">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 id="leaderboard-history-heading" className="font-mono text-xs uppercase tracking-wider text-mathua-muted">
                    Leaderboard history &amp; permanent titles
                  </h2>
                  <p className="mt-2 font-mono text-xs text-mathua-primary">
                    Snapshot instrumentation started:{' '}
                    <span className="text-mathua-secondary">
                      {overview.leaderboard_history.started_at
                        ? formatTimestamp(overview.leaderboard_history.started_at)
                        : 'Not started yet'}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-mathua-muted">
                    Daily UTC snapshots record standard competition rankings (1, 1, 3) with shared titles at rank 1. Leadership durations are never fabricated prior to instrumentation start.
                  </p>
                </div>

                {canManage && (
                  <button
                    type="button"
                    onClick={() => void handleRunLeaderboardSnapshot()}
                    disabled={busyAction !== null}
                    className="border border-mathua-border px-3 h-10 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
                  >
                    {busyAction === 'snapshot' ? 'Recording snapshot...' : 'Run daily snapshot now'}
                  </button>
                )}
              </div>

              {snapshotResult && (
                <p className="mt-3 border border-mathua-border bg-mathua-bg px-3 py-2 font-mono text-[11px] text-mathua-secondary">
                  Last manual run ({snapshotResult.snapshot_date}): {snapshotResult.snapshots_inserted} snapshot rows inserted, {snapshotResult.titles_awarded} titles awarded.
                </p>
              )}

              {overview.leaderboard_history.records.length > 0 && (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full border-collapse text-left font-mono text-xs">
                    <thead>
                      <tr className="border-b border-mathua-border text-[10px] uppercase text-mathua-muted">
                        <th className="py-2 pr-4">Record</th>
                        <th className="py-2 pr-4">Scope</th>
                        <th className="py-2 pr-4">Board</th>
                        <th className="py-2 pr-4">Period</th>
                        <th className="py-2 pr-4">Value</th>
                        <th className="py-2">Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {overview.leaderboard_history.records.map((rec) => (
                        <tr key={rec.record_key} className="border-b border-mathua-border text-mathua-secondary">
                          <td className="py-2 pr-4 text-mathua-primary">{rec.record_key}</td>
                          <td className="py-2 pr-4">{rec.scope}</td>
                          <td className="py-2 pr-4">{rec.board_kind || '—'}</td>
                          <td className="py-2 pr-4">{rec.period_key || '—'}</td>
                          <td className="py-2 pr-4 text-mathua-primary">{rec.metric_value.toLocaleString()}</td>
                          <td className="py-2 text-mathua-muted">{formatTimestamp(rec.updated_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="border border-mathua-border bg-mathua-surface p-5" aria-labelledby="qa-preview-heading">
              <h2 id="qa-preview-heading" className="font-mono text-xs uppercase tracking-wider text-mathua-muted">
                Learner QA preview
              </h2>
              <p className="mt-1 text-xs text-mathua-secondary">
                Inspect how any learner&apos;s {overview.year} Wrapped renders before publishing. Read-only: previewing never mutates snapshots or share links.
              </p>

              <form onSubmit={(e) => void handlePreview(e)} className="mt-4 flex flex-wrap gap-2">
                <label htmlFor="wrapped-preview-query" className="sr-only">
                  Learner ID, username or email
                </label>
                <input
                  id="wrapped-preview-query"
                  value={previewQuery}
                  onChange={(e) => setPreviewQuery(e.target.value)}
                  placeholder="Student ID, username or email"
                  className="min-w-[260px] flex-1 border border-mathua-border bg-mathua-code px-3 h-10 font-mono text-xs text-mathua-primary"
                />
                <button
                  type="submit"
                  disabled={previewLoading}
                  className="border border-mathua-blue bg-mathua-blue px-4 h-10 font-mono text-xs text-white disabled:opacity-50"
                >
                  {previewLoading ? 'Loading preview...' : 'Preview learner'}
                </button>
              </form>

              {previewError && (
                <p role="alert" className="mt-3 border border-mathua-red bg-mathua-bg p-3 font-mono text-xs text-mathua-red">
                  {previewError}
                </p>
              )}

              {previewResult && (
                <div className="mt-6 border-t border-mathua-border pt-6">
                  <p className="mb-4 font-mono text-[11px] uppercase tracking-wider text-mathua-muted">
                    Previewing student {previewResult.student_id} · tier {previewResult.wrapped.eligibility} · privacy {previewResult.wrapped.identity.leaderboard_privacy}
                  </p>
                  <WrappedDeck payload={previewResult.wrapped} readOnlyPreview />
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </AdminShell>
  )
}
