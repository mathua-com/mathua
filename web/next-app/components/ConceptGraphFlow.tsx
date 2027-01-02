'use client'

import { useMemo, useState, useEffect, useCallback, useRef, useImperativeHandle, memo, type MouseEvent as ReactMouseEvent, type RefObject } from 'react'
import { Close, Play } from './icons'
import { countsAsMastered } from '../lib/progress'
import { goalScope } from '../lib/goalScope'
import { domainColor, domainLabel } from '../lib/graphDomains'
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Handle,
  Position,
  MarkerType,
  BaseEdge,
  getSmoothStepPath,
  useReactFlow,
  useStore,
  type ReactFlowState,
  type Node,
  type Edge,
  type NodeProps,
  type EdgeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/base.css'
import Fuse from 'fuse.js'
import dagre from 'dagre'
import type { GraphStatus } from '../lib/graphStatus'
import { precomputedLayout, type FlowPoint } from '../lib/flowLayout'

export type { GraphStatus }

export interface GraphConcept {
  id: string
  label: string
  domain: string
  prerequisites: string[]
}

interface ConceptGraphFlowProps {
  concepts: GraphConcept[]
  conceptStatuses?: Record<string, GraphStatus>
  conceptProgress?: Record<string, number>
  theme?: 'dark' | 'light'
  onPathNodes?: string[]
  /** Concepts shown as context, not as part of the host course. */
  contextIds?: string[]
  /**
   * Dim every node outside the selected concept's neighborhood. On by default,
   * which suits a focus view. A course map keeps its whole syllabus legible and
   * highlights the selected concept instead, so it turns this off.
   */
  dimUnrelated?: boolean
  /**
   * Lay out only the concepts handed in. The precomputed layout describes the
   * whole corpus, so slicing it leaves a host's course scattered across a
   * canvas far larger than the course, which fit view can only shrink.
   */
  compact?: boolean
  /**
   * Optional syllabus unit grouping (keyed by concept ID) used in compact mode
   * to arrange course concepts into ordered unit bands without inventing edges.
   */
  conceptGroups?: Record<string, { label: string; order: number }>
  /**
   * Optional verified transitive-reduced prerequisite edges (derived from the
   * canonical curriculum DAG when intermediate prerequisites are hidden).
   */
  extraEdges?: { source: string; target: string; indirect?: boolean }[]
  selectedId?: string | null
  onSelectionChange?: (id: string | null) => void
  /** Open the lesson without leaving the host surface. */
  onLearn?: (id: string) => void
  /** When set, mount only this domain plus its one-hop neighbourhood. */
  focusDomain?: string | null
  /** When set, mount only this concept and its prerequisite closure. */
  goalId?: string | null
  /** When true, goal mode filters the graph to the goal path. */
  trimToGoal?: boolean
  /** When set, mount this concept, its prerequisite path and direct unlocks. */
  focusId?: string | null
  onSetGoal?: (id: string) => void
  onClearGoal?: () => void
  onFocus?: (id: string) => void
  onClearFocus?: () => void
  /** Jump directly to a domain's map from a selected node or cross-domain link. */
  onSelectDomain?: (domain: string) => void
  /** Hide the internal SearchOverlay when the host page provides its own search bar. */
  hideSearch?: boolean
}

const STATUS_COLORS: Record<GraphStatus, string> = {
  mastered: '#10b981',
  // Darker amber than `learning`'s, and deliberately so. Both states are "attention"
  // and the brief is that decay is signalled by colour alone, no second bar, no
  // pattern, no badge, no shorter fill, so if the two ambers matched, `learning` and
  // `decaying` would be the same picture. A full bar in a deeper amber reads as
  // "learned, come back to this", which is what it is.
  decaying: '#b45309',
  practicing: '#60a5fa',
  learning: '#f59e0b',
  placed: '#38bdf8',
  unseen: '#71717a',
  locked: '#52525b',
}

const STATUS_LABELS: Record<GraphStatus, string> = {
  mastered: 'Mastered',
  decaying: 'Due for review',
  practicing: 'Practicing',
  learning: 'Learning',
  placed: 'Placed (Diagnostic)',
  unseen: 'Unseen',
  locked: 'Locked',
}

const STATUS_LEGEND_ORDER: readonly GraphStatus[] = [
  'mastered',
  'practicing',
  'learning',
  'decaying',
  'placed',
  'unseen',
  'locked',
]

const AMBIENT_KEY = 'mathua_graph_flow'

// Three-tier Contextual Zoom selector: returns one of three discrete strings
// so nodes only re-render when crossing 0.20 or 0.45 zoom, never per frame.
//   'overview' (< 0.20): 1 lightweight colored block per node so all 4,035
//                        concepts fit cleanly on screen and stay fast.
//   'compact'  (0.20..0.45): crisp domain stripe + status dot + larger label.
//   'detail'   (>= 0.45): full card with mastery bar, Goal badge and tooltip.
type ZoomTier = 'overview' | 'compact' | 'detail'
const selectZoomTier = (s: ReactFlowState): ZoomTier => {
  const z = s.transform[2]
  if (z < 0.2) return 'overview'
  if (z < 0.45) return 'compact'
  return 'detail'
}

type ConceptNodeData = {
  label: string
  domain: string
  theme: 'dark' | 'light'
  status: GraphStatus
  progress?: number
  onPath: boolean
  /** Prerequisite context rather than a concept named by the syllabus. */
  context: boolean
  /** One-hop neighbor outside the currently focused domain. */
  external: boolean
  dimmed: boolean
  selected: boolean
  isGoal: boolean
  isFocus: boolean
  onSelect?: (id: string) => void
}

type ConceptFlowNode = Node<ConceptNodeData, 'concept'>

