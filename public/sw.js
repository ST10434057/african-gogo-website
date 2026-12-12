'use strict';
const VERSION = '20261118-headerright4';
const STATIC_CACHE = 'african-gogo-static-' + VERSION;
const PHOTO_CACHE = 'african-gogo-photos-' + VERSION;
const PAGE_CACHE = 'african-gogo-pages-' + VERSION;
const CORE = [
  '/assets/css/styles.css?v=' + VERSION,
  '/assets/js/boot.js?v=' + VERSION,
  '/assets/js/main.js?v=' + VERSION,
  '/assets/img/header-logos/african-gogo-header-en.webp?v=' + VERSION,
  '/favicon.ico?v=' + VERSION
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(STATIC_CACHE);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.enable(); } catch (_) {}
    }
    const names = await caches.keys();
    const keep = new Set([STATIC_CACHE, PHOTO_CACHE, PAGE_CACHE]);
    await Promise.all(names.filter((name) => name.startsWith('african-gogo-') && !keep.has(name)).map((name) => caches.delete(name)));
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

async function networkFirstNavigation(event) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    const preload = await event.preloadResponse;
    const response = preload || await fetch(event.request);
    if (response && response.ok) cache.put(event.request, response.clone());
    return response;
  } catch (_) {
    const cached = await cache.match(event.request, { ignoreSearch: true });
    if (cached) return cached;
    return (await cache.match('/')) || Response.error();
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(event));
    return;
  }

  if (/\.(?:jpe?g|png|webp|avif|svg)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(request, PHOTO_CACHE));
    return;
  }

  if (/\.(?:css|js|ico)$/i.test(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
  }
});
