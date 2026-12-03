import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { adminCsv, interceptTrackers, rejectCookies, uniqueEmail } from './helpers'

const LANDING = '/?utm_source=google&utm_medium=cpc&utm_campaign=e2e-campaign&utm_term=sync+xiaomi+garmin&utm_content=ad-a&gclid=SECRET-CLICK-ID'

for (const accepted of [false, true]) test(`full funnel persists with attribution, analytics ${accepted ? 'accepted' : 'rejected'}`, async ({ page, request }) => {
  const trackerRequests = await interceptTrackers(page)
  const campaign = `e2e-campaign-${accepted ? 'accepted' : 'rejected'}`
  await page.goto(LANDING.replace('e2e-campaign', campaign))
  if (accepted) await page.getByRole('button', { name: 'Accept all' }).click()
  else await rejectCookies(page)

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(experiment.hero.headline)
  await page.getByRole('link', { name: 'Get early access — €9.99 one-time' }).first().click()
  await expect(page).toHaveURL(/#early-access$/)

  const compat = page.locator('#compatibility')
  await compat.getByText('Xiaomi', { exact: true }).click()
  await compat.getByLabel('Scale model').fill('Body Composition Scale 2')
  await compat.getByText('Forerunner', { exact: true }).click()
  await compat.getByText('Android', { exact: true }).click()
  await compat.getByLabel('Country').selectOption('IT')
  await compat.getByText('Somewhat', { exact: true }).click()
  await compat.getByText('I enter it manually').click()
  await compat.getByText('Weight', { exact: true }).click()
  await compat.getByText('Body fat', { exact: true }).click()
  await compat.getByText('Muscle mass', { exact: true }).click()
  // "All available measurements" is exclusive.
  await compat.getByText('All available measurements').click()
  await expect(compat.getByRole('checkbox', { name: 'Weight' })).not.toBeChecked()
  await expect(compat.getByRole('checkbox', { name: 'All available measurements' })).toBeChecked()
  await compat.getByText('Weight', { exact: true }).click()
  await compat.getByText('Body fat', { exact: true }).click()
  await expect(compat.getByRole('checkbox', { name: 'All available measurements' })).not.toBeChecked()

  await compat.getByRole('button', { name: 'Save and continue' }).click()
  await expect(compat.getByText(experiment.compatibility.savedMessage)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Would you pay for this?' })).toBeFocused()

  const pricing = page.locator('#pricing')
  await pricing.getByText('€9.99').click()
  await expect(pricing.getByRole('radio', { name: /€9\.99/ })).toBeChecked()
  await expect(pricing.getByText('Answer saved.')).toBeVisible()
  await pricing.getByRole('button', { name: 'Continue' }).click()

  const join = page.locator('#join')
  await expect(join.getByText('Xiaomi Body Composition Scale 2')).toBeVisible()
  await expect(join.getByText('€9.99 one-time payment')).toBeVisible()
  const email = uniqueEmail('funnel')
  await join.getByLabel('Email address').fill(email.toUpperCase())
  await join.getByLabel('Anything else we should know?').fill('Mostly care about body fat.')
  await join.getByRole('checkbox', { name: /Email me about/ }).check()
  await join.getByRole('button', { name: 'Join the early access list' }).click()

  const confirmation = page.getByTestId('signup-confirmation')
  await expect(confirmation).toContainText(experiment.signup.confirmation)
  await expect(confirmation).toBeFocused()

  // Persisted server-side, with answers and attribution, email normalised to lower case.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  const rows = await adminCsv(request, '/v1/admin/responses.csv?include=signups')
  const row = rows.find((r) => r.email === email.toLowerCase())
  expect(row, 'signup row in admin CSV').toBeTruthy()
  expect(row).toMatchObject({
    status: 'signup',
    problem_signal: 'somewhat',
    contact_consent: '1',
    consent_text_version: experiment.signup.consentTextVersion,
    scale_brand: 'xiaomi',
    scale_model: 'Body Composition Scale 2',
    garmin_device: 'forerunner',
    phone_os: 'android',
    country_selected: 'IT',
    workaround: 'manual_entry',
    measurements: 'weight;body_fat',
    price_choice: 'p999',
    price_amount_cents: '999',
    price_currency: 'EUR',
    comment: 'Mostly care about body fat.',
    channel: 'google_ads',
    utm_source: 'google',
    utm_medium: 'cpc',
    utm_campaign: campaign,
    utm_term: 'sync xiaomi garmin',
    utm_content: 'ad-a',
    click_id_type: 'gclid',
    landing_path: '/',
    experiment_id: experiment.experimentId,
    cta_text: 'Get early access — €9.99 one-time',
    last_stage: 'signup',
    device_class: 'desktop',
  })
  expect(Number(row!.price_position)).toBeGreaterThanOrEqual(1)
  expect(row!.price_order.split(';')).toHaveLength(5)
  expect(rows.some((r) => Object.values(r).some((v) => v.includes('SECRET-CLICK-ID')))).toBe(false)

  if (accepted) {
    await expect
      .poll(async () => {
        const events = await adminCsv(request, '/v1/admin/events.csv?mode=raw')
        return new Set(events.filter((e) => e.utm_campaign === campaign).map((e) => e.name))
      })
      .toEqual(
        new Set([
          'page_view',
          'consent_choice',
          'hero_cta_click',
          'compatibility_section_view',
          'compatibility_form_start',
          'compatibility_form_submit',
          'pricing_section_view',
          'price_option_selected',
          'pricing_response_saved',
          'email_form_start',
          'email_signup',
          'scroll_50',
          'scroll_90',
        ]),
      )
  } else {
    const events = await adminCsv(request, '/v1/admin/events.csv?mode=raw')
    expect(events.filter((e) => e.utm_campaign === campaign)).toEqual([])
    expect(trackerRequests).toEqual([])
  }
})
