# Task Spec: PLAN-12 - Overpass client

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/api/overpass.js`
- **Prerequisites:** PLAN-08

## 2. Context Isolation Boundary

- **Inbound Signals:** `{ lat, lon, radiusM }`; injected `fetchJson`.
- **Outbound Signals:** Raw Overpass JSON elements (ways + nodes) for ski areas, pistes, aerialways; throws `OverpassUnavailableError` after all instances fail.
- **Crucial Symbols to Reference:** `fetchSkiAreaData({ lat, lon, radiusM }, deps)`, `buildQuery(lat, lon, radiusM)`, `CONFIG.endpoints.overpassInstances`, `CONFIG.thresholds.resortRadiusM`.

## 3. Atomic Execution Instructions

1. Build a single Overpass QL query per call: `landuse=winter_sports` areas, `piste:type=downhill` ways, `aerialway=*` ways and nodes within radius (union query, `out body geom` for areas, `out body` for ways/nodes).
2. POST to instances in `CONFIG.endpoints.overpassInstances` order; on 502/503/timeout try next instance; fetcher-level backoff within each instance (max 2 retries).
3. Set a descriptive `User-Agent`-style header via query param or header where allowed (browser cannot set User-Agent — instead include `?email=`-free descriptive query comment; Overpass 406 behavior verified: ensure the request is a proper form POST which browsers send with identifiable origin).
4. Never call this module during weather refresh — only from geo identification (T14) on add/rescan (REQ-SEL-04); enforce by exporting only the geo-path function.
5. Parse and return elements without mutating; geometry kept for area overlap tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export class OverpassUnavailableError extends Error { /* ... */ }
export function buildQuery(lat, lon, radiusM) { /* returns Overpass QL string */ }
export async function fetchSkiAreaData(params, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/api/overpass.js`
- [ ] **Behavioral Assertion:** Mocked tests: query string contains all three tag selectors and the radius; instance fallback on 502; exhaustion throws typed error (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_