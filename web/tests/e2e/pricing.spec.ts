import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { adminCsv, interceptTrackers } from './helpers'

test('failed price saves show a retry and do not count as conversions', async ({ page, request }) => {
  await interceptTrackers(page)
  await page.goto('/?utm_campaign=pricing-retry')
  await page.getByRole('button', { name: 'Accept all' }).click()
  await page.route('**/v1/responses', (route) => route.fulfill({ status: 503, json: { ok: false, error: 'server_error' } }))
  const pricing = page.locator('#pricing')
  await pricing.getByText('€9.99', { exact: true }).click()
  await expect(pricing.getByRole('alert')).toContainText(experiment.signup.errors.network)
  const commands = await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))
  expect(commands.filter((c) => c[0] === 'event' && c[1] === 'conversion')).toHaveLength(0)
  await page.unroute('**/v1/responses')
  await pricing.getByRole('button', { name: 'Try again' }).click()
  await expect(pricing.getByText('Answer saved.')).toBeVisible()
  const rows = await adminCsv(request, '/v1/admin/responses.csv?include=responses')
  expect(rows.find((r) => r.utm_campaign === 'pricing-retry')).toMatchObject({ status: 'anonymous', price_choice: 'p999', email: '' })
  const after = await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))
  expect(after.filter((c) => c[0] === 'event' && c[1] === 'conversion')).toEqual([
    ['event', 'conversion', { send_to: 'AW-000000000/e2ePrice' }],
  ])
})

test('rapid price edits leave the latest answer persisted, with only one conversion', async ({ page, request }) => {
  await interceptTrackers(page)
  await page.goto('/?utm_campaign=pricing-race')
  await page.getByRole('button', { name: 'Accept all' }).click()
  let started = 0
  let completed = 0
  await page.route('**/v1/responses', async (route) => {
    if (++started === 1) await new Promise((resolve) => setTimeout(resolve, 600))
    const response = await route.fetch()
    await route.fulfill({ response })
    completed++
  })
  const pricing = page.locator('#pricing')
  await pricing.getByText('€4.99', { exact: true }).click()
  await pricing.getByText('€19.99', { exact: true }).click()
  await pricing.getByText('€9.99', { exact: true }).click()
  await expect.poll(() => completed).toBe(3)
  await expect(pricing.getByText('Answer saved.')).toBeVisible()
  await pricing.getByRole('button', { name: 'Continue' }).click()
  const rows = await adminCsv(request, '/v1/admin/responses.csv?include=responses')
  expect(rows.find((row) => row.utm_campaign === 'pricing-race')).toMatchObject({ price_choice: 'p999', price_amount_cents: '999' })
  const commands = await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))
  expect(commands.filter((c) => c[0] === 'event' && c[1] === 'conversion')).toHaveLength(1)
})

test('paid price options are shown in random order; free and negative options stay last', async ({ page }) => {
  await interceptTrackers(page)
  const orders = new Set<string>()
  const radios = page.locator('#pricing input[name="price_choice"]')
  for (let i = 0; i < 12; i++) {
    await page.goto('/')
    await expect(radios).toHaveCount(5)
    // Shuffling happens on mount; wait until hydration has run.
    await page.locator('html[data-hydrated="true"]').waitFor({ state: 'attached' })
    const ids = await radios.evaluateAll((els) => els.map((el) => (el as HTMLInputElement).value))
    expect(ids.slice(3)).toEqual(experiment.pricing.otherOptions.map((o) => o.id))
    expect([...ids.slice(0, 3)].sort()).toEqual(experiment.pricing.paidOptions.map((o) => o.id).sort())
    orders.add(ids.slice(0, 3).join(','))
  }
  expect(orders.size).toBeGreaterThan(1)
})
