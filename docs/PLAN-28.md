# Task Spec: PLAN-28 - Service worker with versioned app-shell cache

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `sw.js`
- **Prerequisites:** PLAN-27

## 2. Context Isolation Boundary

- **Inbound Signals:** Install/activate/fetch events; `CONFIG.appVersion` (inlined or fetched).
- **Outbound Signals:** Precached app shell; update notification via `postMessage` to clients.
- **Crucial Symbols to Reference:** `CACHE_NAME = 'skiwetter-v' + VERSION`, `PRECACHE_LIST` (index.html, css/*, js/**, manifest, icons, vendor/leaflet/*), `skipWaiting` + `clients.claim`, navigation handler: network-first with shell fallback; API requests bypassed (not handled).

## 3. Atomic Execution Instructions

1. Precache full app shell on install (all relative paths); fail install if any core asset missing.
2. Activate: delete old-version caches.
3. Fetch: navigations → network-first, fallback to cached `index.html` (offline shell, REQ-PWA-01); static assets → cache-first; API/other origins → never intercept (app-level TTL cache handles them).
4. New version detected (`waiting` worker) → `postMessage({ type: 'update-ready' })`; app shows localized reload prompt (REQ-PWA-02); no silent stale code.
5. Scope: default (root of hosting subpath) — verify under `/Skiwetter/`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
const VERSION = '1';
const CACHE_NAME = `skiwetter-v${VERSION}`;
const PRECACHE_LIST = [ /* relative paths */ ];
// install / activate / fetch handlers
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check sw.js`
- [ ] **Behavioral Assertion:** Manual (T36): serve app, load twice, verify SW registers with correct scope under subpath; offline reload shows app shell; version bump triggers update prompt.

## 6. Execution Results & Documentation

- **Implementation Details:** Created `sw.js` as the versioned app-shell service worker. `VERSION = '1'` matches `CONFIG.appVersion`, producing `CACHE_NAME = 'skiwetter-v1'`. The `PRECACHE_LIST` contains 49 relative paths (resolved against the worker's own location, so the cache works under any hosting subpath such as `/Skiwetter/`): `./`, `./index.html`, `./manifest.webmanifest`, the four CSS files, all 24 JS modules (config, api, core, i18n, ui), the eight vendor/leaflet files (css, js, LICENSE, five images), six icons, and five font assets. The install handler precaches the shell via `cache.addAll` (atomic failure if any asset is missing), then `skipWaiting()` and `clients.claim()`; when an old controller is still active it posts `{ type: 'update-ready' }` to every window client so the app can show a localized reload prompt. The activate handler deletes all caches that are not the current version. The fetch handler intercepts only GET requests on the worker's own origin: navigations are network-first with a cached `./index.html` fallback (offline shell), other same-origin requests are cache-first with a network fallback that stores the cloned response; API and tile origins are never intercepted (the app-level TTL cache handles freshness). The exported `registerUpdatePrompt()` hook registers `new URL('./sw.js', import.meta.url)` and dispatches a `ski-update-ready` CustomEvent on `window` when a new worker is installed while an old controller is active.

- **Terminal & Test Outputs:**

```text
$ node --check sw.js && echo "syntax OK"
syntax OK
(exit code 0)
```

- **Discovered Anomalies/Edge Cases:** The initial draft registered the update-notification logic as a second `self.addEventListener('install', ...)` handler, which would have run the update logic twice; this was merged into the single install handler and the duplicate block removed. The behavioral assertion (manual browser pass under `/Skiwetter/` subpath, offline reload, version-bump update prompt) is deferred to the final acceptance task and is not yet verified.