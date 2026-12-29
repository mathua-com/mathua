import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import HomePage from '../app/page'
import { isEquivalentExpression } from '../app/home/mathEval'
import { ensureGuestId, ensureGuestToken } from '../lib/auth'

const pushMock = vi.fn()
const replaceMock = vi.fn()

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('../lib/auth', async (importOriginal) => {
  const mod = await importOriginal<typeof import('../lib/auth')>()
  return {
    ...mod,
    ensureGuestId: vi.fn(),
    ensureGuestToken: vi.fn(async () => 'guest-token'),
  }
})

describe('landing hero', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    pushMock.mockClear()
    replaceMock.mockClear()
    vi.mocked(ensureGuestId).mockClear()
  })

  it('renders immediately without a blank mount gate and links directly to /learn', () => {
    render(<HomePage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Mathua' })).toBeInTheDocument()
    const cta = screen.getByRole('link', { name: 'Start learning →' })
    expect(cta).toHaveAttribute('href', '/learn')
    expect(ensureGuestId).not.toHaveBeenCalled()
    expect(ensureGuestToken).not.toHaveBeenCalled()
  })

  it('redirects signed-in visitors to /profile', async () => {
    localStorage.setItem('mathua_token', 't')
    render(<HomePage />)
    await waitFor(() => expect(replaceMock).toHaveBeenCalledWith('/profile'))
  })

  it('defaults the particle vector field to the magnetic dipole', () => {
    render(<HomePage />)
    expect(screen.getByText('F = ∇(x / r³)')).toBeInTheDocument()
  })

  it('lists Learn in the landing header before How it works and omits the closed library', async () => {
    render(<HomePage />)
    const header = await screen.findByRole('banner')
    const hrefs = [...header.querySelectorAll('a')].map((a) => a.getAttribute('href'))
    expect(hrefs.indexOf('/learn')).toBeGreaterThan(-1)
    expect(hrefs.indexOf('/learn')).toBeLessThan(hrefs.indexOf('/how-it-works'))
    expect(hrefs).not.toContain('/study')
    expect([...header.querySelectorAll('a')].some((a) => /study/i.test(a.textContent ?? ''))).toBe(false)
  })

  it('verifies algebraically equivalent forms beyond fixed strings', () => {
    const deriv = (x: number) => 3 * x * x + 2
    expect(isEquivalentExpression('3x^2 + 2', deriv)).toBe(true)
    expect(isEquivalentExpression('2 + 3(x^2)', deriv)).toBe(true)
    expect(isEquivalentExpression('x^2 * 3 + 2.0', deriv)).toBe(true)
    expect(isEquivalentExpression('3*x*x + 4/2', deriv)).toBe(true)
    expect(isEquivalentExpression('3x^2 + 2x', deriv)).toBe(false)
    expect(isEquivalentExpression('16/2', () => 8, false)).toBe(true)
    expect(isEquivalentExpression('2*3 - 1', () => 5, false)).toBe(true)
    expect(isEquivalentExpression('7', () => 5, false)).toBe(false)
  })
})
