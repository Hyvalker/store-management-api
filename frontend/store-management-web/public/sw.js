// Minimal Service Worker to enable PWA installation and home screen shortcut
const CACHE_NAME = 'bamba-aqua-pwa-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  // Pass-through fetch handler satisfying PWA install criteria
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
});
