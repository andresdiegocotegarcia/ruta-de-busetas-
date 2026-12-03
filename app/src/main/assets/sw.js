const name = 'busetas-cucuta-v7';
const resources = ['./index.html', './style.css', './app.js', './seguimiento.js', './accesibilidad.js', './administracion.js', './acceso.js',
  './manifest.webmanifest', './bus-192.png', './bus-512.png', './guia.wav'];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(resources)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key =>
    key.startsWith('busetas-cucuta-') && key !== name).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith(fetch(event.request).catch(async () => {
    const backup = event.request.mode === 'navigate' ? './index.html' : event.request;
    return await caches.match(backup) || new Response('Recurso no disponible', { status: 503 });
  }));
});
