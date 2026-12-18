const CACHE_NAME = 'mauritania-apps-v10';
const PRECACHE_URLS = [
  '/',
  '/manifest.json',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-192x192.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/icon.svg',
];

async function precacheShell() {
  const cache = await caches.open(CACHE_NAME);
  await Promise.allSettled(
    PRECACHE_URLS.map(async (url) => {
      try {
        const res = await fetch(new Request(url, {cache: 'reload'}));
        if (res && res.ok) {
          await cache.put(url, res.clone());
        }
      } catch {
        // Ignore individual precache failures so SW still activates cleanly
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'WARM_CACHE') {
    event.waitUntil(
      precacheShell().then(() => {
        if (event.ports && event.ports[0]) {
          event.ports[0].postMessage({ok: true});
        }
      })
    );
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }

  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (
    (url.pathname === '/vector-promo.html' ||
      url.pathname === '/signature-promo.html') &&
    url.searchParams.has('download')
  ) {
    return;
  }

  // Navigation requests: network-first with cached start_url fallback for standalone PWA support
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req, {cache: 'no-store'})
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            const copyStart = res.clone();
            void caches.open(CACHE_NAME).then((cache) => {
              void cache.put('/', copy);
              void cache.put('/?source=pwa', copyStart);
            });
          }
          return res;
        })
        .catch(async () => {
          const cachedStart = await caches.match('/?source=pwa');
          if (cachedStart) return cachedStart;
          const cachedHome = await caches.match('/');
          if (cachedHome) return cachedHome;
          return new Response('Offline', {
            status: 503,
            statusText: 'Offline',
            headers: {'Content-Type': 'text/plain; charset=utf-8'},
          });
        })
    );
    return;
  }

  // Static app assets: network-first with cache fallback
  const isCacheableStatic =
    url.pathname === '/manifest.json' ||
    url.pathname === '/icon.svg' ||
    /\.(png|jpg|jpeg|webp|svg|ico|css|js|woff2?)$/i.test(url.pathname);

  if (isCacheableStatic) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        try {
          const networkRes = await fetch(req);
          if (networkRes && networkRes.ok) {
            void cache.put(req, networkRes.clone());
          }
          return networkRes;
        } catch {
          const cached = await cache.match(req);
          if (cached) return cached;
          throw new Error('Network and cache unavailable');
        }
      })
    );
    return;
  }

  event.respondWith(fetch(req));
});
