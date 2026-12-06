/* Cache only our own interface. Map imagery, elevations and geocoding are not
   cached: the map needs a connection, and external providers retain control. */
const CACHE = 'nuages-shell-v5';
const SHELL = [
  './', './index.html', './style.css', './weather.js', './app.js', './manifest.webmanifest',
  './favicon.svg', './credits.html', './privacy.html', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './vendor/maplibre-gl.js', './vendor/maplibre-gl.css', './vendor/dm-sans.woff2',
  './vendor/dm-serif.woff2', './vendor/dm-serif-italic.woff2'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('nuages-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request, {ignoreSearch: true})) || (await caches.match('./index.html')) || Response.error()));
    return;
  }
  event.respondWith(fetch(request).then(response => {
    if (response.ok && SHELL.some(path => new URL(path, self.registration.scope).href === url.href)) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then(cache => cache.put(request, copy)));
    }
    return response;
  }).catch(async () => (await caches.match(request)) || Response.error()));
});
