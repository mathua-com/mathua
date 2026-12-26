import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import AdminShell from '../components/admin/AdminShell'
import { searchAdminConcepts, searchAdminSections } from '../lib/adminSearch'
import { ADMIN_ITEMS } from '../components/admin/nav'
import { listAdminMessages, searchAdminUsers, type AdminUser, type Role } from '../lib/api'

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
}))

vi.mock('../lib/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/api')>()),
  listAdminMessages: vi.fn(),
  searchAdminUsers: vi.fn(),
}))

const access = {
  permissions: ['admin.access', 'users.read', 'content.read', 'audit.read', 'reports.read'] as string[],
  role: 'owner' as Role,
}

vi.mock('../hooks/useAdminMe', () => ({
  useAdminMe: () => ({
    me: { id: 'root-admin', role: access.role, permissions: access.permissions, assignable_roles: [] },
    loading: false,
    can: (p: string) => access.permissions.includes(p),
    isStaff: access.permissions.includes('admin.access'),
  }),
}))

const SAMPLE_USER: AdminUser = {
  id: 'u-42',
  name: 'Ada Lovelace',
  username: 'ada',
  email: 'ada@example.com',
  role: 'student',
  created_at: '2026-01-10T00:00:00Z',
  has_password: true,
}

beforeEach(() => {
  vi.clearAllMocks()
  access.permissions = ['admin.access', 'users.read', 'content.read', 'audit.read', 'reports.read']
  vi.mocked(listAdminMessages).mockResolvedValue({
    threads: [],
    total: 0,
    unread_threads: 0,
  })
  vi.mocked(searchAdminUsers).mockResolvedValue({ users: [SAMPLE_USER] })
})

describe('adminSearch index helpers', () => {
  it('matches admin sections by natural operator keywords', () => {
    const billing = searchAdminSections(ADMIN_ITEMS, 'paddle')
    expect(billing[0]?.item.href).toBe('/admin/billing')

    const wrapped = searchAdminSections(ADMIN_ITEMS, 'freeze')
    expect(wrapped[0]?.item.href).toBe('/admin/wrapped')
  })

  it('finds concepts from the curriculum catalog', () => {
    const concepts = searchAdminConcepts('quadratic', 5)
    expect(concepts.length).toBeGreaterThan(0)
    expect(concepts[0].href).toMatch(/^\/admin\/content\?q=/)
  })
})

describe('AdminShell global search modal', () => {
  it('opens via Ctrl+K, searches sections, accounts and concepts, and respects permissions', async () => {
    render(
      <AdminShell>
        <div>Admin body</div>
      </AdminShell>,
    )

    expect(searchAdminUsers).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
    const dialog = await screen.findByRole('dialog', { name: 'Search administration' })
    const input = within(dialog).getByRole('searchbox', { name: 'Search admin query' })

    fireEvent.change(input, { target: { value: 'ada' } })

    await waitFor(() => {
      expect(searchAdminUsers).toHaveBeenCalledWith('ada')
    })

    const userLink = await within(dialog).findByRole('link', { name: /Ada Lovelace/ })
    expect(userLink.getAttribute('href')).toBe('/admin/users/detail?id=u-42')

    fireEvent.change(input, { target: { value: 'quadratic' } })
    const conceptLinks = within(dialog)
      .getAllByRole('link')
      .filter((el) => el.getAttribute('href')?.startsWith('/admin/content?q='))
    expect(conceptLinks.length).toBeGreaterThan(0)

    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Search administration' })).toBeNull()
  })

  it('does not hijack slash when typing inside an existing page input', () => {
    render(
      <AdminShell>
        <input aria-label="Page filter" />
      </AdminShell>,
    )

    const pageInput = screen.getByRole('textbox', { name: 'Page filter' })
    pageInput.focus()
    fireEvent.keyDown(pageInput, { key: '/' })

    expect(screen.queryByRole('dialog', { name: 'Search administration' })).toBeNull()
  })

  it('hides account and concept search when staff lacks users.read and content.read', async () => {
    access.permissions = ['admin.access', 'reports.read']
    render(
      <AdminShell>
        <div>Restricted admin</div>
      </AdminShell>,
    )

    fireEvent.click(screen.getAllByRole('button', { name: 'Quick find (administration)' })[0])
    const dialog = await screen.findByRole('dialog', { name: 'Search administration' })
    const input = within(dialog).getByRole('searchbox', { name: 'Search admin query' })

    fireEvent.change(input, { target: { value: 'quadratic' } })

    await new Promise((r) => setTimeout(r, 250))
    expect(searchAdminUsers).not.toHaveBeenCalled()
    expect(within(dialog).queryByText(/^Concepts \(/)).toBeNull()
  })
})
