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

test('redesign fits narrow, tablet and desktop viewports with reduced motion', async ({ page }) => {
  await interceptTrackers(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await rejectCookies(page)
  for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1440, 900]] as const) {
    await page.setViewportSize({ width, height })
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    const cta = await page.locator('#hero a').first().boundingBox()
    const visual = await page.locator('#hero figure').boundingBox()
    expect(cta).not.toBeNull()
    expect(visual).not.toBeNull()
    if (width < 1024) expect(cta!.y + cta!.height).toBeLessThan(visual!.y)
    await expect(page.locator('#hero figcaption')).toHaveText(experiment.hero.visualCaption)
  }
})
