// Trazo service worker (hand-rolled instead of Serwist: the project builds
// with Turbopack, which does not support @serwist/next's webpack plugin).
// Static assets and map tiles are cache-first; navigations are network-first
// with cache fallback (stale-while-revalidate would serve the partial shell of
// a streamed RSC response and break hydration).
const VERSION = "trazo-v2";
const STATIC_CACHE = `${VERSION}-static`;
const PAGE_CACHE = `${VERSION}-pages`;
const TILE_CACHE = `${VERSION}-tiles`;

const TILE_HOSTS = new Set(["tile.openstreetmap.org", "api.maptiler.com"]);

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((name) => !name.startsWith(VERSION)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (TILE_HOSTS.has(url.hostname)) {
    event.respondWith(cacheFirst(request, TILE_CACHE));
    return;
  }
  if (url.origin === self.location.origin && request.destination === "document") {
    event.respondWith(networkFirstDocument(request, PAGE_CACHE));
    return;
  }
  const isStaticAsset =
    url.origin === self.location.origin &&
    (request.destination === "script" ||
      request.destination === "style" ||
      request.destination === "image" ||
      request.destination === "font");
  if (isStaticAsset) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  }
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok || response.type === "opaque") {
    cache.put(request, response.clone());
  }
  return response;
}

// Navigations stream RSC content: only a completed network response goes to
// cache; the cache serves the offline fallback path.
async function networkFirstDocument(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return (await cache.match(request)) ?? offlineFallback();
  }
}

function offlineFallback() {
  return new Response(
    "<!doctype html><html lang=\"es\"><body><h1>Sin conexión</h1><p>Esta pantalla necesita conexión la primera vez. Descargá el recorrido para usarlo offline.</p></body></html>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

self.addEventListener("message", (event) => {
  if (event.data !== "SKIP_WAITING") return;
  self.skipWaiting();
});
