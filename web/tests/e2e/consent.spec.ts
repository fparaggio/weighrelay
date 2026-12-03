import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { interceptTrackers } from './helpers'

const GTAG = /googletagmanager\.com\/gtag\/js\?id=G-TEST000000/
const META = /connect\.facebook\.net\/en_US\/fbevents\.js/

test('no non-essential analytics before a choice or after "Reject all"', async ({ page }) => {
  const requests = await interceptTrackers(page)
  const firstParty: string[] = []
  page.on('request', (request) => {
    if (request.url().endsWith('/v1/events')) firstParty.push(request.url())
  })
  await page.goto('/')
  const banner = page.getByRole('dialog', { name: 'Your privacy choices' })
  await expect(banner).toBeVisible()
  await expect(banner).toContainText('Google Analytics, Google Ads and Meta Pixel')

  await page.locator('#compatibility').getByText('Xiaomi', { exact: true }).click()
  await page.mouse.wheel(0, 3000)
  await page.waitForTimeout(300)
  expect(requests).toEqual([])
  expect(firstParty).toEqual([])
  expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined')

  await banner.getByRole('button', { name: 'Reject all' }).click()
  await page.reload()
  await expect(banner).toBeHidden()
  await page.mouse.wheel(0, 3000)
  await page.waitForTimeout(300)
  expect(requests).toEqual([])
  expect(firstParty).toEqual([])
  expect(await page.evaluate(() => document.cookie)).toBe('')
})

test('"Accept all" loads GA4, Google Ads and Meta with consent mode granted, and is remembered', async ({ page }) => {
  const requests = await interceptTrackers(page)
  await page.goto('/?utm_source=google&utm_medium=cpc&gclid=abc')
  await page.getByRole('button', { name: 'Accept all' }).click()
  await expect.poll(() => requests.some((u) => GTAG.test(u))).toBe(true)
  await expect.poll(() => requests.some((u) => META.test(u))).toBe(true)

  const dataLayer = await page.evaluate(() => JSON.parse(JSON.stringify((window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))))
  const commands = dataLayer as unknown[][]
  expect(commands).toContainEqual(['consent', 'default', expect.objectContaining({ analytics_storage: 'denied', ad_storage: 'denied' })])
  expect(commands).toContainEqual(['consent', 'update', expect.objectContaining({ analytics_storage: 'granted', ad_storage: 'granted' })])
  expect(commands).toContainEqual(['config', 'G-TEST000000', { send_page_view: false }])
  expect(commands).toContainEqual(['config', 'AW-000000000', expect.objectContaining({ page_location: expect.stringContaining('gclid=abc') })])
  // Exactly one GA4 page_view, carrying the landing URL with campaign parameters.
  const pageViews = commands.filter((c) => c[0] === 'event' && c[1] === 'page_view')
  expect(pageViews).toHaveLength(1)
  expect(pageViews[0]![2]).toMatchObject({ send_to: 'G-TEST000000', page_location: expect.stringContaining('utm_source=google') })

  // Ads conversion fires only after the price answer is persisted.
  await page.locator('#pricing').getByText('I would only use it if free').click()
  await expect(page.locator('#pricing').getByText('Answer saved.')).toBeVisible()
  const after = (await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))) as unknown[][]
  expect(after).toContainEqual(['event', 'conversion', { send_to: 'AW-000000000/e2ePrice' }])
  expect(after).toContainEqual(['event', 'price_option_selected', expect.objectContaining({ price_option: 'free_only', send_to: 'G-TEST000000' })])

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('wr_consent') ?? 'null'))
  expect(stored).toMatchObject({ v: experiment.consent.version, analytics: true, ads: true })

  requests.length = 0
  await page.reload()
  await expect(page.getByRole('dialog', { name: 'Your privacy choices' })).toBeHidden()
  await expect.poll(() => requests.some((u) => GTAG.test(u))).toBe(true)
  const reloaded = (await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))) as unknown[][]
  expect(reloaded.filter((c) => c[0] === 'event' && c[1] === 'page_view')).toHaveLength(1)
})

