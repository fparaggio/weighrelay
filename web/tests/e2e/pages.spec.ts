import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { SITE } from '../../playwright.config'
import { adminCsv, interceptTrackers, rejectCookies, uniqueEmail } from './helpers'

test('brand landing page is prerendered with the brand preselected', async ({ page, request }) => {
  // Server HTML (before JavaScript) already contains brand copy, SEO tags and the preselected brand.
  const html = await (await request.get('/sync/renpho/')).text()
  expect(html).toContain(`<title>Sync a Renpho scale to Garmin Connect | ${experiment.product.name}</title>`)
  expect(html).toContain(`<link rel="canonical" href="${SITE}/sync/renpho/">`)
  expect(html).toMatch(/<input[^>]*value="renpho"[^>]*checked/)

  await interceptTrackers(page)
  await page.goto('/sync/renpho/?utm_source=reddit&utm_medium=paid_social&utm_campaign=e2e-reddit')
  await rejectCookies(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Your Renpho scale. Your Garmin. Finally in sync.')
  await expect(page.locator('#compatibility').getByRole('radio', { name: 'Renpho' })).toBeChecked()

  const join = page.locator('#join')
  await join.getByText('Vivoactive', { exact: true }).click()
  await join.getByText('iPhone', { exact: true }).click()
  const email = uniqueEmail('brand')
  await join.getByLabel('Email address').fill(email)
  await join.getByRole('checkbox', { name: /Email me about/ }).check()
  // Stay above the API's bot-timing threshold (MIN_SUBMIT_MS=500 in E2E); faster submits are stored as spam.
  await page.waitForTimeout(600)
  await join.getByRole('button', { name: 'Join the early access list' }).click()
  await expect(page.getByTestId('signup-confirmation')).toBeVisible()

  const row = (await adminCsv(request, '/v1/admin/responses.csv?include=signups')).find((r) => r.email === email)
  expect(row).toMatchObject({
    scale_brand: 'renpho',
    prefill_brand: 'renpho',
    landing_path: '/sync/renpho/',
    garmin_device: 'vivoactive',
    phone_os: 'iphone',
    price_choice: '',
    channel: 'reddit_ads',
  })
})

test('every configured brand has a landing page, unknown brands 404', async ({ request }) => {
  for (const brand of experiment.compatibility.options.scaleBrands.filter((b) => b.landingPage)) {
    const res = await request.get(`/sync/${brand.id}/`)
    expect(res.status(), brand.id).toBe(200)
  }
  expect((await request.get('/sync/nokia/')).status()).toBe(404)
  // GitHub Pages behaviour: missing trailing slash redirects.
  const redirect = await request.get('/privacy', { maxRedirects: 0 })
  expect(redirect.status()).toBe(301)
})

test('robots.txt and sitemap.xml are generated', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${SITE}/sitemap.xml`)
  const sitemap = await (await request.get('/sitemap.xml')).text()
  for (const path of ['/', '/sync/xiaomi/', '/sync/withings/', '/privacy/']) expect(sitemap).toContain(`<loc>${SITE}${path}</loc>`)
})

test('pages hydrate without console errors', async ({ page }) => {
  await interceptTrackers(page)
  const errors: string[] = []
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', (err) => errors.push(err.message))
  for (const path of ['/', '/sync/withings/', '/privacy/', '/cookies/']) {
    await page.goto(path)
    await page.locator('html[data-hydrated="true"]').waitFor({ state: 'attached' })
  }
  expect(errors).toEqual([])
})

test('legal pages render and link back to the survey', async ({ page }) => {
  await interceptTrackers(page)
  await page.goto('/privacy/')
  await rejectCookies(page)
  await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible()
  await page.getByRole('link', { name: 'Early access' }).click()
  await expect(page).toHaveURL(/\/#early-access$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(experiment.hero.headline)
})
