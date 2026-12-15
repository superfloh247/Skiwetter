# Task Spec: PLAN-32.8 - Fetcher retry/timeout/429 and client normalization unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(21 fetcher/API-client tests appended to `tests/core.test.js`;
  100/100 core tests pass, `npm test` 143 pass / 4 skipped / 0 fail)_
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

- **Implementation Details:**
  Appended a networking section to `tests/core.test.js` (the only file touched). New imports:
  `fetchJson`, `FetchHttpError`, `FetchTimeoutError` from `js/api/fetcher.js`;
  `fetchForecast`, `fetchElevation`, `normalizeForecast` from `js/api/openMeteo.js`;
  `fetchSnowgridDepth`, `fetchSynop`, `findNearestStation`, `SYNOP_STATIONS` from
  `js/api/geosphere.js`; `buildQuery`, `fetchSkiAreaData`, `OverpassUnavailableError` from
  `js/api/overpass.js`; `reverseGeocode` from `js/api/nominatim.js`; plus `loadFixture` and
  `makeFakeFetch` added to the existing `tests/helpers.js` import. Three local helpers were
  added: `responseLike(status, headers, body)` for fetcher-level responses the fake fetch
  factory does not need to build, `statusSequence(statuses, body)` for 500→500→200 routes, and
  `hangingFetch(calls)` which never resolves and rejects with an `AbortError` when the
  fetcher's `AbortController` signal fires — this exercises the timeout path without sleeping.
  Every test injects `fetchImpl`/`fetchJson` and a `sleepImpl` that only records the delays, so
  no real network and no real sleeping happens. The client tests feed the recorded fixtures
  (`open-meteo-forecast-best-match`, `open-meteo-elevation`,
  `geosphere-snowgrid-timeseries`, `geosphere-synop-station`, `nominatim-reverse`) and assert
  expected values derived from the fixture arrays themselves, never from resort or station
  names. Retry/backoff assertions use windows plus monotonic growth because the jitter is
  random; `Retry-After` is asserted exactly (2 s) and capped (30 s). Cache assertions use
  `makeFakeStorage()` and check the prefixed keys (`ski-cache-om-elev-…`,
  `ski-cache-nominatim-…`).

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js   # OK

$ node --test tests/core.test.js
✔ fetchJson returns parsed JSON on the first success (0.380875ms)
✔ fetchJson retries 5xx with exponential backoff (0.199375ms)
✔ fetchJson honours Retry-After on 429 (0.204625ms)
✔ fetchJson does not retry non-retryable 4xx (0.257042ms)
✔ fetchJson throws FetchTimeoutError when the request aborts (18.614292ms)
✔ fetchJson gives up after maxRetries and throws the last error (0.282208ms)
✔ fetchJson respects injected timeoutMs and maxRetries (0.096209ms)
✔ normalizeForecast maps hourly and daily arrays into the internal model (4.029583ms)
✔ fetchForecast falls back through the model list (0.444834ms)
✔ fetchForecast throws the last error when every model fails (0.14425ms)
✔ fetchElevation returns the first elevation value and caches it (0.580459ms)
✔ fetchSnowgridDepth converts metres to centimetres and picks the latest non-null value (0.650417ms)
✔ fetchSnowgridDepth throws when the response has no values (0.107084ms)
✔ fetchSynop preserves null observations instead of inventing zeros (0.579667ms)
✔ SYNOP_STATIONS is frozen and every entry has id, name, lat, lon (0.085333ms)
✔ findNearestStation applies the distance and elevation windows (0.129208ms)
✔ buildQuery includes all ski-area selectors and the rounded radius (0.058208ms)
✔ fetchSkiAreaData tries instances in order and returns elements (0.138792ms)
✔ fetchSkiAreaData throws OverpassUnavailableError when all instances fail (0.160208ms)
✔ reverseGeocode parses the address and returns null on failure (0.63125ms)
✔ reverseGeocode dedupes concurrent identical requests (0.147458ms)
ℹ tests 100
ℹ pass 100
ℹ fail 0
ℹ skipped 0
ℹ duration_ms 141.397459

$ npm test
ℹ tests 147
ℹ pass 143
ℹ fail 0
ℹ skipped 4
ℹ duration_ms 106.641959
```

  The four skipped tests are the opt-in live tests in `tests/integration.test.js`
  (`SKI_LIVE_TESTS` not set). The suite finishes in ~0.1 s, confirming no real sleeping.

- **Discovered Anomalies/Edge Cases:**
  1. **`fetchSynop` timestamp is derived from snow values only.** The fixture
     `geosphere-synop-station.json` has all-null `schnee`/`nschnee` and a populated `T`, so
     `fetchSynop()` returns `timestamp: null` even though a temperature observation exists
     (`latestNonNull` is consulted for depth first, then fresh snow, never for temperature).
     My initial expectation (`timestamps[last]`) was wrong; the test now asserts the real
     behaviour and additionally verifies that a report carrying a snow value reports that
     value's own timestamp. REQ-TECH-06 holds: nothing is invented, but a temperature-only
     report cannot be age-checked by the snow module, which drops readings without a
     timestamp.
  2. **`Retry-After` overrides the exponential backoff.** `fetchJson()` stores
     `lastError.retryAfterMs` in `nextDelay` and uses it for the following attempt instead of
     the 1 s/2 s base, so the backoff-window assertion only applies to 5xx retries. This
     behaviour exists in the current implementation and is asserted exactly.
  3. **Elevation response shape.** The live endpoint answers `{"elevation": [1189.0]}`;
     `fetchElevation()` now unwraps an array (and accepts a plain number) before the
     `typeof elevation !== 'number'` guard, so the fixture parses to `1189`. The earlier
     parser returned the array itself and threw "Open-Meteo elevation response missing
     elevation value"; the current code no longer has that defect, so the fixture-driven test
     passes without any test-side workaround.
  4. **Timeout path costs ~18 ms.** `hangingFetch()` never resolves, so the abort timer really
     fires; with `timeoutMs: 5` and `maxRetries: 1` the test takes ~18 ms (two timeouts plus a
     simulated sleep). This is the only test that uses real timers.
  5. **`buildQuery()` rounds the radius.** Passing `2500.6` yields `around:2501,`, so the
     assertion uses the rounded value rather than the configured `2500`.
  6. **`fetchSkiAreaData()` treats a missing `elements` array as a failed instance**, so the
     error message lists every instance URL even when the failure is a malformed body rather
     than an HTTP error.
  7. **`normalizeForecast({})` yields `{ timezone: 'auto', hourly: [], daily: [] }`** — missing
     provider arrays degrade to empty lists instead of throwing, which the test pins down.
  8. **GeoSphere requests are serialized through a module-level queue** (`enqueue()`), which is
     invisible to these tests because each client call is injected; the queue is not observable
     through the injected `fetchJson` seam and is therefore not asserted here.
