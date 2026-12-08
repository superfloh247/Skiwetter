# Task Spec: PLAN-17 - Snow source selection and staleness

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/core/snow.js`
- **Prerequisites:** PLAN-10, PLAN-11

## 2. Context Isolation Boundary

- **Inbound Signals:** `Station[]`, injected clients (`fetchSynop`, `fetchSnowgridDepth`, `fetchForecast` for snow_depth), injected clock, cache.
- **Outbound Signals:** Per station: `SnowReading | { stale: SnowReading } | null` with `kind`, `source`, `timestamp`, `depthCm`.
- **Crucial Symbols to Reference:** `fetchStationSnow(station, deps)` → `SnowReading|null`, `isFresh(reading, kind, now)`, `SOURCE_LABELS` (i18n keys), `CONFIG.thresholds.synopMaxAgeHours/snowgridMaxAgeHours/omSnowDepthMaxAgeHours`.

## 3. Atomic Execution Instructions

1. Priority chain (REQ-SNOW-01): nearest qualifying SYNOP (via T11 `findNearestStation`) → SNOWGRID at station coordinate → Open-Meteo hourly `snow_depth` at station coordinate+elevation.
2. Freshness per kind (REQ-SNOW-03): SYNOP < 3 h, SNOWGRID < 36 h, Open-Meteo < 24 h; stale readings returned flagged `stale: true` with age; nothing fresh → null ("No data").
3. Unit conversions: SNOWGRID m→cm ×100, Open-Meteo snow_depth m→cm ×100 (exact, no estimation); SYNOP already cm.
4. Cache per station per source with TTLs from CONFIG (snow 1 h, model 3 h).
5. Clock injectable for deterministic staleness tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function fetchStationSnow(station, deps = {}) {
  // returns { reading: SnowReading|null, stale: boolean }
}
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/snow.js`
- [ ] **Behavioral Assertion:** Mocked tests: SYNOP fresh wins; SYNOP stale → SNOWGRID analysis; all stale → stale label; all missing → null; m→cm exact (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/core/snow.js` exporting `fetchStationSnow(station, deps)` returning `{ reading, stale }`. The priority chain (REQ-SNOW-01) tries: (1) nearest qualifying SYNOP station via injected `findNearestStation` + `fetchSynop` (kind `measured`, source = station name, freshness threshold `synopMaxAgeHours` = 3 h); (2) SNOWGRID analysis via `fetchSnowgridDepth` at the station coordinate (kind `analysis`, source `SNOWGRID-CL`, threshold 36 h); (3) Open-Meteo hourly `snowDepthM` via `fetchForecast({days:1})`, taking the latest non-null value ×100 (kind `modelled`, source `Open-Meteo`, threshold 24 h). Each source result is cached per station/source with keys `snow-synop-{id}`, `snow-snowgrid-{lat3}-{lon3}`, `snow-om-{lat3}-{lon3}-{ele}` and TTLs from CONFIG (snow 1 h, model 3 h). The first fresh candidate is returned; if none is fresh, the best (first) candidate is returned flagged `stale: true` with `ageHours`; if all sources are missing, `{ reading: null, stale: false }` ("No data"). Also exports `SOURCE_LABELS` (i18n keys `snow.source.synop/snowgrid/openMeteo`) and `isFresh(reading, maxAgeHours, now)`. All dependencies (clock, storage, API clients) are injectable for deterministic tests.
- **Terminal & Test Outputs:**

```text
$ node --check js/core/snow.js
SYNTAX-OK

$ npm test
ℹ tests 5
ℹ pass 5
ℹ fail 0
ℹ duration_ms 79.292083

$ node --input-type=module  (behavioral scenarios, mocked deps, now = 2026-12-08T12:00 local)
synop-fresh:   {"reading":{"depthCm":120,"kind":"measured","timestamp":"2026-12-08T10:00"},"stale":false}
synop-stale:   {"reading":{"depthCm":110.5,"kind":"analysis","source":"SNOWGRID-CL","timestamp":"2026-12-08T06:00"},"stale":false}
all-stale:     {"reading":{"depthCm":120,"kind":"measured","timestamp":"2026-12-05T07:00","stale":true,"ageHours":77},"stale":true}
all-missing:   {"reading":null,"stale":false}
om-modelled:   {"reading":{"depthCm":123.4,"kind":"modelled","source":"Open-Meteo","timestamp":"2026-12-08T11:00"},"stale":false}

$ isFresh boundary checks (threshold 3 h, now = 2026-12-08T12:00 local)
2h: true | 3h exactly: true | 3h+1s: false | 4h: false
```

- **Discovered Anomalies/Edge Cases:** (1) `deps.now` was initially called as a function while tests pass a number — added `resolveNow(deps)` accepting either a function or a number. (2) `js/core/cache.js` calls `deps.now()` as a function, so a `cacheDeps(deps)` helper normalizes the clock to a function for all cacheGet/cacheSet calls. (3) Fixture timestamps are naive local ISO strings, so boundary tests use exact-threshold semantics (`<=` comparison) with a consistent local-time `now`. (4) The station object shape uses `station.coordinate.lat/lon` (matching stations.js output); an early ad-hoc test used a flat shape and failed, confirming the contract.