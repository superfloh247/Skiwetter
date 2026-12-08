# Task Spec: PLAN-19 - Refresh orchestration

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/core/refresh.js`
- **Prerequisites:** PLAN-16, PLAN-17, PLAN-18

## 2. Context Isolation Boundary

- **Inbound Signals:** `Favorite[]` (or single favorite id); injected clients and clock.
- **Outbound Signals:** Per-favorite result `{ forecastDays, snowReadings, fetchedAt, errors }`; progress callback for UI.
- **Crucial Symbols to Reference:** `refreshFavorite(fav, deps)` → result object, `refreshAll(favs, deps, onProgress)`, `REFRESH_IN_FLIGHT` guard set (no concurrent refresh per favorite, REQ-PTR-01).

## 3. Atomic Execution Instructions

1. Per favorite: fetch forecast per station (3 calls, serialized within the favorite) + snow per station (priority chain from T17); favorites run in parallel across the list but each favorite's requests are serialized (REQ-PTR-03).
2. Never trigger geo/Overpass calls here (REQ-PTR-03/SEL-04).
3. In-flight guard: a second refresh of the same favorite while one runs returns the running promise (no concurrent refreshes).
4. On partial failure: keep successful station data, record per-station errors; UI shows cached/stale/none per station (REQ-NET-03).
5. Results handed to UI for rendering; cache written by the underlying clients.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function refreshFavorite(fav, deps = {}) { /* ... */ }
export async function refreshAll(favs, deps = {}, onProgress) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/refresh.js`
- [ ] **Behavioral Assertion:** Mocked tests: per-favorite independence (one failing favorite doesn't block others); in-flight guard prevents duplicates; no Overpass call during refresh (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_