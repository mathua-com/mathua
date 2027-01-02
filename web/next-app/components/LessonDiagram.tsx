'use client'

import { memo, useState, useEffect } from 'react'
import DOMPurify from 'isomorphic-dompurify'

interface LessonDiagramProps {
  src: string
  alt: string
  maxHeight?: number
}

// Photographic raster assets that should never receive line-art dark inversion.
const PHOTO_DIAGRAM_PATTERN = /\/(?:fig-1-rainbow|fig-24-water-wheel)\.png$/i

// SVG allowlist: shapes, text and containers only. Scripts, event-handler
// attributes, foreignObject and external references never survive,
// vendored third-party SVGs go through this before touching the DOM.
const SVG_PROFILE: Parameters<typeof DOMPurify.sanitize>[1] = {
  USE_PROFILES: { svg: true },
  FORBID_TAGS: ['foreignObject', 'script', 'style', 'a', 'image', 'use'],
  FORBID_ATTR: ['on*'],
}

// Inline strictly local `#id` <use> references (e.g. TeX/dvisvgm font glyph paths
// or Sketch `<circle id="path-1"></circle>` defs) before DOMPurify strips <use>.
// External URLs are never resolved, so XSS / SSRF surface stays zero while
// vertex labels, circles and arrows survive intact.
export function inlineLocalSvgUses(raw: string): string {
  if (!/<use\b/i.test(raw)) return raw
  const defs = new Map<string, string>()

  // Collect both self-closing (`<path id="a" d="..."/>`) and paired
  // (`<circle id="path-1" ...></circle>`) geometric primitives with an id.
  const selfClosingRe = /<(path|circle|rect|ellipse|line|polygon|polyline)\b([^>]*?)\/>/gi
  let m: RegExpExecArray | null
  while ((m = selfClosingRe.exec(raw)) !== null) {
    const idMatch = m[2].match(/\bid=["']([^"']+)["']/i)
    if (idMatch) {
      const attrsWithoutId = m[2].replace(/\s*\bid=["'][^"']*["']/gi, '')
      defs.set(idMatch[1], `<${m[1]}${attrsWithoutId}/>`)
    }
  }
  const pairedRe = /<(path|circle|rect|ellipse|line|polygon|polyline)\b([^>]*?[^/])>([\s\S]*?)<\/\1>/gi
  while ((m = pairedRe.exec(raw)) !== null) {
    const idMatch = m[2].match(/\bid=["']([^"']+)["']/i)
    if (idMatch && !defs.has(idMatch[1])) {
      const attrsWithoutId = m[2].replace(/\s*\bid=["'][^"']*["']/gi, '')
      defs.set(idMatch[1], `<${m[1]}${attrsWithoutId}>${m[3]}</${m[1]}>`)
    }
  }

  if (defs.size === 0) return raw

  return raw.replace(/<use\b([^>]*?)\/?>(?:\s*<\/use>)?/gi, (full, attrs: string) => {
    const hrefMatch = attrs.match(/(?:xlink:)?href=["']#([^"']+)["']/i)
    if (!hrefMatch) return full
    const target = defs.get(hrefMatch[1])
    if (!target) return full

    const xMatch = attrs.match(/\bx=["']([^"']+)["']/i)
    const yMatch = attrs.match(/\by=["']([^"']+)["']/i)
    const transformMatch = attrs.match(/\btransform=["']([^"']+)["']/i)

    let cleanedAttrs = attrs
      .replace(/\s*(?:xlink:)?href=["'][^"']*["']/gi, '')
      .replace(/\s*\bx=["'][^"']*["']/gi, '')
      .replace(/\s*\by=["'][^"']*["']/gi, '')
      .replace(/\s*\btransform=["'][^"']*["']/gi, '')

    const translate = xMatch || yMatch ? `translate(${xMatch?.[1] ?? '0'}, ${yMatch?.[1] ?? '0'})` : ''
    const mergedTransform = [translate, transformMatch?.[1] ?? ''].filter(Boolean).join(' ')
    if (mergedTransform) {
      cleanedAttrs += ` transform="${mergedTransform}"`
    }

    return `<g${cleanedAttrs}>${target}</g>`
  })
}

export function sanitizeSvg(raw: string, alt: string): string {
  const expanded = inlineLocalSvgUses(raw)
  const clean = DOMPurify.sanitize(expanded, SVG_PROFILE)
  // Ensure a screen-reader name: keep an existing <title>, otherwise
  // inject one from the alt text so the inline graphic is never anonymous.
  if (/<title[\s>]/i.test(clean)) return clean
  const escaped = alt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return clean.replace(/<svg([^>]*)>/i, `<svg$1 role="img"><title>${escaped}</title>`)
}

function isThemeAwareSvg(svg: string): boolean {
  return svg.includes('var(--') || svg.includes('currentColor')
}

interface DiagramMeta {
  title?: string
  description?: string
  source?: string
}

