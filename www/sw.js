// Service worker de Vanguardia Nebular (web). En la app de Capacitor no se registra.
// La caché lleva la versión publicada: `npm run bump` actualiza CACHE para que
// el navegador detecte el service worker nuevo. La activación es manual:
// la app avisa y el usuario decide cuándo descargar la actualización.
const CACHE = 'vanguardia-nebular-v1.5.0';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/main.js',
  './js/config.js',
  './js/utils.js',
  './js/gfx.js',
  './js/audio.js',
  './js/input.js',
  './js/background.js',
  './js/projectiles.js',
  './js/asteroids.js',
  './js/enemies.js',
  './js/boss.js',
  './js/player.js',
  './js/waves.js',
  './js/game.js',
  './js/ui.js',
  './js/version.js',
  './js/changelog-data.js',
  './js/update.js',
  './assets/fonts/orbitron.woff2',
  './assets/fonts/rajdhani-500.woff2',
  './assets/fonts/rajdhani-600.woff2',
  './assets/fonts/rajdhani-700.woff2',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-1024.png',
  './icons/favicon-32.png',
  './icons/maskable-192.png',
  './icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(ASSETS.map((url) => (url === './' ? './' : new Request(url, { cache: 'reload' }))))
      )
      .catch(() => {})
  );
  // Sin skipWaiting(): espera a que el usuario pulse «Descargar actualización».
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // version.json siempre se consulta en red: nunca se cachea.
  if (url.pathname.endsWith('/version.json')) {
    event.respondWith(
      fetch(new Request(req, { cache: 'no-store' })).catch(() => Response.error())
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()));
    })
  );
});
