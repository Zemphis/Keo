// Keo's service worker. Its only job for now is caching the code runtimes after the first download: the C++
// toolchain (~39 MB compressed: the clang WebAssembly files and the precompiled STL header) and Pyodide (~13 MB,
// the Python runtime), so later visits run code straight away and offline. It doesn't touch any other request;
// the full offline app (Phase 10) will replace this file.
//
// Every cached file has a versioned URL: Vite hashes the compiler files' names (llvm.core-<hash>.wasm), the
// compiler worker asks for the header files with ?v=<toolchain stamp>, and Pyodide lives under /pyodide/<version>/.
// A new version is a new URL, so cache-first is always correct; when one is stored, older versions of the same file
// are deleted.

const CACHE = 'keo-toolchain-v1';

/** The toolchain file a URL names, without its version, or null if it isn't one. */
function family(url) {
  if (url.origin !== self.location.origin) return null;
  const asset = /\/assets\/(llvm[^/]*?)-[\w-]{8}(\.(?:wasm|tar))$/.exec(url.pathname);
  if (asset) return `${url.pathname.slice(0, asset.index)}/assets/${asset[1]}${asset[2]}`;
  if (/\/toolchain\/stl\.h(\.pch)?$/.test(url.pathname) && url.searchParams.has('v')) return url.pathname;
  const py = /\/pyodide\/[\w.-]+\/([\w.-]+)$/.exec(url.pathname);
  if (py) return `${url.pathname.slice(0, py.index)}/pyodide/${py[1]}`;
  return null;
}

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop caches from older versions of this worker.
      for (const name of await caches.keys()) if (name.startsWith('keo-') && name !== CACHE) await caches.delete(name);
      // Take over open pages now, so a first visit's download is cached too.
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const key = family(url);
  if (!key) return;
  event.respondWith(cacheFirst(event, request, key));
});

async function cacheFirst(event, request, key) {
  const cache = await caches.open(CACHE);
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
