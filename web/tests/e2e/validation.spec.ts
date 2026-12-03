import { expect, test } from '@playwright/test'
import { experiment } from '../../../shared/src/experiment.config'
import { adminCsv, interceptTrackers, rejectCookies } from './helpers'

const errors = experiment.signup.errors

test.beforeEach(async ({ page }) => {
  await interceptTrackers(page)
  await page.goto('/')
  await rejectCookies(page)
})

test('compatibility step requires scale, Garmin device and phone', async ({ page }) => {
  const compat = page.locator('#compatibility')
  await compat.getByRole('button', { name: 'Save and continue' }).click()
  await expect(compat.getByText(errors.requiredChoice)).toHaveCount(3)
  await expect(compat.getByRole('radio', { name: 'Xiaomi' })).toBeFocused()

  await compat.getByText('Renpho', { exact: true }).click()
  await expect(compat.getByText(errors.requiredChoice)).toHaveCount(2)
  await expect(compat.getByText(experiment.compatibility.savedMessage)).toHaveCount(0)
})

test('compatibility errors remain visible and retry persists without email', async ({ page, request }) => {
  await page.goto('/?utm_campaign=compat-retry')
  await page.route('**/v1/responses', (route) => route.fulfill({ status: 503, json: { ok: false, error: 'server_error' } }))
  const compat = page.locator('#compatibility')
  await compat.getByText('Eufy', { exact: true }).click()
  await compat.getByText('Venu', { exact: true }).click()
  await compat.getByText('iPhone', { exact: true }).click()
  await compat.getByText('Yes', { exact: true }).click()
  await compat.getByRole('button', { name: 'Save and continue' }).click()
  await expect(compat.getByRole('alert')).toHaveText(errors.network)
  await expect(compat.getByText(experiment.compatibility.savedMessage)).toHaveCount(0)
  await expect(page).not.toHaveURL(/#pricing$/)
  await page.unroute('**/v1/responses')
  await compat.getByRole('button', { name: 'Save and continue' }).click()
  await expect(compat.getByText(experiment.compatibility.savedMessage)).toBeVisible()
  await page.reload()
  const rows = await adminCsv(request, '/v1/admin/responses.csv?include=responses')
  expect(rows.find((row) => row.utm_campaign === 'compat-retry')).toMatchObject({
    status: 'anonymous', email: '', scale_brand: 'eufy', problem_signal: 'yes', phone_os: 'iphone',
  })
})

test('signup step validates devices, email and consent, and suggests email typos', async ({ page }) => {
  const join = page.locator('#join')
  await expect(join.getByText(experiment.signup.devicesMissing)).toBeVisible()
  await join.getByRole('button', { name: 'Join the early access list' }).click()
  await expect(join.getByText(errors.requiredChoice)).toHaveCount(3)
  await expect(join.getByText(errors.emailInvalid)).toBeVisible()
  await expect(join.getByText(errors.consentRequired)).toBeVisible()

  // Device answers can be given inline in this step.
  await join.getByText('Withings', { exact: true }).click()
  await join.getByText('Venu', { exact: true }).click()
  await join.getByText('iPhone', { exact: true }).click()
  await expect(join.getByText(errors.requiredChoice)).toHaveCount(0)
  // …and are shared with step 1.
  await expect(page.locator('#compatibility').getByRole('radio', { name: 'Withings' })).toBeChecked()

  const email = join.getByLabel('Email address')
  await email.fill('runner@gmial.com')
  await email.blur()
  await join.getByRole('button', { name: 'Did you mean runner@gmail.com?' }).click()
  await expect(email).toHaveValue('runner@gmail.com')

  await join.getByRole('button', { name: 'Join the early access list' }).click()
  await expect(join.getByText(errors.consentRequired)).toBeVisible()
  await expect(join.getByRole('checkbox', { name: /Email me about/ })).toBeFocused()
  await expect(page.getByTestId('signup-confirmation')).toHaveCount(0)
})

test('API failures are reported instead of a false confirmation', async ({ page }) => {
  await page.route('**/v1/responses', (route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"ok":false,"error":"server_error"}' }))
  const join = page.locator('#join')
  await join.getByText('Eufy', { exact: true }).click()
  await join.getByText('Fenix', { exact: true }).click()
  await join.getByText('Android', { exact: true }).click()
  await join.getByLabel('Email address').fill('someone@example.org')
  await join.getByRole('checkbox', { name: /Email me about/ }).check()
  await join.getByRole('button', { name: 'Join the early access list' }).click()
  await expect(join.getByRole('alert')).toHaveText(errors.network)
  await expect(page.getByTestId('signup-confirmation')).toHaveCount(0)
})
