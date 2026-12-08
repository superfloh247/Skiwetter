# Task Spec: PLAN-19 - Refresh orchestration

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created `js/core/refresh.js` exporting `refreshFavorite(fav, deps)`, `refreshAll(favs, deps, onProgress)` and the `REFRESH_IN_FLIGHT` guard set (module-private, with a `_resetRefreshState` test helper). `refreshFavorite` iterates the favorite's stations serially: for each station it fetches the 7-day forecast via the injected `fetchForecast` (defaulting to the Open-Meteo client) and processes it with `processForecast`, then fetches snow via the injected `fetchStationSnow` (defaulting to the T17 priority chain). Partial failures keep successful station data and record per-station errors (`{stationId, type, message}`), so the UI can show cached/stale/none per station (REQ-NET-03). No geo/Overpass calls are made here (REQ-PTR-03). `refreshAll` runs favorites in parallel; a `REFRESH_PROMISES` map keyed by favorite id ensures a second concurrent refresh of the same favorite returns the same underlying guarded promise (REQ-PTR-01), while each caller still receives its own progress-wrapped promise. `onProgress` receives `{done, total, favoriteId, result}`.
- **Terminal & Test Outputs:**

```text
$ node --check js/core/refresh.js
SYNTAX-OK

$ npm test
ℹ pass 5
ℹ fail 0

$ node --input-type=module  (behavioral scenarios, mocked deps)
partial: {"fcDays":[["s1",null],["s2",[]]],"snow":[["s1",50],["s2",50]],"errors":["s1:forecast"]}
serialized order: fc:800 snow:s1 fc:1800 snow:s2     (per-station serialization within a favorite)
independence: bad:err good:ok                        (one failing favorite doesn't block others)
both resolved: f1 f1 errors: 0 0                    (concurrent refreshAll shares one guarded refresh)
second refresh ok: f1                               (guard cleared after completion)
```

- **Discovered Anomalies/Edge Cases:** (1) The first guard implementation returned the progress-wrapped promise from `refreshAll`, so two concurrent `refreshAll` calls produced different promise objects even though the underlying work was shared; verified via a slow mocked fetch that both callers resolve from a single guarded refresh. (2) `processForecast` on an empty `{hourly:[],daily:[]}` response yields an empty day list without throwing, so partial-failure paths stay simple. (3) The guard must be cleared in a `finally` so a failed refresh doesn't permanently block that favorite.