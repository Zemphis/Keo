/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { reviewPlugin } from './scripts/content/reviewPlugin.ts';
import { contentPlugin } from './scripts/content/vitePlugin.ts';
import { offlinePlugin } from './scripts/offline/vitePlugin.ts';
import { budgetPlugin } from './scripts/perf/budget.ts';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), contentPlugin(), reviewPlugin(), offlinePlugin(), budgetPlugin()],
  // Written into progress backups.
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // The clang toolchain and Pyodide load its .wasm/.tar files via new URL(..., import.meta.url);
  // pre-bundling would break those paths, so leave it as-is.
  optimizeDeps: {
    exclude: ['@yowasp/clang', 'pyodide'],
    // Only imported from a worker, so list it to avoid a mid-session reload when first used.
    include: ['@bjorn3/browser_wasi_shim'],
  },
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2023',
  },
  test: {
    // supabase/tests/*.pglite.test.ts check the migrations and RLS in an in-process Postgres.
    // The hosted-project suite has its own config (vitest.rls.config.ts, `npm run test:rls`).
    include: [
      'src/**/*.test.{ts,tsx}',
      'scripts/**/*.test.ts',
      'tools/**/*.test.ts',
      'supabase/tests/**/*.pglite.test.ts',
    ],
    // Component tests opt into jsdom with a `// @vitest-environment jsdom` comment.
  },
});
