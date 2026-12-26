import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { AppSidebar } from '../components/app-sidebar'
import { SidebarProvider, SidebarTrigger } from '../components/ui/sidebar'
import { LEARNER_SEARCH_EVENT } from '../components/LearnerSearchModal'
import {
  searchLearnerConcepts,
  searchLearnerDestinations,
  searchLearnerDomains,
  searchLearnerSettings,
} from '../lib/learnerSearch'

let mockPathname = '/profile'

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: () => {} }),
}))

vi.mock('../hooks/useTheme', () => ({
  useTheme: () => ({ theme: 'dark', mounted: true, toggleTheme: () => {} }),
}))

function renderSidebar(extra = {}) {
  return render(
    <SidebarProvider>
      <AppSidebar
        name="Ada"
        studentId="s1"
        username="ada"
        level="Scholar"
        streak={5}
        showLeaderboards
        showFriends
        wrappedFeaturedYear={2026}
        {...extra}
      />
    </SidebarProvider>,
  )
}

describe('learnerSearch helpers', () => {
  it('finds concepts, domains and settings across Mathua', () => {
    const concepts = searchLearnerConcepts('quadratic', 5)
    expect(concepts.length).toBeGreaterThan(0)
    expect(concepts[0].href).toMatch(/^\/learn\?concept=/)

    const domains = searchLearnerDomains('linear algebra', 3)
    expect(domains.length).toBeGreaterThan(0)
    expect(domains[0].href).toMatch(/^\/graph\?domain=/)

    const settings = searchLearnerSettings('quiet hours', 3)
    expect(settings.length).toBeGreaterThan(0)
    expect(settings[0].href).toMatch(/^\/settings\?tab=/)
  })

  it('respects guest, leaderboard, friends and wrapped flags and never offers /study', () => {
    const guestDestinations = searchLearnerDestinations('', {
      isGuest: true,
      showLeaderboards: false,
      showFriends: false,
      wrappedFeaturedYear: 0,
    })
    expect(guestDestinations.some((d) => d.href === '/study')).toBe(false)
    expect(guestDestinations.some((d) => d.href === '/wrapped')).toBe(false)

    expect(
      searchLearnerDestinations('reasoning', { isGuest: true }).some((d) => d.href === '/reasoning'),
    ).toBe(false)
    expect(
      searchLearnerDestinations('leaderboard', { showLeaderboards: false }).some((d) => d.href === '/leaderboard'),
    ).toBe(false)
    expect(
      searchLearnerDestinations('friends', { showFriends: false }).some((d) => d.href === '/friends'),
    ).toBe(false)
  })
})

describe('AppSidebar LearnerSearchModal integration', () => {
  it('opens via Ctrl+K on /profile and shows concepts, domains and settings', async () => {
    mockPathname = '/profile'
    renderSidebar()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const dialog = await screen.findByRole('dialog', { name: 'Search Mathua' })
    const input = within(dialog).getByRole('searchbox', { name: 'Search Mathua query' })

    fireEvent.change(input, { target: { value: 'quadratic' } })
    const conceptLinks = within(dialog)
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('/learn?concept='))
    expect(conceptLinks.length).toBeGreaterThan(0)

    fireEvent.change(input, { target: { value: 'daily goal' } })
    const settingLinks = within(dialog)
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('/settings?tab='))
    expect(settingLinks.length).toBeGreaterThan(0)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Search Mathua' })).toBeNull()
  })

  it('opens via custom event for mobile header button and does not hijack slash on /learn or /settings', async () => {
    mockPathname = '/learn'
    renderSidebar()

    fireEvent.keyDown(window, { key: '/' })
    expect(screen.queryByRole('dialog', { name: 'Search Mathua' })).toBeNull()

    fireEvent(window, new Event(LEARNER_SEARCH_EVENT))
    expect(await screen.findByRole('dialog', { name: 'Search Mathua' })).toBeInTheDocument()
  })

  it('yields Ctrl+K to DocsShell on /docs routes', () => {
    mockPathname = '/docs/architecture'
    renderSidebar()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    expect(screen.queryByRole('dialog', { name: 'Search Mathua' })).toBeNull()
  })

  it('closes the mobile sidebar sheet when Search is clicked inside it', async () => {
    mockPathname = '/profile'
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('max-width: 767px'),
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      })),
    })
    try {
      render(
        <SidebarProvider>
          <SidebarTrigger aria-label="Open mobile nav" />
          <AppSidebar
            name="Ada"
            studentId="s1"
            username="ada"
            level="Scholar"
            streak={5}
          />
        </SidebarProvider>,
      )

      fireEvent.click(screen.getByRole('button', { name: 'Open mobile nav' }))
      const searchBtn = await screen.findByRole('button', { name: 'Search Mathua' })
      fireEvent.click(searchBtn)

      expect(await screen.findByRole('dialog', { name: 'Search Mathua' })).toBeInTheDocument()
      await waitFor(() => {
        expect(document.querySelector('[data-sidebar="sidebar"][data-mobile="true"]')).toBeNull()
      })
    } finally {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: originalMatchMedia,
      })
    }
  })
})
