// Service worker: versioned app-shell cache (REQ-PWA-01/02).
// Precaches the full static shell on install, deletes old caches on
// activate, serves navigations network-first with shell fallback, and
// serves static assets cache-first. API/tile origins are never
// intercepted — the app-level TTL cache handles those requests.
// A new version posts { type: 'update-ready' } so the app can show a
// localized reload prompt (no silent stale code).

const VERSION = '2';
const CACHE_NAME = `skiwetter-v${VERSION}`;
const SHELL_URL = './index.html';

// All relative paths; resolved against the worker's own location so the
// cache works under any hosting subpath (e.g. /Skiwetter/).
const PRECACHE_LIST = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/tokens.css',
  './css/base.css',
  './css/components.css',
  './css/app.css',
  './js/config.js',
  './js/api/fetcher.js',
  './js/api/openMeteo.js',
  './js/api/geosphere.js',
  './js/api/overpass.js',
  './js/api/nominatim.js',
  './js/core/geo.js',
  './js/core/stations.js',
  './js/core/forecast.js',
  './js/core/snow.js',
  './js/core/store.js',
  './js/core/cache.js',
  './js/core/refresh.js',
  './js/i18n/i18n.js',
  './js/i18n/de.js',
  './js/i18n/en.js',
  './js/ui/app.js',
  './js/ui/theme.js',
  './js/ui/ptr.js',
  './js/ui/favorites.js',
  './js/ui/detail.js',
  './js/ui/picker.js',
  './js/ui/dialog.js',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/LICENSE',
  './vendor/leaflet/images/layers.png',
  './vendor/leaflet/images/layers-2x.png',
  './vendor/leaflet/images/marker-icon.png',
  './vendor/leaflet/images/marker-icon-2x.png',
  './vendor/leaflet/images/marker-shadow.png',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable.svg',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './fonts/Inter-Thin.woff2',
  './fonts/Inter-ExtraLight.woff2',
  './fonts/Inter-Light.woff2',
  './fonts/Inter-Regular.woff2',
  './fonts/Inter-Medium.woff2',
  './fonts/Inter-SemiBold.woff2',
  './fonts/Inter-Bold.woff2',
  './fonts/Inter-ExtraBold.woff2',
  './fonts/Inter-Black.woff2',
  './fonts/OFL.txt',
];

// Install: precache the full shell. cache.addAll fails atomically if any
// core asset is missing, so a partial shell never ends up in the cache.
// If a new version is installed while an old controller is still active,
// notify every client so the app can show the localized reload prompt
// (no silent stale code).
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_LIST))
      .then(() => self.skipWaiting())
      .then(() =>
        self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      )
      .then((clients) => {
        // `navigator.serviceWorker` is not exposed inside a module worker
        // scope, so the previous controller is read from the registration
        // instead: during install it is still the old worker (null on the
        // very first install).
        if (self.registration && self.registration.active) {
          for (const client of clients) {
            client.postMessage({ type: 'update-ready' });
          }
        }
      })
  );
});

// Activate: delete every cache that is not the current version, then
// claim all clients so the new shell takes over immediately.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Fetch: navigations are network-first with a cached-shell fallback;
// same-origin static assets are cache-first; API and tile origins are
// left to the network (the app's TTL cache handles freshness there).
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match(SHELL_URL))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      });
    })
  );
});

// Hook used by the app bootstrap: registers the worker and listens for
// the update-ready message, then shows a localized reload prompt.
export function registerUpdatePrompt() {
  if (!('serviceWorker' in navigator)) return;
  // sw.js uses ES-module syntax (this export), so it must be registered as a
  // module worker; a classic registration fails to install and leaves the
  // offline shell uncached.
  navigator.serviceWorker.register(new URL('./sw.js', import.meta.url), { type: 'module' })
    .then((registration) => {
      registration.addEventListener('updatefound', () => {
        const worker = registration.installing;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version ready: notify the app shell to reload.
            window.dispatchEvent(new CustomEvent('ski-update-ready'));
          }
        });
      });
    });
}