// Per-asset metadata (data/diagrams/meta.json, published copy under
// public/diagrams/): titles upgrade the alt text, source records the
// CC BY-NC attribution for vendored Algebrica assets. Module-cached,
// one fetch per session at most.
let metaCache: Promise<Record<string, DiagramMeta>> | null = null
let metaResolved: Record<string, DiagramMeta> | null = null
function loadMeta(): Promise<Record<string, DiagramMeta>> {
  if (!metaCache) {
    metaCache = fetch('/diagrams/meta.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data: Record<string, DiagramMeta>) => {
        metaResolved = data
        return data
      })
      .catch(() => ({}))
  }
  return metaCache
}

// Module-level cache of fetched SVG markup so remounts or sibling cards never
// flash back to a placeholder or re-fetch the same diagram over the network.
const svgRawCache = new Map<string, string>()
const svgInflight = new Map<string, Promise<string>>()

function fetchSvgRaw(src: string): Promise<string> {
  const cached = svgRawCache.get(src)
  if (cached !== undefined) return Promise.resolve(cached)
  const pending = svgInflight.get(src)
  if (pending) return pending
  const req = fetch(src)
    .then((res) => {
      if (!res.ok) throw new Error(`diagram fetch failed: ${res.status}`)
      return res.text()
    })
    .then((raw) => {
      svgRawCache.set(src, raw)
      return raw
    })
    .finally(() => {
      svgInflight.delete(src)
    })
  svgInflight.set(src, req)
  return req
}

// Lesson diagram with adaptive light/dark rendering:
// - Theme-aware SVGs (using CSS tokens / currentColor) paint natively on var(--surface).
// - Legacy light-paper SVGs and line-art PNGs use adaptive ink inversion in Dark Mode so
//   black curves and labels never vanish into dark surfaces and white boxes never glare.
// - Full-color photographs keep natural tones without inversion.
const LessonDiagram = memo(function LessonDiagram({ src, alt, maxHeight = 180 }: LessonDiagramProps) {
  const cleanPath = src.toLowerCase().split('?')[0]
  const isSvg = cleanPath.endsWith('.svg')
  const isPhoto = PHOTO_DIAGRAM_PATTERN.test(cleanPath)

  const initialLabel = metaResolved?.[src]?.title || alt
  const cachedRaw = isSvg ? svgRawCache.get(src) : undefined
  const initialInline = cachedRaw !== undefined ? sanitizeSvg(cachedRaw, initialLabel) : null

  const [label, setLabel] = useState(initialLabel)
  const [inline, setInline] = useState<string | null>(initialInline)
  const [themed, setThemed] = useState(() => (initialInline ? isThemeAwareSvg(initialInline) : false))

  useEffect(() => {
    const knownLabel = metaResolved?.[src]?.title || alt
    const knownRaw = isSvg ? svgRawCache.get(src) : undefined
    if (knownRaw !== undefined) {
      const sanitized = sanitizeSvg(knownRaw, knownLabel)
      setLabel(knownLabel)
      setThemed(isThemeAwareSvg(sanitized))
      setInline(sanitized)
      return
    }
    setLabel(knownLabel)
    setInline(null)
    setThemed(false)
    let cancelled = false
    loadMeta()
      .catch(() => ({} as Record<string, DiagramMeta>))
      .then((meta) => {
        if (cancelled) return
        const title = meta[src]?.title
        const name = title || alt
        if (title) setLabel(title)
        if (!isSvg) return
        return fetchSvgRaw(src).then((raw) => {
          if (!cancelled) {
            const sanitized = sanitizeSvg(raw, name)
            setThemed(isThemeAwareSvg(sanitized))
            setInline(sanitized)
          }
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [src, isSvg, alt])

  if (inline === null) {
    const modeClass = isPhoto ? 'lesson-diagram--photo' : 'lesson-diagram--adaptive'
    return (
      <span
        className={`lesson-diagram block ${modeClass}`}
        data-diagram-src={src}
        style={{ '--lesson-diagram-max-height': `${maxHeight}px` } as React.CSSProperties}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={label}
          decoding="async"
          className="lesson-diagram-img max-w-full h-auto"
          style={{ maxHeight: `${maxHeight}px` }}
        />
      </span>
    )
  }

  const modeClass = themed ? 'lesson-diagram--themed' : 'lesson-diagram--adaptive'
  return (
    <span
      className={`lesson-diagram block ${modeClass}`}
      data-diagram-src={src}
      role="img"
      aria-label={label}
      style={{ '--lesson-diagram-max-height': `${maxHeight}px` } as React.CSSProperties}
      dangerouslySetInnerHTML={{ __html: inline }} // aislop-ignore-line security/dangerously-set-innerhtml -- inline is DOMPurify-sanitized upstream SVG set via sanitizeSvg(); raw fetch output never reaches the DOM
    />
  )
})

export default LessonDiagram
