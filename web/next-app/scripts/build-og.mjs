// Generate the 1200x630 Open Graph card hermetically from the precomputed graph
// and vendored local fonts (Space Grotesk + JetBrains Mono). Usage: npm run og:build
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const concepts = JSON.parse(readFileSync(join(root, 'data', 'concepts.json'), 'utf8'))
const positions = JSON.parse(readFileSync(join(root, 'public', 'data', 'concepts.positions.json'), 'utf8'))
const meta = JSON.parse(readFileSync(join(root, 'data', 'graph.meta.json'), 'utf8'))

const spaceGroteskB64 = readFileSync(join(root, 'app', 'fonts', 'space-grotesk-latin.woff2')).toString('base64')
const jetbrainsMonoB64 = readFileSync(join(root, 'app', 'fonts', 'jetbrains-mono-latin-normal.woff2')).toString('base64')

const DOMAIN_COLORS = {
  arithmetic: '#4db8a0',
  fractions: '#a8a0f0',
  prealgebra: '#7dd3fc',
  algebra: '#e8a849',
  geometry: '#86efac',
  trigonometry: '#fda4af',
  complex_numbers: '#e879f9',
  precalculus: '#fda4af',
  calc1: '#e879f9',
  calc2: '#d946ef',
  calc3: '#a21caf',
  linear_algebra: '#86efac',
  statistics: '#67e8f9',
  machine_learning: '#818cf8',
  discrete_math: '#f0abab',
  data_structures_algorithms: '#38bdf8',
  number_theory: '#a8e6cf',
  differential_equations: '#fdba74',
  abstract_algebra: '#c4b5fd',
  topology: '#f9a8d4',
  graph_theory: '#a3e635',
  probability_theory: '#5eead4',
  numerical_analysis: '#fbbf24',
  real_analysis: '#a78bfa',
  optimization: '#2dd4bf',
  logic: '#93c5fd',
  category_theory: '#f472b6',
  algebraic_geometry: '#fb923c',
  functional_analysis: '#f97316',
  differential_geometry: '#facc15',
  classical_mechanics: '#f59e0b',
  electromagnetism: '#38bdf8',
  thermodynamics_statmech: '#f97316',
  quantum_mechanics: '#a855f7',
  game_theory: '#ec4899',
  information_theory: '#14b8a6',
  continuum_fluid_mechanics: '#06b6d4',
  financial_math: '#10b981',
  actuarial_math: '#84cc16',
  math_biology: '#22c55e',
  signal_control: '#eab308',
  operations_research: '#6366f1',
  mathematical_physics: '#e11d48',
}

const ANGLE = 0.42
const cos = Math.cos(ANGLE)
const sin = Math.sin(ANGLE)
const points = concepts
  .filter((c) => positions[c.id])
  .map((c) => {
    const [x, y, z] = positions[c.id]
    return { x: x * cos - z * sin, y, domain: c.domain }
  })

const xs = points.map((p) => p.x)
const ys = points.map((p) => p.y)
const minX = Math.min(...xs)
const maxX = Math.max(...xs)
const minY = Math.min(...ys)
const maxY = Math.max(...ys)
const W = 540
const H = 540
const PAD = 24
const px = (p) => PAD + ((p.x - minX) / (maxX - minX)) * (W - PAD * 2)
const py = (p) => PAD + (1 - (p.y - minY) / (maxY - minY)) * (H - PAD * 2)

const dots = points
  .map((p) => {
    const color = DOMAIN_COLORS[p.domain] ?? '#49a6eb'
    return `<circle cx="${px(p).toFixed(1)}" cy="${py(p).toFixed(1)}" r="2.2" fill="${color}" opacity="0.88"/>`
  })
  .join('')

const conceptCount = Number(meta.conceptCount ?? concepts.length).toLocaleString('en-US')
const connectionCount = Number(meta.connectionCount ?? 0).toLocaleString('en-US')
const domainCount = meta.domainCount ?? new Set(concepts.map((c) => c.domain)).size

const html = `<!doctype html>
<html><head><meta charset="utf-8"/>
<style>
  @font-face {
    font-family: 'Space Grotesk';
    src: url(data:font/woff2;base64,${spaceGroteskB64}) format('woff2');
    font-weight: 400 700;
  }
  @font-face {
    font-family: 'JetBrains Mono';
    src: url(data:font/woff2;base64,${jetbrainsMonoB64}) format('woff2');
    font-weight: 400 500;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    width: 1200px; height: 630px; overflow: hidden;
    background: #0d0e11; color: #f3efe6;
    font-family: 'Space Grotesk', sans-serif;
    position: relative;
  }
  .glow {
    position: absolute; right: 60px; top: 45px; width: 540px; height: 540px;
    background: radial-gradient(circle, rgba(73,166,235,0.16) 0%, rgba(13,14,17,0) 68%);
  }
  .crop { position: absolute; width: 16px; height: 16px; border-color: rgba(243,239,230,0.28); border-style: solid; border-width: 0; }
  .tl { left: 28px; top: 28px; border-top-width: 1px; border-left-width: 1px; }
  .tr { right: 28px; top: 28px; border-top-width: 1px; border-right-width: 1px; }
  .bl { left: 28px; bottom: 28px; border-bottom-width: 1px; border-left-width: 1px; }
  .br { right: 28px; bottom: 28px; border-bottom-width: 1px; border-right-width: 1px; }
  .copy { position: absolute; left: 72px; top: 124px; width: 560px; }
  .brand { font-family: 'JetBrains Mono', monospace; font-size: 16px; color: #49a6eb; letter-spacing: 0.14em; text-transform: uppercase; }
  h1 { font-size: 108px; font-weight: 700; line-height: 0.94; letter-spacing: -0.045em; margin-top: 18px; color: #f3efe6; }
  .sub { font-size: 26px; color: #b5bcc7; margin-top: 24px; line-height: 1.4; max-width: 460px; }
  .meta { font-family: 'JetBrains Mono', monospace; font-size: 14px; color: #7e8794; margin-top: 44px; letter-spacing: 0.04em; }
  .meta b { color: #f3efe6; font-weight: 500; }
  .graph { position: absolute; right: 48px; top: 45px; width: 540px; height: 540px; }
</style></head>
<body>
  <div class="glow"></div>
  <span class="crop tl"></span><span class="crop tr"></span><span class="crop bl"></span><span class="crop br"></span>
  <div class="copy">
    <div class="brand">λ Mathua · Mastery-Gated Learning</div>
    <h1>Mathua</h1>
    <p class="sub">Adaptive, mastery-gated learning across math and the sciences. Symbolic grading and FSRS-6 review.</p>
    <div class="meta"><b>${conceptCount}</b> concepts · <b>${domainCount}</b> domains · <b>${connectionCount}</b> edges · MIT</div>
  </div>
  <svg class="graph" viewBox="0 0 ${W} ${H}">${dots}</svg>
</body></html>`

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.setContent(html, { waitUntil: 'load' })
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(150)
const png = await page.screenshot({ type: 'png' })
await browser.close()

const dest = join(root, 'public', 'og.png')
writeFileSync(dest, png)
console.log(`og:build ${concepts.length} nodes / ${domainCount} domains -> ${dest} (${Math.round(png.length / 1024)}KB)`)
