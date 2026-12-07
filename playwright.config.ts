import { defineConfig, devices } from '@playwright/test';

// e2e/core-loop.spec.ts signs in for real against a local Supabase stack, and runs only when it's named here
// (docs/supabase-setup.md, "Core-loop e2e"). The app is then built to talk to that stack instead of .env.local's.
const localSupabase: Record<string, string> = process.env.KEO_E2E_SUPABASE_URL
  ? {
      VITE_SUPABASE_URL: process.env.KEO_E2E_SUPABASE_URL,
      VITE_SUPABASE_ANON_KEY: process.env.KEO_E2E_SUPABASE_ANON_KEY ?? '',
    }
  : {};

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
    env: { KEO_CONTENT_DIR: 'e2e/fixtures/content', ...localSupabase },
    url: 'http://localhost:4173',
    // A server already running may have been built for another backend, so the core loop always builds its own.
    reuseExistingServer: !process.env.CI && !process.env.KEO_E2E_SUPABASE_URL,
    timeout: 300_000,
  },
});
