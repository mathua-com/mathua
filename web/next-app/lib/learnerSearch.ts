import { concepts as conceptCatalog } from './conceptData'
import { DOMAIN_ORDER, domainLabel } from './graphDomains'
import { getTabLabel, searchSettingsItems } from './settingsIndex'

export interface LearnerDestination {
  label: string
  href: string
  description: string
  keywords: string[]
  requiresAccount?: boolean
  requiresLeaderboards?: boolean
  requiresFriends?: boolean
  requiresWrapped?: boolean
}

export const LEARNER_DESTINATIONS: LearnerDestination[] = [
  {
    label: 'Profile hub',
    href: '/profile',
    description: 'Your position, activity heatmap, next tasks and progress overview',
    keywords: ['home', 'hub', 'dashboard', 'streak', 'xp', 'activity', 'overview'],
  },
  {
    label: 'Learn',
    href: '/learn',
    description: 'Continue your recommended lesson and mastery practice',
    keywords: ['practice', 'lesson', 'exercise', 'continue', 'next', 'math'],
  },
  {
    label: 'Review',
    href: '/review',
    description: 'Spaced-repetition FSRS review queue for concepts due soon',
    keywords: ['fsrs', 'spaced repetition', 'due', 'memory', 'flashcards', 'refresh'],
  },
  {
    label: 'Graph',
    href: '/graph',
    description: 'Interactive prerequisite knowledge graph across all domains',
    keywords: ['map', 'dag', 'tree', 'prerequisites', 'network', 'nodes', 'visual'],
  },
  {
    label: 'Domains',
    href: '/domains',
    description: 'Browse every subject from arithmetic to topology and analysis',
    keywords: ['subjects', 'topics', 'courses', 'catalog', 'curriculum', 'browse'],
  },
  {
    label: 'Reasoning Lab',
    href: '/reasoning',
    description: 'Proof construction, logical steps and formal reasoning practice',
    keywords: ['proofs', 'logic', 'theorems', 'formal', 'derive'],
    requiresAccount: true,
  },
  {
    label: 'Courses',
    href: '/course-mapper',
    description: 'Map a syllabus or textbook onto Mathua concepts and track readiness',
    keywords: ['syllabus', 'course mapper', 'exam', 'textbook', 'readiness'],
  },
  {
    label: 'Documents',
    href: '/documents',
    description: 'Manage uploaded PDFs, notes and connected study files',
    keywords: ['pdf', 'notes', 'files', 'uploads', 'drive'],
  },
  {
    label: 'Ask docs',
    href: '/agent',
    description: 'Ask grounded questions against your study documents and Mathua lessons',
    keywords: ['ai', 'assistant', 'agent', 'chat', 'explain'],
  },
  {
    label: 'Plan',
    href: '/plan',
    description: 'Choose a learning goal and see the shortest prerequisite path',
    keywords: ['goal', 'roadmap', 'path', 'target', 'schedule'],
  },
  {
    label: 'Timed quiz',
    href: '/timed-quiz',
    description: 'Server-timed mastery quiz check across mastered topics',
    keywords: ['quiz', 'test', 'exam', 'timed', 'check'],
  },
  {
    label: 'Diagnostic',
    href: '/onboard',
    description: 'Adaptive placement diagnostic to find your exact starting frontier',
    keywords: ['placement', 'cat', 'assessment', 'onboarding', 'level'],
  },
  {
    label: 'Leaderboard',
    href: '/leaderboard',
    description: 'Weekly leagues, divisions and community XP rankings',
    keywords: ['leagues', 'rank', 'ranking', 'compete', 'divisions', 'platinum', 'diamond'],
    requiresLeaderboards: true,
  },
  {
    label: 'Friends',
    href: '/friends',
    description: 'Follow study friends and compare weekly consistency',
    keywords: ['social', 'peers', 'follow', 'compare'],
    requiresFriends: true,
  },
  {
    label: 'History',
    href: '/history',
    description: 'Every question you have answered, filterable by missed or recent',
    keywords: ['attempts', 'mistakes', 'missed', 'past questions', 'log', 'transcript'],
  },
  {
    label: 'Wrapped',
    href: '/wrapped',
    description: 'Your annual Mathua Wrapped recap, story and shareable cards',
    keywords: ['year in review', 'recap', 'cards', 'share', 'annual', 'summary'],
    requiresWrapped: true,
  },
  {
    label: 'Settings',
    href: '/settings',
    description: 'Daily XP goal, avatar, notifications, privacy, BYOK AI and billing',
    keywords: ['preferences', 'account', 'avatar', 'theme', 'password', 'billing', 'notifications'],
  },
  {
    label: 'Glossary',
    href: '/glossary',
    description: 'Mathematical definitions, notation and concept reference',
    keywords: ['definitions', 'terms', 'dictionary', 'symbols', 'notation'],
  },
  {
    label: 'Docs',
    href: '/docs',
    description: 'Guides for FSRS, math keypad, MCP, Reasoning Lab and architecture',
    keywords: ['documentation', 'help', 'guide', 'manual', 'keypad', 'mcp'],
  },
  {
    label: 'How it works',
    href: '/how-it-works',
    description: 'How Mathua measures mastery, XP and spaced repetition',
    keywords: ['methodology', 'about', 'xp', 'mastery', 'algorithm'],
  },
  {
    label: "What's new",
    href: '/announcements',
    description: 'Recent product updates and platform announcements',
    keywords: ['changelog', 'updates', 'news', 'releases'],
  },
]

