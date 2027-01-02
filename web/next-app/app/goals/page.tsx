'use client'

import { useEffect, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useTheme } from '../../hooks/useTheme'
import { getGuestId, isLoggedIn } from '../../lib/auth'
import Loading from '../../components/Loading'

// Goals no longer hosts a separate untimed mastery check. Quizzes live in one
// canonical surface at /timed-quiz (8 questions, 15 minutes, 150 XP gate).
// Returning learners visiting /goals without ?quiz=1 go to /plan; brand-new
// visitors without an account or guest session go to /onboard.
function GoalsContent() {
  const { mounted } = useTheme()
  const router = useRouter()
  const searchParams = useSearchParams()

  const isQuizMode = searchParams.get('quiz') === '1'

  useEffect(() => {
    if (!mounted) return
    if (isQuizMode) {
      router.replace('/timed-quiz')
      return
    }
    const returning = isLoggedIn() || Boolean(getGuestId())
    router.replace(returning ? '/plan' : '/onboard')
  }, [mounted, isQuizMode, router])

  return <div style={{ background: 'var(--bg)', minHeight: '100vh' }} />
}

export default function GoalsPage() {
  return (
    <Suspense fallback={<><div style={{ background: 'var(--bg)', minHeight: '100vh' }}><Loading label="LOADING" /></div></>}>
      <GoalsContent />
    </Suspense>
  )
}
