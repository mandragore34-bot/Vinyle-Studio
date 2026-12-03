const CACHE_NAME = 'vinyl-fsound-v10';
const APP_ASSETS = [
  './platine.html',
  './manifest.webmanifest',
  './icon.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return; // don't cache cross-origin (Supabase, etc.)

  // Always revalidate the app shell so a new deploy shows up immediately.
  const isShell = event.request.mode === 'navigate' || url.pathname.endsWith('/platine.html') || url.pathname.endsWith('/sw.js');
  event.respondWith(
    fetch(event.request, { cache: isShell ? 'no-store' : 'default' }).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(event.request).then(r => r || caches.match('./platine.html')))
  );
});

