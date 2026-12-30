import type { Metadata } from 'next'
import Link from 'next/link'
import Header from '../../components/Header'
import Footer from '../../components/Footer'

export const metadata: Metadata = {
  title: 'Terms of service, Mathua',
  description: 'Terms for the free learning loop and Mathua Plus.',
}

const p = 'mt-4 text-sm leading-7 text-mathua-secondary'
const h2 = 'mt-10 border-b border-mathua-border pb-2 font-mono text-xs uppercase tracking-[0.2em] text-mathua-muted'

export default function TermsPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-2xl px-4 pb-24 pt-24 sm:px-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-mathua-muted">Effective 20 December 2026</p>
        <h1 className="mt-2 font-sans text-3xl text-mathua-primary">Terms of service</h1>
        <p className={p}>
          These terms govern use of Mathua and Mathua Plus. Mathua Plus checkout is live and paid
          subscriptions are handled through Paddle.
        </p>

        <h2 className={h2}>The service</h2>
        <p className={p}>
          Mathua provides an adaptive, mastery-gated learning platform across math and the
          sciences. The free learning loop includes curriculum access, lessons, practice, mastery,
          review, XP and history. Mathua Plus adds Course Mapper, Reasoning Lab (including formal
          Lean 4 proof verification), Readiness and Retention, Cited Document Q&amp;A and Bring
          Your Own AI / MCP integrations.
        </p>

        <h2 className={h2}>Accounts</h2>
        <p className={p}>
          You are responsible for the activity on your account and for keeping your sign-in method
          secure. Do not share an account or use another person&apos;s account. Cancel an active,
          trialing or past-due subscription before deleting your account from Settings.
        </p>

        <h2 className={h2}>Mathua Plus and billing</h2>
        <p className={p}>
          Mathua Plus costs USD 10 per month, or USD 84 per year billed once a year. There is no
          free trial. Paddle acts as the merchant of record and handles payment, tax and
          invoices. The price and billing period shown at checkout govern that purchase.
        </p>
        <p className={p}>
          Cancel in Settings at any time, or use the Paddle billing portal in Settings to update a
          payment method and view invoices. A cancelled subscription keeps access until the
          paid-through date. A failed payment has a 72-hour grace period while the provider
          retries. Pending disputes do not change Mathua access until an approved adjustment is
          recorded; an approved chargeback or refund ends Plus access when recorded.
        </p>
        <p className={p}>
          A refund request for a first subscription charge can be made within 14 days if Plus
          features were not substantially used. Renewal charges, partial periods and accounts
          closed for abuse are not automatically refundable. Paddle processes an approved refund
          to the original payment method. If a chargeback is later reversed and the payment
          stands, access is restored for the remaining paid period.
        </p>

        <h2 className={h2}>Uploaded documents</h2>
        <p className={p}>
          Course Mapper lets you upload a course outline. You must have the right to upload it. The
          document stays private to your account, is not published and is not added to the shared
          curriculum. You can delete it at any time.
        </p>

        <h2 className={h2}>Acceptable use</h2>
        <p className={p}>
          Do not attempt to break the service, access another learner&apos;s data, scrape the
          curriculum, bypass an entitlement check or upload malware. Do not use the service to
          infringe copyright or to harass another person.
        </p>

        <h2 className={h2}>Content and licence</h2>
        <p className={p}>
          Mathua&apos;s source code is MIT licensed. Lesson content carries its own licences,
          including non-commercial and share-alike terms. Those terms are recorded in the
          repository notices and are not replaced by these terms.
        </p>

        <h2 className={h2}>Availability and disclaimers</h2>
        <p className={p}>
          The service is provided as available. It is an educational tool, not a guarantee of a
          grade, admission or exam result. To the extent permitted by law, Mathua disclaims implied
          warranties and is not liable for indirect loss.
        </p>

        <h2 className={h2}>Changes and contact</h2>
        <p className={p}>
          Material changes will be posted here. Questions can go to the repository issue tracker or
          the contact page. A refund request should use the process in the{' '}
          <Link href="/refund-policy" className="text-mathua-blue underline underline-offset-4">refund policy</Link>.
        </p>
      </main>
      <Footer />
    </>
  )
}
