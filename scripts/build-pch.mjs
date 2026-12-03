// Builds the precompiled STL header that makes in-browser C++ compiles fast
// (~1.5 s warm instead of ~4.5 s). Output goes to public/toolchain/ and is
// skipped when it is already up to date for this compiler version and config.
// Run: npm run build:pch
import { runClang, version } from '@yowasp/clang';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const config = JSON.parse(readFileSync('src/runner/cpp/toolchain.json', 'utf8'));
const outDir = 'public/toolchain';
const stampPath = `${outDir}/stamp.json`;

const header = config.headers.map((h) => `#include <${h}>`).join('\n') + '\n';
const key = createHash('sha256')
  .update(JSON.stringify({ version, flags: config.compileFlags, header }))
  .digest('hex');

if (existsSync(stampPath) && JSON.parse(readFileSync(stampPath, 'utf8')).key === key) {
  console.log('build-pch: up to date');
  process.exit(0);
}

console.log(`build-pch: building for clang ${version} (takes ~20 s)...`);
const t0 = performance.now();
const out = await runClang(
  ['clang++', ...config.compileFlags, '-x', 'c++-header', 'stl.h', '-o', 'stl.h.pch'],
  { 'stl.h': header },
  { fetchProgress: () => {} },
);
mkdirSync(outDir, { recursive: true });
writeFileSync(`${outDir}/stl.h`, header);
writeFileSync(`${outDir}/stl.h.pch`, out['stl.h.pch']);
writeFileSync(stampPath, JSON.stringify({ key, version }, null, 2) + '\n');
console.log(
  `build-pch: wrote ${(out['stl.h.pch'].length / 1e6).toFixed(1)} MB in ${((performance.now() - t0) / 1000).toFixed(1)} s`,
);
