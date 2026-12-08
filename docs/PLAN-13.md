# Task Spec: PLAN-13 - Nominatim reverse-geocoding client

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/api/nominatim.js`
- **Prerequisites:** PLAN-08

## 2. Context Isolation Boundary

- **Inbound Signals:** `{ lat, lon }`; injected `fetchJson`.
- **Outbound Signals:** `{ displayName, locality, region, country }` or null on failure.
- **Crucial Symbols to Reference:** `reverseGeocode(lat, lon, deps)`, `CONFIG.endpoints.nominatimReverse`, cache TTL 30 days via cache.js.

## 3. Atomic Execution Instructions

1. GET `reverse?lat=&lon=&format=jsonv2&zoom=14`; parse `address` fields (fixture: `tests/fixtures/nominatim-reverse.json`).
2. Cache result 30 days (key includes rounded coords); on failure return null (name falls back to OSM area name or generated label — never blocks).
3. Single-flight: module-level promise dedupe so rapid calls never parallelize (1 req/s policy, REQ-SEL-04).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function reverseGeocode(lat, lon, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/api/nominatim.js`
- [ ] **Behavioral Assertion:** Mocked test parses fixture into locality/region; failure returns null; second identical call served from cache (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/api/nominatim.js` with `reverseGeocode(lat, lon, deps)`: GETs `reverse?lat=&lon=&format=jsonv2&zoom=14`, parses `address` into `{ displayName, locality, region, country }` (locality prefers village → hamlet → town → city → suburb), caches results 30 days under a rounded-coordinate key via cache.js, dedupes identical in-flight requests through a module-level single-flight map (1 req/s policy), and returns null on any failure without caching (caller falls back to OSM names/generated labels).
- **Terminal & Test Outputs:**

```text
$ node --check js/api/nominatim.js
(no output — syntax OK)

$ node --input-type=module (fixture + in-memory storage test)
r1: {"displayName":"Zwischenbäch, Tschengla, Bürserberg, Bezirk Bludenz, Vorarlberg, 6707, Österreich","locality":"Bürserberg","region":"Vorarlberg","country":"Österreich"}
calls after 2nd: 1 (should be 1 — cache hit)
failure result: null
ALL OK
```

- **Discovered Anomalies/Edge Cases:** The fixture's `address` has no `town`/`city` key (rural hamlet/village hierarchy), so the locality fallback chain matters; verified `village` wins over `hamlet` per the fixture (Bürserberg over Tschengla). No live request was made to respect the 1 req/s policy during development beyond what was already done in Phase 1 research.