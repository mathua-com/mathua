'use client'

import { memo } from 'react'
import type { LessonAsset } from '../lib/api'
import LessonDiagram from './LessonDiagram'
import { resolveLessonImageUrl } from './KatexContent'

interface LessonAssetsProps {
  assets?: LessonAsset[]
  /** Optional markdown text already rendered beside this block; figures already embedded inline are skipped to prevent duplicate diagrams. */
  excludeInMarkdown?: string
  /** Taller for a full-page reference, shorter inside a Learn card. */
  maxHeight?: number
}

const LessonAssets = memo(function LessonAssets({ assets, excludeInMarkdown, maxHeight }: LessonAssetsProps) {
  const figures = (assets ?? []).filter((a) => {
    if (a.kind !== 'image' || !a.src) return false
    if (excludeInMarkdown && (excludeInMarkdown.includes(a.src) || excludeInMarkdown.includes(resolveLessonImageUrl(a.src)))) {
      return false
    }
    return true
  })
  if (figures.length === 0) return null
  return (
    <div className="mt-4 space-y-4">
      {figures.map((a) => (
        <figure key={a.id}>
          <LessonDiagram
            src={resolveLessonImageUrl(a.src)}
            alt={a.alt || a.id}
            maxHeight={maxHeight}
          />
          {a.caption && (
            <figcaption className="mt-2 font-mono text-[11px] text-mathua-secondary">
              {a.caption}
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  )
})

export default LessonAssets