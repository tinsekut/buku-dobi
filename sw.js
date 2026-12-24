// Buku Dobi service worker: keeps the app on the device so it opens offline.
// Change VERSION (and APP_VER in index.html) whenever any file below changes, so installed copies update.
// cache: 'reload' skips the browser's HTTP cache, so a new version never stores an old file.
const VERSION = 'buku-dobi-2026-12-24d';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './fonts/plus-jakarta-sans-latin.woff2',
  './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'
];

let fresh = 0; // when this worker finished installing, if it has not been restarted since

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => { fresh = Date.now(); }));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('buku-dobi-') && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

// 'skip!' comes from a page with nothing half-typed. Pages up to 24c send 'skip' the moment a new version has
// downloaded, even with a form half filled in, so that one is ignored; they send it again when next opened.
self.addEventListener('message', e => {
  if (e.data === 'skip!' || (e.data === 'skip' && Date.now() - fresh > 8000)) self.skipWaiting();
});

// Cache first: the app opens instantly and offline. A new VERSION brings updates.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const hit = await cache.match(req, { ignoreSearch: true }) ||
      (req.mode === 'navigate' ? await cache.match('./index.html') : null);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (_) {
      return new Response('Luar talian', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
