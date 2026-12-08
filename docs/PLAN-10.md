# Task Spec: PLAN-10 - Open-Meteo client

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `js/api/openMeteo.js`
- **Prerequisites:** PLAN-08

## 2. Context Isolation Boundary

- **Inbound Signals:** `{ lat, lon, elevation }` for elevation; `{ lat, lon, elevation, days }` for forecast; injected `fetchJson`.
- **Outbound Signals:** `number` elevation (m); normalized forecast object `{ timezone, hourly: [{ time, temperature, snowfallCm, snowfallHeightM, freezingLevelM, weatherCode, snowDepthM }], daily: [{ date, tMin, tMax, snowfallSumCm }] }`.
- **Crucial Symbols to Reference:** `fetchElevation(lat, lon, deps)`, `fetchForecast({ lat, lon, elevation, days }, deps)`, `CONFIG.endpoints.openMeteoForecast/openMeteoElevation`, model fallback chain `['best_match', 'icon_d2', 'icon_eu']`.

## 3. Atomic Execution Instructions

1. Elevation: GET `v1/elevation?latitude=&longitude=` → first array element (fixture: `tests/fixtures/open-meteo-elevation.json`).
2. Forecast: request hourly `temperature_2m,snowfall,snowfall_height,freezing_level_height,weather_code,snow_depth` + daily `temperature_2m_min,temperature_2m_max,snowfall_sum`, `timezone=auto`, `forecast_days=7`, `elevation={elevation}` (verified params; `snowfall_cm` and daily `freezing_level_height` are INVALID — never request them).
3. Model fallback: try `best_match`; on failure try `icon_d2`, then `icon_eu`; on total failure throw (caller uses cache).
4. Normalize units: snowfall already cm; `snow_depth` m → keep m in raw model, convert in snow.js; hourly `time` values are local ISO strings (timezone=auto).
5. Cache elevation lookups 30 days via cache.js (key includes rounded coords).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function fetchElevation(lat, lon, deps = {}) { /* ... */ }
export async function fetchForecast(params, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/api/openMeteo.js`
- [ ] **Behavioral Assertion:** Mocked test using `tests/fixtures/open-meteo-forecast-best-match.json` returns normalized model with 7 daily entries and hourly snowfall in cm (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_