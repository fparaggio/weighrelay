import { defineConfig, devices } from '@playwright/test'

export const SITE = 'http://localhost:4173'
export const API = 'http://localhost:8787'
export const ADMIN = { username: 'admin', password: 'e2e-admin-password-123' }

// Dummy tracker IDs: they make the consent banner and tag loading testable. Requests to Google/Meta
// are intercepted in the tests, so nothing is sent anywhere.
const buildEnv = {
  NUXT_PUBLIC_API_BASE: API,
  NUXT_PUBLIC_SITE_URL: SITE,
  NUXT_PUBLIC_GA4_ID: process.env.E2E_TRACKERS === 'off' ? '' : 'G-TEST000000',
  NUXT_PUBLIC_GADS_ID: process.env.E2E_TRACKERS === 'off' ? '' : 'AW-000000000',
  NUXT_PUBLIC_GADS_SIGNUP_LABEL: 'e2eSignup',
  NUXT_PUBLIC_GADS_PRICE_LABEL: 'e2ePrice',
  NUXT_PUBLIC_META_PIXEL_ID: process.env.E2E_TRACKERS === 'off' ? '' : '000000000000000',
  NUXT_PUBLIC_FIRST_PARTY_ANALYTICS: process.env.E2E_ANALYTICS ?? 'consent',
}

const apiVars = [
  `ALLOWED_ORIGINS:${SITE}`,
  `ADMIN_USER:${ADMIN.username}`,
  `ADMIN_PASSWORD:${ADMIN.password}`,
  'IP_HASH_SALT:e2e-salt',
  'MIN_SUBMIT_MS:500',
]
  .map((v) => `--var ${v}`)
  .join(' ')

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: SITE,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /mobile\.spec/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testMatch: /mobile\.spec/ },
  ],
  webServer: [
    {
      // Fresh local D1 database for every run.
      command: `rm -rf .wrangler/e2e && npx wrangler d1 migrations apply DB --local --persist-to .wrangler/e2e && npx wrangler dev --port 8787 --persist-to .wrangler/e2e ${apiVars}`,
      cwd: '../api',
      url: `${API}/v1/health`,
      env: { CI: '1', WRANGLER_SEND_METRICS: 'false' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: 'npx nuxt generate && node scripts/static-server.mjs .output/public 4173',
      url: SITE,
      env: buildEnv,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
})
