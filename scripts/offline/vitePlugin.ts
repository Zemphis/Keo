// After `vite build`, writes the offline manifest into dist/sw.js (see manifest.ts). The worker answers
// offline.json from it, for Settings → Offline.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin, ResolvedConfig } from 'vite';
import { buildManifest, injectManifest } from './manifest.ts';

export function offlinePlugin(): Plugin {
  let config: ResolvedConfig;
  return {
    name: 'keo-offline',
    apply: 'build',
    configResolved(c) {
      config = c;
    },
    closeBundle() {
      const outDir = resolve(config.root, config.build.outDir);
      const manifest = buildManifest(outDir);
      const swPath = join(outDir, 'sw.js');
      writeFileSync(swPath, injectManifest(readFileSync(swPath, 'utf8'), manifest));
      const mb = (n: number) => (n / 1e6).toFixed(1);
      const shell = manifest.precache.reduce((s, e) => s + e.bytes, 0);
      config.logger.info(`keo-offline: ${manifest.precache.length} files precached (${mb(shell)} MB)`);
    },
  };
}
