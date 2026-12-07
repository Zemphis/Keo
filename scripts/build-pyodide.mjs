// Copies the Pyodide runtime (the CPython WebAssembly build and its standard library, ~13 MB) from node_modules
// into public/pyodide/<version>/, where the Python worker loads it. A versioned folder lets the service worker
// cache it cache-first. Older versions are removed. Run: npm run build:pyodide (dev and build run it too).
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FILES = ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'];
const src = 'node_modules/pyodide';
const { version } = JSON.parse(readFileSync(join(src, 'package.json'), 'utf8'));
const root = 'public/pyodide';
const out = join(root, version);

const upToDate = FILES.every(
  (f) => existsSync(join(out, f)) && statSync(join(out, f)).size === statSync(join(src, f)).size,
);
if (existsSync(root))
  for (const name of readdirSync(root))
    if (name !== version) rmSync(join(root, name), { recursive: true, force: true });
if (upToDate) {
  console.log(`build-pyodide: ${version} up to date`);
  process.exit(0);
}
mkdirSync(out, { recursive: true });
for (const f of FILES) copyFileSync(join(src, f), join(out, f));
console.log(`build-pyodide: copied Pyodide ${version} to ${out}`);
