import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // Downloading and warming the C++ toolchain can take a while on a cold cache.
  timeout: 180_000,
  expect: { timeout: 60_000 },
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    // Each test gets a fresh context, so the offline worker would only re-download the app for nothing (and its
    // cached responses would bypass page.route). e2e/offline.spec.ts turns it on.
    serviceWorkers: 'block',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // Test the production build, served the way it will be deployed.
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    // Build a fixed fixture curriculum so the tests don't depend on real lesson wording.
    env: { KEO_CONTENT_DIR: 'e2e/fixtures/content' },
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
  },
});
