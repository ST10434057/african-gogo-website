'use strict';
const VERSION = '20261118-logo-lang1';
const STATIC_CACHE = 'african-gogo-static-' + VERSION;
const PHOTO_CACHE = 'african-gogo-photos-' + VERSION;
const PHOTOS = [
  '/assets/img/client-photos/01-home-hero.jpg?v=' + VERSION,
  '/assets/img/client-photos/02-home-wildlife.jpg?v=' + VERSION,
  '/assets/img/client-photos/03-home-journey.jpg?v=' + VERSION,
  '/assets/img/client-photos/04-home-travel-ideas.jpg?v=' + VERSION,
  '/assets/img/client-photos/05-what-safari.jpg?v=' + VERSION,
  '/assets/img/client-photos/06-who-about.jpg?v=' + VERSION,
  '/assets/img/client-photos/07-ideas-wildlife.jpg?v=' + VERSION,
  '/assets/img/client-photos/08-ideas-coast.jpg?v=' + VERSION,
  '/assets/img/client-photos/09-contact-safari.jpg?v=' + VERSION,
  '/assets/img/client-photos/10-contact-landscape.jpg?v=' + VERSION,
  '/assets/img/client-photos/11-what-hero.jpg?v=' + VERSION,
  '/assets/img/client-photos/12-who-hero.jpg?v=' + VERSION,
  '/assets/img/client-photos/13-who-meerkat-sunset.jpg?v=' + VERSION
];
const STATIC = [
  '/', '/index.html', '/what.html', '/who.html', '/ideas.html', '/contact.html', '/404.html',
  '/assets/css/styles.css?v=' + VERSION,
  '/assets/js/boot.js?v=' + VERSION,
  '/assets/js/main.js?v=' + VERSION,
  '/assets/img/ag-mark.svg?v=' + VERSION,
  '/assets/img/african-gogo-logo-header.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-en.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-it.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-fr.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-pt.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-es.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-de.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-nl.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-af.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-zu.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-st.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-el.webp?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-en.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-it.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-fr.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-pt.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-es.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-de.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-nl.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-af.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-zu.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-st.png?v=' + VERSION,
  '/assets/img/logos/african-gogo-logo-el.png?v=' + VERSION,
  '/favicon.ico?v=' + VERSION,
  '/assets/icons/favicon-32.png?v=' + VERSION,
  '/assets/icons/favicon-192.png?v=' + VERSION,
  '/assets/icons/apple-touch-icon.png?v=' + VERSION
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const photoCache = await caches.open(PHOTO_CACHE);
    const staticCache = await caches.open(STATIC_CACHE);
    await Promise.all([
      photoCache.addAll(PHOTOS),
      staticCache.addAll(STATIC)
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('african-gogo-') && ![STATIC_CACHE, PHOTO_CACHE].includes(name)).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (/\.(?:jpe?g|png|webp|avif|svg)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(request, PHOTO_CACHE));
    return;
  }

  if (/\.(?:css|js)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const fresh = await fetch(request);
        const cache = await caches.open(STATIC_CACHE);
        if (fresh && fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      } catch (_) {
        const cache = await caches.open(STATIC_CACHE);
        return (await cache.match(request, { ignoreSearch: true })) || (await cache.match('/index.html'));
      }
    })());
  }
});
