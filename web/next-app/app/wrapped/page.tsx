'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import AppShell from '../../components/app-shell'
import Footer from '../../components/Footer'
import Loading from '../../components/Loading'
import WrappedDeck from '../../components/wrapped/WrappedDeck'
import { getConfig } from '../../lib/api'
import { ensureGuestToken, isLoggedIn } from '../../lib/auth'
import { buildDemoWrappedPayload } from '../../lib/wrappedDemoData'
import {
  getLeaderboardHistory,
  getWrapped,
  type LeaderboardHistoryResponse,
  type WrappedPayload,
  type WrappedResponse,
} from '../../lib/wrappedApi'

function WrappedPageContent() {
  const searchParams = useSearchParams()
  const isDemo = searchParams.get('demo') === '1'
  const rawYear = searchParams.get('year')
  const explicitYear = rawYear ? Number.parseInt(rawYear, 10) : NaN
  const hasExplicitYear = Number.isFinite(explicitYear) && explicitYear >= 2024 && explicitYear <= 2100

  const [resolvedYear, setResolvedYear] = useState<number>(hasExplicitYear ? explicitYear : 2026)
  const [data, setData] = useState<WrappedResponse | null>(null)
  const [previousPayload, setPreviousPayload] = useState<WrappedPayload | null>(null)
  const [history, setHistory] = useState<LeaderboardHistoryResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    const run = async () => {
      setLoading(true)
      setError('')
      setPreviousPayload(null)
      if (isDemo) {
        const demoYear = hasExplicitYear ? explicitYear : 2026
        setResolvedYear(demoYear)
        const demo = buildDemoWrappedPayload(demoYear)
        if (active) {
          setData({ available: true, year: demoYear, status: 'published', wrapped: demo.payload, share: demo.share })
          setLoading(false)
        }
        return
      }
      try {
        // Unclaimed guests mint or reuse their guest bearer automatically so they can
        // view their own eligible Light/Full recap without forced signup.
        if (!isLoggedIn()) {
          await ensureGuestToken()
        }
        const cfg = await getConfig().catch(() => null)
        const targetYear = hasExplicitYear
          ? explicitYear
          : cfg?.wrapped_featured_year ||
            (cfg?.wrapped_published_years && cfg.wrapped_published_years.length > 0
              ? cfg.wrapped_published_years[0]
              : Math.max(2026, new Date().getUTCFullYear()))
        if (!active) return
        setResolvedYear(targetYear)

        const res = await getWrapped(targetYear)
        if (!active) return
        setData(res)
        if (isLoggedIn()) {
          getLeaderboardHistory()
            .then((h) => {
              if (active) setHistory(h)
            })
            .catch(() => {})
        }
        // Automatically load previous published year (when available) to unlock Year-over-Year comparison.
        const publishedYears = cfg?.wrapped_published_years ?? []
        const prevYear = publishedYears.find((y) => y < targetYear)
        if (prevYear && res.available) {
          getWrapped(prevYear)
            .then((prevRes) => {
              if (active && prevRes.available && prevRes.wrapped && prevRes.wrapped.eligibility !== 'ineligible') {
                setPreviousPayload(prevRes.wrapped)
              }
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
  }, [explicitYear, hasExplicitYear, isDemo])

  const year = resolvedYear

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-container px-4 sm:px-6 py-8 sm:py-10 pb-[calc(112px+env(safe-area-inset-bottom))] lg:pb-12">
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
          <div className="mx-auto max-w-[680px] border border-mathua-border bg-mathua-surface p-8 text-center space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mathua-blue">
              Mathua Wrapped · {year}
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl text-mathua-primary">
              {data?.status === 'draft' ? 'Snapshots frozen — publishing soon' : `Mathua Wrapped ${year} is coming soon`}
            </h1>
            <p className="text-sm text-mathua-secondary leading-relaxed">
              {data?.status === 'draft'
                ? `Your ${year} UTC statistics have been frozen for final verification. Check back shortly once the edition opens.`
                : `The ${year} Mathua Wrapped edition has not been published yet. Every verified attempt, mastered concept and FSRS review you complete in ${year} UTC will count toward your recap.`}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link
                href="/learn"
                className="border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover"
              >
                Continue learning
              </Link>
              <Link
                href="/diagnose"
                className="border border-mathua-border px-4 py-2 font-mono text-xs text-mathua-primary hover:border-mathua-blue hover:text-mathua-blue"
              >
                Take diagnostic
              </Link>
              <Link
                href={`/wrapped?demo=1&year=${year}`}
                className="border border-mathua-border px-4 py-2 font-mono text-xs text-mathua-blue hover:border-mathua-blue"
              >
                Watch a demo →
              </Link>
              <Link
                href="/profile"
                className="border border-mathua-border px-4 py-2 font-mono text-xs text-mathua-secondary hover:border-mathua-blue hover:text-mathua-blue"
              >
                ← Return to profile
              </Link>
            </div>
          </div>
        ) : (
          <WrappedDeck
            payload={data.wrapped}
            previousPayload={previousPayload}
            share={data.share}
            history={history}
            isDemo={isDemo}
            readOnlyPreview={isDemo}
          />
        )}
      </div>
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
