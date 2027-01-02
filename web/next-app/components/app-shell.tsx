'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AppSidebar, type AppSidebarProps } from './app-sidebar'
import { Bell, ChevronsRight, Search } from './icons'
import { LEARNER_SEARCH_EVENT } from '../lib/learnerSearchEvent'
import BottomTabs from './BottomTabs'
import { SidebarInset, SidebarProvider, SidebarTrigger } from './ui/sidebar'
import { useAuthState } from '../hooks/useAuthState'
import { useMyLeagueFrame } from '../hooks/useMyLeagueFrame'
import { canOpenAdminConsole, ensureGuestToken } from '../lib/auth'
import { adminOverview, getConfig, getDueReviews, getEntitlements, getNotificationUnreadCount, getSettings, listAnnouncements, listMyReports, type AccountBadgeKind } from '../lib/api'
import { resolveAccountBadge } from './AccountBadge'
import { resolveAvatar } from '../lib/dicebear'
import WrappedReadyNotice from './wrapped/WrappedReadyNotice'

type AppShellProps = {
  children: React.ReactNode
  defaultSidebarOpen?: boolean
  hideMobileHeader?: boolean
  hideBottomTabs?: boolean
} & Partial<AppSidebarProps>

// The product chrome. Public pages keep Header; the signed-in app uses the
// sidebar that /profile already proved. Every page that adopts this shell gets
// the same mobile trigger, the same rail and the same bottom tabs, so no branch
// can quietly ship without navigation.
type ShellCache = {
  studentId: string
  fetchedAt: number
  avatarUrl?: string
  avatarPreset: number | null
  showLeaderboards: boolean
  showBadges: boolean
  hasPlus?: boolean
  rawBadge: AccountBadgeKind | null
  dueReviews?: number
  notificationUnread: number
  adminReports: number
}

let shellConfigCache: { showFriends: boolean; wrappedFeaturedYear: number; fetchedAt: number } | null = null
let shellUserCache: ShellCache | null = null
const SHELL_CACHE_TTL_MS = 45_000
const FOCUS_THROTTLE_MS = 30_000

