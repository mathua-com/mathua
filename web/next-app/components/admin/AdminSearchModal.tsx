'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { Close, Layers, Search, Users } from '../icons'
import { searchAdminUsers, type AdminUser } from '../../lib/api'
import {
  searchAdminConcepts,
  searchAdminSections,
  type AdminConceptResult,
  type AdminSectionResult,
} from '../../lib/adminSearch'
import type { AdminNavItem } from './nav'

interface AdminSearchModalProps {
  open: boolean
  onClose: () => void
  items: AdminNavItem[]
  canReadUsers: boolean
  canReadContent: boolean
}

type FlatResult =
  | { kind: 'section'; key: string; href: string; data: AdminSectionResult }
  | { kind: 'user'; key: string; href: string; data: AdminUser }
  | { kind: 'concept'; key: string; href: string; data: AdminConceptResult }

export default function AdminSearchModal({
  open,
  onClose,
  items,
  canReadUsers,
  canReadContent,
}: AdminSearchModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([])
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [usersError, setUsersError] = useState(false)

  const trimmed = query.trim()

  const sectionResults = useMemo(() => searchAdminSections(items, trimmed), [items, trimmed])

  const conceptResults = useMemo(() => {
    if (!canReadContent || trimmed.length < 2) return []
    return searchAdminConcepts(trimmed, 6)
  }, [canReadContent, trimmed])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setActiveIndex(0)
      setUsers([])
      setLoadingUsers(false)
      setUsersError(false)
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
    if (!open || !canReadUsers || trimmed.length < 2) {
      setUsers([])
      setLoadingUsers(false)
      setUsersError(false)
      return
    }

    let cancelled = false
    setLoadingUsers(true)
    setUsersError(false)

    const timer = window.setTimeout(() => {
      searchAdminUsers(trimmed)
        .then((res) => {
          if (cancelled) return
          setUsers((res.users ?? []).slice(0, 6))
          setLoadingUsers(false)
        })
        .catch(() => {
          if (cancelled) return
          setUsers([])
          setUsersError(true)
          setLoadingUsers(false)
        })
    }, 200)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [open, canReadUsers, trimmed])

  const flatResults = useMemo<FlatResult[]>(() => {
    const out: FlatResult[] = []
    for (const sec of sectionResults) {
      out.push({ kind: 'section', key: `sec:${sec.item.href}`, href: sec.item.href, data: sec })
    }
    for (const u of users) {
      out.push({
        kind: 'user',
        key: `user:${u.id}`,
        href: `/admin/users/detail?id=${encodeURIComponent(u.id)}`,
        data: u,
      })
    }
    for (const c of conceptResults) {
      out.push({ kind: 'concept', key: `concept:${c.id}`, href: c.href, data: c })
    }
    return out
  }, [sectionResults, users, conceptResults])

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

  let runningIndex = 0
  const sectionStart = runningIndex
  runningIndex += sectionResults.length
  const userStart = runningIndex
  runningIndex += users.length
  const conceptStart = runningIndex

  const modal = (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/55 px-4 pt-12 sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-label="Search administration"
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
            placeholder="Search sections, accounts or concepts..."
            aria-label="Search admin query"
            className="min-h-[44px] sm:min-h-[36px] min-w-0 flex-1 bg-transparent font-mono text-sm sm:text-xs text-mathua-primary placeholder:text-mathua-muted focus:outline-none"
          />
          {trimmed.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                inputRef.current?.focus()
              }}
              aria-label="Clear admin search"
              className="inline-flex h-8 px-2 items-center justify-center font-mono text-[10px] uppercase text-mathua-muted hover:text-mathua-primary"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admin search"
            className="inline-flex h-8 w-8 items-center justify-center border border-mathua-border text-mathua-muted hover:border-mathua-blue hover:text-mathua-primary"
          >
            <Close size={14} isAnimated={false} aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2 space-y-3" role="listbox" aria-label="Admin search results">
          {sectionResults.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                {trimmed ? `Sections (${sectionResults.length})` : 'Admin sections'}
              </p>
              <ul className="space-y-1">
                {sectionResults.map((sec, idx) => {
                  const flatIdx = sectionStart + idx
                  const isActive = flatIdx === activeIndex
                  const Icon = sec.item.icon
                  return (
                    <li key={sec.item.href} role="option" aria-selected={isActive}>
                      <Link
                        ref={(el) => {
                          linkRefs.current[flatIdx] = el
                        }}
                        href={sec.item.href}
                        onMouseEnter={() => setActiveIndex(flatIdx)}
                        onClick={onClose}
                        className={`flex items-start gap-2.5 border px-3 py-2 text-left transition-colors ${
                          isActive
                            ? 'border-mathua-blue bg-mathua-blue-faint'
                            : 'border-transparent hover:border-mathua-border hover:bg-mathua-bg'
                        }`}
                      >
                        <Icon size={15} isAnimated={false} className="mt-0.5 shrink-0 text-mathua-secondary" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-mathua-primary truncate">{sec.item.label}</span>
                            <span className="shrink-0 font-mono text-[10px] text-mathua-muted">{sec.item.group}</span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-mathua-muted line-clamp-1">{sec.description}</p>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}

          {canReadUsers && trimmed.length >= 2 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Accounts {loadingUsers ? '· searching…' : `(${users.length})`}
              </p>
              {usersError ? (
                <p className="px-3 py-2 font-mono text-[11px] text-mathua-red">
                  Could not search accounts right now.
                </p>
              ) : users.length === 0 && !loadingUsers ? (
                <p className="px-3 py-1.5 font-mono text-[11px] text-mathua-muted">
                  No matching accounts for &ldquo;{trimmed}&rdquo;.
                </p>
              ) : (
                <ul className="space-y-1">
                  {users.map((u, idx) => {
                    const flatIdx = userStart + idx
                    const isActive = flatIdx === activeIndex
                    return (
                      <li key={u.id} role="option" aria-selected={isActive}>
                        <Link
                          ref={(el) => {
                            linkRefs.current[flatIdx] = el
                          }}
                          href={`/admin/users/detail?id=${encodeURIComponent(u.id)}`}
                          onMouseEnter={() => setActiveIndex(flatIdx)}
                          onClick={onClose}
                          className={`flex items-start gap-2.5 border px-3 py-2 text-left transition-colors ${
                            isActive
                              ? 'border-mathua-blue bg-mathua-blue-faint'
                              : 'border-transparent hover:border-mathua-border hover:bg-mathua-bg'
                          }`}
                        >
                          <Users size={15} isAnimated={false} className="mt-0.5 shrink-0 text-mathua-secondary" aria-hidden="true" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs text-mathua-primary truncate">
                                {u.name || u.username || u.email || u.id}
                              </span>
                              <span className="shrink-0 border border-mathua-border bg-mathua-code px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-mathua-muted">
                                {u.role}
                              </span>
                            </div>
                            <p className="mt-0.5 font-mono text-[11px] text-mathua-muted truncate">
                              {[u.username ? `@${u.username}` : '', u.email].filter(Boolean).join(' · ') || u.id}
                            </p>
                          </div>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}

          {canReadContent && conceptResults.length > 0 && (
            <div>
              <p className="px-2 pb-1 pt-0.5 font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                Concepts ({conceptResults.length})
              </p>
              <ul className="space-y-1">
                {conceptResults.map((c, idx) => {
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
                        <Layers size={15} isAnimated={false} className="mt-0.5 shrink-0 text-mathua-secondary" aria-hidden="true" />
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

          {trimmed.length > 0 && flatResults.length === 0 && !loadingUsers && (
            <div className="px-3 py-6 text-center space-y-1">
              <p className="font-mono text-xs text-mathua-primary">
                No admin results for &ldquo;{trimmed}&rdquo;.
              </p>
              <p className="text-[11px] text-mathua-muted">
                Try a section name (wrapped, billing or audit), a user email or a concept id.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-mathua-border px-3.5 py-2 font-mono text-[10px] text-mathua-muted">
          <span>↑ ↓ navigate · Enter open · Esc close</span>
          <span>Shortcut: Ctrl+K or /</span>
        </div>
      </div>
    </div>
  )

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal
}
