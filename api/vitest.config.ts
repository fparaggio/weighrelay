import path from 'node:path'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'
import { TEST_ADMIN, TEST_ORIGIN } from './test/constants.ts'

export default defineConfig({
  plugins: [
    cloudflareTest(async () => ({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          TEST_MIGRATIONS: await readD1Migrations(path.join(import.meta.dirname, 'migrations')),
          ALLOWED_ORIGINS: TEST_ORIGIN,
          ADMIN_USER: TEST_ADMIN.user,
          ADMIN_PASSWORD: TEST_ADMIN.password,
          IP_HASH_SALT: 'test-salt',
          MIN_SUBMIT_MS: '3000',
        },
      },
    })),
  ],
  test: {
    setupFiles: ['./test/apply-migrations.ts'],
  },
})
