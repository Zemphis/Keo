// The offline manifest: which built files the service worker (public/sw.js) stores so Keo works without a connection.
//
// - `precache`: the app shell (index.html, the JS/CSS chunks, fonts, icons) and all lesson content. Stored when the
//   service worker installs, so after the first launch every lesson opens offline. Each entry has a revision (a hash
//   of the file), so an update downloads only what changed.
// - `runtimes`: the C++ toolchain and Pyodide. Too big to download unasked (~52 MB), so they are cached the first
//   time they're used, or from Settings → Offline. Listed here so Settings can tell whether they're stored.
//
// Paths are relative to the app's base URL.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

export interface PrecacheEntry {
  url: string;
  rev: string;
  bytes: number;
}

export interface RuntimeFile {
  url: string;
  bytes: number;
}

export interface OfflineManifest {
  /** A hash of every precache entry: changes whenever any of them does. */
  version: string;
  precache: PrecacheEntry[];
  runtimes: { cpp: RuntimeFile[]; python: RuntimeFile[] };
}

/** Where a built file belongs, or null to leave it to the network. */
export function classify(path: string): 'precache' | 'cpp' | 'python' | null {
  if (path === 'sw.js' || path === 'offline.json') return null;
  // The compiler's WebAssembly files and the precompiled header (the header is requested as ?v=<stamp>).
  if (/^assets\/llvm[^/]*\.(wasm|tar)$/.test(path)) return 'cpp';
  if (/^toolchain\/stl\.h(\.pch)?$/.test(path)) return 'cpp';
  if (/^pyodide\//.test(path)) return 'python';
  // Browsers that support service workers all take woff2, so the .woff/.ttf fallbacks would be dead weight.
  if (/\.(woff|ttf|eot)$/.test(path)) return null;
  if (/\.map$/.test(path)) return null;
  return 'precache';
}

function walk(dir: string, root = dir): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...walk(full, root));
    else out.push(relative(root, full).split(sep).join('/'));
  }
  return out.sort();
}

const hash = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 16);

/** Builds the manifest for a built app in `outDir` (dist). */
export function buildManifest(outDir: string): OfflineManifest {
  const precache: PrecacheEntry[] = [];
  const runtimes: OfflineManifest['runtimes'] = { cpp: [], python: [] };
  let stamp: string | null = null;
  try {
    stamp = (JSON.parse(readFileSync(join(outDir, 'toolchain/stamp.json'), 'utf8')) as { key: string }).key;
  } catch {
    // No toolchain (a test build): the header files just aren't listed.
  }
  for (const path of walk(outDir)) {
    const kind = classify(path);
    if (!kind) continue;
    const full = join(outDir, path);
    const bytes = statSync(full).size;
    if (kind === 'precache') {
      precache.push({ url: path === 'index.html' ? './' : path, rev: hash(readFileSync(full)), bytes });
    } else if (kind === 'cpp' && path.startsWith('toolchain/')) {
      // Must match the compiler worker's URL (src/runner/cpp/compiler.worker.ts).
      if (stamp) runtimes.cpp.push({ url: `${path}?v=${stamp.slice(0, 16)}`, bytes });
    } else {
      runtimes[kind].push({ url: path, bytes });
    }
  }
  const version = hash(precache.map((e) => `${e.url}@${e.rev}`).join('\n'));
  return { version, precache, runtimes };
}

/** Puts the manifest into the built service worker, so a new build is a new worker (which is what makes it update). */
export function injectManifest(swSource: string, manifest: OfflineManifest): string {
  const marker = 'self.__KEO_MANIFEST = null;';
  if (!swSource.includes(marker)) throw new Error(`sw.js: ${marker} not found`);
  return swSource.replace(marker, `self.__KEO_MANIFEST = ${JSON.stringify(manifest)};`);
}
