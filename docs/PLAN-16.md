# Task Spec: PLAN-16 - Forecast processing and aggregation

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Implemented `js/core/forecast.js`. `processForecast(raw)` groups the normalized hourly entries by local day (from the `time` ISO prefix), then per day: min/max from provider daily values, `snowfallCm` from `aggregateDailySnowfall` (authoritative hourly sum, rounded to 0.1 cm — the provider daily `snowfall_sum` is deliberately not used, REQ-FC-03), `freezingLevelM` from `medianFreezingLevel` (median of hourly `freezing_level_height`, null when absent), and `morning`/`afternoon` icons from `windowIcon(hourly, 6, 12)` / `windowIcon(hourly, 12, 18)`. `windowIcon` selects the most severe WMO group in the window using the frozen `WEATHER_SEVERITY` rank table (thunderstorm 8 > snow 7 > rain 6 > fog 5 > overcast 4 > cloudy 3 > partlyCloudy 2 > mostlySunny 1 > sunny 0), tie-broken toward the window middle; it returns `{code, labelKey}` with `weather.<group>` i18n keys resolved by the UI. `weatherGroup(code)` maps WMO codes: 0 sunny, 1 mostlySunny, 2 partlyCloudy, 3 overcast, 45/48 fog, 51–67 rain (incl. sleet), 71–77 snow, 80–82 rain showers, 85/86 snow showers, 95–99 thunderstorm; unknown codes yield null. `freshSnowWindowCm(hourly, fromIso, hours)` sums hourly snowfall from a start timestamp over 24/72 h and rounds to integer cm for the favorite cards. Window matching is by local hour-of-day parsed from the provider's local ISO timestamps, so DST transitions need no special handling (REQ-FC-05); missing hours simply do not contribute.
- **Terminal & Test Outputs:**

```text
$ node --check js/core/forecast.js
(no output — syntax OK)

$ npm test
ℹ tests 5
ℹ pass 5
ℹ fail 0

Fixture check (open-meteo-forecast-best-match.json via normalizeForecast):
7 daily entries; day 1: tMin -2.9, tMax 1.7, snowfallCm 0, freezingLevelM 1690,
morning/afternoon {code:3, labelKey:'weather.overcast'}; days without hourly
coverage: freezingLevelM null, icons null (No data path)
weatherGroup mapping: 0→sunny, 3→overcast, 45→fog, 61→rain, 73→snow, 81→rain,
86→snow, 95/99→thunderstorm, null→null

Synthetic check (2 full days, snow 12:00–15:00 on day 2, wrong daily sum 99):
day 2 snowfallCm 7.5 (hourly authoritative, daily sum ignored), afternoon icon
{code:73, labelKey:'weather.snow'}, freezing median 1615 on day 1,
freshSnowWindowCm 24h=0, 72h=8 (rounded from 7.5)
```

- **Discovered Anomalies/Edge Cases:** (1) The recorded forecast fixture only contains 24 hourly entries (one day) while the daily array has 7 entries; days without hourly coverage correctly produce null freezing level and null icons — the "No data" path — which matches SPEC REQ-FC-04. (2) `new Date('2026-12-08T00:00')` parses as local time in Node and browsers alike, so window comparisons are consistent without timezone math; the provider's `timezone=auto` guarantees local ISO strings. (3) Rain is structurally excluded from snowfall because the provider's `snowfall` variable is snow-only (REQ-FC-03); no conversion logic was needed since only water-equivalent fallbacks would require it.