'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { BookOpen, Close, Compass, Layers, Search, Settings } from './icons'
import {
  searchLearnerConcepts,
  searchLearnerDestinations,
  searchLearnerDomains,
  searchLearnerSettings,
  type LearnerConceptResult,
  type LearnerDestination,
  type LearnerDomainResult,
  type LearnerSearchOptions,
  type LearnerSettingResult,
} from '../lib/learnerSearch'

import { LEARNER_SEARCH_EVENT } from '../lib/learnerSearchEvent'

export { LEARNER_SEARCH_EVENT }

interface LearnerSearchModalProps extends LearnerSearchOptions {
  open: boolean
  onClose: () => void
}

type FlatResult =
  | { kind: 'destination'; key: string; href: string; data: LearnerDestination }
  | { kind: 'concept'; key: string; href: string; data: LearnerConceptResult }
  | { kind: 'domain'; key: string; href: string; data: LearnerDomainResult }
  | { kind: 'setting'; key: string; href: string; data: LearnerSettingResult }

export default function LearnerSearchModal({
  open,
  onClose,
  isGuest,
  showLeaderboards,
  showFriends,
  wrappedFeaturedYear,
}: LearnerSearchModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const trimmed = query.trim()

  const destinations = useMemo(
    () =>
      searchLearnerDestinations(trimmed, {
        isGuest,
        showLeaderboards,
        showFriends,
        wrappedFeaturedYear,
      }),
    [trimmed, isGuest, showLeaderboards, showFriends, wrappedFeaturedYear],
  )

  const domains = useMemo(
    () => (trimmed.length >= 2 ? searchLearnerDomains(trimmed, 4) : []),
    [trimmed],
  )

  const concepts = useMemo(
    () => (trimmed.length >= 2 ? searchLearnerConcepts(trimmed, 7) : []),
    [trimmed],
  )

  const settings = useMemo(
    () => (trimmed.length >= 2 ? searchLearnerSettings(trimmed, 4) : []),
    [trimmed],
  )

  const flatResults = useMemo<FlatResult[]>(() => {
    const out: FlatResult[] = []
    for (const d of destinations) {
      out.push({ kind: 'destination', key: `dest:${d.href}`, href: d.href, data: d })
    }
    for (const c of concepts) {
      out.push({ kind: 'concept', key: `concept:${c.id}`, href: c.href, data: c })
    }
    for (const dom of domains) {
      out.push({ kind: 'domain', key: `domain:${dom.id}`, href: dom.href, data: dom })
    }
    for (const s of settings) {
      out.push({ kind: 'setting', key: `setting:${s.id}`, href: s.href, data: s })
    }
    return out
  }, [destinations, concepts, domains, settings])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveIndex(0)
      return
    }
    const t1 = window.setTimeout(() => inputRef.current?.focus(), 0)
    const t2 = window.setTimeout(() => {
      if (document.activeElement !== inputRef.current) inputRef.current?.focus()
    }, 60)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
    }
  }, [open])

  useEffect(() => {
    setActiveIndex(0)
  }, [trimmed, flatResults.length])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  if (!open) return null

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((idx) => (flatResults.length === 0 ? 0 : (idx + 1) % flatResults.length))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((idx) =>
        flatResults.length === 0 ? 0 : (idx - 1 + flatResults.length) % flatResults.length,
      )
    } else if (event.key === 'Enter' && flatResults[activeIndex]) {
      event.preventDefault()
      linkRefs.current[activeIndex]?.click()
    }
  }

  let cursor = 0
  const destStart = cursor
  cursor += destinations.length
  const conceptStart = cursor
  cursor += concepts.length
  const domainStart = cursor
  cursor += domains.length
  const settingStart = cursor

  const modal = (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/55 px-4 pt-12 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search Mathua"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl border border-mathua-border bg-mathua-surface shadow-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-mathua-border px-3.5 py-2.5">
          <Search size={16} isAnimated={false} className="shrink-0 text-mathua-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Search concepts, domains, settings or pages..."
            aria-label="Search Mathua query"
            className="min-h-[44px] sm:min-h-[36px] min-w-0 flex-1 bg-transparent font-mono text-sm sm:text-xs text-mathua-primary placeholder:text-mathua-muted focus:outline-none"
          />
          {trimmed.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Clear search"
              className="inline-flex h-8 px-2 items-center justify-center font-mono text-[10px] uppercase text-mathua-muted hover:text-mathua-primary"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-8 w-8 items-center justify-center border border-mathua-border text-mathua-muted hover:border-mathua-blue hover:text-mathua-primary"
          >
            <Close size={14} isAnimated={false} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-3" role="listbox" aria-label="Search results">
          {destinations.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                {trimmed ? `Pages (${destinations.length})` : 'Jump to'}
              </p>
              <ul className="space-y-1">
                {destinations.map((dest, idx) => {
                  const flatIdx = destStart + idx
                  const isActive = flatIdx === activeIndex
                  return (
                    <li key={dest.href} role="option" aria-selected={isActive}>
                      <Link
                        ref={(el) => {
                          linkRefs.current[flatIdx] = el
                        }}
                        href={dest.href}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={onClose}
                        className={`flex items-start gap-2.5 border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-mathua-blue bg-mathua-blue-faint'
                            : 'border-transparent hover:border-mathua-border hover:bg-mathua-bg'
                        }`}
                      >
                        <Compass size={15} isAnimated={false} className="mt-0.5 shrink-0 text-mathua-secondary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-mathua-primary truncate">{dest.label}</span>
                            <span className="shrink-0 font-mono text-[10px] text-mathua-muted">{dest.href}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-mathua-muted line-clamp-1">{dest.description}</p>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {concepts.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Math concepts ({concepts.length})
              </p>
              <ul className="space-y-1">
                {concepts.map((c, idx) => {
                  const flatIdx = conceptStart + idx
                  const isActive = flatIdx === activeIndex
                  return (
                    <li key={c.id} role="option" aria-selected={isActive}>
                      <Link
                        ref={(el) => {
                          linkRefs.current[flatIdx] = el
                        }}
                        href={c.href}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={onClose}
                        className={`flex items-start gap-2.5 border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-mathua-blue bg-mathua-blue-faint'
                            : 'border-transparent hover:border-mathua-border hover:bg-mathua-bg'
                        }`}
                      >
                        <BookOpen size={15} isAnimated={false} className="mt-0.5 shrink-0 text-mathua-secondary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-mathua-primary truncate">{c.label}</span>
                            <span className="shrink-0 font-mono text-[10px] text-mathua-muted">{c.domainLabel}</span>
                          </div>
                          <p className="mt-0.5 font-mono text-[10px] text-mathua-muted truncate">{c.id}</p>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {domains.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Domains ({domains.length})
              </p>
              <ul className="space-y-1">
                {domains.map((dom, idx) => {
                  const flatIdx = domainStart + idx
                  const isActive = flatIdx === activeIndex
                  return (
                    <li key={dom.id} role="option" aria-selected={isActive}>
                      <Link
                        ref={(el) => {
                          linkRefs.current[flatIdx] = el
                        }}
                        href={dom.href}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={onClose}
                        className={`flex items-center gap-2.5 border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-mathua-blue bg-mathua-blue-faint'
                            : 'border-transparent hover:border-mathua-border hover:bg-mathua-bg'
                        }`}
                      >
                        <Layers size={15} isAnimated={false} className="shrink-0 text-mathua-secondary" aria-hidden="true" />
                        <span className="font-mono text-xs text-mathua-primary truncate flex-1">{dom.label}</span>
                        <span className="shrink-0 font-mono text-[10px] text-mathua-muted">Open in graph</span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {settings.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Settings ({settings.length})
              </p>
              <ul className="space-y-1">
                {settings.map((s, idx) => {
                  const flatIdx = settingStart + idx
                  const isActive = flatIdx === activeIndex
                  return (
                    <li key={s.id} role="option" aria-selected={isActive}>
                      <Link
                        ref={(el) => {
                          linkRefs.current[flatIdx] = el
                        }}
                        href={s.href}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={onClose}
                        className={`flex items-start gap-2.5 border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-mathua-blue bg-mathua-blue-faint'
                            : 'border-transparent hover:border-mathua-border hover:bg-mathua-bg'
                        }`}
                      >
                        <Settings size={15} isAnimated={false} className="mt-0.5 shrink-0 text-mathua-secondary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-mathua-primary truncate">{s.title}</span>
                            <span className="shrink-0 border border-mathua-border bg-mathua-code px-1.5 py-0.5 font-mono text-[10px] text-mathua-muted">
                              {s.tabLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-mathua-muted line-clamp-1">{s.description}</p>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {trimmed.length > 0 && flatResults.length === 0 && (
            <div className="px-3 py-6 text-center space-y-1">
              <p className="font-mono text-xs text-mathua-primary">
                No results for &ldquo;{trimmed}&rdquo;.
              </p>
              <p className="text-[11px] text-mathua-muted">
                Try a topic (quadratic, eigenvalues, chain rule), a domain or a setting (daily goal, avatar).
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-mathua-border px-3.5 py-2 font-mono text-[10px] text-mathua-muted">
          <span>↑ ↓ navigate · Enter open · Esc close</span>
          <span>Shortcut: Ctrl+K</span>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}
