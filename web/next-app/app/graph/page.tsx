'use client'

import { useTheme } from '../../hooks/useTheme'
import { useState, useEffect, useMemo, useCallback, useRef, Suspense } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import AppShell from '../../components/app-shell'
import dynamic from 'next/dynamic'
import ProgressSummary from '../../components/ProgressSummary'
import Footer from '../../components/Footer'
import GoalPicker from '../../components/GoalPicker'
import GraphToolbar, { type GraphDomainStat, type GraphSearchConcept } from '../../components/GraphToolbar'
import { ChevronDown, ChevronUp } from '../../components/icons'
import { getScores, getGraph, getProgress, getWeaknesses, getGoal as fetchGoal, setGoal as saveGoal, clearGoal as deleteGoal, healthCheck, type ConceptProgress, type GraphRes, type Scores } from '../../lib/api'
import { ensureGuestId } from '../../lib/auth'
import { useAuthState } from '../../hooks/useAuthState'
import { deriveStatuses } from '../../lib/graphStatus'
import { DOMAIN_ORDER, domainColor, domainLabel } from '../../lib/graphDomains'
import { goalProgress as computeGoalProgress, goalScope, nextGoalStep } from '../../lib/goalScope'
import { createInflightCache, createSessionCache } from '../../lib/requestCache'
import Loading from '../../components/Loading'
import type { GraphConcept } from '../../components/ConceptGraphFlow'

const graphLoadingStyle: React.CSSProperties = {
  height: 'clamp(520px, calc(100dvh - 180px), 1060px)',
  background: 'var(--surface)',
  borderRadius: '0',
  border: '0.5px solid var(--border)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '100%',
  maxWidth: '100%',
}

const conceptGraphFlowChunk = import('../../components/ConceptGraphFlow')

const ConceptGraphFlow = dynamic(
  () => conceptGraphFlowChunk,
  {
    ssr: false,
    loading: () => (
      <div style={graphLoadingStyle}>
        <Loading label="LOADING GRAPH" />
      </div>
    ),
  }
)

// Load the lean build-time graph payload (367 KB vs 1.6 MB concepts.json) so
// /graph renders in milliseconds without statically bundling the entire corpus.
async function loadStaticGraphFallback(): Promise<GraphConcept[]> {
  try {
    const res = await fetch('/data/concepts.graph.json')
    if (res.ok) {
      const payload = (await res.json()) as {
        nodes?: [string, string, string, number][]
        edges?: [number, number][]
      }
      if (Array.isArray(payload.nodes) && payload.nodes.length > 0) {
        const list: GraphConcept[] = payload.nodes.map(([id, label, domain]) => ({
          id,
          label,
          domain,
          prerequisites: [],
        }))
        for (const [src, dst] of payload.edges ?? []) {
          if (list[src] && list[dst]) list[dst].prerequisites.push(list[src].id)
        }
        return list
      }
    }
  } catch {
    // Fall through to dynamic chunk fallback below.
  }
  const mod = await import('../../lib/conceptData')
  return mod.concepts.map(c => ({
    id: c.id,
    label: c.label,
    domain: c.domain,
    prerequisites: c.prerequisites ?? [],
  }))
}


// Two caches, because the two kinds of data on this page have opposite lifetimes. See
// lib/requestCache.ts for why they were one helper and what that cost.
const oncePerSession = createSessionCache()
const dedupeInFlight = createInflightCache()

// Kick off the lean static graph payload as soon as the route module evaluates
// in the browser so it downloads in parallel with React hydration instead of
// waiting for a post-hydration effect.
if (typeof window !== 'undefined') {
  void oncePerSession('staticGraph', loadStaticGraphFallback).catch(() => {})
}

const GOAL_STORAGE_KEY = 'mathua_graph_goal'

