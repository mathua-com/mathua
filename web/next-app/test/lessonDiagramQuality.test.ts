import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { inlineLocalSvgUses, sanitizeSvg } from '../components/LessonDiagram'
import { APP_ROOT } from './helpers/roots'

describe('lesson diagram and public media quality guards', () => {
  it('keeps all arithmetic SVGs theme-aware with zero dark-only hardcoded #E6E6E6/#BABABA ink', () => {
    const dir = path.join(APP_ROOT, 'public', 'diagrams', 'arithmetic')
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg'))
    expect(files.length).toBeGreaterThanOrEqual(60)

    const offenders: string[] = []
    for (const file of files) {
      const text = fs.readFileSync(path.join(dir, file), 'utf-8')
      if (/#(?:e6e6e6|bababa)\b/i.test(text) || /fill="white"/i.test(text)) {
        offenders.push(file)
      }
      if (!text.includes('var(--')) {
        offenders.push(`${file} (missing CSS token)`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('ships all 21 prealgebra diagrams as theme-native SVGs with zero legacy PNG rasters', () => {
    const dir = path.join(APP_ROOT, 'public', 'diagrams', 'prealgebra')
    const entries = fs.readdirSync(dir)
    const pngs = entries.filter((f) => f.endsWith('.png'))
    const svgs = entries.filter((f) => f.endsWith('.svg'))

    expect(pngs).toEqual([])
    expect(svgs.length).toBe(21)

    const offenders: string[] = []
    for (const file of svgs) {
      const text = fs.readFileSync(path.join(dir, file), 'utf-8')
      if (!text.includes('var(--')) offenders.push(`${file} (missing CSS token)`)
      if (/<(?:script|style|foreignObject|use)\b/i.test(text)) {
        offenders.push(`${file} (forbidden SVG tag)`)
      }
      if (!/viewBox="0 0 \d+ \d+"/.test(text)) {
        offenders.push(`${file} (missing viewBox)`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('preserves local #id <use> glyphs while stripping external <use> references and scripts', () => {
    const texSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">' +
      '<defs><path id="font_1_1" d="M0 0L10 10Z"/></defs>' +
      '<use xlink:href="#font_1_1" transform="translate(4, 6)"/>' +
      '<use xlink:href="https://evil.example/a.svg#x"/>' +
      '<script>alert(1)</script>' +
      '</svg>'

    const expanded = inlineLocalSvgUses(texSvg)
    expect(expanded).toContain('M0 0L10 10Z')

    const clean = sanitizeSvg(texSvg, 'Graph vertex label')
    expect(clean).toContain('M0 0L10 10Z')
    expect(clean).not.toContain('evil.example')
    expect(clean).not.toContain('<script')
    expect(clean).not.toContain('<use')
  })

  it('ships no orphaned legacy root or coastal footer images in public/', () => {
    const pub = path.join(APP_ROOT, 'public')
    const forbidden = [
      '_ (21).jpeg',
      'footer.png',
      'footer-bg.avif',
      'footer2.jpeg',
      'footer2-bg.avif',
      'laketown.jpeg',
      'new_zealand.jpeg',
      'new-zealand-bg.avif',
      'og-github.png',
      'footer',
    ]
    const found = forbidden.filter((rel) => fs.existsSync(path.join(pub, rel)))
    expect(found).toEqual([])
  })
})
