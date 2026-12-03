// `npm run test:rls`: row-level security checks against the hosted Supabase dev project.
// Reads VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY from .env.local and SUPABASE_SERVICE_ROLE_KEY
// from .env.test.local (see docs/supabase-setup.md). Skips itself when any is missing.
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['supabase/tests/**/*.hosted.test.ts'],
    environment: 'node',
    testTimeout: 30_000,
    hookTimeout: 60_000,
    // '' prefix loads every variable, not just VITE_*; mode 'test' adds .env.test.local.
    env: loadEnv('test', process.cwd(), ''),
  },
});
