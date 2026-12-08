# Task Spec: PLAN-28 - Service worker with versioned app-shell cache

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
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

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_