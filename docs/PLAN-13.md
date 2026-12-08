# Task Spec: PLAN-13 - Nominatim reverse-geocoding client

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_