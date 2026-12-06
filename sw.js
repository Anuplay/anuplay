/* Anuplay service worker.
   Network-first for the page shell and the app bundle so every future patch
   shows up immediately; cache-first only for icons and the manifest. */
const CACHE = 'anuplay-v2';
const PRECACHE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

const NETWORK_FIRST = [/\/$/, /\/index\.html$/, /\/app\.js$/, /\/app\.css$/];
const CACHE_FIRST = [/\/icon-192\.png$/, /\/icon-512\.png$/, /\/icon-maskable-512\.png$/, /\/apple-touch-icon\.png$/, /\/manifest\.webmanifest$/];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (CACHE_FIRST.some((re) => re.test(path))) {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(req, res.clone());
      }
      return res;
    })());
    return;
  }

  if (NETWORK_FIRST.some((re) => re.test(path))) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req, { cache: 'no-store' });
        if (res && res.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(req, res.clone());
        }
        return res;
      } catch (err) {
        const hit = (await caches.match(req)) || (await caches.match('./index.html'));
        if (hit) return hit;
        throw err;
      }
    })());
  }
});
