import { expect, test } from '@playwright/test'
import { interceptTrackers } from './helpers'

const GTAG = /googletagmanager\.com\/gtag\/js\?id=G-TEST000000/
const META = /connect\.facebook\.net\/en_US\/fbevents\.js/

test('no third-party tags load before a choice or after "Reject all"', async ({ page }) => {
  const requests = await interceptTrackers(page)
  await page.goto('/')
  const banner = page.getByRole('dialog', { name: 'Your privacy choices' })
  await expect(banner).toBeVisible()
  await expect(banner).toContainText('Google Analytics, Google Ads and Meta Pixel')

  await page.locator('#compatibility').getByText('Xiaomi', { exact: true }).click()
  await page.mouse.wheel(0, 3000)
  await page.waitForTimeout(300)
  expect(requests).toEqual([])
  expect(await page.evaluate(() => typeof window.gtag)).toBe('undefined')

  await banner.getByRole('button', { name: 'Reject all' }).click()
  await page.reload()
  await expect(banner).toBeHidden()
  await page.mouse.wheel(0, 3000)
  await page.waitForTimeout(300)
  expect(requests).toEqual([])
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

  // Ads conversion fires on the first price answer.
  await page.locator('#pricing').getByText('I would only use it if free').click()
  const after = (await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))) as unknown[][]
  expect(after).toContainEqual(['event', 'conversion', { send_to: 'AW-000000000/e2ePrice' }])
  expect(after).toContainEqual(['event', 'price_option_selected', expect.objectContaining({ price_option: 'free_only', send_to: 'G-TEST000000' })])

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('wr_consent') ?? 'null'))
  expect(stored).toMatchObject({ v: 1, analytics: true, ads: true })

  requests.length = 0
  await page.reload()
  await expect(page.getByRole('dialog', { name: 'Your privacy choices' })).toBeHidden()
  await expect.poll(() => requests.some((u) => GTAG.test(u))).toBe(true)
  const reloaded = (await page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a as ArrayLike<unknown>)))) as unknown[][]
  expect(reloaded.filter((c) => c[0] === 'event' && c[1] === 'page_view')).toHaveLength(1)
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
