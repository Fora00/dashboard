import { defineConfig, devices } from '@playwright/test'

// End-to-end checks for the local-first promise: against the production build,
// signed out, the app works and keeps working offline. Run: npm run e2e
// A running server on the port is reused: with several worktrees at once give
// each its own (E2E_PORT=4180 npm run e2e), or it tests another one's build.
const PORT = process.env.E2E_PORT ?? '4173'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: `http://localhost:${PORT}/dashboard/`, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'iphone', use: { ...devices['iPhone 14'], browserName: 'chromium' } },
  ],
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/dashboard/`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
