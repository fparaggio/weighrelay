import { expect, type APIRequestContext, type Page } from '@playwright/test'
import { ADMIN, API } from '../../playwright.config'

/** Intercepts every request to Google/Meta tag hosts so nothing leaves the machine; returns the list of attempted URLs. */
export async function interceptTrackers(page: Page): Promise<string[]> {
  const urls: string[] = []
  await page.route(/googletagmanager\.com|google-analytics\.com|googleadservices\.com|doubleclick\.net|facebook\.net|facebook\.com/, (route) => {
    urls.push(route.request().url())
    return route.abort()
  })
  return urls
}

export async function rejectCookies(page: Page): Promise<void> {
  const banner = page.getByRole('dialog', { name: 'Your privacy choices' })
  await expect(banner).toBeVisible()
  await banner.getByRole('button', { name: 'Reject all' }).click()
  await expect(banner).toBeHidden()
}

/** Parses the API's CSV exports (BOM, quoted cells, embedded newlines). */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\uFEFF/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]!
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  const [header, ...body] = rows
  return body.map((r) => Object.fromEntries(header!.map((h, i) => [h, r[i] ?? ''])))
}

export async function adminCsv(request: APIRequestContext, path: string): Promise<Record<string, string>[]> {
  const auth = Buffer.from(`${ADMIN.username}:${ADMIN.password}`).toString('base64')
  const res = await request.get(`${API}${path}`, { headers: { Authorization: `Basic ${auth}` } })
  expect(res.status()).toBe(200)
  return parseCsv(await res.text())
}

export const uniqueEmail = (tag: string) => `e2e-${tag}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.com`
