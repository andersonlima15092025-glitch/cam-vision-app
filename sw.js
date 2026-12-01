/* Casca do app: cacheia a si mesma para abrir rápido e nunca cacheia o cam.json,
   que muda de URL a cada reinício do projeto.

   Tudo relativo ao escopo: o app pode morar em / (Netlify) ou em
   /cam-vision-app/ (GitHub Pages) sem mudar nada aqui. */

const BASE = new URL('./', self.location).pathname;   // '/cam-vision-app/' ou '/'
const CACHE = 'camvision-shell-v2';

const SHELL = [
  '',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
].map((p) => BASE + p);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  /* só cuidamos da nossa própria origem: o vídeo vem do túnel */
  if (url.origin !== self.location.origin) return;

  /* a URL do túnel é a única coisa que precisa ser sempre fresca */
  if (url.pathname === BASE + 'cam.json') return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(BASE, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(BASE))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((hit) => hit || fetch(event.request))
  );
});
