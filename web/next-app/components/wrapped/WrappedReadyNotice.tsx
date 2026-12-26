'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Close, Trophy } from '../icons'
import { useWrappedNoticePending } from '../../lib/wrappedNotice'

const QUIET_BANNER_PREFIXES = [
  '/wrapped',
  '/profile',
  '/admin',
  '/login',
  '/onboard',
  '/diagnose',
  '/session',
  '/timed-quiz',
]

interface WrappedReadyNoticeProps {
  year: number
  variant: 'banner' | 'card'
}

/**
 * Seasonal "Wrapped is ready" discovery surface:
 * - `banner`: slim 1-line strip across learning/browsing pages in AppShell so
 *   learners who never visit /profile still know immediately.
 * - `card`: editorial "sealed card" hero at the top of /profile.
 *
 * Both stay visible until the learner opens Wrapped or explicitly clears the
 * notice, and stay synchronized across pages.
 */
export default function WrappedReadyNotice({ year, variant }: WrappedReadyNoticeProps) {
  const pathname = usePathname() || ''
  const { pending, dismiss, markOpened } = useWrappedNoticePending(year)

  if (year <= 0 || !pending) return null

  if (variant === 'banner') {
    if (QUIET_BANNER_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'))) {
      return null
    }
    return (
      <div
        role="region"
        aria-label={`Mathua Wrapped ${year} announcement`}
        className="w-full border-b border-mathua-blue bg-mathua-blue-faint px-4 sm:px-6 py-2.5"
      >
        <div className="mx-auto flex max-w-container flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0 bg-mathua-blue px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
              λ {year}
            </span>
            <p className="text-xs text-mathua-primary truncate">
              Your {year} Mathua Wrapped is ready — unwrap your cards and share your year.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={`/wrapped?year=${year}`}
              onClick={markOpened}
              className="border border-mathua-blue bg-mathua-blue px-3 py-1 font-mono text-[11px] text-white hover:bg-mathua-blue-hover"
            >
              Unwrap {year} →
            </Link>
            <button
              type="button"
              onClick={dismiss}
              aria-label={`Dismiss Mathua Wrapped ${year} banner`}
              className="flex h-7 w-7 items-center justify-center border border-mathua-border bg-mathua-surface text-mathua-muted hover:border-mathua-blue hover:text-mathua-primary"
            >
              <Close size={13} />
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <section
      aria-label={`Mathua Wrapped ${year} ready`}
      className="mb-6 border-2 border-mathua-blue bg-mathua-surface p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 bg-mathua-blue px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              <Trophy size={12} />
              <span>WRAPPED {year}</span>
            </span>
            <span className="font-mono text-[11px] text-mathua-muted">Ready to unwrap</span>
          </div>
          <h2 className="font-serif text-xl sm:text-2xl text-mathua-primary">
            Your {year} Mathua Wrapped is ready.
          </h2>
          <p className="text-xs sm:text-sm text-mathua-secondary max-w-[56ch] leading-relaxed">
            Explore your 3D learning skyline, consistency map, mathematical identity and next frontier — then share a card to help new learners discover Mathua.
          </p>
          <div className="pt-1 flex flex-wrap items-center gap-2.5">
            <Link
              href={`/wrapped?year=${year}`}
              onClick={markOpened}
              className="border border-mathua-blue bg-mathua-blue px-4 py-2 font-mono text-xs text-white hover:bg-mathua-blue-hover"
            >
              Unwrap {year} →
            </Link>
            <button
              type="button"
              onClick={dismiss}
              className="border border-mathua-border px-3.5 py-2 font-mono text-xs text-mathua-muted hover:border-mathua-blue hover:text-mathua-primary"
            >
              Clear notice
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label={`Clear Mathua Wrapped ${year} card`}
          className="shrink-0 flex h-8 w-8 items-center justify-center border border-mathua-border text-mathua-muted hover:border-mathua-blue hover:text-mathua-primary"
        >
          <Close size={14} />
        </button>
      </div>
    </section>
  )
}
