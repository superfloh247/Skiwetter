# Task Spec: PLAN-32.8 - Fetcher retry/timeout/429 and client normalization unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending fetcher retry/timeout/429 and API client normalization cases to `tests/core.test.js`)_
- **Target File:** `tests/core.test.js` (append the networking/client tests)
- **Prerequisites:** PLAN-31.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `makeFakeFetch(routes)` from `tests/helpers.js` (route
  entries with `status`, `headers`, `body`), injected `sleepImpl`, `timeoutMs`,
  `maxRetries`; recorded fixtures `open-meteo-forecast-best-match.json`,
  `open-meteo-elevation.json`, `geosphere-synop-station.json`,
  `geosphere-snowgrid-timeseries.json`, `nominatim-reverse.json`,
  `overpass-stations.json`.
- **Outbound Signals (Outputs):** `node:test` cases asserting `fetchJson()` retry/timeout
  semantics and the normalization/parsing of every API client; no production code changes.
- **Crucial Symbols to Reference:** `fetchJson`, `FetchHttpError`, `FetchTimeoutError`,
  `fetchForecast`, `fetchElevation`, `normalizeForecast`, `fetchSnowgridDepth`,
  `fetchSynop`, `SYNOP_STATIONS`, `findNearestStation`, `buildQuery`,
  `fetchSkiAreaData`, `OverpassUnavailableError`, `reverseGeocode`, `loadFixture`,
  `makeFakeFetch`, `CONFIG.endpoints`, `CONFIG.timeoutMs`, `CONFIG.maxRetries`.

## 3. Atomic Execution Instructions

1. Append a networking section to `tests/core.test.js` importing `../js/api/fetcher.js`,
   `../js/api/openMeteo.js`, `../js/api/geosphere.js`, `../js/api/overpass.js`,
   `../js/api/nominatim.js` and `../js/config.js`.
2. Add test **"fetchJson returns parsed JSON on the first success"**: assert the parsed
   body and exactly one recorded call.
3. Add test **"fetchJson retries 5xx with exponential backoff"**: routes returning 500,
   500, then 200; assert three calls and that `sleepImpl` received increasing delays
   (first ≈ 1000 ms + jitter, second ≈ 2000 ms + jitter) — assert monotonic growth rather
   than exact values since jitter is random.
4. Add test **"fetchJson honours Retry-After on 429"**: route returning
   `{ status: 429, headers: { 'Retry-After': '2' } }` then 200; assert the first
   `sleepImpl` delay is ≈ 2000 ms and capped at 30000 ms for a large header value.
5. Add test **"fetchJson does not retry non-retryable 4xx"**: route returning 404; assert
   exactly one call and that a `FetchHttpError` with `status === 404` is thrown.
6. Add test **"fetchJson throws FetchTimeoutError when the request aborts"**: inject a
   `fetchImpl` that waits longer than `timeoutMs` and honours `signal`; assert
   `FetchTimeoutError` after `maxRetries + 1` attempts.
7. Add test **"fetchJson gives up after maxRetries and throws the last error"**: all
   attempts fail with a network error; assert `CONFIG.maxRetries + 1` calls and a thrown
   error.
8. Add test **"fetchJson respects injected timeoutMs and maxRetries"**: pass
   `timeoutMs: 50`, `maxRetries: 0`; assert exactly one call.
9. Add test **"normalizeForecast maps hourly and daily arrays into the internal model"**:
   feed `loadFixture('open-meteo-forecast-best-match')`; assert hourly entries expose
   `time`, `temperature`, `snowfallCm`, `snowfallHeightM`, `freezingLevelM`,
   `weatherCode`, `snowDepthM`, and daily entries expose `date`, `tMin`, `tMax`,
   `snowfallSumCm`, with lengths matching the fixture arrays.
10. Add test **"fetchForecast falls back through the model list"**: inject a `fetchJson`
    that fails for the first requested `models` query parameter and succeeds for the next;
    assert more than one call and that the returned object is normalized.
11. Add test **"fetchForecast throws the last error when every model fails"**: all
    `fetchJson` calls throw; assert rejection and that no partial data is returned.
12. Add test **"fetchElevation returns the first elevation value and caches it"**: feed
    `loadFixture('open-meteo-elevation')`; assert the returned number is `1189` and a
    second call with the same injected storage performs no additional fetch.
13. Add test **"fetchSnowgridDepth converts metres to centimetres and picks the latest
    non-null value"**: feed `loadFixture('geosphere-snowgrid-timeseries')`; assert
    `depthCm` equals the last numeric `snow_depth` value × 100 (rounded to one decimal) and
    `timestamp` is the matching entry from `timestamps`.
14. Add test **"fetchSnowgridDepth throws when the response has no values"**: feed a body
    with empty `data`; assert rejection.
15. Add test **"fetchSynop preserves null observations instead of inventing zeros"**: feed
    `loadFixture('geosphere-synop-station')`; assert `depthCm`, `freshSnowCm`,
    `temperatureC` match the latest non-null values and that a response with all-null
    arrays yields `depthCm === null`.
16. Add test **"SYNOP_STATIONS is frozen and every entry has id, name, lat, lon"**: assert
    `Object.isFrozen(SYNOP_STATIONS)` and that each entry has finite `lat`/`lon`.
17. Add test **"findNearestStation applies the distance and elevation windows"**: assert a
    station 20 km away is rejected, a station within 15 km but 400 m elevation difference
    is rejected, and a qualifying station is returned; use synthetic station lists.
18. Add test **"buildQuery includes all ski-area selectors and the rounded radius"**:
    assert the query string contains `landuse"="winter_sports"`,
    `piste:type"="downhill"`, `way["aerialway"]`, `node["aerialway"]` and
    `around:2500,` for the default radius.
19. Add test **"fetchSkiAreaData tries instances in order and returns elements"**: inject a
    `fetchJson` that fails for the first instance URL and succeeds for the second; assert
    two calls and the returned elements array.
20. Add test **"fetchSkiAreaData throws OverpassUnavailableError when all instances fail"**:
    assert the error type and that the message lists every instance URL.
21. Add test **"reverseGeocode parses the address and returns null on failure"**: feed
    `loadFixture('nominatim-reverse')` and assert `locality`, `region`, `country` and
    `displayName`; then make the fetch throw and assert `null` with nothing cached.
22. Add test **"reverseGeocode dedupes concurrent identical requests"**: call it twice in
    parallel with the same coordinate; assert only one fetch call occurred.

Global invariants: no real network; injected `fetchJson`/`fetchImpl` everywhere; delays are
simulated via `sleepImpl` so tests stay fast.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { fetchJson, FetchHttpError, FetchTimeoutError } from '../js/api/fetcher.js';
import { fetchForecast, fetchElevation, normalizeForecast } from '../js/api/openMeteo.js';
import { fetchSnowgridDepth, fetchSynop, SYNOP_STATIONS, findNearestStation } from '../js/api/geosphere.js';
import { buildQuery, fetchSkiAreaData, OverpassUnavailableError } from '../js/api/overpass.js';
import { reverseGeocode } from '../js/api/nominatim.js';
import { makeFakeFetch, loadFixture } from './helpers.js';
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-NET-01 holds — 8 s timeout, max 2 retries with backoff,
  Retry-After honoured, non-retryable 4xx thrown immediately; REQ-TECH-06 holds — no
  fabricated values from missing API data.
- [ ] **Regression Assertion:** `npm test` stays green and completes in a few seconds
  (no real sleeping).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
