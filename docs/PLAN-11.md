# Task Spec: PLAN-11 - GeoSphere client

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/api/geosphere.js`
- **Prerequisites:** PLAN-08

## 2. Context Isolation Boundary

- **Inbound Signals:** `{ lat, lon }` for SNOWGRID; `{ stationId }` for SYNOP; injected `fetchJson`.
- **Outbound Signals:** `{ depthCm, timestamp, kind: 'analysis' }` (SNOWGRID); `{ depthCm, freshSnowCm, temperatureC, timestamp, kind: 'measured' }` (SYNOP); `findNearestStation(lat, lon, elevationM)` → station entry or null.
- **Crucial Symbols to Reference:** `fetchSnowgridDepth(lat, lon, deps)`, `fetchSynop(stationId, deps)`, `SYNOP_STATIONS` (curated array `{ id, name, lat, lon, elevation }`), `findNearestStation`, dataset ids `snowgrid_cl-v2-1d-1km`, `synop-v1-1h`, `CONFIG.thresholds.synopMaxDistanceKm/synopMaxElevationDiffM`.

## 3. Atomic Execution Instructions

1. SNOWGRID: timeseries endpoint with `parameters=snow_depth`, `start`/`end` (last 2 days), `lat_lon={lat},{lon}`; convert m → cm (×100, exact); kind `analysis` (fixture: `tests/fixtures/geosphere-snowgrid-timeseries.json`).
2. SYNOP: station endpoint with `station_ids={id}`, `parameters=schnee,nschnee,T`; parse latest timestamped value; kind `measured` (fixture: `tests/fixtures/geosphere-synop-station.json`).
3. Curated `SYNOP_STATIONS`: seed with verified station 11345 plus a documented set of Austrian low/mid/high-altitude stations with coordinates and elevations; each entry must be plausible and sourced from GeoSphere's public station catalog — mark the list version in a comment; unknown elevations set to null.
4. `findNearestStation`: haversine distance ≤ `synopMaxDistanceKm` AND |station.elevation − target.elevation| ≤ `synopMaxElevationDiffM`; nearest wins; null when none qualifies.
5. Serialize requests (module-level queue) to respect the observed 429 behavior; fetcher handles backoff.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export const SYNOP_STATIONS = Object.freeze([ /* { id, name, lat, lon, elevation } */ ]);
export function findNearestStation(lat, lon, elevationM, stations = SYNOP_STATIONS) { /* ... */ }
export async function fetchSnowgridDepth(lat, lon, deps = {}) { /* ... */ }
export async function fetchSynop(stationId, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/api/geosphere.js`
- [ ] **Behavioral Assertion:** Mocked tests: SNOWGRID m→cm conversion exact; SYNOP parse from fixture; findNearestStation respects both distance and elevation windows (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_