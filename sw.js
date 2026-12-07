// ZamTap service worker: the app works offline once opened.
const VERSION = 'zamtap-v10';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'fonts/archivo-latin-wdth-normal.woff2',
  'js/app.js', 'js/ui.js', 'js/store.js', 'js/fare.js', 'js/gps.js', 'js/sim.js', 'js/intercity.js', 'js/vendor/qrcode.mjs',
  'js/views/home.js', 'js/views/city.js', 'js/views/intercity.js', 'js/views/wallet.js', 'js/views/owner.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.svg', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

// Network first so updates show at once; fall back to the cache offline.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html'))),
  );
});
