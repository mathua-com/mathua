'use client'

import dynamic from 'next/dynamic'
import Header from '../components/Header'
import { useHomeRedirect } from '../hooks/useHomeRedirect'
import RefractiveMathHero from './home/gallery/RefractiveMathHero'
import ConstellationLoupe from './home/gallery/ConstellationLoupe'
import DitheredMathLab from './home/gallery/DitheredMathLab'
import { PlusAndFaqBand, SymbolicCheckBand } from './home/ProductProofSections'
import InverseHeroFooter from './home/gallery/InverseHeroFooter'

// Keep Three.js out of First Load JS on /; the 3D Lookdev Cinema Studio sits
// below the fold and hydrates smoothly once the browser is ready.
const Studio3DCinema = dynamic(() => import('./home/gallery/Studio3DCinema'), {
  ssr: false,
  loading: () => (
    <section className="mx-auto max-w-[1360px] px-4 py-12 sm:px-8 sm:py-16">
      <div className="aspect-[16/9] max-h-[620px] w-full bg-mathua-surface" aria-hidden="true" />
    </section>
  ),
})

// Keep Recharts out of First Load JS on /; the interactive FSRS-6 / FIRe
// charts sit below the fold and hydrate cleanly in the browser.
const FsrsFireLab = dynamic(() => import('./home/gallery/FsrsFireLab'), {
  ssr: false,
  loading: () => (
    <section id="spaced-repetition" className="mx-auto max-w-[1360px] px-4 py-16 sm:px-8 sm:py-24">
      <div className="h-[420px] w-full bg-mathua-surface" aria-hidden="true" />
    </section>
  ),
})

const LINKS = [
  { label: 'Learn', href: '/learn' },
  { label: 'How it works', href: '/how-it-works' },
  { label: 'Plus', href: '/upgrade' },
  { label: 'Docs', href: '/docs' },
  { label: 'Login', href: '/login' },
]

export default function HomePage() {
  // Redirect signed-in visits to /profile after mount without blocking static
  // HTML export or first paint behind an empty shell.
  useHomeRedirect(true)

  return (
    <div className="min-h-screen bg-mathua-bg text-mathua-primary">
      <Header links={LINKS} />
      <main className="min-w-0 overflow-x-clip">
        <RefractiveMathHero subtitle="Adaptive, mastery-gated learning." />
        <Studio3DCinema compactTop />
        <ConstellationLoupe />
        <DitheredMathLab />
        <SymbolicCheckBand />
        <FsrsFireLab />
        <PlusAndFaqBand />
      </main>
      <InverseHeroFooter />
    </div>
  )
}