export default function AppShell({
  children,
  defaultSidebarOpen,
  hideMobileHeader = false,
  hideBottomTabs = false,
  ...overrides
}: AppShellProps) {
  const { loggedIn, user } = useAuthState()
  const studentId = user?.student_id ?? ''
  const userRole = user?.role
  const leagueFrame = useMyLeagueFrame(loggedIn, user)

  const cachedUser =
    shellUserCache && shellUserCache.studentId === studentId && Date.now() - shellUserCache.fetchedAt < SHELL_CACHE_TTL_MS
      ? shellUserCache
      : null

  const [dueReviews, setDueReviews] = useState<number | undefined>(() => cachedUser?.dueReviews)
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(() => cachedUser?.avatarUrl)
  const [avatarPreset, setAvatarPreset] = useState<number | null>(() => cachedUser?.avatarPreset ?? null)
  // Leaderboard navigation follows the same setting the server reads to anonymise
  // the rows. Default true so a slow or failed settings call never removes a
  // destination the learner has not actually turned off.
  const [showLeaderboards, setShowLeaderboards] = useState(() => cachedUser?.showLeaderboards ?? true)
  const [showFriends, setShowFriends] = useState(() => shellConfigCache?.showFriends ?? false)
  const [wrappedFeaturedYear, setWrappedFeaturedYear] = useState(() => shellConfigCache?.wrappedFeaturedYear ?? 0)
  const [notificationUnread, setNotificationUnread] = useState(() => cachedUser?.notificationUnread ?? 0)
  const [adminReports, setAdminReports] = useState(() => cachedUser?.adminReports ?? 0)
  const [hasPlus, setHasPlus] = useState<boolean | undefined>(() => cachedUser?.hasPlus)
  const [rawBadge, setRawBadge] = useState<AccountBadgeKind | null>(() => cachedUser?.rawBadge ?? null)
  const [showBadges, setShowBadges] = useState(() => cachedUser?.showBadges ?? true)

  useEffect(() => {
    if (!loggedIn || !user) {
      setAvatarUrl(undefined)
      setAvatarPreset(null)
      setShowLeaderboards(true)
      setShowBadges(true)
      return
    }
    let live = true
    const load = (force = false) => {
      if (!force && shellUserCache && shellUserCache.studentId === studentId && Date.now() - shellUserCache.fetchedAt < SHELL_CACHE_TTL_MS && shellUserCache.avatarUrl !== undefined) {
        setAvatarPreset(shellUserCache.avatarPreset)
        setAvatarUrl(shellUserCache.avatarUrl)
        setShowLeaderboards(shellUserCache.showLeaderboards)
        setShowBadges(shellUserCache.showBadges)
        return
      }
      getSettings()
        .then((settings) => {
          if (!live) return
          const resolved = resolveAvatar(user, settings)
          const nextPreset = resolved.preset ?? null
          const nextLeaderboards = settings.leaderboard_privacy !== 'hidden'
          const nextBadges = settings.show_badges !== false
          setAvatarPreset(nextPreset)
          setAvatarUrl(resolved.url)
          setShowLeaderboards(nextLeaderboards)
          setShowBadges(nextBadges)
          shellUserCache = {
            ...(shellUserCache && shellUserCache.studentId === studentId
              ? shellUserCache
              : { studentId, fetchedAt: Date.now(), avatarPreset: null, showLeaderboards: true, showBadges: true, rawBadge: null, notificationUnread: 0, adminReports: 0 }),
            fetchedAt: Date.now(),
            avatarUrl: resolved.url,
            avatarPreset: nextPreset,
            showLeaderboards: nextLeaderboards,
            showBadges: nextBadges,
          }
        })
        .catch(() => {
          // The generated seed avatar is still a usable fallback, and a failed
          // settings read cannot be evidence that leaderboards were turned off.
          if (live) setShowLeaderboards(true)
        })
    }
    load(false)
    const onChanged = () => load(true)
    window.addEventListener('settings-changed', onChanged)
    return () => {
      live = false
      window.removeEventListener('settings-changed', onChanged)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loggedIn, studentId])

  useEffect(() => {
    // The friends surface is server-gated. Cache across navigations and cap retries
    // so transient failures never spin unbounded polling loops.
    let live = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let retries = 0
    let lastCheckedAt = shellConfigCache?.fetchedAt ?? 0
    const load = (force = false) => {
      const now = Date.now()
      if (!force && shellConfigCache && now - shellConfigCache.fetchedAt < SHELL_CACHE_TTL_MS) {
        setShowFriends(shellConfigCache.showFriends)
        setWrappedFeaturedYear(shellConfigCache.wrappedFeaturedYear)
        return
      }
      if (!force && now - lastCheckedAt < FOCUS_THROTTLE_MS && lastCheckedAt > 0) return
      lastCheckedAt = now
      if (timer) {
        clearTimeout(timer)
        timer = undefined
      }
      getConfig()
        .then((cfg) => {
          if (!live) return
          if (!cfg) {
            if (retries < 3) {
              retries += 1
              timer = setTimeout(() => load(true), 3000 * retries)
            }
            return
          }
          retries = 0
          const friends = cfg.friends_enabled === true
          const wrapped = typeof cfg.wrapped_featured_year === 'number' ? cfg.wrapped_featured_year : 0
          shellConfigCache = { showFriends: friends, wrappedFeaturedYear: wrapped, fetchedAt: Date.now() }
          setShowFriends(friends)
          setWrappedFeaturedYear(wrapped)
        })
        .catch(() => {
          if (live && retries < 3) {
            retries += 1
            timer = setTimeout(() => load(true), 3000 * retries)
          }
        })
    }
    load(false)
    const onVisible = () => {
      if (document.visibilityState === 'visible') load(false)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      live = false
      if (timer) clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  useEffect(() => {
    if (!loggedIn) {
      setHasPlus(false)
      setRawBadge(null)
      return
    }
    if (shellUserCache && shellUserCache.studentId === studentId && Date.now() - shellUserCache.fetchedAt < SHELL_CACHE_TTL_MS && shellUserCache.hasPlus !== undefined) {
      setHasPlus(shellUserCache.hasPlus)
      setRawBadge(shellUserCache.rawBadge)
      return
    }
    let live = true
    getEntitlements()
      .then((ent) => {
        if (!live) return
        const premium = Boolean(ent?.premium)
        const badge = resolveAccountBadge(ent)
        setHasPlus(premium)
        setRawBadge(badge)
        shellUserCache = {
          ...(shellUserCache && shellUserCache.studentId === studentId
            ? shellUserCache
            : { studentId, fetchedAt: Date.now(), avatarPreset: null, showLeaderboards: true, showBadges: true, rawBadge: null, notificationUnread: 0, adminReports: 0 }),
          fetchedAt: Date.now(),
          hasPlus: premium,
          rawBadge: badge,
        }
      })
      .catch(() => {
        // Leave undefined on transient failure so subscribers do not see upgrade chrome.
      })
    return () => {
      live = false
    }
  }, [loggedIn, studentId])

  useEffect(() => {
    if (!loggedIn) {
      setDueReviews(0)
      return
    }
    if (shellUserCache && shellUserCache.studentId === studentId && Date.now() - shellUserCache.fetchedAt < SHELL_CACHE_TTL_MS && shellUserCache.dueReviews !== undefined) {
      setDueReviews(shellUserCache.dueReviews)
      return
    }
    let live = true
    getDueReviews()
      .then((data) => {
        if (!live) return
        setDueReviews(data.count)
        shellUserCache = {
          ...(shellUserCache && shellUserCache.studentId === studentId
            ? shellUserCache
            : { studentId, fetchedAt: Date.now(), avatarPreset: null, showLeaderboards: true, showBadges: true, rawBadge: null, notificationUnread: 0, adminReports: 0 }),
          fetchedAt: Date.now(),
          dueReviews: data.count,
        }
      })
      .catch(() => {
        // The badge is an extra. A failed count must not take the shell down.
      })
    return () => {
      live = false
    }
  }, [loggedIn, studentId])

  useEffect(() => {
    // A push opens with ?ntf=<id> so the worker does not need to know which
    // learner is signed in. A signed-out click is kept in session storage and
    // reported after sign-in, which is the only way that click is ever counted.
    let id = ''
    try {
      id = new URLSearchParams(window.location.search).get('ntf') ?? ''
    } catch { /* no window in some test harnesses */ }
    if (!loggedIn) {
      if (id) {
        try {
          sessionStorage.setItem('mathua_pending_ntf', id)
        } catch { /* storage can be disabled */ }
      }
      return
    }
    if (!id) {
      try {
        id = sessionStorage.getItem('mathua_pending_ntf') ?? ''
      } catch { /* storage can be disabled */ }
    }
    if (!id) return
    try {
      sessionStorage.removeItem('mathua_pending_ntf')
    } catch { /* storage can be disabled */ }
    void import('../lib/api')
      .then(api => api.reportNotificationClick(id))
      .then(() => {
        // The report returns the remaining unread count. The badge effect reads
        // it only when something tells it to, so say so.
        window.dispatchEvent(new Event('notifications-changed'))
      })
      .catch(() => {})
      .finally(() => {
        // Drop the parameter after the report settles so a refresh cannot count
        // the same click twice, and so a failure can still be retried by hand.
        try {
          const url = new URL(window.location.href)
          url.searchParams.delete('ntf')
          window.history.replaceState({}, '', url.toString())
        } catch { /* history is best effort */ }
      })
  }, [loggedIn])

  useEffect(() => {
    // Guests hold a guest token, so the announcement feed and the counts are
    // reachable for them too. Throttle visibility refreshes so tab switches do
    // not hammer the API.
    let live = true
    let lastLoadedAt = 0
    const load = async (force = false) => {
      const now = Date.now()
      if (!force && now - lastLoadedAt < FOCUS_THROTTLE_MS && lastLoadedAt > 0) return
      lastLoadedAt = now
      const [reports, announcements, notifications] = await Promise.allSettled([
        listMyReports(),
        listAnnouncements().catch(async (cause) => {
          const minted = await ensureGuestToken().catch(() => false)
          if (!minted) throw cause
          return listAnnouncements()
        }),
        getNotificationUnreadCount(),
      ])
      if (!live) return
      let total = 0
      let loaded = false
      if (reports.status === 'fulfilled') {
        total += reports.value.unread
        loaded = true
      }
      if (announcements.status === 'fulfilled') {
        total += announcements.value.unread
        loaded = true
      }
      if (notifications.status === 'fulfilled') {
        total += notifications.value
        loaded = true
      }
      // A failed count must not take the shell down.
      if (loaded) setNotificationUnread(total)
    }
    void load(false)
    const onChanged = () => { void load(true) }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load(false)
    }
    window.addEventListener('report-updates-changed', onChanged)
    window.addEventListener('announcements-changed', onChanged)
    window.addEventListener('notifications-changed', onChanged)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      live = false
      window.removeEventListener('report-updates-changed', onChanged)
      window.removeEventListener('announcements-changed', onChanged)
      window.removeEventListener('notifications-changed', onChanged)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [loggedIn, studentId])

  useEffect(() => {
    if (!loggedIn || !canOpenAdminConsole(userRole)) {
      setAdminReports(0)
      return
    }
    let live = true
    let lastLoadedAt = 0
    const load = (force = false) => {
      const now = Date.now()
      if (!force && now - lastLoadedAt < FOCUS_THROTTLE_MS && lastLoadedAt > 0) return
      lastLoadedAt = now
      adminOverview()
        .then((data) => {
          if (live) setAdminReports(data.reports.outstanding)
        })
        .catch(() => {
          // The moderation count is an extra. A failed call must not take the
          // shell down or leave a stale dot on screen.
          if (live) setAdminReports(0)
        })
    }
    void load(false)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load(false)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      live = false
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [loggedIn, userRole])

  return (
    <>
      <SidebarProvider defaultOpen={defaultSidebarOpen}>
        <AppSidebar
          name={overrides.name ?? user?.name ?? 'Guest'}
          studentId={overrides.studentId ?? user?.student_id ?? 'guest'}
          isAdmin={overrides.isAdmin ?? canOpenAdminConsole(user?.role)}
          username={overrides.username ?? user?.username}
          level={overrides.level ?? user?.level}
          streak={overrides.streak ?? user?.current_streak}
          avatarUrl={overrides.avatarUrl ?? avatarUrl}
          avatarPreset={overrides.avatarPreset !== undefined ? overrides.avatarPreset : avatarPreset}
          leagueTier={overrides.leagueTier !== undefined ? overrides.leagueTier : leagueFrame.tier}
          leagueWeeklyXp={overrides.leagueWeeklyXp !== undefined ? overrides.leagueWeeklyXp : leagueFrame.xp}
          dueReviews={overrides.dueReviews ?? dueReviews}
          showLeaderboards={overrides.showLeaderboards ?? showLeaderboards}
          showFriends={overrides.showFriends ?? showFriends}
          wrappedFeaturedYear={overrides.wrappedFeaturedYear ?? wrappedFeaturedYear}
          notificationUnread={overrides.notificationUnread ?? notificationUnread}
          adminReports={overrides.adminReports ?? adminReports}
          hasPlus={overrides.hasPlus !== undefined ? overrides.hasPlus : hasPlus}
          accountBadge={
            overrides.accountBadge !== undefined
              ? overrides.accountBadge
              : showBadges
                ? rawBadge
                : null
          }
        />
        <SidebarInset>
          {!hideMobileHeader && (
            <div className="mb-2 flex items-center justify-between md:hidden px-4 sm:px-6 pt-8">
              <SidebarTrigger variant="ghost" className="flex-col gap-0.5">
                <span aria-hidden="true" className="font-mono text-sm text-mathua-blue">λ</span>
                <ChevronsRight size={10} className="text-mathua-muted" />
              </SidebarTrigger>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event(LEARNER_SEARCH_EVENT))}
                  aria-label="Search Mathua"
                  title="Search Mathua"
                  className="flex h-11 w-11 items-center justify-center text-mathua-muted hover:text-mathua-blue"
                >
                  <Search isAnimated={false} aria-hidden="true" />
                </button>
                <Link
                  href="/my-reports"
                  aria-label={
                    notificationUnread === 0
                      ? 'Notifications'
                      : notificationUnread === 1
                        ? '1 unread notification'
                        : `${notificationUnread} unread notifications`
                  }
                  title="Open notifications"
                  className="relative flex h-11 w-11 items-center justify-center text-mathua-muted hover:text-mathua-blue"
                >
                  <Bell />
                  {notificationUnread > 0 && (
                    <span
                      className="absolute right-2 top-2 h-2 w-2 rounded-full bg-mathua-red"
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </div>
            </div>
          )}
          <WrappedReadyNotice year={overrides.wrappedFeaturedYear ?? wrappedFeaturedYear} variant="banner" />
          {/* A block child keeps page wrappers with mx-auto centred and full
              width. As flex items their auto margins would shrink-wrap them.
              It also fills the inset and pushes a direct footer to the bottom,
              so a short page never leaves empty background under the footer.
              The content grows, rather than the footer's margin being auto,
              because auto margin would swallow the footer's own top margin on
              a tall page and leave the footer touching the last section. */}
          <div className="flex w-full min-w-0 flex-1 flex-col [&>*]:w-full [&>*:first-child:not(footer)]:grow pb-16 sm:pb-20">{children}</div>
        </SidebarInset>
      </SidebarProvider>
      {!hideBottomTabs && <BottomTabs />}
    </>
  )
}
