/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // The clang toolchain loads its .wasm/.tar files via new URL(..., import.meta.url);
  // pre-bundling would break those paths, so leave it as-is.
  optimizeDeps: {
    exclude: ['@yowasp/clang'],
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
    include: ['src/**/*.test.{ts,tsx}'],
    // Component tests opt into jsdom with a `// @vitest-environment jsdom` comment.
  },
});
