import { concepts as conceptCatalog } from './conceptData'
import { domainLabel } from './graphDomains'
import type { AdminNavItem } from '../components/admin/nav'

export interface AdminSectionMeta {
  description: string
  keywords: string[]
}

// Operator keywords for every admin route. Keeps search useful when an operator
// remembers the task ("freeze wrapped", "paddle", "suppression", "plus") rather
// than the exact sidebar label.
export const ADMIN_SECTION_META = {
  '/admin': {
    description: 'Live activity summary, open reports count and recent admin trail',
    keywords: ['home', 'dashboard', 'summary', 'stats', 'analytics', 'online', 'reports'],
  },
  '/admin/operations': {
    description: 'System health, background jobs, Litestream backups and operational checks',
    keywords: ['ops', 'jobs', 'worker', 'queue', 'backup', 'litestream', 'health', 'status'],
  },
  '/admin/infrastructure': {
    description: 'Live Fly.io, Neon Postgres, Upstash Redis and Cloudflare infrastructure status',
    keywords: ['infra', 'fly', 'neon', 'postgres', 'upstash', 'redis', 'cloudflare', 'servers', 'latency'],
  },
  '/admin/notifications': {
    description: 'Email deliveries, bounce suppressions and notification health',
    keywords: ['email', 'mail', 'resend', 'bounce', 'suppression', 'deliveries', 'digest', 'alerts'],
  },
  '/admin/reports': {
    description: 'Open learner question reports and moderation queue',
    keywords: ['moderation', 'bugs', 'flagged', 'questions', 'queue', 'issues', 'complaints'],
  },
  '/admin/messages': {
    description: 'Direct staff-to-learner support threads and unread inbox',
    keywords: ['inbox', 'support', 'dm', 'chat', 'threads', 'replies', 'contact'],
  },
  '/admin/users': {
    description: 'Search learner accounts, manage roles, grant Plus and send messages',
    keywords: ['accounts', 'students', 'learners', 'roles', 'promote', 'badges', 'plus', 'ban'],
  },
  '/admin/audience': {
    description: 'Geographic distribution, country globe, devices and learner demographics',
    keywords: ['globe', 'countries', 'geo', 'devices', 'traffic', 'demographics', 'map'],
  },
  '/admin/leagues': {
    description: 'Weekly competitive leagues, divisions, standings and Elo cohorts',
    keywords: ['leaderboard', 'divisions', 'tiers', 'platinum', 'diamond', 'weekly', 'standings'],
  },
  '/admin/billing': {
    description: 'Paddle revenue, MRR, active subscriptions, transactions and refunds',
    keywords: ['paddle', 'mrr', 'revenue', 'subscriptions', 'payments', 'refunds', 'checkout', 'finance'],
  },
  '/admin/billing/costs': {
    description: 'Infrastructure spend breakdown across Fly, Neon, Upstash and AI providers',
    keywords: ['spend', 'expenses', 'fly', 'neon', 'upstash', 'ai', 'tokens', 'unit economics'],
  },
  '/admin/content': {
    description: 'Inspect curriculum concepts, prerequisites, lessons and report counts',
    keywords: ['concepts', 'curriculum', 'lessons', 'dag', 'prerequisites', 'corpus', 'questions'],
  },
  '/admin/announcements': {
    description: 'Create and publish learner-facing product announcements',
    keywords: ['changelog', 'news', 'updates', 'banner', 'broadcast', 'whats new'],
  },
  '/admin/lab': {
    description: 'Generator playground and live question quality inspection',
    keywords: ['playground', 'generators', 'sympy', 'test', 'qa', 'preview'],
  },
  '/admin/wrapped': {
    description: 'Freeze, publish, regenerate and audit annual Mathua Wrapped campaigns and titles',
    keywords: ['year in review', 'freeze', 'publish', 'snapshots', 'titles', 'revoke', 'corrections', 'share'],
  },
  '/admin/contributors': {
    description: 'Staff roster, moderator/admin invitations and team permissions',
    keywords: ['staff', 'team', 'admins', 'moderators', 'invitations', 'invites', 'owners'],
  },
  '/admin/plus-contributors': {
    description: 'Open-source GitHub contributors approved for complimentary Mathua Plus',
    keywords: ['github', 'oss', 'grants', 'complimentary', 'plus', 'approvals'],
  },
  '/admin/audit': {
    description: 'Immutable audit trail of role changes, moderation and admin mutations',
    keywords: ['logs', 'history', 'events', 'security', 'compliance', 'mutations', 'trail'],
  },
} satisfies Record<string, AdminSectionMeta>

const SECTION_META_MAP = new Map<string, AdminSectionMeta>(Object.entries(ADMIN_SECTION_META))

function getSectionMeta(href: string): AdminSectionMeta | undefined {
  return SECTION_META_MAP.get(href)
}

export interface AdminSectionResult {
  item: AdminNavItem
  description: string
}

export interface AdminConceptResult {
  id: string
  label: string
  domainLabel: string
  href: string
}

export function searchAdminSections(items: AdminNavItem[], query: string): AdminSectionResult[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) {
    return items.map((item) => ({
      item,
      description: getSectionMeta(item.href)?.description ?? item.group,
    }))
  }

  const scored: Array<{ result: AdminSectionResult; score: number }> = []

  for (const item of items) {
    const meta = getSectionMeta(item.href)
    const label = item.label.toLowerCase()
    const group = item.group.toLowerCase()
    const href = item.href.toLowerCase()
    const description = (meta?.description ?? '').toLowerCase()
    const keywords = (meta?.keywords ?? []).join(' ').toLowerCase()
    const haystack = `${label} ${group} ${href} ${description} ${keywords}`

    if (!tokens.every((t) => haystack.includes(t))) continue

    let score = 0
    for (const token of tokens) {
      if (label === token) score += 100
      else if (label.startsWith(token)) score += 60
      else if (label.includes(token)) score += 40
      else if (keywords.includes(token)) score += 25
      else if (group.includes(token) || href.includes(token)) score += 15
      else score += 5
    }

    scored.push({
      result: {
        item,
        description: meta?.description ?? item.group,
      },
      score,
    })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.map((entry) => entry.result)
}

export function searchAdminConcepts(query: string, limit = 6): AdminConceptResult[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) return []

  const scored: Array<{ result: AdminConceptResult; score: number }> = []

  for (const concept of conceptCatalog) {
    const id = concept.id.toLowerCase()
    const label = concept.label.toLowerCase()
    const domLabel = domainLabel(concept.domain)
    const domLower = `${concept.domain.toLowerCase()} ${domLabel.toLowerCase()}`
    const sub = (concept.subdomain ?? '').toLowerCase()
    const haystack = `${id} ${label} ${domLower} ${sub}`

    if (!tokens.every((t) => haystack.includes(t))) continue

    let score = 0
    for (const token of tokens) {
      if (id === token || label === token) score += 100
      else if (id.startsWith(token) || label.startsWith(token)) score += 60
      else if (label.includes(token)) score += 35
      else if (id.includes(token)) score += 25
      else score += 10
    }

    scored.push({
      result: {
        id: concept.id,
        label: concept.label,
        domainLabel: domLabel,
        href: `/admin/content?q=${encodeURIComponent(concept.id)}`,
      },
      score,
    })
  }

  scored.sort((a, b) => b.score - a.score || a.result.label.localeCompare(b.result.label))
  return scored.slice(0, limit).map((entry) => entry.result)
}
