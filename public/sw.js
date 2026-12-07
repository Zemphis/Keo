// Keo's service worker: it makes the app work offline.
//
// - The app shell and every lesson are stored when the worker installs (the list is the offline manifest, written
//   into the built copy of this file by scripts/offline/vitePlugin.ts). After the first launch the app starts and
//   every lesson opens with no connection. Pages are served from the store first; a new build is a new worker, which
//   downloads only the files that changed and then tells open pages to reload (src/app/offline.ts).
// - The code runtimes, the C++ toolchain (~39 MB compressed: the clang WebAssembly files and the precompiled STL
//   header) and Pyodide (~13 MB), are stored the first time they're used, or from Settings → Offline. They have
//   versioned URLs (Vite hashes the compiler files' names, the header is asked for as ?v=<toolchain stamp>, Pyodide
//   lives under /pyodide/<version>/), so cache-first is always correct; when a new version is stored the older one
//   is deleted.
//
// Requests to other origins (Supabase) are never touched: sync has its own offline handling.

/** @type {null | {version: string, precache: {url: string, rev: string, bytes: number}[], runtimes: object}} */
self.__KEO_MANIFEST = null;

const MANIFEST = self.__KEO_MANIFEST;
const TOOLCHAIN = 'keo-toolchain-v1';
const APP_PREFIX = 'keo-app-';
const APP = MANIFEST ? `${APP_PREFIX}${MANIFEST.version}` : null;
/** Stored in each app cache: which version it holds, when it was stored, and the version it replaced. */
const META = '__keo/meta';
const SCOPE = new URL(self.registration.scope);
const abs = (path) => new URL(path, SCOPE).href;
const PRECACHED = new Map((MANIFEST?.precache ?? []).map((e) => [abs(e.url), e]));
const SHELL = abs('./');
/** How many files to download at once while installing. */
const PARALLEL = 6;

/** The runtime file a URL names, without its version, or null if it isn't one. */
function family(url) {
  if (url.origin !== self.location.origin) return null;
  const asset = /\/assets\/(llvm[^/]*?)-[\w-]{8}(\.(?:wasm|tar))$/.exec(url.pathname);
  if (asset) return `${url.pathname.slice(0, asset.index)}/assets/${asset[1]}${asset[2]}`;
  if (/\/toolchain\/stl\.h(\.pch)?$/.test(url.pathname) && url.searchParams.has('v')) return url.pathname;
  const py = /\/pyodide\/[\w.-]+\/([\w.-]+)$/.exec(url.pathname);
  if (py) return `${url.pathname.slice(0, py.index)}/pyodide/${py[1]}`;
  return null;
}

async function readMeta(name) {
  const hit = await (await caches.open(name)).match(META);
  return hit ? hit.json() : null;
}

/** The newest complete app cache other than this version's, to copy unchanged files from. */
async function previousApp() {
  let best = null;
  for (const name of await caches.keys()) {
    if (!name.startsWith(APP_PREFIX) || name === APP) continue;
    const meta = await readMeta(name);
    if (meta && (!best || meta.storedAt > best.meta.storedAt)) best = { name, meta };
  }
  return best;
}

async function precache() {
  const cache = await caches.open(APP);
  if (await cache.match(META)) return; // Already complete (a reinstall of the same build).
  const prev = await previousApp();
  const prevCache = prev && (await caches.open(prev.name));
  const prevRevs = new Map(prev ? prev.meta.files : []);
  const queue = MANIFEST.precache.slice();
  const worker = async () => {
    for (let e = queue.shift(); e; e = queue.shift()) {
      const url = abs(e.url);
      if (await cache.match(url)) continue; // Stored by an earlier, interrupted install.
      if (prevCache && prevRevs.get(url) === e.rev) {
        const old = await prevCache.match(url);
        if (old) {
          await cache.put(url, old);
          continue;
        }
      }
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`${e.url}: HTTP ${res.status}`);
      await cache.put(url, res);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  const meta = {
    version: MANIFEST.version,
    storedAt: Date.now(),
    previous: prev?.name ?? null,
    files: MANIFEST.precache.map((e) => [abs(e.url), e.rev]),
  };
  // Written last: an app cache without it is incomplete.
  await cache.put(META, new Response(JSON.stringify(meta), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('install', (event) => {
  // If a download fails the install fails, and the browser tries again on a later visit; the old version (if any)
  // keeps serving meanwhile.
  event.waitUntil((MANIFEST ? precache() : Promise.resolve()).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Keep this version and the one it replaced (pages opened on it may still ask for its lazy chunks); drop the
      // rest, including caches from older versions of this worker.
      const keep = new Set([TOOLCHAIN]);
      if (APP) {
        keep.add(APP);
        const meta = await readMeta(APP);
        if (meta?.previous) keep.add(meta.previous);
      }
      for (const name of await caches.keys()) if (name.startsWith('keo-') && !keep.has(name)) await caches.delete(name);
      // Take over open pages now, so a first visit's runtime download is cached too.
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'keo-version') event.ports[0]?.postMessage({ version: MANIFEST?.version ?? null });
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const key = family(url);
  if (key) {
    event.respondWith(cacheFirst(event, request, key));
    return;
  }
  if (!APP || url.origin !== self.location.origin) return;
  if (url.href === abs('offline.json')) {
    event.respondWith(
      new Response(JSON.stringify({ version: MANIFEST.version, runtimes: MANIFEST.runtimes }), {
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    return;
  }
  // Any page of the app is the single-page shell.
  if (request.mode === 'navigate' && url.pathname.startsWith(SCOPE.pathname)) {
    event.respondWith(fromApp(SHELL, request));
    return;
  }
  url.hash = '';
  if (PRECACHED.has(url.href)) {
    event.respondWith(fromApp(url.href, request));
    return;
  }
  // A lazy chunk of the version this one replaced, still open in a tab.
  if (url.pathname.startsWith(`${SCOPE.pathname}assets/`)) {
    event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)));
  }
});

/** A stored app file, or the network if this version isn't fully stored yet. */
async function fromApp(key, request) {
  const hit = await caches.match(key, { cacheName: APP, ignoreVary: true });
  if (hit) return hit;
  // Before the first install finishes, or after storage was cleared: an older version's copy, else the network.
  try {
    return await fetch(request);
  } catch (e) {
    const old = await caches.match(key, { ignoreVary: true });
    if (old) return old;
    throw e;
  }
}

async function cacheFirst(event, request, key) {
  const cache = await caches.open(TOOLCHAIN);
  const hit = await cache.match(request, { ignoreVary: true });
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok && response.status === 200) {
    const copy = response.clone();
    event.waitUntil(
      (async () => {
        await cache.put(request, copy);
        for (const old of await cache.keys()) {
          if (old.url !== request.url && family(new URL(old.url)) === key) await cache.delete(old);
        }
      })().catch(() => {
        // Out of storage, or the response was cut off: it just isn't cached this time.
      }),
    );
  }
  return response;
}
