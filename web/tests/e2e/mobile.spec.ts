import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { interceptTrackers, rejectCookies } from './helpers'

test('mobile: hero CTA is above the fold and the sticky CTA appears once the hero is scrolled past', async ({ page }) => {
  await interceptTrackers(page)
  await page.goto('/')
  await rejectCookies(page)

  const heroCta = page.getByRole('link', { name: 'Get early access — €9.99 one-time' }).first()
  await expect(heroCta).toBeInViewport()
  const sticky = page.getByRole('link', { name: experiment.stickyCta, exact: true })
  await expect(sticky).toHaveCount(0)

  await page.locator('#how-it-works').scrollIntoViewIfNeeded()
  await expect(sticky).toBeVisible()
  await sticky.click()
  await expect(page.locator('#compatibility h2')).toBeInViewport()
  await expect(sticky).toHaveCount(0)

  // No horizontal overflow on a phone-sized viewport.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow).toBeLessThanOrEqual(0)
})