export interface LearnerSearchOptions {
  isGuest?: boolean
  showLeaderboards?: boolean
  showFriends?: boolean
  wrappedFeaturedYear?: number
}

export interface LearnerConceptResult {
  id: string
  label: string
  domainLabel: string
  href: string
}

export interface LearnerDomainResult {
  id: string
  label: string
  href: string
}

export interface LearnerSettingResult {
  id: string
  title: string
  description: string
  tabLabel: string
  href: string
}

export function filterVisibleDestinations(opts: LearnerSearchOptions): LearnerDestination[] {
  return LEARNER_DESTINATIONS.filter((item) => {
    if (opts.isGuest && item.requiresAccount) return false
    if (opts.showLeaderboards === false && item.requiresLeaderboards) return false
    if (!opts.showFriends && item.requiresFriends) return false
    if (!(opts.wrappedFeaturedYear && opts.wrappedFeaturedYear > 0) && item.requiresWrapped) {
      return false
    }
    return true
  })
}

export function searchLearnerDestinations(
  query: string,
  opts: LearnerSearchOptions,
  limit = 6,
): LearnerDestination[] {
  const visible = filterVisibleDestinations(opts)
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) {
    const defaultHrefs = new Set([
      '/learn',
      '/review',
      '/graph',
      '/domains',
      '/history',
      '/wrapped',
      '/settings',
      '/glossary',
    ])
    return visible.filter((item) => defaultHrefs.has(item.href)).slice(0, 7)
  }

  const scored: Array<{ item: LearnerDestination; score: number }> = []
  for (const item of visible) {
    const label = item.label.toLowerCase()
    const desc = item.description.toLowerCase()
    const keywords = item.keywords.join(' ').toLowerCase()
    const haystack = `${label} ${item.href.toLowerCase()} ${desc} ${keywords}`
    if (!tokens.every((t) => haystack.includes(t))) continue

    let score = 0
    for (const token of tokens) {
      if (label === token) score += 100
      else if (label.startsWith(token)) score += 60
      else if (label.includes(token)) score += 40
      else if (keywords.includes(token)) score += 25
      else score += 10
    }
    scored.push({ item, score })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((s) => s.item)
}

export function searchLearnerDomains(query: string, limit = 5): LearnerDomainResult[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) return []

  const scored: Array<{ item: LearnerDomainResult; score: number }> = []
  for (const id of DOMAIN_ORDER) {
    const label = domainLabel(id)
    const labelLower = label.toLowerCase()
    const idLower = id.toLowerCase()
    const haystack = `${labelLower} ${idLower} ${idLower.replace(/_/g, ' ')}`
    if (!tokens.every((t) => haystack.includes(t))) continue

    let score = 0
    for (const token of tokens) {
      if (labelLower === token || idLower === token) score += 100
      else if (labelLower.startsWith(token)) score += 60
      else score += 25
    }
    scored.push({
      item: {
        id,
        label,
        href: `/graph?domain=${encodeURIComponent(id)}`,
      },
      score,
    })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((s) => s.item)
}

export function searchLearnerConcepts(query: string, limit = 8): LearnerConceptResult[] {
  const tokens = query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)

  if (tokens.length === 0) return []

  const scored: Array<{ item: LearnerConceptResult; score: number }> = []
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
      if (label === token || id === token) score += 100
      else if (label.startsWith(token) || id.startsWith(token)) score += 60
      else if (label.includes(token)) score += 35
      else if (id.includes(token)) score += 20
      else score += 10
    }

    scored.push({
      item: {
        id: concept.id,
        label: concept.label,
        domainLabel: domLabel,
        href: `/learn?concept=${encodeURIComponent(concept.id)}`,
      },
      score,
    })
  }

  scored.sort((a, b) => b.score - a.score || a.item.label.localeCompare(b.item.label))
  return scored.slice(0, limit).map((s) => s.item)
}

export function searchLearnerSettings(query: string, limit = 5): LearnerSettingResult[] {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []
  return searchSettingsItems(trimmed)
    .slice(0, limit)
    .map((item) => ({
      id: item.id,
      title: item.title,
      description: item.description,
      tabLabel: getTabLabel(item.tab),
      href: `/settings?tab=${encodeURIComponent(item.tab)}`,
    }))
}