function readLocalGoal(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(GOAL_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeLocalGoal(id: string | null): void {
  if (typeof window === 'undefined') return
  try {
    if (id) window.localStorage.setItem(GOAL_STORAGE_KEY, id)
    else window.localStorage.removeItem(GOAL_STORAGE_KEY)
  } catch {
    // Storage can be unavailable in private modes. The account remains authoritative.
  }
}

function GraphContent() {
  const { theme, mounted } = useTheme()
  const { replace } = useRouter()
  const searchParams = useSearchParams()
  const conceptParam = searchParams.get('concept')
  // ?domain= makes the filter linkable, so /domains can deep-link into one subject.
  const domainParam = searchParams.get('domain')
  const goalParam = searchParams.get('goal')
  const focusParam = searchParams.get('focus')
  const [graphData, setGraphData] = useState<GraphRes | null>(null)
  const [staticConcepts, setStaticConcepts] = useState<GraphConcept[]>([])
  const [rawProgress, setRawProgress] = useState<Record<string, ConceptProgress>>({})
  const [weakByDomain, setWeakByDomain] = useState<Record<string, { id: string; label: string }[]> | undefined>(undefined)
  const [connected, setConnected] = useState(false)
  const [scores, setScores] = useState<Scores | null>(null)
  const [graphError, setGraphError] = useState(false)
  const [goalId, setGoalId] = useState<string | null>(goalParam)
  // ?concept= is a deep link to one concept, so it starts in focus view: the
  // domain overview must not swallow the link the learner was sent.
  const [focusId, setFocusId] = useState<string | null>(focusParam ?? conceptParam)
  // A goal trims the map to its prerequisite cone by default. Mounting all
  // 3030 nodes was the old behaviour and it was unreadable.
  const [goalPathOnly, setGoalPathOnly] = useState(true)
  const [statsOpen, setStatsOpen] = useState(false)
  const statsContainerRef = useRef<HTMLDivElement>(null)
  const statsToggleRef = useRef<HTMLButtonElement>(null)
  const [goalPickerOpen, setGoalPickerOpen] = useState(false)

  useEffect(() => {
    if (!statsOpen) return
    function handleOutside(e: PointerEvent) {
      const target = e.target as globalThis.Node
      if (statsContainerRef.current?.contains(target)) return
      if (statsToggleRef.current?.contains(target)) return
      setStatsOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside, true)
    return () => document.removeEventListener('pointerdown', handleOutside, true)
  }, [statsOpen])
  const [pendingLocalGoal, setPendingLocalGoal] = useState<string | null>(null)
  // Seeded from ?domain= so a deep link lands already filtered. The reset effect below
  // still runs: if the URL names a domain that does not exist, the graph shows nothing
  // filtered rather than silently ignoring the parameter.
  const [activeDomain, setActiveDomain] = useState<string | null>(domainParam)

  // Domain selection writes the filter into the URL so the view is shareable and survives a reload.
  // replace(), not push(): filtering is not navigation, and pushing would make Back walk through
  // every domain the learner glanced at.
  const setDomainFilter = useCallback((next: string | null) => {
    // Switching domains takes precedence over focus mode or a goal-path trim.
    setGoalPathOnly(false)
    setFocusId(null)
    setActiveDomain(next)
    if (!next) setSelectedId(null)
    const q = new URLSearchParams(searchParams.toString())
    q.delete('focus')
    if (next) {
      q.set('domain', next)
    } else {
      q.delete('domain')
      q.delete('concept')
    }
    const qs = q.toString()
    replace(qs ? `/graph?${qs}` : '/graph', { scroll: false })
  }, [replace, searchParams])

  const replaceGraphQuery = useCallback((mutate: (q: URLSearchParams) => void) => {
    const q = new URLSearchParams(searchParams.toString())
    mutate(q)
    const qs = q.toString()
    replace(qs ? `/graph?${qs}` : '/graph', { scroll: false })
  }, [replace, searchParams])
  const [selectedId, setSelectedId] = useState<string | null>(conceptParam)
  const { loggedIn, user } = useAuthState()
  // The guest token is minted asynchronously and broadcasts auth-changed. The
  // progress fetch needs one more pass once it exists, or it runs before the
  // token and sees nothing.
  const [authTick, setAuthTick] = useState(0)
  useEffect(() => {
    const bump = () => setAuthTick(t => t + 1)
    window.addEventListener('auth-changed', bump)
    return () => window.removeEventListener('auth-changed', bump)
  }, [])

  const staticCountRef = useRef(0)

  const loadGraph = useCallback(() => {
    setGraphError(false)
    oncePerSession('staticGraph', loadStaticGraphFallback)
      .then(list => {
        staticCountRef.current = list.length
        setStaticConcepts(list)
      })
      .catch(() => {})
    oncePerSession('health', healthCheck).then(setConnected).catch(() => setConnected(false))
    oncePerSession('graph', getGraph)
      .then(data => {
        setGraphError(false)
        // Skip re-rendering the entire 4,035-concept tree if the live API
        // matches the already-rendered build-time payload.
        if (staticCountRef.current === 0 || data.nodes.length !== staticCountRef.current) {
          setGraphData(data)
        }
      })
      .catch(() => setGraphError(true))
  }, [])

  useEffect(() => {
    loadGraph()
  }, [loadGraph])

  useEffect(() => {
    if (!mounted) return
    const local = readLocalGoal()
    if (focusParam) {
      setFocusId(focusParam)
      setGoalId(null)
      return
    }
    if (goalParam) {
      setGoalId(goalParam)
      setFocusId(null)
      return
    }
    if (!loggedIn) {
      setGoalId(local)
      return
    }
    let cancelled = false
    fetchGoal()
      .then(account => {
        if (cancelled) return
        if (account) {
          setGoalId(account)
          setPendingLocalGoal(null)
          return
        }
        if (local) {
          setGoalId(null)
          setPendingLocalGoal(local)
          return
        }
        setGoalId(null)
        setPendingLocalGoal(null)
      })
      .catch(() => {
        if (!cancelled) setGoalId(local)
      })
    return () => {
      cancelled = true
    }
  }, [mounted, loggedIn, goalParam, focusParam])

  useEffect(() => {
    // Guest progress is authorised by the API too (`guest_` ids), so a guest
    // diagnostic colours the map instead of being silently dropped. A guest has
    // no mathua_user entry: its identity is the local guest id plus the guest
    // token authedFetch already attaches.
    const id = user?.student_id ?? ensureGuestId()
    if (!id) return
    dedupeInFlight(`scores:${id}`, () => getScores(id)).then(setScores).catch(() => console.error('getScores failed'))
    dedupeInFlight(`progress:${id}`, () => getProgress(id)).then(setRawProgress).catch(() => console.error('getProgress failed'))
    dedupeInFlight('weaknesses', getWeaknesses).then(w => {
      const byDomain: Record<string, { id: string; label: string }[]> = {}
      for (const [domain, entries] of Object.entries(w.by_domain)) {
        byDomain[domain] = entries.map((e: any) => ({ id: e.id, label: e.label }))
      }
      setWeakByDomain(byDomain)
    }).catch(() => console.error('getWeaknesses failed'))
  }, [loggedIn, user?.student_id, authTick])

  useEffect(() => {
    setSelectedId(conceptParam)
  }, [conceptParam])

  // Back and forward move the URL without remounting the page. Sync the focus
  // and domain state when the parameters actually change, not on first render,
  // so a concept deep link initialised above is not immediately cleared.
  const lastFocusParam = useRef(focusParam)
  useEffect(() => {
    if (focusParam === lastFocusParam.current) return
    lastFocusParam.current = focusParam
    setFocusId(focusParam)
  }, [focusParam])

  const lastDomainParam = useRef(domainParam)
  useEffect(() => {
    if (domainParam === lastDomainParam.current) return
    lastDomainParam.current = domainParam
    if (!domainParam) {
      setActiveDomain(null)
      return
    }
    if (DOMAIN_ORDER.includes(domainParam as (typeof DOMAIN_ORDER)[number])) {
      setActiveDomain(domainParam)
    }
  }, [domainParam])

  // Keep a single stable concept array across renders: if the live API returns
  // the exact same count as the already-loaded static payload, reuse the static
  // array so we never double-mount all 4,035 nodes on page load.
  const concepts = useMemo<GraphConcept[]>(() => {
    if (graphData && graphData.nodes.length > 0) {
      if (staticConcepts.length === graphData.nodes.length) return staticConcepts
      return graphData.nodes.map(n => ({
        id: n.id,
        label: n.label,
        domain: n.domain,
        prerequisites: n.prerequisites,
      }))
    }
    return staticConcepts
  }, [graphData, staticConcepts])

  const statusSource = concepts

  const conceptStatuses = useMemo(
    () => deriveStatuses(statusSource, rawProgress),
    [statusSource, rawProgress]
  )

  // Bar length per concept, straight from the server's `mastery_pct`.
  //
  // This used to be recomputed here as `streak / mastery_threshold.streak` against the
  // *bundled* corpus. Both halves of that were wrong: the streak resets to 1 on every
  // tier advance, so the bar dropped from 100% to ~10% three times while the learner was
  // doing everything right, and a bundled threshold is a second source of truth that
  // drifts from the server's whenever the corpus is rebuilt. The server now derives it
  // from the tier and the streak together, see `mastery.MasteryPct`.
  //
  // `decaying` still reads as a full bar, for the same reason `mastered` does: the
  // competence was demonstrated and what is outstanding is a retrieval check, not
  // attainment. Decay is carried by the node's colour alone, so "full bar" keeps meaning
  // "I learned this" and a learner never sees decay as losing it.
  const conceptProgress = useMemo(() => {
    const out: Record<string, number> = {}
    for (const [id, p] of Object.entries(rawProgress)) {
      const status = conceptStatuses[id]
      if (status === 'unseen' || status === 'locked') continue
      if (typeof p.mastery_pct !== 'number') continue
      out[id] = Math.min(1, Math.max(0, p.mastery_pct))
    }
    return out
  }, [rawProgress, conceptStatuses])

  const handleSelectionChange = useCallback((id: string | null) => {
    if (id && goalPathOnly && goalId && !goalScope(goalId, statusSource).includes(id)) {
      setGoalPathOnly(false)
    }
    setSelectedId(id)
    replaceGraphQuery(q => {
      if (id) q.set('concept', id)
      else q.delete('concept')
    })
  }, [statusSource, goalId, goalPathOnly, replaceGraphQuery])

  const handleJumpToConcept = useCallback((concept: GraphSearchConcept) => {
    // When browsing the full 4,035-concept graph (All), fly the camera straight
    // to the chosen concept on that same canvas without switching modes. If the
    // learner is currently isolated inside another domain, switch to the
    // concept's domain so it is mounted and framed.
    if (goalPathOnly && goalId && !goalScope(goalId, statusSource).includes(concept.id)) {
      setGoalPathOnly(false)
    }
    setFocusId(null)
    setSelectedId(concept.id)
    const nextDomain = activeDomain && activeDomain !== concept.domain ? concept.domain : activeDomain
    if (nextDomain !== activeDomain) setActiveDomain(nextDomain)
    const q = new URLSearchParams(searchParams.toString())
    q.delete('focus')
    if (nextDomain) q.set('domain', nextDomain)
    else q.delete('domain')
    q.set('concept', concept.id)
    replace(`/graph?${q.toString()}`, { scroll: false })
  }, [activeDomain, statusSource, goalId, goalPathOnly, replace, searchParams])

  const handleSetGoal = useCallback(async (id: string) => {
    setGoalId(id)
    setFocusId(null)
    // Keep the path trim on: a goal defaults to its prerequisite cone. The
    // learner can still choose Full graph explicitly.
    setGoalPathOnly(true)
    setActiveDomain(null)
    setPendingLocalGoal(null)
    writeLocalGoal(id)
    replaceGraphQuery(q => {
      q.set('goal', id)
      q.delete('focus')
      q.delete('domain')
    })
    if (loggedIn) {
      try {
        await saveGoal(id)
      } catch (error) {
        console.error('saveGoal failed', error)
      }
    }
  }, [loggedIn, replaceGraphQuery])

  const handleClearGoal = useCallback(async () => {
    setGoalId(null)
    setGoalPathOnly(false)
    writeLocalGoal(null)
    replaceGraphQuery(q => q.delete('goal'))
    if (loggedIn) {
      try {
        await deleteGoal()
      } catch (error) {
        console.error('deleteGoal failed', error)
      }
    }
  }, [loggedIn, replaceGraphQuery])

  const handleUseLocalGoal = useCallback(async () => {
    if (!pendingLocalGoal) return
    await handleSetGoal(pendingLocalGoal)
  }, [handleSetGoal, pendingLocalGoal])

  const handleDismissLocalGoal = useCallback(() => {
    setPendingLocalGoal(null)
  }, [])

  const handleFocus = useCallback((id: string) => {
    setFocusId(id)
    setGoalId(null)
    setGoalPathOnly(false)
    setActiveDomain(null)
    replaceGraphQuery(q => {
      q.set('focus', id)
      q.delete('goal')
      q.delete('domain')
    })
  }, [replaceGraphQuery])

  const handleClearFocus = useCallback(() => {
    setFocusId(null)
    replaceGraphQuery(q => q.delete('focus'))
  }, [replaceGraphQuery])

  const domains = useMemo(() => {
    const set = new Set<string>()
    for (const c of statusSource) set.add(c.domain)
    return DOMAIN_ORDER.filter(d => set.has(d))
  }, [statusSource])

  // The ALL filter used to mount all 3030 nodes and 5612 edges at once. Fit to a
  // 12,270 x 8,820 px layout that is a wall of unreadable labels, so the page now
  // opens on a domain overview and mounts the flow only for a domain, goal or focus.
  // goalPathOnly only decides how much of a goal is mounted. It must not keep
  // the overview alive: with no goal it is the initial true value, and including
  // it here hid the overview and mounted the whole 3030-node map instead.
  const domainCards = useMemo<GraphDomainStat[]>(() => {
    const counts = new Map<string, { total: number; learned: number; due: number; inProgress: number }>()
    for (const c of statusSource) {
      let bucket = counts.get(c.domain)
      if (!bucket) {
        bucket = { total: 0, learned: 0, due: 0, inProgress: 0 }
        counts.set(c.domain, bucket)
      }
      bucket.total++
      const status = conceptStatuses[c.id]
      if (status === 'mastered') bucket.learned++
      else if (status === 'decaying') {
        bucket.learned++
        bucket.due++
      } else if (status === 'learning' || status === 'practicing') {
        bucket.inProgress++
      }
    }
    return domains.map(d => {
      const b = counts.get(d)
      const total = b?.total ?? 0
      const learned = b?.learned ?? 0
      const due = b?.due ?? 0
      const inProgress = b?.inProgress ?? 0
      const pct = total === 0 ? 0 : Math.round((learned / total) * 100)
      return { id: d, total, learned, due, inProgress, pct }
    })
  }, [domains, statusSource, conceptStatuses])

  const domainCardById = useMemo(
    () => new Map(domainCards.map(d => [d.id, d] as const)),
    [domainCards],
  )

  const hasAnyProgress = useMemo(
    () => domainCards.some(d => d.learned > 0 || d.inProgress > 0 || d.due > 0),
    [domainCards],
  )

  const totalDueCount = useMemo(
    () =>
      weakByDomain
        ? Object.values(weakByDomain).reduce((sum, list) => sum + list.length, 0)
        : 0,
    [weakByDomain],
  )

  const activeDomainCard = activeDomain ? domainCardById.get(activeDomain) ?? null : null

  const onPathNodes = useMemo(() => {
    if (!activeDomain) return undefined
    // Single pass (replaces filter().map()).
    const ids: string[] = []
    for (const c of concepts) {
      if (c.domain === activeDomain) ids.push(c.id)
    }
    return ids
  }, [activeDomain, concepts])

  // O(1) node lookup for onNodeSelect (replaces find).
  const conceptById = useMemo(
    () => new Map(statusSource.map(c => [c.id, c] as const)),
    [statusSource],
  )

  // A deep link (?concept=) wins over the persisted/default domain filter, but
  // only once: afterwards the user's chip choice is authoritative.
  const deepLinkHandled = useRef(false)
  useEffect(() => {
    if (deepLinkHandled.current || concepts.length === 0) return
    // Not marked handled until the domain has been resolved against the canonical list, so a
    // ?domain= that has to be cleared still gets a chance to clear itself on a later pass.
    if (domainParam && !DOMAIN_ORDER.includes(domainParam as (typeof DOMAIN_ORDER)[number])) return
    deepLinkHandled.current = true
    // An unknown ?domain= is ignored rather than honoured: filtering on "bogus" matches no
    // concept, so the graph would render empty with no indication of why.
    if (activeDomain && !DOMAIN_ORDER.includes(activeDomain as (typeof DOMAIN_ORDER)[number])) {
      setActiveDomain(null)
    }
    // A concept deep link is a focus, not a domain filter. Set it once so the
    // overview does not render over the concept the learner asked for.
    if (conceptParam && !focusParam && !goalParam) {
      if (conceptById.has(conceptParam)) setFocusId(conceptParam)
    }
    if (!conceptParam || !activeDomain) return
    const c = conceptById.get(conceptParam)
    if (c && c.domain !== activeDomain) setActiveDomain(null)
  }, [conceptParam, domainParam, activeDomain, conceptById, concepts.length])

  const goalSource = statusSource
  const goalConcept = goalId ? conceptById.get(goalId) ?? null : null
  const focusConcept = focusId ? conceptById.get(focusId) ?? null : null
  const goalSummary = useMemo(
    () => (goalId && goalConcept ? computeGoalProgress(goalId, goalSource, rawProgress) : null),
    [goalId, goalConcept, goalSource, rawProgress],
  )
  const nextStepId = useMemo(
    () => (goalId && goalConcept ? nextGoalStep(goalId, goalSource, rawProgress) : null),
    [goalId, goalConcept, goalSource, rawProgress],
  )
  const nextStepConcept = nextStepId ? conceptById.get(nextStepId) ?? null : null

  useEffect(() => {
    if (concepts.length === 0) return
    if (goalId && !goalConcept) {
      setGoalId(null)
      writeLocalGoal(null)
      replaceGraphQuery(q => q.delete('goal'))
    }
    if (focusId && !focusConcept) {
      setFocusId(null)
      replaceGraphQuery(q => q.delete('focus'))
    }
  }, [concepts.length, goalId, goalConcept, focusId, focusConcept, replaceGraphQuery])

  const activeTheme = mounted ? theme : 'dark'

  return (
    <AppShell>
      <div className="w-full max-w-none px-3 sm:px-5 pb-[calc(92px+env(safe-area-inset-bottom))] lg:pb-6 overflow-x-hidden min-w-0">
      {/* Compact graph-first header preserving Mathua's heading copy */}
      <header className="pt-1 sm:pt-3 pb-2 flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-baseline gap-x-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => { if (window.history.length > 1) window.history.back() }}
            className="text-mathua-secondary text-xs font-mono hover:text-mathua-blue cursor-pointer shrink-0 min-h-[36px] inline-flex items-center"
          >
            ← Back
          </button>
          <span className="text-mathua-border shrink-0" aria-hidden="true">/</span>
          <span className="hidden md:inline font-mono text-[10px] uppercase tracking-[0.15em] text-mathua-muted shrink-0">
            Your knowledge graph
          </span>
          <h1 className="text-sm sm:text-base font-medium text-mathua-primary truncate min-w-0">
            Explore the concept map
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0 font-mono">
          {connected && loggedIn && scores ? (
            <button
              ref={statsToggleRef}
              type="button"
              onClick={() => setStatsOpen(o => !o)}
              aria-expanded={statsOpen}
              className="inline-flex items-center gap-1.5 sm:gap-2 border border-mathua-border bg-mathua-surface px-2.5 min-h-[36px] text-[10px] uppercase tracking-wider text-mathua-secondary hover:border-mathua-blue hover:text-mathua-primary transition-colors cursor-pointer"
            >
              <span className="text-mathua-blue">{scores.concepts_mastered} mastered</span>
              <span className="hidden sm:inline text-mathua-border" aria-hidden="true">·</span>
              <span className="hidden sm:inline">{scores.current_streak}d streak</span>
              {totalDueCount > 0 && (
                <>
                  <span className="text-mathua-border" aria-hidden="true">·</span>
                  <span className="text-mathua-red">{totalDueCount} need review</span>
                </>
              )}
              {statsOpen ? (
                <ChevronUp size={12} isAnimated={false} />
              ) : (
                <ChevronDown size={12} isAnimated={false} />
              )}
            </button>
          ) : (
            <Link
              href="/learn"
              className="inline-flex items-center border border-mathua-border bg-mathua-surface px-2.5 min-h-[36px] text-[10px] uppercase tracking-wider text-mathua-blue hover:border-mathua-blue transition-colors whitespace-nowrap"
            >
              Start learning →
            </Link>
          )}
        </div>
      </header>

      {statsOpen && connected && loggedIn && scores && (
        <div ref={statsContainerRef} className="mb-2.5">
          <ProgressSummary
            scores={scores}
            weakByDomain={weakByDomain}
            onSelectDomain={d => {
              setDomainFilter(d)
              setStatsOpen(false)
            }}
            theme={activeTheme}
            compact
          />
        </div>
      )}

      <GraphToolbar
        domains={domainCards}
        concepts={statusSource}
        conceptStatuses={conceptStatuses}
        activeDomain={activeDomain}
        goalId={goalId}
        goalLabel={goalConcept?.label ?? null}
        hasProgress={hasAnyProgress}
        theme={activeTheme}
        onSelectDomain={setDomainFilter}
        onSelectConcept={handleJumpToConcept}
        onOpenGoalPicker={() => setGoalPickerOpen(true)}
      />

      <div className="w-full max-w-full min-w-0 overflow-hidden">
        {pendingLocalGoal && !goalId && (
          <div className="mb-2.5 border border-mathua-border bg-mathua-surface px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-mathua-primary">
              This device has a saved goal: {conceptById.get(pendingLocalGoal)?.label ?? pendingLocalGoal}.
            </p>
            <div className="flex items-center gap-2">
              <button type="button" onClick={handleUseLocalGoal} className="font-mono text-[10px] uppercase tracking-wider px-2.5 min-h-[32px] border border-mathua-blue text-mathua-blue hover:bg-mathua-blue hover:text-white transition-colors cursor-pointer">Use this goal</button>
              <button type="button" onClick={handleDismissLocalGoal} className="font-mono text-[10px] uppercase tracking-wider px-2.5 min-h-[32px] border border-mathua-border text-mathua-muted hover:text-mathua-primary transition-colors cursor-pointer">Not now</button>
            </div>
          </div>
        )}

        {goalId && goalConcept && goalSummary && (
          <div className="mb-2.5 border border-mathua-blue bg-mathua-surface px-3.5 py-2.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
              <div className="min-w-0 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Goal</span>
                <span className="text-sm text-mathua-primary break-words">{goalConcept.label}</span>
                <span className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">
                  {goalSummary.learned} of {goalSummary.total} learned ({goalSummary.pct}%)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="inline-flex" role="group" aria-label="Goal view mode">
                  <button
                    type="button"
                    aria-pressed={!goalPathOnly}
                    onClick={() => setGoalPathOnly(false)}
                    className={`font-mono text-[10px] uppercase tracking-wider px-2.5 min-h-[30px] border transition-colors cursor-pointer ${
                      !goalPathOnly
                        ? 'bg-mathua-blue text-white border-mathua-blue'
                        : 'border-mathua-border text-mathua-muted hover:text-mathua-blue'
                    }`}
                  >
                    Full graph
                  </button>
                  <button
                    type="button"
                    aria-pressed={goalPathOnly}
                    onClick={() => setGoalPathOnly(true)}
                    className={`font-mono text-[10px] uppercase tracking-wider px-2.5 min-h-[30px] border border-l-0 transition-colors cursor-pointer ${
                      goalPathOnly
                        ? 'bg-mathua-blue text-white border-mathua-blue'
                        : 'border-mathua-border text-mathua-muted hover:text-mathua-blue'
                    }`}
                  >
                    Goal path
                  </button>
                </div>
                <button type="button" onClick={handleClearGoal} className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted hover:text-mathua-red transition-colors px-1.5 cursor-pointer">
                  Clear goal
                </button>
              </div>
            </div>
            <div className="mt-2 h-1 w-full bg-mathua-border" aria-hidden="true">
              <div className="h-full bg-mathua-blue transition-all" style={{ width: `${goalSummary.pct}%` }} />
            </div>
            <div className="mt-1.5 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              {nextStepConcept ? (
                <Link href={`/learn?concept=${encodeURIComponent(nextStepConcept.id)}`} className="inline-flex max-w-full items-start gap-1 break-words text-left font-mono text-[11px] uppercase tracking-wider text-mathua-blue leading-snug hover:text-mathua-blue-hover">
                  Next step: {nextStepConcept.label} &#8594;
                </Link>
              ) : (
                <p className="text-xs text-mathua-secondary">No ready step yet. Review a prerequisite to unlock the next one.</p>
              )}
              <span className="text-[11px] text-mathua-muted">
                {goalPathOnly
                  ? 'Showing the goal and its prerequisites.'
                  : 'Showing full graph context.'}
              </span>
            </div>
          </div>
        )}

        {focusId && focusConcept && (
          <div className="mb-2.5 border border-mathua-border bg-mathua-surface px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <button
                type="button"
                onClick={handleClearFocus}
                className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted hover:text-mathua-blue transition-colors cursor-pointer"
              >
                ← All
              </button>
              <span className="text-mathua-border" aria-hidden="true">/</span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-mathua-muted">Focus</span>
              <span className="text-xs sm:text-sm text-mathua-primary break-words">{focusConcept.label}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0 font-mono">
              <button
                type="button"
                onClick={() => setDomainFilter(focusConcept.domain)}
                className="text-[10px] uppercase tracking-wider text-mathua-blue hover:text-mathua-blue-hover transition-colors cursor-pointer"
              >
                Open {domainLabel(focusConcept.domain)} →
              </button>
              <button type="button" onClick={handleClearFocus} className="text-[10px] uppercase tracking-wider text-mathua-muted hover:text-mathua-primary transition-colors cursor-pointer">
                Exit focus
              </button>
            </div>
          </div>
        )}

        {activeDomain && activeDomainCard && !focusId && (
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border border-mathua-border bg-mathua-surface px-3.5 py-2 font-mono">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setDomainFilter(null)}
                className="shrink-0 text-[10px] uppercase tracking-wider text-mathua-muted hover:text-mathua-blue transition-colors cursor-pointer"
              >
                ← All
              </button>
              <span className="text-mathua-border" aria-hidden="true">/</span>
              <span
                className="w-[3px] h-4 shrink-0"
                style={{ background: domainColor(activeDomain, activeTheme) }}
                aria-hidden="true"
              />
              <span className="text-xs sm:text-sm text-mathua-primary truncate">
                {domainLabel(activeDomain)}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider text-mathua-muted shrink-0">
              <span>{activeDomainCard.learned}/{activeDomainCard.total} learned</span>
              {activeDomainCard.inProgress > 0 && (
                <span className="text-mathua-blue">{activeDomainCard.inProgress} in progress</span>
              )}
              {activeDomainCard.due > 0 && (
                <span style={{ color: '#f59e0b' }}>{activeDomainCard.due} due for review</span>
              )}
              {hasAnyProgress && (
                <div className="hidden sm:block w-24 h-1.5 bg-mathua-border" aria-hidden="true">
                  <div
                    className="h-full transition-all"
                    style={{
                      width: `${activeDomainCard.pct}%`,
                      background: activeDomainCard.pct === 100 ? 'var(--accent-green)' : 'var(--accent-blue)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {graphError && (
          <div role="alert" className="mb-2.5 flex flex-wrap items-center gap-3 border border-mathua-red bg-mathua-surface px-3.5 py-2.5">
            <span className="font-mono text-xs text-mathua-red">Couldn&apos;t load the live graph: showing the bundled fallback.</span>
            <button
              type="button"
              onClick={loadGraph}
              className="font-mono text-xs text-mathua-blue hover:text-mathua-blue-hover uppercase tracking-wider cursor-pointer"
            >
              Retry →
            </button>
          </div>
        )}

        {/* The real React Flow concept graph is always the main show: All mounts
            all 4,035 concepts with precomputed positions, viewport culling and
            Contextual Zoom; selecting a domain, focus concept or goal path
            re-lays out that subset cleanly. */}
        {statusSource.length === 0 ? (
          <div style={graphLoadingStyle}>
            <Loading label="LOADING GRAPH" />
          </div>
        ) : (
          <ConceptGraphFlow
            concepts={statusSource}
            conceptStatuses={conceptStatuses}
            conceptProgress={conceptProgress}
            theme={activeTheme}
            onPathNodes={onPathNodes}
            selectedId={selectedId}
            onSelectionChange={handleSelectionChange}
            focusDomain={activeDomain}
            goalId={goalId}
            trimToGoal={goalPathOnly}
            focusId={focusId}
            onSetGoal={handleSetGoal}
            onClearGoal={handleClearGoal}
            onFocus={handleFocus}
            onClearFocus={handleClearFocus}
            onSelectDomain={setDomainFilter}
            hideSearch
          />
        )}
      </div>

    </div>

    <Footer />
    {goalPickerOpen && (
      <GoalPicker
        concepts={goalSource}
        currentGoalId={goalId}
        theme={activeTheme}
        onSelect={id => {
          setGoalPickerOpen(false)
          void handleSetGoal(id)
        }}
        onClose={() => setGoalPickerOpen(false)}
      />
    )}
    </AppShell>
  )
}

export default function GraphPage() {
  return (
    <Suspense fallback={<div style={{ background: 'var(--bg)', minHeight: '100vh' }} />}>
      <GraphContent />
    </Suspense>
  )
}
