import { defineConfig, devices } from '@playwright/test'

const baseURL = new URL(process.env.FIDEL_BASE ?? '/', 'http://localhost:4173').href
const prebuilt = process.env.FIDEL_E2E_PREBUILT === '1'
const suite = process.env.FIDEL_E2E_SUITE
const game = ['**/addis*.spec.ts', '**/offline.spec.ts']
const street = /@webgl/
const suites = {
  learning: { testIgnore: game, grepInvert: street },
  journeys: { testMatch: game, grepInvert: street },
  street: { grep: street, workers: 1 },
  smoke: { grep: /@smoke/ },
}
if (suite !== undefined && suite !== 'learning' && suite !== 'journeys' && suite !== 'street' && suite !== 'smoke') {
  throw new Error(`Unknown FIDEL_E2E_SUITE: ${suite}`)
}

const chromium = suite === 'journeys' || suite === 'smoke'
  ? { launchOptions: { args: ['--disable-gpu', '--disable-webgl'] } }
  : {}

export default defineConfig({
  testDir: 'tests/e2e',
  ...(suite ? suites[suite] : {}),
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  timeout: 60_000,
  use: {
    baseURL,
    trace: process.env.CI ? 'on-first-retry' : 'retain-on-failure',
    serviceWorkers: 'block',
  },
  webServer: {
    command: prebuilt ? 'npm run preview' : 'npm run build && npm run preview',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
  projects: [
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'], ...chromium, ...(suite === 'smoke' && { channel: 'chrome' }) },
    },
    {
      name: 'mobile-webkit',
      workers: suite === 'journeys' ? 1 : undefined,
      use: { ...devices['iPhone 15'], ...(suite === 'journeys' && { deviceScaleFactor: 1 }) },
    },
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'], ...chromium } },
  ],
})
