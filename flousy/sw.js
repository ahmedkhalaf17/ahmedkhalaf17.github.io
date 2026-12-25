/* فلوسي — offline support: the app shell is cached; libraries from cdnjs are cached after first use. Data never leaves the device. */
const V = 'flousy-v1';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'js/engine.js', 'js/parse.js', 'js/store.js', 'js/ui.js', 'js/views.js', 'js/app.js',
  'fonts/Expo-400.woff2', 'fonts/Expo-500.woff2', 'fonts/Expo-700.woff2', 'fonts/Mont-600.woff2', 'fonts/Mont-700.woff2', 'img/logo.png', 'img/icon-192.png', 'img/icon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    // network first (so updates arrive), fall back to cache when offline
    e.respondWith(fetch(r).then((res) => { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); return res; }).catch(() => caches.match(r, { ignoreSearch: true }).then((m) => m || caches.match('index.html'))));
  } else if (u.hostname === 'cdnjs.cloudflare.com') {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { const copy = res.clone(); caches.open(V).then((c) => c.put(r, copy)); return res; })));
  }
});
