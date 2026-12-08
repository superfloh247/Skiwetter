# Task Spec: PLAN-17 - Snow source selection and staleness

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_