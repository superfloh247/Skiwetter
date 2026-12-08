# Task Spec: PLAN-16 - Forecast processing and aggregation

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/core/forecast.js`
- **Prerequisites:** PLAN-10

## 2. Context Isolation Boundary

- **Inbound Signals:** Normalized forecast object from T10 (hourly + daily arrays with local ISO times).
- **Outbound Signals:** `ForecastDay[]` per SPEC §3.1 (date, tMin, tMax, snowfallCm, freezingLevelM, morning/afternoon `{ code, labelKey }`); `freshSnowWindowCm(hourly, fromIso, hours)` for 24 h/72 h card values.
- **Crucial Symbols to Reference:** `processForecast(rawForecast)` → `ForecastDay[]`, `aggregateDailySnowfall(hourly)`, `medianFreezingLevel(hourly)`, `windowIcon(hourly, startHour, endHour)`, `WEATHER_SEVERITY` (ordered WMO code groups), `freshSnowWindowCm`.

## 3. Atomic Execution Instructions

1. Daily min/max/snowfallSum from provider daily values (already elevation-corrected); daily snowfall cross-check: sum of hourly snowfall for the local day must equal `snowfall_sum` within rounding — use hourly sum as authoritative (REQ-FC-03).
2. Freezing level: median of hourly `freezing_level_height` over 06:00–18:00 local; null when no hourly values; label key `forecast.freezingLevel` (Nullgradgrenze) — never "snow line" (REQ-FC-04).
3. Morning window 06:00–12:00, afternoon 12:00–18:00 local; icon = most severe WMO code in window per `WEATHER_SEVERITY` order: thunderstorm > snow > sleet/rain > fog > overcast > cloudy > partly cloudy > mostly sunny > sunny (REQ-FC-05).
4. WMO code → group mapping table (0/1 sunny-ish, 2 partly, 3 overcast, 45/48 fog, 51-67 rain, 71-77 snow, 80-82 rain showers, 85/86 snow showers, 95-99 thunderstorm).
5. `freshSnowWindowCm(hourly, fromIso, 24|72)`: sum hourly snowfall from now; round to integer cm.
6. DST: hourly `time` strings are local (timezone=auto) — window matching is by local hour-of-day, so DST transitions need no special handling; missing hours simply don't contribute (REQ-FC-05).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function processForecast(raw) { /* returns ForecastDay[] */ }
export function freshSnowWindowCm(hourly, fromIso, hours) { /* ... */ }
export const WEATHER_SEVERITY = Object.freeze({ /* wmoGroup -> rank */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/forecast.js`
- [ ] **Behavioral Assertion:** Mocked tests using `tests/fixtures/open-meteo-forecast-best-match.json`: 7 days out; snowfall sums in cm; freezing level median; morning/afternoon icons by severity; rain never counted as snow (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_