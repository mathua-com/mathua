'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import AppShell from '../../../components/app-shell'
import Footer from '../../../components/Footer'
import Loading from '../../../components/Loading'
import { domainColor, domainLabel } from '../../../lib/graphDomains'
import { useTheme } from '../../../hooks/useTheme'
import { getPublicWrappedShare, type WrappedPublicShare } from '../../../lib/wrappedApi'
import {
  cardInputFromPublicShare,
  downloadWrappedCardPng,
  type CardFormat,
  type CardTheme,
} from '../../../lib/wrappedCardCanvas'

function WrappedShareContent() {
  const searchParams = useSearchParams()
  const token = searchParams.get('token') || ''
  const { theme } = useTheme()

  const [share, setShare] = useState<WrappedPublicShare | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Missing Wrapped share token.')
      setLoading(false)
      return
    }
    let active = true
    getPublicWrappedShare(token)
      .then((res) => {
        if (!active) return
        if (!res) setError('This Wrapped share link is invalid or has been revoked.')
        else setShare(res)
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load shared Wrapped card.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token])

  const exportCard = async (format: CardFormat) => {
    if (!share) return
    setExporting(true)
    try {
      const cardTheme: CardTheme = theme === 'light' ? 'light' : 'dark'
      await downloadWrappedCardPng(cardInputFromPublicShare(share), { format, theme: cardTheme })
    } finally {
      setExporting(false)
    }
  }

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-[840px] px-4 sm:px-6 py-8 sm:py-12 pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-12">
        {loading ? (
          <div className="py-12 text-center">
            <Loading label="LOADING WRAPPED SHARE" />
          </div>
        ) : error || !share ? (
          <div className="border border-mathua-border bg-mathua-surface p-8 text-center space-y-3">
            <p className="text-sm text-mathua-muted">{error || 'Share link unavailable.'}</p>
            <Link href="/" className="inline-block font-mono text-xs text-mathua-blue hover:underline">
              ← Back home
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <header className="border border-mathua-border bg-mathua-surface p-6 sm:p-8">
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
                λ Mathua Wrapped · {share.year} · Shared Summary
              </p>
              <h1 className="mt-2 font-serif text-3xl text-mathua-primary">{share.display_name}</h1>
              <p className="mt-1 font-mono text-xs text-mathua-muted">
                {share.level} · UTC {share.window_start.slice(0, 10)} to {share.window_end.slice(0, 10)}
              </p>

              {share.archetype && (
                <div className="mt-5 border border-mathua-blue bg-mathua-blue-faint p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mathua-blue">Learning Identity</p>
                  <p className="mt-1 font-serif text-xl text-mathua-primary">{share.archetype.title}</p>
                  <p className="mt-1 text-xs text-mathua-secondary">{share.archetype.tagline}</p>
                </div>
              )}
            </header>

            {share.headline && (
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border border-mathua-border bg-mathua-surface p-4">
                  <p className="font-mono text-[10px] uppercase text-mathua-muted">Net XP</p>
                  <p className="mt-1 font-serif text-2xl text-mathua-primary">{share.headline.net_xp.toLocaleString()}</p>
                </div>
                <div className="border border-mathua-border bg-mathua-surface p-4">
                  <p className="font-mono text-[10px] uppercase text-mathua-muted">Mastered</p>
                  <p className="mt-1 font-serif text-2xl text-mathua-primary">{share.headline.concepts_mastered.toLocaleString()}</p>
                </div>
                <div className="border border-mathua-border bg-mathua-surface p-4">
                  <p className="font-mono text-[10px] uppercase text-mathua-muted">Best Streak</p>
                  <p className="mt-1 font-serif text-2xl text-mathua-primary">{share.headline.longest_streak_days}d</p>
                </div>
                <div className="border border-mathua-border bg-mathua-surface p-4">
                  <p className="font-mono text-[10px] uppercase text-mathua-muted">Accuracy</p>
                  <p className="mt-1 font-serif text-2xl text-mathua-primary">{share.headline.accuracy_pct}%</p>
                </div>
              </section>
            )}

            {share.domains && share.domains.breakdown.length > 0 && (
              <section className="border border-mathua-border bg-mathua-surface p-6 space-y-3">
                <h2 className="font-mono text-xs uppercase tracking-wider text-mathua-blue">Top Domains</h2>
                {share.domains.breakdown.map((d) => {
                  const maxA = Math.max(1, share.domains?.breakdown[0]?.attempts ?? 1)
                  const pct = Math.max(8, Math.round((d.attempts / maxA) * 100))
                  return (
                    <div key={d.domain} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-mathua-primary">{domainLabel(d.domain)}</span>
                        <span className="font-mono text-mathua-muted">{d.mastered_in_year} mastered</span>
                      </div>
                      <div className="h-2 bg-mathua-surface-elevated">
                        <div
                          className="h-2"
                          style={{ width: `${pct}%`, backgroundColor: domainColor(d.domain, theme === 'light' ? 'light' : 'dark') }}
                        />
                      </div>
                    </div>
                  )
                })}
              </section>
            )}

            {share.competitive && !share.competitive.hidden_by_privacy && (share.competitive.annual_rank > 0 || share.competitive.peak_league_tier) && (
              <section className="border border-mathua-border bg-mathua-surface p-6 space-y-2">
                <h2 className="font-mono text-xs uppercase tracking-wider text-mathua-blue">Competitive Standing</h2>
                <p className="font-serif text-lg text-mathua-primary">
                  {[
                    share.competitive.annual_rank > 0
                      ? `#${share.competitive.annual_rank} of ${share.competitive.cohort_size} (Top ${share.competitive.top_percentile}%)`
                      : null,
                    share.competitive.peak_league_tier ? `Peak ${share.competitive.peak_league_tier.toUpperCase()} League` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-mathua-border pt-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void exportCard('landscape')}
                  className="border border-mathua-blue px-3.5 py-2 font-mono text-xs text-mathua-blue hover:bg-mathua-blue-faint disabled:opacity-50"
                >
                  Download 1200×630 PNG
                </button>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => void exportCard('story')}
                  className="border border-mathua-border px-3.5 py-2 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue disabled:opacity-50"
                >
                  Download 1080×1920 PNG
                </button>
              </div>
              <Link href="/wrapped" className="font-mono text-xs text-mathua-blue hover:underline">
                View your own Wrapped →
              </Link>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </AppShell>
  )
}

export default function WrappedSharePage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="py-16 text-center">
            <Loading label="LOADING WRAPPED SHARE" />
          </div>
        </AppShell>
      }
    >
      <WrappedShareContent />
    </Suspense>
  )
}
