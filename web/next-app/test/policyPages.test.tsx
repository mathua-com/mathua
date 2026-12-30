import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import PrivacyPage from '../app/privacy/page'
import RefundPolicyPage from '../app/refund-policy/page'
import TermsPage from '../app/terms/page'

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('next/navigation', () => ({
  usePathname: () => '/privacy',
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('../components/Header', () => ({ default: () => null }))
vi.mock('../components/Footer', () => ({ default: () => null }))

// The owner approved this policy package for the live service on 20 December
// 2026. These assertions keep the public pages on that approved wording and
// stop the removed draft labels or refund placeholders returning.
describe('policy pages', () => {
  it('publishes the terms with billing and refund rules', () => {
    render(<TermsPage />)
    expect(screen.getByText(/Effective 20 December 2026/)).toBeInTheDocument()
    expect(screen.queryByText(/Formal legal review remains pending/i)).toBeNull()
    expect(screen.getByText(/There is no\s+free trial\./)).toBeInTheDocument()
    expect(screen.getByText(/Paddle acts as the merchant of record/)).toBeInTheDocument()
    expect(screen.getByText(/Cancel an active,\s+trialing or past-due subscription before deleting your account/)).toBeInTheDocument()
    expect(screen.getByText(/within 14 days if Plus\s+features were not substantially used/)).toBeInTheDocument()
    expect(screen.queryByText(/Draft policy/i)).toBeNull()
  })

  it('publishes the refund, chargeback and grace policy', () => {
    render(<RefundPolicyPage />)
    expect(screen.getByText(/Effective 20 December 2026/)).toBeInTheDocument()
    expect(screen.queryByText(/Formal legal review remains pending/i)).toBeNull()
    expect(screen.getByText(/Mathua reviews a refund request for a first subscription charge made within 14 days/)).toBeInTheDocument()
    expect(screen.getByText(/An approved chargeback adjustment ends\s+Plus access immediately/)).toBeInTheDocument()
    expect(screen.getByText(/A failed renewal has a three-day grace period/)).toBeInTheDocument()
    expect(screen.getByText(/Do not send a full card number or a password/)).toBeInTheDocument()
    expect(screen.queryByText(/proposed policy/i)).toBeNull()
  })

  it('discloses retained billing records on the privacy page', () => {
    render(<PrivacyPage />)
    expect(screen.getAllByText(/tax, accounting, dispute handling and financial audit/).length).toBeGreaterThan(0)
    expect(screen.getByText(/cancel it first/)).toBeInTheDocument()
  })
})