test('advertising only does not enable GA4 or the first-party counter', async ({ page }) => {
  const requests = await interceptTrackers(page)
  const events: string[] = []
  page.on('request', (r) => { if (r.url().endsWith('/v1/events')) events.push(r.url()) })
  await page.goto('/')
  const banner = page.getByRole('dialog', { name: 'Your privacy choices' })
  await banner.getByRole('button', { name: 'Preferences' }).click()
  await banner.getByRole('checkbox', { name: /Advertising/ }).check()
  await banner.getByRole('button', { name: 'Save choices' }).click()
  await expect.poll(() => requests.some((url) => url.includes('id=AW-000000000'))).toBe(true)
  await page.locator('#pricing').getByText('€9.99', { exact: true }).click()
  await expect(page.locator('#pricing').getByText('Answer saved.')).toBeVisible()
  const commands = await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))
  expect(commands.some((c) => c[0] === 'config' && c[1] === 'G-TEST000000')).toBe(false)
  expect(commands).toContainEqual(['event', 'conversion', { send_to: 'AW-000000000/e2ePrice' }])
  expect(events).toEqual([])
})

test('first-party-only configuration respects consent and the off switch', async ({ page }) => {
  test.skip(process.env.E2E_TRACKERS !== 'off', 'Run with E2E_TRACKERS=off to exercise the default no-vendor configuration.')
  const off = process.env.E2E_ANALYTICS === 'off'
  const requests = await interceptTrackers(page)
  const events: { name: string }[] = []
  page.on('request', (r) => { if (r.url().endsWith('/v1/events')) events.push(JSON.parse(r.postData()!)) })
  await page.goto('/')
  await page.locator('html[data-hydrated="true"]').waitFor({ state: 'attached' })
  const banner = page.getByRole('dialog', { name: 'Your privacy choices' })
  expect(events).toEqual([])
  if (off) {
    await expect(banner).toBeHidden()
  } else {
    await expect(banner).toBeVisible()
    await expect(banner).toContainText('our first-party counter')
    await banner.getByRole('button', { name: 'Accept all' }).click()
    await expect.poll(() => events.filter((event) => event.name === 'page_view').length).toBe(1)
  }
  await page.locator('#pricing').getByText('€4.99', { exact: true }).click()
  await expect(page.locator('#pricing').getByText('Answer saved.')).toBeVisible()
  if (off) expect(events).toEqual([])
  expect(requests).toEqual([])
})

test('analytics only: Google Analytics loads, advertising tags do not', async ({ page }) => {
  const requests = await interceptTrackers(page)
  await page.goto('/')
  const banner = page.getByRole('dialog', { name: 'Your privacy choices' })
  await banner.getByRole('button', { name: 'Preferences' }).click()
  await banner.getByRole('checkbox', { name: /Analytics/ }).check()
  await banner.getByRole('button', { name: 'Save choices' }).click()
  await expect.poll(() => requests.some((u) => GTAG.test(u))).toBe(true)
  await page.waitForTimeout(300)
  expect(requests.some((u) => META.test(u))).toBe(false)
  const commands = (await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))) as unknown[][]
  expect(commands).toContainEqual(['consent', 'update', expect.objectContaining({ analytics_storage: 'granted', ad_storage: 'denied' })])
  expect(commands.some((c) => c[0] === 'config' && c[1] === 'AW-000000000')).toBe(false)

  // Withdrawing consent from the footer reloads the page without tags.
  await page.getByRole('button', { name: 'Cookie settings' }).click()
  await banner.getByRole('checkbox', { name: /Analytics/ }).uncheck()
  await Promise.all([page.waitForEvent('load'), banner.getByRole('button', { name: 'Save choices' }).click()])
  requests.length = 0
  await page.waitForTimeout(500)
  expect(requests).toEqual([])
  expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined')
})
