# Task Spec: PLAN-10 - Open-Meteo client

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created `js/api/openMeteo.js` with `fetchElevation(lat, lon, deps)` (30-day cache keyed on coords rounded to 3 decimals, takes first array element per the verified response shape) and `fetchForecast({lat, lon, elevation, days}, deps)` building the URL with hourly `temperature_2m,snowfall,snowfall_height,freezing_level_height,weather_code,snow_depth`, daily `temperature_2m_min,temperature_2m_max,snowfall_sum`, `timezone=auto`, `forecast_days`, `elevation` (rounded, omitted when not finite) and `models` parameter; tries `best_match` → `icon_d2` → `icon_eu` and throws only after all fail. `normalizeForecast(raw)` maps to the internal model (`snowfallCm` kept in cm, `snowDepthM` kept in m for downstream conversion, hourly local ISO times). Invalid params (`snowfall_cm`, daily freezing level) are never requested.
- **Terminal & Test Outputs:**

```text
$ node --check js/api/openMeteo.js
(no errors)
$ node --input-type=module -e "…normalize fixture…"
timezone: Europe/Vienna hourly: 24 daily: 7
daily[0]: {"date":"2026-12-08","tMin":-2.9,"tMax":1.7,"snowfallSumCm":0}
hourly[0]: {"time":"2026-12-08T00:00","temperature":-0.2,"snowfallCm":0,"snowfallHeightM":1160,"freezingLevelM":2190,"weatherCode":0,"snowDepthM":0.05}
```

- **Discovered Anomalies/Edge Cases:** The recorded best_match fixture contains 24 hourly entries (short recording window); normalization handles arbitrary lengths. Full mocked test scheduled in the core test task.