import { defineConfig } from '@playwright/test';

/** Drives the exported web build against the local Supabase. Run `npm run build:web` first. */
export default defineConfig({
  testDir: 'tests/e2e', globalSetup: './tests/ready.ts', timeout: 60_000, expect: { timeout: 8_000 }, workers: 3, fullyParallel: true, reporter: 'list', outputDir: '/tmp/playwright-results',
  use: { baseURL: 'http://localhost:8090', viewport: { width: 390, height: 844 }, actionTimeout: 8_000, screenshot: 'only-on-failure', timezoneId: 'America/Toronto', locale: 'en-CA', launchOptions: { executablePath: process.env.CHROMIUM_PATH } },
  webServer: { command: 'node scripts/serve-web.mjs dist 8090', url: 'http://localhost:8090', reuseExistingServer: true },
});
