# Task Spec: PLAN-11 - GeoSphere client

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created `js/api/geosphere.js` with `SYNOP_STATIONS` (23 curated active Austrian stations, sourced 2026-12-08 from the GeoSphere station catalog endpoint `/v1/station/historical/synop-v1-1h/filter` and individually verified to return data — no "not allowed" 400), `findNearestStation` (haversine ≤ 15 km AND |Δelev| ≤ 300 m windows from CONFIG; stations with unknown elevation pass the window but lose ties), `fetchSnowgridDepth` (timeseries endpoint, `snow_depth` m→cm ×100 exact, latest non-null value, kind `analysis`) and `fetchSynop` (station endpoint, `schnee,nschnee,T`, latest non-null per parameter, kind `measured`). All requests are serialized through a module-level promise queue to respect the observed 429 rate limit. `deps.fetchJson` is injectable for tests.
- **Terminal & Test Outputs:**

```text
$ node --check js/api/geosphere.js
SYNTAX-OK

$ node --input-type=module (fixture smoke test)
SNOWGRID: {"depthCm":6,"timestamp":"2026-12-07T00:00+00:00","kind":"analysis"}
SYNOP: {"depthCm":null,"freshSnowCm":null,"temperatureC":-5.5,"timestamp":null,"kind":"measured"}
nearest @1000m: BRAND
nearest @2500m (elevation window excludes BRAND 1029): null
far away (Vienna area): null
stations count: 23
ALL OK

$ node --input-type=module (live API check)
LIVE SNOWGRID: {"depthCm":6,"timestamp":"2026-12-07T00:00+00:00","kind":"analysis"}
LIVE SYNOP 11304: {"depthCm":null,"freshSnowCm":null,"temperatureC":-4.4,"timestamp":null,"kind":"measured"}

$ node --input-type=module (8 concurrent SNOWGRID calls, queue serialization)
11, 7, 7, 1, 4, 6, 11, 9   (all succeeded, no 429)

$ npm test
tests 5 / pass 5 / fail 0
```

- **Discovered Anomalies/Edge Cases:** (1) The SYNOP fixture and live responses contain `null` for `schnee`/`nschnee` at the test coordinate's nearby stations (Brand reports temperature but no snow code in the queried window) — the parser preserves nulls and the snow module (T17) must fall through to SNOWGRID when `depthCm` is null. (2) `schnee`/`nschnee` are WMO code-table values (Table 3889/3870) already expressed in cm; verified live values (e.g. 69, 105, 130) are plausible cm depths, so no code→cm conversion is needed, but the values are sparse. (3) Several plausible station IDs (11064, 11245, 11455, 11050, 11450…) return HTTP 400 "not allowed" — only verified-accessible stations were added to the curated list. (4) A station-discovery endpoint does exist (`/filter`) and was used to source the list, contradicting the earlier research note that no discovery endpoint exists; the curated list is still required at runtime because the app must not call discovery on every refresh.