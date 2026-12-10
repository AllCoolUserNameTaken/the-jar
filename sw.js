// Cache hors ligne. Changer VERSION à chaque mise à jour des fichiers.
const VERSION = 'the-jar-v2';
const FICHIERS = [
  './', './index.html', './manifest.webmanifest',
  './css/base.css', './css/jar.css',
  './js/app.js', './js/screen.js', './js/jar.js', './js/db.js', './js/util.js', './js/backup.js',
  './fonts/patrick-hand-latin.woff2',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});
