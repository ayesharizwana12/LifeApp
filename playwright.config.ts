import { defineConfig, devices } from '@playwright/test';

const base = process.env.BASE_PATH ?? '';
/** Drives the exported web build against the local Supabase. Run `npm run build:web` first. */
export default defineConfig({
  testDir: 'tests/e2e', timeout: 60_000, expect: { timeout: 8_000 }, workers: 3, fullyParallel: true, reporter: 'list', outputDir: '/tmp/playwright-results',
  use: { baseURL: `http://localhost:8090${base}/`, viewport: { width: 390, height: 844 }, actionTimeout: 8_000, screenshot: 'only-on-failure', timezoneId: 'America/Toronto', locale: 'en-CA' },
  projects: [
    { name: 'chromium', use: { launchOptions: { executablePath: process.env.CHROMIUM_PATH } } },
    // Safari's engine, at an iPhone's size. Not a real iPhone.
    { name: 'iphone', use: { ...devices['iPhone 15'], browserName: 'webkit' } },
  ],
  webServer: { command: 'node scripts/serve-web.mjs dist 8090', url: `http://localhost:8090${base}/`, reuseExistingServer: true },
});
