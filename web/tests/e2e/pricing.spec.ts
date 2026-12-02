import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { interceptTrackers } from './helpers'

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
