'use client'

import { useEffect, useState } from 'react'

const NOTICE_EVENT = 'mathua-wrapped-notice-changed'

function storageKey(year: number): string {
  return `mathua_wrapped_notice_v1_${year}`
}

/**
 * Returns true if the learner has neither opened Wrapped for `year` nor cleared
 * the seasonal announcement banner/card yet.
 */
export function isWrappedNoticePending(year: number): boolean {
  if (year <= 0 || typeof window === 'undefined') return false
  try {
    return !window.localStorage.getItem(storageKey(year))
  } catch {
    return false
  }
}

export function markWrappedOpened(year: number): void {
  if (year <= 0 || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey(year), 'opened')
    window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: { year } }))
  } catch {
    /* ignore restricted storage */
  }
}

export function markWrappedDismissed(year: number): void {
  if (year <= 0 || typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storageKey(year), 'dismissed')
    window.dispatchEvent(new CustomEvent(NOTICE_EVENT, { detail: { year } }))
  } catch {
    /* ignore restricted storage */
  }
}

export function useWrappedNoticePending(year: number): {
  pending: boolean
  dismiss: () => void
  markOpened: () => void
} {
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (year <= 0) {
      setPending(false)
      return
    }
    const sync = () => setPending(isWrappedNoticePending(year))
    sync()
    window.addEventListener(NOTICE_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(NOTICE_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [year])

  return {
    pending,
    dismiss: () => {
      markWrappedDismissed(year)
      setPending(false)
    },
    markOpened: () => {
      markWrappedOpened(year)
      setPending(false)
    },
  }
}