const ConceptNode = memo(function ConceptNode({ id, data }: NodeProps<ConceptFlowNode>) {
  const zoomTier = useStore(selectZoomTier)
  const showDetail = zoomTier === 'detail'
  const statusColor = STATUS_COLORS[data.status] ?? STATUS_COLORS.unseen
  const domColor = domainColor(data.domain, data.theme)
  const progressPct =
    typeof data.progress === 'number' ? Math.round(data.progress * 100) : null
  const ariaLabel = `${data.label}, ${domainLabel(data.domain)} domain, ${STATUS_LABELS[data.status] ?? data.status}${data.context ? ', prerequisite context' : ''}${data.external ? ', neighboring domain' : ''}${data.isGoal ? ', your goal' : ''}${progressPct !== null ? `, ${progressPct}% toward mastery` : ''}`

  if (zoomTier === 'overview') {
    const overviewFill =
      data.status === 'mastered' || data.status === 'decaying' || data.status === 'learning' || data.status === 'practicing'
        ? statusColor
        : domColor
    return (
      <div
        className="concept-node"
        role="button"
        tabIndex={0}
        aria-label={ariaLabel}
        aria-pressed={data.selected}
        data-context={data.context ? 'true' : undefined}
        data-external={data.external ? 'true' : undefined}
        style={{
          width: 180,
          height: 40,
          position: 'relative' as const,
          background: overviewFill,
          opacity: data.dimmed ? 0.14 : data.status === 'locked' ? 0.45 : 0.9,
          outline: data.selected || data.isGoal ? '6px solid var(--accent-blue)' : undefined,
          cursor: 'pointer',
        }}
      >
        <Handle type="target" position={Position.Left} style={{ opacity: 0, pointerEvents: 'none' }} />
        <Handle type="source" position={Position.Right} style={{ opacity: 0, pointerEvents: 'none' }} />
      </div>
    )
  }

  const pulseClass = showDetail
    ? data.status === 'mastered'
      ? ' node-pulse-mastered'
      : data.status === 'learning'
        ? ' node-breathe-learning'
        : ''
    : ''
  return (
    <div
      className={`concept-node${pulseClass}`}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-pressed={data.selected}
      data-context={data.context ? 'true' : undefined}
      data-external={data.external ? 'true' : undefined}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          e.stopPropagation()
          data.onSelect?.(id)
        }
      }}
      style={{
        width: 180,
        height: 40,
        position: 'relative' as const,
        opacity: data.dimmed ? 0.22 : data.context || data.external ? 0.85 : 1,
        transition: 'opacity 150ms ease',
        fontFamily: "var(--font-jetbrains-mono), 'JetBrains Mono', monospace",
        fontSize: showDetail ? 11 : 13,
        color: 'var(--text-primary)',
        cursor: 'pointer',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative' as const,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '0 10px',
          background: 'var(--surface-elevated)',
          border: data.isGoal
            ? `1.5px solid var(--accent-blue)`
            : data.selected
              ? `1.5px solid ${statusColor}`
              : data.onPath
                ? '1px solid var(--accent-teal)'
                : data.context || data.external
                  ? '1px dashed var(--border-strong)'
                  : '1px solid var(--border)',
          boxShadow: data.isFocus ? `0 0 0 1px ${statusColor}` : undefined,
          overflow: 'hidden',
        }}
      >
        <Handle type="target" position={Position.Left} style={{ opacity: 0, pointerEvents: 'none' }} />
        <span style={{ width: showDetail ? 3 : 5, height: 22, flexShrink: 0, background: domColor }} />
        <span style={{ width: 8, height: 8, borderRadius: '50%', flexShrink: 0, background: statusColor }} />
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1, minWidth: 0 }}>{data.label}</span>
        {showDetail && data.isGoal && (
          <span
            style={{
              flexShrink: 0,
              fontSize: 8,
              lineHeight: '12px',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--accent-blue)',
              border: '0.5px solid var(--accent-blue)',
              padding: '0 3px',
            }}
          >
            Goal
          </span>
        )}
        <Handle type="source" position={Position.Right} style={{ opacity: 0, pointerEvents: 'none' }} />
        {showDetail && (
          <div
            data-progress={progressPct ?? 0}
            aria-hidden
            style={{
              position: 'absolute',
              left: 8,
              right: 8,
              bottom: 3,
              height: 4,
              background: 'var(--border)',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${progressPct ?? 0}%`,
                background: statusColor,
                transition: 'width 300ms ease',
              }}
            />
          </div>
        )}
      </div>
      {showDetail && (
        <div
          className="node-progress-tip"
          aria-hidden
          style={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            marginTop: 4,
            zIndex: 10,
            whiteSpace: 'nowrap' as const,
            pointerEvents: 'none' as const,
            color: 'var(--text-secondary)',
            background: 'var(--surface-elevated)',
            border: '0.5px solid var(--border-strong)',
            padding: '3px 8px',
          }}
        >
          {data.status === 'decaying'
            ? 'Due for review'
            : progressPct !== null
              ? `${progressPct}% toward mastery`
              : 'Not started'}
        </div>
      )}
    </div>
  )
})

type GroupHeaderNodeData = {
  label: string
  count: number
  width: number
}

type GroupHeaderFlowNode = Node<GroupHeaderNodeData, 'groupHeader'>
type AnyFlowNode = ConceptFlowNode | GroupHeaderFlowNode

const GroupHeaderNode = memo(function GroupHeaderNode({ data }: NodeProps<GroupHeaderFlowNode>) {
  return (
    <div
      data-testid="graph-unit-header"
      style={{
        width: data.width,
        height: 28,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 8,
        padding: '0 2px 4px',
        borderBottom: '1px solid var(--border-strong)',
        fontFamily: "var(--font-jetbrains-mono), 'JetBrains Mono', monospace",
        fontSize: 10,
        letterSpacing: '0.06em',
        textTransform: 'uppercase',
        color: 'var(--text-secondary)',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>
        {data.label}
      </span>
      <span style={{ flexShrink: 0, color: 'var(--text-muted)' }}>
        {data.count}
      </span>
    </div>
  )
})

const nodeTypes = { concept: ConceptNode, groupHeader: GroupHeaderNode }

type FlowEdgeData = {
  variant: 'plain' | 'flow' | 'ambient'
  highlighted: boolean
  indirect?: boolean
}

type ConceptFlowEdge = Edge<FlowEdgeData, 'flowedge'>

const FlowEdge = memo(function FlowEdge({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd }: EdgeProps<ConceptFlowEdge>) {
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 12,
  })
  const variantClass = data?.variant === 'flow' ? ' edge-flow' : data?.variant === 'ambient' ? ' edge-ambient' : ''
  return (
    <BaseEdge
      path={path}
      markerEnd={markerEnd}
      className={variantClass}
      style={{
        stroke: data?.highlighted ? 'var(--accent-blue)' : 'var(--border)',
        strokeWidth: data?.highlighted ? 1.6 : 1,
        strokeDasharray: data?.indirect && !data?.highlighted ? '4 4' : undefined,
        opacity: data?.variant === 'ambient' && !data?.highlighted ? 0.5 : data?.indirect && !data?.highlighted ? 0.8 : 1,
      }}
    />
  )
})

const edgeTypes = { flowedge: FlowEdge }

// Stable object identities: React Flow re-renders on new prop references, so
// these must not be recreated per render (see React Flow performance guide).
const DEFAULT_EDGE_OPTIONS = { type: 'flowedge' as const }
const PRO_OPTIONS = { hideAttribution: true }
// minZoom keeps a subset framed at a readable label size. Fitting all of a
// domain's 276 nodes shrank them to ~0.15, so the map opened as unreadable
// dashes; at 0.55 the learner sees legible nodes and pans. Manual zoom-out to
// the canvas minZoom (0.03) is still available.
const FIT_VIEW_OPTIONS = { padding: 0.15, minZoom: 0.55, maxZoom: 1 }
const FULL_FIT_VIEW_OPTIONS = { padding: 0.05, minZoom: 0.02, maxZoom: 1 }
const COMPACT_FIT_VIEW_OPTIONS = { padding: 0.12, minZoom: 0.35, maxZoom: 1 }
const MINIMAP_STYLE = { background: 'var(--surface-elevated)' }
const CONTROLS_STYLE = {
  background: 'var(--surface-elevated)',
  borderColor: 'var(--border)',
  color: 'var(--text-primary)',
}

interface UnitHeaderLayout {
  id: string
  label: string
  count: number
  x: number
  y: number
  width: number
}

interface LayoutResult {
  positions: Map<string, FlowPoint>
  headers: UnitHeaderLayout[]
}

function layoutSubsetBlock(
  concepts: GraphConcept[],
  extraEdges?: { source: string; target: string }[],
  maxGridCols = 4,
): { positions: Map<string, FlowPoint>; width: number; height: number } {
  if (concepts.length === 0) {
    return { positions: new Map<string, FlowPoint>(), width: 0, height: 0 }
  }

  const byId = new Map(concepts.map(c => [c.id, c]))
  const known = new Set(concepts.map(c => c.id))
  const domainOrder: string[] = []
  const seenDomains = new Set<string>()
  for (const c of concepts) {
    if (!seenDomains.has(c.domain)) {
      seenDomains.add(c.domain)
      domainOrder.push(c.domain)
    }
  }

  const hasEdge = new Set<string>()
  const edgeKeys = new Set<string>()
  const edges: { source: string; target: string }[] = []
  const pushEdge = (source: string, target: string) => {
    if (!known.has(source) || !known.has(target) || source === target) return
    const key = `${source}->${target}`
    if (edgeKeys.has(key)) return
    edgeKeys.add(key)
    edges.push({ source, target })
    hasEdge.add(source)
    hasEdge.add(target)
  }
  for (const c of concepts) {
    for (const p of c.prerequisites) pushEdge(p, c.id)
  }
  if (extraEdges) {
    for (const e of extraEdges) pushEdge(e.source, e.target)
  }

  const connected = concepts.filter(c => hasEdge.has(c.id))
  const isolated = concepts.filter(c => !hasEdge.has(c.id))
  const positions = new Map<string, FlowPoint>()

  let connectedBottomY = 0
  let minConnectedX = Number.POSITIVE_INFINITY
  let maxX = 180
  let maxY = 40

  if (connected.length > 0) {
    const g = new dagre.graphlib.Graph()
    g.setGraph({ rankdir: 'LR', nodesep: 16, ranksep: 64, marginx: 0, marginy: 0 })
    g.setDefaultEdgeLabel(() => ({}))
    for (const c of connected) g.setNode(c.id, { width: 180, height: 40 })
    for (const e of edges) g.setEdge(e.source, e.target)
    dagre.layout(g)

    const byRank = new Map<number, string[]>()
    for (const c of connected) {
      const n = g.node(c.id)
      if (!n) continue
      const rank = Math.round(n.x)
      if (!byRank.has(rank)) byRank.set(rank, [])
      byRank.get(rank)!.push(c.id)
    }

    byRank.forEach(ids => {
      ids.sort((a, b) => {
        const ca = byId.get(a)!
        const cb = byId.get(b)!
        const d = domainOrder.indexOf(ca.domain) - domainOrder.indexOf(cb.domain)
        return d !== 0 ? d : ca.label.localeCompare(cb.label)
      })
      let prevDomain: string | null = null
      let y = 0
      for (const id of ids) {
        const c = byId.get(id)!
        if (prevDomain !== null && c.domain !== prevDomain) y += 22
        const x = g.node(id).x - 90
        if (x < minConnectedX) minConnectedX = x
        positions.set(id, { x, y })
        prevDomain = c.domain
        y += 40 + 16
        if (y > connectedBottomY) connectedBottomY = y
      }
    })

    // Normalize x so every block starts at x = 0.
    if (Number.isFinite(minConnectedX) && minConnectedX !== 0) {
      positions.forEach((pt, id) => {
        positions.set(id, { x: pt.x - minConnectedX, y: pt.y })
      })
    }
  }

  // Standalone nodes (no internal prerequisite edges in this subset) are laid
  // out in a balanced multi-column grid rather than stacked into a single tall
  // rank-0 pole. This keeps sparse course syllabi centered and legible.
  if (isolated.length > 0) {
    isolated.sort((a, b) => {
      const d = domainOrder.indexOf(a.domain) - domainOrder.indexOf(b.domain)
      return d !== 0 ? d : a.label.localeCompare(b.label)
    })
    const cols = isolated.length <= 2
      ? isolated.length
      : Math.min(maxGridCols, Math.max(2, Math.ceil(Math.sqrt(isolated.length * 1.4))))
    const startY = connected.length > 0 ? connectedBottomY + 24 : 0
    const colStep = 204
    const rowStep = 54
    for (let i = 0; i < isolated.length; i++) {
      const col = i % cols
      const row = Math.floor(i / cols)
      positions.set(isolated[i].id, {
        x: col * colStep,
        y: startY + row * rowStep,
      })
    }
  }

  maxX = 0
  maxY = 0
  positions.forEach(pt => {
    if (pt.x + 180 > maxX) maxX = pt.x + 180
    if (pt.y + 40 > maxY) maxY = pt.y + 40
  })

  return { positions, width: Math.max(180, maxX), height: Math.max(40, maxY) }
}

function layoutWithDagre(
  concepts: GraphConcept[],
  extraEdges?: { source: string; target: string }[],
  conceptGroups?: Record<string, { label: string; order: number }>,
): LayoutResult {
  if (concepts.length === 0) return { positions: new Map<string, FlowPoint>(), headers: [] }

  if (conceptGroups) {
    const groups = new Map<string, { label: string; order: number; concepts: GraphConcept[] }>()
    for (const c of concepts) {
      const g = conceptGroups[c.id]
      const label = g?.label?.trim() || 'Other topics'
      const order = g ? g.order : Number.MAX_SAFE_INTEGER
      const existing = groups.get(label)
      if (existing) {
        existing.concepts.push(c)
        if (order < existing.order) existing.order = order
      } else {
        groups.set(label, { label, order, concepts: [c] })
      }
    }

    const namedCount = [...groups.keys()].filter(k => k !== 'Other topics').length
    if (namedCount >= 2) {
      const ordered = [...groups.values()].sort((a, b) =>
        a.order !== b.order ? a.order - b.order : a.label.localeCompare(b.label)
      )
      const blocks = ordered.map((group, idx) => ({
        id: `__unit_hdr_${idx}`,
        label: group.label,
        count: group.concepts.length,
        ...layoutSubsetBlock(group.concepts, extraEdges, 3),
      }))

      // Place unit bands in a balanced 2-column grid (unless a single band is
      // wide enough to span its own full row).
      const positions = new Map<string, FlowPoint>()
      const headers: UnitHeaderLayout[] = []
      const headerHeight = 36
      const colGap = 56
      const rowGap = 44
      const wideThreshold = 680

      let cursorY = 0
      let i = 0
      while (i < blocks.length) {
        const left = blocks[i]
        const right = i + 1 < blocks.length ? blocks[i + 1] : null
        const pairFits = right !== null && left.width <= wideThreshold && right.width <= wideThreshold

        if (pairFits && right) {
          headers.push({
            id: left.id,
            label: left.label,
            count: left.count,
            x: 0,
            y: cursorY,
            width: Math.max(220, left.width),
          })
          left.positions.forEach((pt, cid) => {
            positions.set(cid, { x: pt.x, y: cursorY + headerHeight + pt.y })
          })

          const rightX = Math.max(220, left.width) + colGap
          headers.push({
            id: right.id,
            label: right.label,
            count: right.count,
            x: rightX,
            y: cursorY,
            width: Math.max(220, right.width),
          })
          right.positions.forEach((pt, cid) => {
            positions.set(cid, { x: rightX + pt.x, y: cursorY + headerHeight + pt.y })
          })

          cursorY += headerHeight + Math.max(left.height, right.height) + rowGap
          i += 2
        } else {
          headers.push({
            id: left.id,
            label: left.label,
            count: left.count,
            x: 0,
            y: cursorY,
            width: Math.max(220, left.width),
          })
          left.positions.forEach((pt, cid) => {
            positions.set(cid, { x: pt.x, y: cursorY + headerHeight + pt.y })
          })
          cursorY += headerHeight + left.height + rowGap
          i += 1
        }
      }

      return { positions, headers }
    }
  }

  const single = layoutSubsetBlock(concepts, extraEdges, 4)
  return { positions: single.positions, headers: [] }
}

interface SearchResult {
  id: string
  label: string
  domain: string
}

function SearchOverlay({
  concepts,
  theme,
  onSelect,
}: {
  concepts: GraphConcept[]
  theme: 'dark' | 'light'
  onSelect: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  const searchable = useMemo(
    () =>
      open
        ? concepts.map(c => ({
            id: c.id,
            label: c.label,
            domain: c.domain,
            domainText: domainLabel(c.domain),
          }))
        : [],
    [concepts, open]
  )

  const fuse = useMemo(
    () =>
      open
        ? new Fuse(searchable, {
            keys: [
              { name: 'label', weight: 2 },
              { name: 'domainText', weight: 1 },
              { name: 'domain', weight: 0.8 },
            ],
            threshold: 0.4,
            minMatchCharLength: 2,
          })
        : null,
    [searchable, open]
  )

  const results = useMemo<SearchResult[]>(() => {
    if (!fuse || !query.trim()) return []
    return fuse
      .search(query.trim())
      .slice(0, 8)
      .map(r => ({ id: r.item.id, label: r.item.label, domain: r.item.domain }))
  }, [query, fuse])

  useEffect(() => {
    function handleOutside(e: PointerEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as globalThis.Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside, true)
    return () => document.removeEventListener('pointerdown', handleOutside, true)
  }, [])

  return (
    <div
      ref={boxRef}
      className="absolute top-2.5 left-[64px] right-[88px] sm:right-auto sm:left-16 sm:w-[240px] z-[5] font-mono"
    >
      <input
        value={query}
        onChange={e => {
          setQuery(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        aria-label="Search concepts"
        onKeyDown={e => {
          if (e.key === 'Enter' && results.length > 0) {
            onSelect(results[0].id)
            setOpen(false)
          }
          if (e.key === 'Escape') setOpen(false)
        }}
        placeholder="Search concepts…"
        className="w-full min-h-[44px] sm:min-h-[36px] sm:h-9 px-2.5 text-sm sm:text-[11px] font-mono text-mathua-primary bg-mathua-surface-elevated border-[0.5px] border-mathua-border-strong outline-none focus:border-mathua-blue"
      />
      {open && results.length > 0 && (
        <div className="mt-1 bg-mathua-surface-elevated border-[0.5px] border-mathua-border overflow-hidden max-h-[min(50dvh,240px)] overflow-y-auto">
          {results.map(r => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                onSelect(r.id)
                setOpen(false)
                setQuery('')
              }}
              className="flex items-center gap-2 w-full text-left px-2.5 py-2 min-h-[36px] text-[11px] font-mono text-mathua-secondary bg-transparent border-none border-b-[0.5px] border-mathua-border last:border-b-0 cursor-pointer hover:bg-mathua-code"
            >
              <span className="w-[3px] h-3.5 shrink-0" style={{ background: domainColor(r.domain, theme) }} />
              <span className="truncate flex-1 min-w-0 text-mathua-primary">{r.label}</span>
              <span className="shrink-0 text-[9px] uppercase tracking-wider text-mathua-muted max-w-[96px] truncate">
                {domainLabel(r.domain)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function AmbientToggle({
  enabled,
  onToggle,
}: {
  enabled: boolean
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title="Toggle edge flow animation"
      aria-label="Toggle edge flow animation"
      className={`inline-flex min-h-[44px] sm:min-h-0 sm:h-9 items-center px-2.5 font-mono text-[10px] uppercase tracking-[0.05em] border-[0.5px] border-mathua-border-strong cursor-pointer transition-colors ${
        enabled
          ? 'bg-mathua-blue text-white'
          : 'bg-mathua-surface-elevated text-mathua-muted hover:text-mathua-primary'
      }`}
    >
      <Play
        size={12}
        duration={1}
        className="inline-block align-[-1px]"
      />
      <span className="ml-1">Flow</span>
    </button>
  )
}

function LegendToggle({
  open,
  onToggle,
  onClose,
  showExternalNote,
}: {
  open: boolean
  onToggle: () => void
  onClose: () => void
  showExternalNote: boolean
}) {
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleOutside(e: PointerEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as globalThis.Node)) onClose()
    }
    document.addEventListener('pointerdown', handleOutside, true)
    return () => document.removeEventListener('pointerdown', handleOutside, true)
  }, [open, onClose])

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={open ? 'Hide mastery legend' : 'Show mastery legend'}
        className={`inline-flex min-h-[44px] sm:min-h-0 sm:h-9 items-center px-2.5 font-mono text-[10px] uppercase tracking-[0.05em] border-[0.5px] border-mathua-border-strong cursor-pointer transition-colors ${
          open
            ? 'bg-mathua-blue text-white'
            : 'bg-mathua-surface-elevated text-mathua-muted hover:text-mathua-primary'
        }`}
      >
        Legend
      </button>
      {open && (
        <div
          role="region"
          aria-label="Mastery status legend"
          className="absolute right-0 top-full mt-1.5 w-[min(224px,calc(100vw-40px))] border-[0.5px] border-mathua-border-strong bg-mathua-surface-elevated p-3 font-mono z-[7]"
        >
          <div className="text-[9px] uppercase tracking-[0.08em] text-mathua-muted mb-2">
            Status
          </div>
          <ul className="m-0 list-none p-0 space-y-1.5">
            {STATUS_LEGEND_ORDER.map(status => (
              <li key={status} className="flex items-center gap-2 text-[11px] text-mathua-secondary">
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    flexShrink: 0,
                    background: STATUS_COLORS[status],
                  }}
                  aria-hidden="true"
                />
                <span>{STATUS_LABELS[status]}</span>
              </li>
            ))}
          </ul>
          {showExternalNote && (
            <div className="mt-2.5 pt-2 border-t-[0.5px] border-mathua-border flex items-center gap-2 text-[10px] text-mathua-muted">
              <span
                className="w-3.5 h-2.5 shrink-0"
                style={{ border: '1px dashed var(--border-strong)' }}
                aria-hidden="true"
              />
              <span>Neighboring domain</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

const LIST_TOGGLE_LABEL = 'List'

function ListToggleButton({
  open,
  onToggle,
  buttonRef,
}: {
  open: boolean
  onToggle: () => void
  buttonRef?: React.RefObject<HTMLButtonElement | null>
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onToggle}
      title="Browse concepts as a keyboard-accessible list"
      aria-expanded={open}
      aria-label={open ? 'Close concept list' : 'Open concept list'}
      className={`absolute top-2.5 left-2.5 z-[6] min-h-[44px] sm:min-h-[36px] sm:h-9 px-2.5 text-[10px] uppercase tracking-[0.05em] font-mono border-[0.5px] border-mathua-border-strong cursor-pointer transition-colors ${open ? 'bg-mathua-teal text-white' : 'bg-mathua-surface-elevated text-mathua-muted hover:text-mathua-primary'}`}
    >
      {LIST_TOGGLE_LABEL}
    </button>
  )
}

function ListView({
  concepts,
  conceptStatuses,
  selectedId,
  theme,
  toggleRef,
  onSelect,
  onClose,
}: {
  concepts: GraphConcept[]
  conceptStatuses?: Record<string, GraphStatus>
  selectedId: string | null
  theme: 'dark' | 'light'
  toggleRef?: React.RefObject<HTMLButtonElement | null>
  onSelect: (id: string) => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const [expandedDomains, setExpandedDomains] = useState<Set<string>>(() => {
    const selectedDomain = selectedId ? concepts.find(c => c.id === selectedId)?.domain : undefined
    return selectedDomain ? new Set([selectedDomain]) : new Set()
  })
  const inputRef = useRef<HTMLInputElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Only auto-focus on desktop; on phones auto-focus pops up the software
    // keyboard immediately and hides the list before the learner can browse.
    if (typeof window !== 'undefined' && window.innerWidth >= 640) {
      inputRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    function handleOutside(e: PointerEvent) {
      const target = e.target as globalThis.Node
      if (panelRef.current?.contains(target)) return
      if (toggleRef?.current?.contains(target)) return
      onClose()
    }
    document.addEventListener('pointerdown', handleOutside, true)
    return () => document.removeEventListener('pointerdown', handleOutside, true)
  }, [onClose, toggleRef])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return concepts
    return concepts.filter(
      c =>
        c.label.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        domainLabel(c.domain).toLowerCase().includes(q)
    )
  }, [concepts, query])

  const groups = useMemo(() => {
    const order: string[] = []
    const byDomain = new Map<string, GraphConcept[]>()
    for (const c of filtered) {
      if (!byDomain.has(c.domain)) {
        byDomain.set(c.domain, [])
        order.push(c.domain)
      }
      byDomain.get(c.domain)!.push(c)
    }
    return order.map(d => ({ domain: d, items: byDomain.get(d)! }))
  }, [filtered])

  const collapseByDefault = !query.trim() && groups.length > 3

  function toggleDomain(domain: string) {
    setExpandedDomains(prev => {
      const next = new Set(prev)
      if (next.has(domain)) next.delete(domain)
      else next.add(domain)
      return next
    })
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-40 bg-black/35 sm:hidden"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Concept list"
        className="fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] max-h-[54dvh] z-50 sm:absolute sm:inset-x-2 sm:bottom-2 sm:top-12 sm:max-h-none sm:z-[6] flex flex-col overflow-hidden border border-mathua-border-strong sm:border-[0.5px] sm:border-mathua-border bg-mathua-bg sm:bg-mathua-surface-elevated font-mono"
      >
        <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2 border-b-[0.5px] border-mathua-border sm:hidden">
          <div className="flex items-baseline gap-2 min-w-0">
            <span className="text-xs uppercase tracking-wider text-mathua-primary">Concepts</span>
            <span className="text-[10px] uppercase tracking-wider text-mathua-muted">
              {filtered.length.toLocaleString()}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close list"
            className="shrink-0 inline-flex min-h-[36px] items-center px-2 text-[10px] uppercase tracking-wider text-mathua-muted hover:text-mathua-primary cursor-pointer"
          >
            Close
          </button>
        </div>

        <div className="p-2.5 sm:p-2 border-b-[0.5px] border-mathua-border">
          <div className="relative flex items-center">
            <input
              ref={inputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  onClose()
                }
              }}
              placeholder="Filter concepts…"
              aria-label="Filter concepts"
              className="min-h-[44px] sm:min-h-0 sm:h-9 w-full border-[0.5px] border-mathua-border-strong bg-mathua-surface-elevated pl-2.5 pr-10 font-mono text-base sm:text-[11px] text-mathua-primary outline-none focus:border-mathua-blue"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear filter"
                className="absolute right-0.5 inline-flex h-10 w-10 sm:h-8 sm:w-8 items-center justify-center text-mathua-muted hover:text-mathua-primary cursor-pointer"
              >
                <Close size={14} isAnimated={false} />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-2.5 pb-3 sm:px-2 sm:pb-2">
          {groups.map(g => {
            const isOpen = !collapseByDefault || expandedDomains.has(g.domain)
            return (
              <div key={g.domain} className="min-w-0">
                {collapseByDefault ? (
                  <button
                    type="button"
                    onClick={() => toggleDomain(g.domain)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center gap-2.5 py-2.5 min-h-[44px] sm:min-h-0 sm:py-2 px-1 text-left font-mono text-[11px] sm:text-[10px] uppercase tracking-[0.06em] text-mathua-secondary border-none border-b-[0.5px] border-mathua-border bg-transparent hover:text-mathua-primary cursor-pointer"
                  >
                    <span
                      className="w-[3px] h-3.5 shrink-0"
                      style={{ background: domainColor(g.domain, theme) }}
                      aria-hidden="true"
                    />
                    <span className="flex-1 min-w-0 truncate">{domainLabel(g.domain)}</span>
                    <span className="shrink-0 text-mathua-muted">{g.items.length}</span>
                    <span className="shrink-0 w-4 text-center text-mathua-muted">{isOpen ? '−' : '+'}</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 mt-2.5 mb-1 px-1 text-[10px] sm:text-[9px] uppercase tracking-[0.08em] text-mathua-muted">
                    <span
                      className="w-[3px] h-3 shrink-0"
                      style={{ background: domainColor(g.domain, theme) }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{domainLabel(g.domain)} · {g.items.length}</span>
                  </div>
                )}
                {isOpen && g.items.map(c => {
                  const status = conceptStatuses?.[c.id]
                  const isCurrent = c.id === selectedId
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        onSelect(c.id)
                        onClose()
                      }}
                      aria-current={isCurrent ? 'true' : undefined}
                      className={`flex w-full items-start sm:items-center gap-2.5 text-left px-2 py-2.5 min-h-[44px] sm:min-h-[34px] sm:py-1.5 border-none border-b-[0.5px] border-mathua-border cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-mathua-surface-elevated text-mathua-primary'
                          : 'bg-transparent text-mathua-secondary hover:bg-mathua-code hover:text-mathua-primary'
                      }`}
                    >
                      <span
                        className="mt-1.5 sm:mt-0 shrink-0"
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background:
                            status != null ? STATUS_COLORS[status] : STATUS_COLORS.unseen,
                        }}
                        aria-hidden="true"
                      />
                      <span className="flex flex-1 min-w-0 flex-col sm:flex-row sm:items-center sm:justify-between gap-0.5 sm:gap-2">
                        <span className="text-xs sm:text-[11px] leading-snug break-words sm:truncate text-mathua-primary">
                          {c.label}
                        </span>
                        {status && (
                          <span className="shrink-0 text-[10px] sm:text-[9px] uppercase tracking-wider text-mathua-muted">
                            {STATUS_LABELS[status]}
                          </span>
                        )}
                      </span>
                    </button>
                  )
                })}
              </div>
            )
          })}
          {groups.length === 0 && (
            <div className="px-2 py-4 text-xs sm:text-[11px] text-mathua-muted">
              No matching concepts
            </div>
          )}
        </div>
      </div>
    </>
  )
}

interface GraphOverlaysHandle {
  closeTopOverlay: () => boolean
}

const GraphOverlays = memo(function GraphOverlays({
  controlsRef,
  hideSearch,
  browseConcepts,
  conceptStatuses,
  selectedId,
  theme,
  focusDomain,
  isMobile,
  isLargeFullMap,
  ambientOn,
  onSelect,
  onToggleAmbient,
}: {
  controlsRef: RefObject<GraphOverlaysHandle | null>
  hideSearch: boolean
  browseConcepts: GraphConcept[]
  conceptStatuses?: Record<string, GraphStatus>
  selectedId: string | null
  theme: 'dark' | 'light'
  focusDomain: string | null
  isMobile: boolean
  isLargeFullMap: boolean
  ambientOn: boolean
  onSelect: (id: string) => void
  onToggleAmbient: () => void
}) {
  const [listOpen, setListOpen] = useState(false)
  const [legendOpen, setLegendOpen] = useState(false)
  const listToggleRef = useRef<HTMLButtonElement>(null)
  const listOpenRef = useRef(listOpen)
  const legendOpenRef = useRef(legendOpen)

  useEffect(() => {
    listOpenRef.current = listOpen
  }, [listOpen])

  useEffect(() => {
    legendOpenRef.current = legendOpen
  }, [legendOpen])

  useImperativeHandle(
    controlsRef,
    () => ({
      closeTopOverlay() {
        if (listOpenRef.current) {
          setListOpen(false)
          return true
        }
        if (legendOpenRef.current) {
          setLegendOpen(false)
          return true
        }
        return false
      },
    }),
    [],
  )

  return (
    <>
      {!hideSearch && <SearchOverlay concepts={browseConcepts} theme={theme} onSelect={onSelect} />}
      <ListToggleButton
        buttonRef={listToggleRef}
        open={listOpen}
        onToggle={() => {
          setListOpen(o => {
            if (!o) setLegendOpen(false)
            return !o
          })
        }}
      />
      {listOpen && (
        <ListView
          concepts={browseConcepts}
          conceptStatuses={conceptStatuses}
          selectedId={selectedId}
          theme={theme}
          toggleRef={listToggleRef}
          onSelect={onSelect}
          onClose={() => setListOpen(false)}
        />
      )}
      <div className="absolute top-2.5 right-2.5 z-[6] flex items-center gap-1.5">
        <LegendToggle
          open={legendOpen}
          onToggle={() => {
            setLegendOpen(o => {
              if (!o) setListOpen(false)
              return !o
            })
          }}
          onClose={() => setLegendOpen(false)}
          showExternalNote={Boolean(focusDomain)}
        />
        {!isMobile && !isLargeFullMap && <AmbientToggle enabled={ambientOn} onToggle={onToggleAmbient} />}
      </div>
    </>
  )
})

function GraphInner({
  concepts,
  conceptStatuses,
  conceptProgress,
  theme = 'dark',
  onPathNodes,
  contextIds,
  dimUnrelated = true,
  compact = false,
  conceptGroups,
  extraEdges,
  selectedId,
  onSelectionChange,
  onLearn,
  focusDomain = null,
  goalId = null,
  trimToGoal = false,
  focusId = null,
  onSetGoal,
  onClearGoal,
  onFocus,
  onClearFocus,
  onSelectDomain,
  hideSearch = false,
}: ConceptGraphFlowProps) {
  const [isMobile, setIsMobile] = useState(false)
  const [internalSelected, setInternalSelected] = useState<string | null>(selectedId ?? null)
  const [ambientOn, setAmbientOn] = useState(false)
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(true)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const inspectorRef = useRef<HTMLElement>(null)
  const overlaysRef = useRef<GraphOverlaysHandle | null>(null)
  const hoverRef = useRef(false)
  const { setCenter, zoomIn, zoomOut, fitView, getViewport, setViewport } = useReactFlow()

  const effectiveSelected = selectedId !== undefined ? selectedId : internalSelected

  useEffect(() => {
    try {
      setAmbientOn(window.localStorage.getItem(AMBIENT_KEY) === '1')
    } catch {}
  }, [])

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    const el = wrapperRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const obs = new IntersectionObserver(entries => setInView(entries[0]?.isIntersecting ?? true), {
      threshold: 0.02,
    })
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [])

  const ambientActive = ambientOn && !isMobile && inView && tabVisible

  const select = useCallback(
    (id: string | null) => {
      setInternalSelected(id)
      onSelectionChange?.(id)
    },
    [onSelectionChange]
  )

  const fitOptionsRef = useRef(FIT_VIEW_OPTIONS)

  // Keyboard viewport controls. Active while focus is inside the graph or the
  // pointer hovers it, and never while typing in an input.
  useEffect(() => {
    function isEditable(t: EventTarget | null): boolean {
      if (!(t instanceof HTMLElement)) return false
      return (
        t.isContentEditable ||
        t.tagName === 'INPUT' ||
        t.tagName === 'TEXTAREA' ||
        t.tagName === 'SELECT'
      )
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isEditable(e.target)) return
      const wrapper = wrapperRef.current
      const engaged =
        (wrapper !== null && wrapper.contains(document.activeElement)) || hoverRef.current
      if (!engaged) return

      switch (e.key) {
        case '+':
        case '=':
          e.preventDefault()
          zoomIn({ duration: 200 })
          break
        case '-':
        case '_':
          e.preventDefault()
          zoomOut({ duration: 200 })
          break
        case '0':
          e.preventDefault()
          fitView({ ...fitOptionsRef.current, duration: 300 })
          break
        case 'ArrowLeft':
        case 'ArrowRight':
        case 'ArrowUp':
        case 'ArrowDown': {
          e.preventDefault()
          const vp = getViewport()
          const step = 90
          const next = { ...vp }
          if (e.key === 'ArrowLeft') next.x += step
          if (e.key === 'ArrowRight') next.x -= step
          if (e.key === 'ArrowUp') next.y += step
          if (e.key === 'ArrowDown') next.y -= step
          setViewport(next, { duration: 200 })
          break
        }
        case 'Escape':
          e.preventDefault()
          if (!overlaysRef.current?.closeTopOverlay()) {
            select(null)
          }
          break
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [zoomIn, zoomOut, fitView, getViewport, setViewport, select, compact])

  // React Flow re-emits selection changes whenever this callback's identity
  // changes (every render, if inline) and once on mount with an empty list, 
  // both would clear the selection and wipe a ?concept= deep link. Keep the
  // identity stable and treat this stream as select-only: deselection goes
  // through onPaneClick and the Escape handler instead.
  const handleRFSelectionChange = useCallback(
    ({ nodes }: { nodes: AnyFlowNode[] }) => {
      const first = nodes.find(n => n.type === 'concept')?.id
      if (first) select(first)
    },
    [select]
  )

  const conceptById = useMemo(() => new Map(concepts.map(c => [c.id, c])), [concepts])

  const dependentsMap = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const c of concepts) {
      for (const p of c.prerequisites) {
        if (!m.has(p)) m.set(p, [])
        m.get(p)!.push(c.id)
      }
    }
    return m
  }, [concepts])

  const neighborhood = useMemo(() => {
    if (!effectiveSelected) return null
    const upstream = new Set<string>()
    const downstream = new Set<string>()
    const walkUp = (id: string) => {
      for (const p of conceptById.get(id)?.prerequisites ?? []) {
        if (!upstream.has(p)) {
          upstream.add(p)
          walkUp(p)
        }
      }
    }
    const walkDown = (id: string) => {
      for (const d of dependentsMap.get(id) ?? []) {
        if (!downstream.has(d)) {
          downstream.add(d)
          walkDown(d)
        }
      }
    }
    walkUp(effectiveSelected)
    walkDown(effectiveSelected)
    return { upstream, downstream }
  }, [effectiveSelected, conceptById, dependentsMap])

  const goalIds = useMemo(
    () => (goalId ? new Set(goalScope(goalId, concepts)) : null),
    [goalId, concepts]
  )

  const focusIds = useMemo(() => {
    if (!focusId) return null
    const ids = new Set(goalScope(focusId, concepts))
    for (const d of dependentsMap.get(focusId) ?? []) ids.add(d)
    return ids
  }, [focusId, concepts, dependentsMap])

  const layoutConcepts = useMemo(() => {
    if (goalIds && trimToGoal) return concepts.filter(c => goalIds.has(c.id))
    if (focusIds) return concepts.filter(c => focusIds.has(c.id))
    return concepts
  }, [concepts, goalIds, focusIds, trimToGoal])

  // The graph may be trimmed to the goal path, but browsing every concept must
  // stay possible. A concept chosen outside the path switches the graph back to
  // the full view in the page's selection handler.
  const browseConcepts = trimToGoal ? concepts : layoutConcepts

  // The precomputed positions lay the whole curriculum in one coordinate
  // space: each domain occupies one column, so slicing a single domain out
  // of that map leaves a tall strip hundreds of pixels wide. Re-run dagre
  // for any subset (domain focus, concept focus, goal path) so the view
  // frames a compact layered graph instead. The full map keeps the
  // precomputed coordinates; the All view now renders the domain overview
  // rather than this component.
  const subsetLayout = Boolean(compact || focusDomain || focusId || (goalIds && trimToGoal))
  const isLargeFullMap = !subsetLayout && concepts.length > 200
  const effectiveAmbientActive = ambientActive && !isLargeFullMap

  // Mounted set: a goal mounts only its prerequisite cone, a concept focus mounts
  // its prerequisite cone plus its direct unlocks, and a domain focus mounts that
  // domain plus its one-hop neighbourhood. null means "everything".
  const mountedIds = useMemo(() => {
    if (goalIds && trimToGoal) return goalIds
    if (focusIds) return focusIds
    if (!focusDomain) return null
    // Freeze the member set first: neighbours are computed from members only,
    // so the one-hop boundary never chains into two hops.
    const memberIds = new Set<string>()
    for (const c of concepts) {
      if (c.domain === focusDomain) memberIds.add(c.id)
    }
    const ids = new Set(memberIds)
    for (const c of concepts) {
      if (c.domain !== focusDomain) continue
      for (const p of c.prerequisites) {
        if (conceptById.has(p)) ids.add(p)
      }
    }
    for (const [pid, deps] of dependentsMap) {
      if (!memberIds.has(pid)) continue
      for (const d of deps) {
        if (conceptById.has(d)) ids.add(d)
      }
    }
    // Selection is applied as dimming by the neighbourhood set below, never as a
    // change to the mounted set: adding the selection here made every click
    // re-run dagre over the whole view synchronously.
    return ids
  }, [goalIds, focusIds, focusDomain, concepts, conceptById, dependentsMap, trimToGoal])

  // Lay out only what is mounted. A domain subset used to hand all 3030
  // concepts to dagre, which stacked about 170,000px of nodes and drove
  // fitView's zoom to nothing. The full map keeps its precomputed positions;
  // a subset re-runs dagre over its mounted set alone (with unit bands when
  // syllabus groups are provided in compact mode).
  const layoutResult = useMemo<LayoutResult>(() => {
    if (!subsetLayout) {
      const pre = precomputedLayout(layoutConcepts.map(c => c.id))
      if (pre) return { positions: pre, headers: [] }
      return layoutWithDagre(layoutConcepts, extraEdges, undefined)
    }
    const subset = mountedIds ? layoutConcepts.filter(c => mountedIds.has(c.id)) : layoutConcepts
    return layoutWithDagre(subset, extraEdges, compact ? conceptGroups : undefined)
  }, [layoutConcepts, mountedIds, subsetLayout, extraEdges, compact, conceptGroups])
  const layout = layoutResult.positions
  const unitHeaders = layoutResult.headers

  const onPathSet = useMemo(() => {
    if (!onPathNodes && !goalIds) return null
    const ids = new Set(onPathNodes ?? [])
    if (goalIds) for (const id of goalIds) ids.add(id)
    return ids
  }, [onPathNodes, goalIds])

  const contextSet = useMemo(() => (contextIds ? new Set(contextIds) : null), [contextIds])

  // Reuse previous node/edge objects when their rendered fields are unchanged,
  // so selecting a concept only re-renders the nodes/edges that actually
  // change (React Flow skips identical references).
  const prevNodesRef = useRef(new Map<string, { key: string; node: ConceptFlowNode }>())

  const flowNodes = useMemo<AnyFlowNode[]>(() => {
    const cache = prevNodesRef.current
    const next = new Map<string, { key: string; node: ConceptFlowNode }>()
    const out: AnyFlowNode[] = []
    for (const hdr of unitHeaders) {
      out.push({
        id: hdr.id,
        type: 'groupHeader',
        position: { x: hdr.x, y: hdr.y },
        data: { label: hdr.label, count: hdr.count, width: hdr.width },
        selectable: false,
        draggable: false,
        focusable: false,
      })
    }
    for (const c of concepts) {
      if (mountedIds && !mountedIds.has(c.id)) continue
      const inNeighborhood =
        !neighborhood ||
        c.id === effectiveSelected ||
        neighborhood.upstream.has(c.id) ||
        neighborhood.downstream.has(c.id)
      const position = layout.get(c.id) ?? { x: 0, y: 0 }
      const external = Boolean(focusDomain && c.domain !== focusDomain)
      const data: ConceptNodeData = {
        label: c.label,
        domain: c.domain,
        theme,
        status: conceptStatuses?.[c.id] ?? 'unseen',
        progress: conceptProgress?.[c.id],
        onPath: onPathSet?.has(c.id) ?? false,
        context: contextSet?.has(c.id) ?? false,
        external,
        dimmed: dimUnrelated ? !inNeighborhood : false,
        selected: c.id === effectiveSelected,
        isGoal: c.id === goalId,
        isFocus: c.id === focusId,
        onSelect: select,
      }
      const key = `${position.x},${position.y}|${theme}|${data.status}|${data.progress ?? ''}|${data.onPath ? 1 : 0}|${data.context ? 1 : 0}|${data.external ? 1 : 0}|${data.dimmed ? 1 : 0}|${data.selected ? 1 : 0}|${data.isGoal ? 1 : 0}|${data.isFocus ? 1 : 0}`
      const prev = cache.get(c.id)
      const node: ConceptFlowNode =
        prev && prev.key === key
          ? prev.node
          : {
              id: c.id,
              type: 'concept' as const,
              position,
              initialWidth: 180,
              initialHeight: 40,
              data,
            }
      out.push(node)
      next.set(c.id, { key, node })
    }
    prevNodesRef.current = next
    return out
  }, [concepts, conceptStatuses, conceptProgress, mountedIds, onPathSet, contextSet, dimUnrelated, neighborhood, effectiveSelected, layout, unitHeaders, select, goalId, focusId, focusDomain, theme])

  const knownIds = useMemo(() => new Set(concepts.map(c => c.id)), [concepts])

  const allEdgesList = useMemo(() => {
    const list: { source: string; target: string; indirect?: boolean }[] = []
    const seen = new Set<string>()
    for (const c of concepts) {
      for (const p of c.prerequisites) {
        if (knownIds.has(p)) {
          const key = `${p}->${c.id}`
          if (!seen.has(key)) {
            seen.add(key)
            list.push({ source: p, target: c.id, indirect: false })
          }
        }
      }
    }
    if (extraEdges) {
      for (const e of extraEdges) {
        if (!knownIds.has(e.source) || !knownIds.has(e.target) || e.source === e.target) continue
        const key = `${e.source}->${e.target}`
        if (!seen.has(key)) {
          seen.add(key)
          list.push({ source: e.source, target: e.target, indirect: Boolean(e.indirect) })
        }
      }
    }
    return list
  }, [concepts, knownIds, extraEdges])

  const prevEdgesRef = useRef(new Map<string, { key: string; edge: ConceptFlowEdge }>())

  const flowEdges = useMemo<ConceptFlowEdge[]>(() => {
    const cache = prevEdgesRef.current
    const next = new Map<string, { key: string; edge: ConceptFlowEdge }>()
    const out: ConceptFlowEdge[] = []
    for (const { source, target, indirect } of allEdgesList) {
      if (mountedIds && (!mountedIds.has(source) || !mountedIds.has(target))) continue
      const highlighted = !!effectiveSelected && (source === effectiveSelected || target === effectiveSelected)
      const variant: FlowEdgeData['variant'] = highlighted
        ? 'flow'
        : effectiveAmbientActive
          ? 'ambient'
          : 'plain'
      const id = `${source}->${target}`
      const key = `${variant}|${highlighted ? 1 : 0}|${indirect ? 1 : 0}`
      const prev = cache.get(id)
      const edge: ConceptFlowEdge =
        prev && prev.key === key
          ? prev.edge
          : {
              id,
              source,
              target,
              type: 'flowedge' as const,
              data: { variant, highlighted, indirect },
              zIndex: highlighted ? 1 : 0,
              markerEnd: highlighted ? { type: MarkerType.ArrowClosed, width: 12, height: 12 } : undefined,
            }
      out.push(edge)
      next.set(id, { key, edge })
    }
    prevEdgesRef.current = next
    return out
  }, [allEdgesList, mountedIds, effectiveSelected, effectiveAmbientActive])

  const activeFitViewOptions = compact
    ? COMPACT_FIT_VIEW_OPTIONS
    : isLargeFullMap
      ? FULL_FIT_VIEW_OPTIONS
      : FIT_VIEW_OPTIONS

  useEffect(() => {
    fitOptionsRef.current = activeFitViewOptions
  }, [activeFitViewOptions])

  // Dismiss the floating mobile concept sheet when tapping anywhere outside it
  // (except when tapping another graph node or the zoom controls).
  useEffect(() => {
    if (!isMobile || compact || !effectiveSelected) return
    function handleOutside(e: PointerEvent) {
      const target = e.target as Element | null
      if (!target) return
      if (inspectorRef.current?.contains(target)) return
      if (target.closest('.react-flow__node') || target.closest('.react-flow__controls')) return
      select(null)
    }
    document.addEventListener('pointerdown', handleOutside, true)
    return () => document.removeEventListener('pointerdown', handleOutside, true)
  }, [isMobile, compact, effectiveSelected, select])

  const handlePaneClick = useCallback(() => {
    select(null)
  }, [select])

  const handleNodeClick = useCallback(
    (_: ReactMouseEvent, node: AnyFlowNode) => {
      if (node.type === 'concept') select(node.id)
    },
    [select]
  )

  const minimapNodeColor = useCallback((node: Node) => {
    if (node.type !== 'concept') return 'transparent'
    const n = node as ConceptFlowNode
    return STATUS_COLORS[n.data?.status] ?? STATUS_COLORS.unseen
  }, [])

  const layoutSignature = useMemo(
    () => `${flowNodes.map(n => n.id).join('|')}::${unitHeaders.map(h => h.label).join('|')}`,
    [flowNodes, unitHeaders]
  )

  // Single unified camera framing effect so selection-panning and subset-fitting
  // never race and cancel each other out.
  //
  // Rules:
  // 1. When the mounted graph changes (All, domain, goal path, focus cone,
  //    compact course): frame the whole mounted graph if it fits at readable
  //    zoom, or frame the beginning (leftmost prerequisite rank) of a wide
  //    focused/domain/goal subgraph so the learner starts from the beginning
  //    and follows edges forward. On the full 4,035-concept map (All), fit
  //    everything into view.
  // 2. When only the selected concept changes within the same mounted graph:
  //    smoothly pan to that concept (offset slightly upward on mobile so it
  //    stays visible above the bottom sheet).
  const prevMountedRef = useRef<{
    layoutSignature: string
    focusDomain: string | null
    goalId: string | null
    focusId: string | null
    trimToGoal: boolean
  } | null>(null)
  const prevSelectedRef = useRef<string | null | undefined>(effectiveSelected)

  useEffect(() => {
    if (!layoutSignature) return
    const prevMounted = prevMountedRef.current
    const isFirstMount = prevMounted === null
    const mountedChanged =
      isFirstMount ||
      prevMounted.layoutSignature !== layoutSignature ||
      prevMounted.focusDomain !== focusDomain ||
      prevMounted.goalId !== goalId ||
      prevMounted.focusId !== focusId ||
      prevMounted.trimToGoal !== trimToGoal
    prevMountedRef.current = { layoutSignature, focusDomain, goalId, focusId, trimToGoal }

    const prevSelected = prevSelectedRef.current
    prevSelectedRef.current = effectiveSelected

    if (mountedChanged) {
      if (isFirstMount) {
        // Deep link (?concept=) on initial load without a subset: pan to it.
        if (effectiveSelected && !compact && !focusDomain && !focusId && !(goalId && trimToGoal)) {
          const pos = layout.get(effectiveSelected)
          if (pos) {
            setCenter(pos.x + 90, pos.y + (isMobile ? 90 : 20), {
              zoom: isMobile ? 0.72 : 0.85,
              duration: 360,
            })
            return
          }
        }
        if (!compact && !isLargeFullMap && !focusId && !focusDomain && !(goalId && trimToGoal)) {
          return
        }
      }

      const raf = requestAnimationFrame(() => {
        if (isLargeFullMap || compact) {
          fitView({ ...activeFitViewOptions, duration: isFirstMount ? 0 : 220 })
          return
        }

        // For a focused concept cone, goal path or domain subset: check whether
        // the entire subset fits cleanly at readable zoom (>= 0.42). If not,
        // start at the beginning (leftmost prerequisite column) at readable
        // zoom instead of landing in the random middle of a wide DAG.
        const wrapper = wrapperRef.current
        const vw = wrapper?.clientWidth ?? 0
        const vh = wrapper?.clientHeight ?? 0
        if (vw > 0 && vh > 0 && layout.size > 0) {
          let minX = Infinity
          let maxX = -Infinity
          let minY = Infinity
          let maxY = -Infinity
          for (const pt of layout.values()) {
            if (pt.x < minX) minX = pt.x
            if (pt.x + 180 > maxX) maxX = pt.x + 180
            if (pt.y < minY) minY = pt.y
            if (pt.y + 40 > maxY) maxY = pt.y + 40
          }
          const spanW = Math.max(1, maxX - minX)
          const spanH = Math.max(1, maxY - minY)
          const naturalZoom = Math.min((vw * 0.86) / spanW, (vh * 0.86) / spanH)
          if (naturalZoom < 0.42) {
            // Find the leftmost column (beginning of the prerequisite chain).
            const leftYs: number[] = []
            for (const pt of layout.values()) {
              if (pt.x <= minX + 20) leftYs.push(pt.y)
            }
            leftYs.sort((a, b) => a - b)
            const midLeftY = leftYs[Math.floor(leftYs.length / 2)] ?? minY
            const zoom = isMobile ? 0.68 : 0.78
            // Place the leftmost column cleanly near the left edge of the viewport.
            const centerX = minX + (vw / zoom) * 0.36
            const centerY = midLeftY + 20
            setCenter(centerX, centerY, { zoom, duration: isFirstMount ? 0 : 280 })
            return
          }
        }

        fitView({ ...activeFitViewOptions, duration: isFirstMount ? 0 : 250 })
      })
      return () => cancelAnimationFrame(raf)
    }

    // Same mounted graph; only the selection changed -> center on selected node.
    if (!effectiveSelected || effectiveSelected === prevSelected) return
    const pos = layout.get(effectiveSelected)
    if (!pos) return
    if (isMobile) {
      if (!compact) {
        setCenter(pos.x + 90, pos.y + 90, { zoom: 0.72, duration: 360 })
      }
      return
    }
    setCenter(pos.x + 90, pos.y + 20, { zoom: 0.85, duration: 420 })
  }, [
    layoutSignature,
    focusDomain,
    goalId,
    focusId,
    trimToGoal,
    effectiveSelected,
    layout,
    setCenter,
    fitView,
    compact,
    activeFitViewOptions,
    isLargeFullMap,
    isMobile,
  ])

  const toggleAmbient = useCallback(() => {
    setAmbientOn(prev => {
      const next = !prev
      try {
        window.localStorage.setItem(AMBIENT_KEY, next ? '1' : '0')
      } catch {}
      return next
    })
  }, [])

  const selected = effectiveSelected ? conceptById.get(effectiveSelected) ?? null : null
  const selectedStatus = effectiveSelected ? conceptStatuses?.[effectiveSelected] ?? 'unseen' : null

  // Where this node's one button goes, and what it says.
  //
  // This used to be an "Open concept" button on the page, and the page pushed `/study?concept=`
  //, a reference route. It is gone, and its replacement is not simply `/learn?concept=`,
  // because that route opens with the concept's worked example unconditionally: sending a
  // concept the learner has already demonstrated there re-teaches what they just proved they
  // can do, which is the tutorial purgatory ADR-037 removed from the scheduler's own path.
  //
  // So the destination is a function of the concept's state, which is the whole of §12's rule:
  // still being learned goes to the teaching loop, already demonstrated goes to retrieval
  // practice. DECAYING goes the second way deliberately, it means "learned, and the check is
  // outstanding", which is a question about remembering, not about being taught again.
  const selectedLearned = countsAsMastered({ status: selectedStatus ?? undefined })

  const prereqList = useMemo(() => {
    if (!selected) return []
    return selected.prerequisites
      .filter(p => conceptById.has(p))
      .map(p => {
        const c = conceptById.get(p)!
        return { id: p, label: c.label, domain: c.domain }
      })
  }, [selected, conceptById])

  const unlocksList = useMemo(() => {
    if (!selected) return []
    return (dependentsMap.get(selected.id) ?? []).map(d => {
      const c = conceptById.get(d)
      return {
        id: d,
        label: c?.label ?? d,
        domain: c?.domain ?? selected.domain,
      }
    })
  }, [selected, dependentsMap, conceptById])

  const canvasHeight = isMobile
    ? 'clamp(360px, calc(100dvh - 300px), 560px)'
    : compact
      ? 'clamp(440px, calc(100dvh - 360px), 1000px)'
      : 'clamp(520px, calc(100dvh - 180px), 1060px)'

  if (concepts.length === 0) {
    return (
      <div
        className="flex items-center justify-center border-[0.5px] border-mathua-border bg-mathua-graph-surface text-mathua-muted font-mono text-sm w-full max-w-full"
        style={{ height: canvasHeight }}
      >
        No concepts to display
      </div>
    )
  }

  const selectedProgressPct =
    selected && typeof conceptProgress?.[selected.id] === 'number'
      ? Math.round(conceptProgress[selected.id] * 100)
      : null

  const dockInspector = !compact && Boolean(selected)

  const inspectorPanel = selected ? (
    <aside
      ref={inspectorRef}
      aria-label="Selected concept details"
      className={
        dockInspector
          ? 'fixed inset-x-3 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 max-h-[46dvh] overflow-y-auto p-3.5 border border-mathua-border-strong bg-mathua-bg font-mono min-w-0 flex flex-col gap-3 lg:static lg:inset-auto lg:z-auto lg:bg-mathua-surface lg:border-[0.5px] lg:border-mathua-border lg:w-[320px] lg:shrink-0 lg:max-h-none'
          : 'mt-2.5 p-3 sm:p-3.5 border-[0.5px] border-mathua-border bg-mathua-surface font-mono w-full max-w-full min-w-0 overflow-hidden'
      }
      style={dockInspector && !isMobile ? { maxHeight: canvasHeight } : undefined}
    >
      <div className="flex items-start justify-between gap-2 min-w-0">
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold text-mathua-primary break-words leading-snug">
            {selected.label}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.05em] px-2 py-0.5 border-[0.5px] border-mathua-border bg-mathua-surface-elevated text-mathua-secondary max-w-full">
              <span
                className="w-2 h-2 shrink-0"
                style={{ background: domainColor(selected.domain, theme) }}
                aria-hidden="true"
              />
              <span className="truncate">{domainLabel(selected.domain)}</span>
            </span>
            {selectedStatus && (
              <span className="text-[11px] shrink-0" style={{ color: STATUS_COLORS[selectedStatus] }}>
                ● {STATUS_LABELS[selectedStatus]}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => select(null)}
          aria-label="Close concept details"
          className="shrink-0 inline-flex h-11 w-11 sm:h-8 sm:w-8 items-center justify-center text-mathua-muted hover:text-mathua-primary border-[0.5px] border-transparent hover:border-mathua-border transition-colors cursor-pointer"
        >
          <Close size={15} />
        </button>
      </div>

      {selectedProgressPct !== null && (
        <div>
          <div className="flex items-center justify-between text-[10px] text-mathua-muted mb-1">
            <span>{selectedStatus === 'decaying' ? 'Due for review' : 'Mastery progress'}</span>
            <span>{selectedProgressPct}%</span>
          </div>
          <div className="h-1.5 w-full bg-mathua-border" aria-hidden="true">
            <div
              className="h-full transition-all"
              style={{
                width: `${selectedProgressPct}%`,
                background: selectedStatus ? STATUS_COLORS[selectedStatus] : 'var(--accent-blue)',
              }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {onLearn ? (
          <button
            type="button"
            onClick={() => onLearn(selected.id)}
            className="text-[12px] font-mono text-mathua-blue bg-transparent border border-mathua-blue rounded-none px-3 py-2 min-h-[44px] sm:min-h-[36px] flex-1 inline-flex items-center justify-center hover:bg-mathua-blue-faint transition-colors cursor-pointer"
          >
            {selectedLearned ? 'Review here →' : 'Learn here →'}
          </button>
        ) : (
          <a
            href={selectedLearned ? '/review' : `/learn?concept=${encodeURIComponent(selected.id)}`}
            className="text-[12px] font-mono text-mathua-blue bg-transparent border border-mathua-blue rounded-none px-3 py-2 min-h-[44px] sm:min-h-[36px] flex-1 inline-flex items-center justify-center hover:bg-mathua-blue-faint transition-colors no-underline"
          >
            {selectedLearned ? 'Check this →' : 'Learn this →'}
          </a>
        )}
      </div>

      {onSelectDomain && focusDomain !== selected.domain && (
        <button
          type="button"
          onClick={() => {
            onSelectDomain(selected.domain)
            if (isMobile) select(null)
          }}
          className="w-full text-left text-[11px] font-mono text-mathua-secondary bg-mathua-surface-elevated border-[0.5px] border-mathua-border px-2.5 py-2 min-h-[44px] sm:min-h-[36px] hover:border-mathua-blue hover:text-mathua-blue transition-colors cursor-pointer"
        >
          Open {domainLabel(selected.domain)} map →
        </button>
      )}

      {(onSetGoal || onFocus) && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {onSetGoal && (
            goalId === selected.id ? (
              <button
                type="button"
                onClick={() => {
                  onClearGoal?.()
                  if (isMobile) select(null)
                }}
                className="text-[11px] font-mono text-mathua-muted bg-transparent border-[0.5px] border-mathua-border rounded-none px-2.5 py-2 min-h-[44px] sm:min-h-[36px] hover:text-mathua-red hover:border-mathua-red transition-colors cursor-pointer"
              >
                Goal set · Clear goal
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onSetGoal(selected.id)
                  if (isMobile) select(null)
                }}
                className="text-[11px] font-mono text-mathua-blue bg-transparent border-[0.5px] border-mathua-blue rounded-none px-2.5 py-2 min-h-[44px] sm:min-h-[36px] hover:bg-mathua-blue-faint transition-colors cursor-pointer"
              >
                Set as goal
              </button>
            )
          )}
          {onFocus && (
            focusId === selected.id ? (
              <button
                type="button"
                onClick={() => {
                  onClearFocus?.()
                  if (isMobile) select(null)
                }}
                className="text-[11px] font-mono text-mathua-muted bg-transparent border-[0.5px] border-mathua-border rounded-none px-2.5 py-2 min-h-[44px] sm:min-h-[36px] hover:text-mathua-primary transition-colors cursor-pointer"
              >
                Exit focus
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onFocus(selected.id)
                  if (isMobile) select(null)
                }}
                className="text-[11px] font-mono text-mathua-secondary bg-transparent border-[0.5px] border-mathua-border rounded-none px-2.5 py-2 min-h-[44px] sm:min-h-[36px] hover:text-mathua-blue hover:border-mathua-blue transition-colors cursor-pointer"
              >
                Focus on this concept
              </button>
            )
          )}
        </div>
      )}

      {(prereqList.length > 0 || unlocksList.length > 0) && (
        <div className={dockInspector ? 'flex flex-col gap-3 min-w-0' : 'flex gap-4 sm:gap-6 flex-wrap min-w-0'}>
          {prereqList.length > 0 && (
            <div className="min-w-0">
              <div className="text-mathua-muted text-[10px] uppercase tracking-wider mb-1.5">
                requires · {prereqList.length}
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {prereqList.map(p => {
                  const pStatus = conceptStatuses?.[p.id] ?? 'unseen'
                  const crossDomain = p.domain !== selected.domain
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => select(p.id)}
                      className="inline-flex items-center gap-1.5 text-left text-[11px] font-mono text-mathua-secondary bg-mathua-surface-elevated border-[0.5px] border-mathua-border px-2.5 py-1.5 min-h-[34px] max-w-full cursor-pointer hover:border-mathua-blue hover:text-mathua-blue transition-colors"
                    >
                      <span
                        className="w-[3px] h-3 shrink-0"
                        style={{ background: domainColor(p.domain, theme) }}
                        aria-hidden="true"
                      />
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          flexShrink: 0,
                          background: STATUS_COLORS[pStatus],
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{p.label}</span>
                      {crossDomain && (
                        <span className="shrink-0 text-[9px] uppercase text-mathua-muted">
                          {domainLabel(p.domain)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
          {unlocksList.length > 0 && (
            <div className="min-w-0">
              <div className="text-mathua-muted text-[10px] uppercase tracking-wider mb-1.5">
                unlocks · {unlocksList.length}
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {unlocksList.map(u => {
                  const uStatus = conceptStatuses?.[u.id] ?? 'unseen'
                  const crossDomain = u.domain !== selected.domain
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => select(u.id)}
                      className="inline-flex items-center gap-1.5 text-left text-[11px] font-mono text-mathua-secondary bg-mathua-surface-elevated border-[0.5px] border-mathua-border px-2.5 py-1.5 min-h-[34px] max-w-full cursor-pointer hover:border-mathua-blue hover:text-mathua-blue transition-colors"
                    >
                      <span
                        className="w-[3px] h-3 shrink-0"
                        style={{ background: domainColor(u.domain, theme) }}
                        aria-hidden="true"
                      />
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          flexShrink: 0,
                          background: STATUS_COLORS[uStatus],
                        }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{u.label}</span>
                      {crossDomain && (
                        <span className="shrink-0 text-[9px] uppercase text-mathua-muted">
                          {domainLabel(u.domain)}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </aside>
  ) : null

  return (
    <div className="w-full max-w-full min-w-0 overflow-hidden">
      <div className={dockInspector ? 'flex flex-col lg:flex-row lg:items-stretch gap-2.5 min-w-0' : 'min-w-0'}>
        <div
          ref={wrapperRef}
          data-testid="graph-wrapper"
          className={`${!ambientActive && ambientOn && !isMobile ? 'graph-flow-paused' : ''} relative shrink-0 lg:flex-1 w-full max-w-full min-w-0 overflow-hidden border-[0.5px] border-mathua-border bg-mathua-graph-surface`.trim()}
          onMouseEnter={() => {
            hoverRef.current = true
          }}
          onMouseLeave={() => {
            hoverRef.current = false
          }}
          aria-keyshortcuts="plus minus 0 ArrowLeft ArrowRight ArrowUp ArrowDown Escape"
          style={{
            height: canvasHeight,
            paddingBottom: 'env(safe-area-inset-bottom)',
          }}
        >
          <style>{`.react-flow__controls-button{width:44px!important;height:44px!important;min-height:44px!important;min-width:44px!important} .react-flow__minimap{width:80px!important;height:50px!important} @media(min-width:640px){.react-flow__controls-button{width:28px!important;height:28px!important;min-height:28px!important;min-width:28px!important} .react-flow__minimap{width:160px!important;height:100px!important}}`}</style>
          {/* MIT-licensed library; hiding the attribution badge is permitted.
              The LICENSE copyright notice remains in node_modules untouched. */}
          <ReactFlow
            nodes={flowNodes}
            edges={flowEdges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            onSelectionChange={handleRFSelectionChange}
            defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
            fitView
            fitViewOptions={activeFitViewOptions}
            minZoom={0.02}
            maxZoom={2.5}
            onlyRenderVisibleElements={isLargeFullMap}
            nodesDraggable={false}
            nodesConnectable={false}
            edgesFocusable={false}
            edgesReconnectable={false}
            connectOnClick={false}
            elementsSelectable
            proOptions={PRO_OPTIONS}
          >
            <Background
              variant={BackgroundVariant.Dots}
              gap={24}
              size={1}
              color={theme === 'dark' ? '#2a2a30' : '#d4d4d8'}
            />
            <Controls
              showInteractive={false}
              style={CONTROLS_STYLE}
              fitViewOptions={activeFitViewOptions}
            />
            <MiniMap
              pannable
              zoomable
              maskColor={theme === 'dark' ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)'}
              style={MINIMAP_STYLE}
              nodeColor={minimapNodeColor}
            />
          </ReactFlow>
          <GraphOverlays
            controlsRef={overlaysRef}
            hideSearch={hideSearch}
            browseConcepts={browseConcepts}
            conceptStatuses={conceptStatuses}
            selectedId={effectiveSelected}
            theme={theme}
            focusDomain={focusDomain}
            isMobile={isMobile}
            isLargeFullMap={isLargeFullMap}
            ambientOn={ambientOn}
            onSelect={select}
            onToggleAmbient={toggleAmbient}
          />
        </div>

        {dockInspector && inspectorPanel}
      </div>

      {!isMobile && (
        <div
          style={{
            marginTop: 4,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            fontSize: 10,
            letterSpacing: '0.05em',
            color: 'var(--text-muted)',
            fontFamily: "var(--font-jetbrains-mono), 'JetBrains Mono', monospace",
            userSelect: 'none' as const,
          }}
        >
          <span>{selected ? '' : 'Click any node to inspect prerequisites and actions'}</span>
          <span>+ − zoom · 0 fit · ← → ↑ ↓ pan · Esc clear</span>
        </div>
      )}

      {!dockInspector && inspectorPanel}
    </div>
  )
}

export default function ConceptGraphFlow(props: ConceptGraphFlowProps) {
  return (
    <ReactFlowProvider>
      <GraphInner {...props} />
    </ReactFlowProvider>
  )
}
