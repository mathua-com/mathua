import { render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import Footer, { INVERSE_FOOTER_STUDIES } from '../components/Footer'

afterEach(() => {
  window.sessionStorage.clear()
})

describe('INVERSE_FOOTER_STUDIES', () => {
  it('defines a non-empty pool of unique inverse WebGL footer studies', () => {
    expect(INVERSE_FOOTER_STUDIES.length).toBeGreaterThanOrEqual(3)
    const ids = new Set(INVERSE_FOOTER_STUDIES.map((s) => s.id))
    expect(ids.size).toBe(INVERSE_FOOTER_STUDIES.length)
  })

  it('includes both inverted and matching surface plates', () => {
    expect(INVERSE_FOOTER_STUDIES.some((s) => s.invertsSurface)).toBe(true)
    expect(INVERSE_FOOTER_STUDIES.some((s) => !s.invertsSurface)).toBe(true)
  })

  it('rotates through all studies across consecutive mounts without repeating', () => {
    const seen: string[] = []
    for (let i = 0; i < INVERSE_FOOTER_STUDIES.length; i++) {
      const { container, unmount } = render(<Footer />)
      const footer = container.querySelector('footer')
      expect(footer).not.toBeNull()
      seen.push(footer?.getAttribute('data-inverse-study') ?? '')
      unmount()
    }
    expect(seen).toEqual(INVERSE_FOOTER_STUDIES.map((s) => s.id))
  })
})
