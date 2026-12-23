'use strict';

// Keep the app shell available even when GitHub Pages or the network is unavailable.
const CACHE_NAME = 'meta-trading-v4';
const APP_BASE = self.registration.scope;
const APP_FILES = [
  APP_BASE,
  APP_BASE + 'index.html',
  APP_BASE + 'manifest.webmanifest',
  APP_BASE + 'icon-192.png',
  APP_BASE + 'icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_FILES);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('meta-trading-') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await caches.match(request);
    if (cached) return cached;

    // A saved home-screen launch must still receive the app shell offline.
    if (request.mode === 'navigate') {
      const shell = await cache.match(APP_BASE + 'index.html') || await cache.match(APP_BASE);
      if (shell) return shell;
    }

    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === 'basic') {
        await cache.put(request, response.clone());
      }
      return response;
    } catch (error) {
      if (request.mode === 'navigate') {
        const shell = await cache.match(APP_BASE + 'index.html') || await cache.match(APP_BASE);
        if (shell) return shell;
      }
      return new Response('오프라인 상태입니다. 앱을 인터넷에 연결해 한 번 실행한 뒤 다시 시도해 주세요.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }
  })());
});
