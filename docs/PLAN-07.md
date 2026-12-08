# Task Spec: PLAN-07 - Config module

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `js/config.js`
- **Prerequisites:** PLAN-01

## 2. Context Isolation Boundary

- **Inbound Signals:** None.
- **Outbound Signals:** Frozen `CONFIG` object consumed by all API clients and core modules.
- **Crucial Symbols to Reference:** `CONFIG.endpoints` (openMeteoForecast, openMeteoElevation, geosphereBase, overpassInstances array, nominatimReverse, tileUrl), `CONFIG.ttl` (geoDays: 30, forecastHours: 3, snowHours: 1, snowModelHours: 3, elevationDays: 30), `CONFIG.thresholds` (synopMaxAgeHours: 3, snowgridMaxAgeHours: 36, omSnowDepthMaxAgeHours: 24, synopMaxDistanceKm: 15, synopMaxElevationDiffM: 300, overpassRadiusM: 2500, resortRadiusM: 3000, candidateScoreGap: 0.2), `CONFIG.timeoutMs: 8000`, `CONFIG.maxRetries: 2`, `CONFIG.kofiUrl: 'https://ko-fi.com/florian500'`, `CONFIG.appVersion`.

## 3. Atomic Execution Instructions

1. Export a single frozen `CONFIG` object with the constants above (values per SPEC §4/§6.5 and API-RESEARCH).
2. `kofiUrl` exactly `https://ko-fi.com/florian500` (REQ-ATTR-02 — reused from Segelwetter, never invented).
3. `overpassInstances`: `['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']` in order.
4. `appVersion` string used by the service worker cache name (T28).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export const CONFIG = Object.freeze({
  appVersion: '1',
  timeoutMs: 8000,
  maxRetries: 2,
  kofiUrl: 'https://ko-fi.com/florian500',
  endpoints: { /* ... */ },
  ttl: { /* ... */ },
  thresholds: { /* ... */ },
});
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/config.js`
- [ ] **Behavioral Assertion:** `CONFIG.kofiUrl === 'https://ko-fi.com/florian500'`; object is frozen (covered in T33).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_