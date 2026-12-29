import { test, expect } from './fixtures'
import conceptsData from '../data/concepts.json'

test('landing page renders the crystal lambda hero and interactive showcases', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Mathua' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Glass lambda/i })).toBeVisible()
  await expect(page.getByText('F = ∇(x / r³)')).toBeVisible()
  await expect(page.locator('.graph-label--domain')).toHaveCount(0)
})

test('landing page does not ship the concept corpus in First Load JS', async ({ page }) => {
  const html = await (await page.request.get('/')).text()
  const srcs = [...new Set([...html.matchAll(/src="([^"]+\.js)"/g)].map(m => m[1]))]
  expect(srcs.length).toBeGreaterThan(0)
  for (const src of srcs) {
    const body = await (await page.request.get(src)).text()
    expect(body).not.toContain('Subgroups and cosets')
  }
  const payload = await page.request.get('/data/concepts.graph.json')
  expect(payload.ok()).toBe(true)
  const json = await payload.json()
  expect(json.nodes.length).toBeGreaterThan(500)
  expect(json.edges.length).toBeGreaterThan(500)
})

test('concept count is shown from the dataset', async ({ page }) => {
  await page.goto('/')
  const count = conceptsData.length.toLocaleString()
  await expect(page.getByText(count).first()).toBeVisible()
})
