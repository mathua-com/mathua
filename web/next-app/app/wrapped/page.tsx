'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import AppShell from '../../components/app-shell'
import Footer from '../../components/Footer'
import Loading from '../../components/Loading'
import WrappedDeck from '../../components/wrapped/WrappedDeck'
import { ensureGuestToken, isLoggedIn } from '../../lib/auth'
import {
  getLeaderboardHistory,
  getWrapped,
  type LeaderboardHistoryResponse,
  type WrappedResponse,
} from '../../lib/wrappedApi'

function WrappedPageContent() {
  const searchParams = useSearchParams()
  const rawYear = searchParams.get('year')
  const parsedYear = rawYear ? Number.parseInt(rawYear, 10) : 2026
  const year = Number.isFinite(parsedYear) && parsedYear >= 2024 && parsedYear <= 2100 ? parsedYear : 2026

  const [data, setData] = useState<WrappedResponse | null>(null)
  const [history, setHistory] = useState<LeaderboardHistoryResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const run = async () => {
      setLoading(true)
      setError('')
      try {
        // Unclaimed guests mint or reuse their guest bearer automatically so they can
        // view their own eligible Light/Full recap without forced signup.
        if (!isLoggedIn()) {
          await ensureGuestToken()
        }
        const res = await getWrapped(year)
        if (!active) return
        setData(res)
        if (isLoggedIn()) {
          getLeaderboardHistory()
            .then((h) => {
              if (active) setHistory(h)
            })
            .catch(() => {})
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load Mathua Wrapped')
      } finally {
        if (active) setLoading(false)
      }
    }
    void run()
    return () => {
      active = false
    }
  }, [year])

  return (
    <AppShell>
      <main className="mx-auto w-full max-w-container px-4 sm:px-6 py-8 sm:py-10 pb-[calc(88px+env(safe-area-inset-bottom))] lg:pb-12">
        {loading ? (
          <div className="py-12 text-center">
            <Loading label="LOADING WRAPPED" />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-[640px] border border-mathua-border bg-mathua-surface p-6 text-center space-y-3">
            <p className="font-mono text-xs text-mathua-red">{error}</p>
            <Link href="/profile" className="inline-block font-mono text-xs text-mathua-blue hover:underline">
              ← Back to profile
            </Link>
          </div>
        ) : !data || !data.available || !data.wrapped ? (
          <div className="mx-auto max-w-[680px] border border-mathua-border bg-mathua-surface p-8 text-center space-y-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
              Mathua Wrapped · {year}
            </p>
            <h1 className="font-serif text-2xl text-mathua-primary">Not published yet</h1>
            <p className="text-sm text-mathua-secondary">
              The {year} Mathua Wrapped edition has not been published yet. Keep building your mastery and check back
              once the season closes.
            </p>
            <Link href="/profile" className="inline-block pt-2 font-mono text-xs text-mathua-blue hover:underline">
              ← Return to profile
            </Link>
          </div>
        ) : (
          <WrappedDeck payload={data.wrapped} share={data.share} history={history} />
        )}
      </main>
      <Footer />
    </AppShell>
  )
}

export default function WrappedPage() {
  return (
    <Suspense
      fallback={
        <AppShell>
          <div className="py-16 text-center">
            <Loading label="LOADING WRAPPED" />
          </div>
        </AppShell>
      }
    >
      <WrappedPageContent />
    </Suspense>
  )
}
