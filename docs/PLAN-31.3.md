# Task Spec: PLAN-31.3 - Mocked forecast + snow pipeline at the fixed test coordinate

_Subtask of Task 31 (registry: `docs/PLAN-31.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(weather-pipeline section appended to `tests/integration.test.js`; 19/19 integration tests and 24/24 `npm test` pass)_
- **Target File:** `tests/integration.test.js` (append the weather-pipeline tests)
- **Prerequisites:** PLAN-31.1, PLAN-31.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `tests/fixtures/open-meteo-forecast-best-match.json`
  (24 hourly entries starting `2026-12-08T00:00`, hourly keys `temperature_2m`,
  `snowfall`, `snowfall_height`, `freezing_level_height`, `weather_code`, `snow_depth`;
  daily keys `time`, `temperature_2m_min`, `temperature_2m_max`, `snowfall_sum`),
  `tests/fixtures/geosphere-synop-station.json` and
  `tests/fixtures/geosphere-snowgrid-timeseries.json` (both `{ timestamps, datapoints }`),
  injected `fetchForecast`, `fetchSynop`, `fetchSnowgridDepth`, `findNearestStation`,
  `storage`, `now`.
- **Outbound Signals (Outputs):** `node:test` cases covering `refreshFavorite()` end to
  end with mocked sources; no production code changes.
- **Crucial Symbols to Reference:** `refreshFavorite`, `refreshAll`, `_resetRefreshState`,
  `fetchStationSnow`, `isFresh`, `SOURCE_LABELS`, `processForecast`,
  `aggregateDailySnowfall`, `normalizeForecast`, `freshSnowWindowCm`, `loadFixture`,
  `makeFakeStorage`, `makeFakeClock`.

## 3. Atomic Execution Instructions

1. Append a weather-pipeline section to `tests/integration.test.js` importing
   `../js/core/refresh.js`, `../js/core/snow.js`, `../js/core/forecast.js`,
   `../js/api/openMeteo.js`.
2. Define a `stationFixture` object matching the Station shape produced by
   `js/core/stations.js`: `{ id: 'osm-1', name: null, coordinate: { lat, lon },
   elevation: 1189, elevationSource: 'open-meteo', osmNodeId: 1, isTerminal: true,
   stationType: null, nameGenerated: false, manuallyAdjusted: false }` using
   `TEST_COORDINATE`.
3. Define `weatherDeps(overrides)` supplying: `fetchForecast` returning
   `normalizeForecast(loadFixture('open-meteo-forecast-best-match'))`;
   `fetchSynop` returning `{ depthCm: 42, timestamp: '2026-12-08T11:00:00Z' }`;
   `fetchSnowgridDepth` returning `{ depthCm: 35, timestamp: '2026-12-08T09:00:00Z' }`;
   `findNearestStation` returning a fixed SYNOP entry `{ id: '11704', name: 'Teststation' }`
   or `null` depending on the scenario; `storage`, `now` from the helpers.
4. Add test **"refreshFavorite returns per-station forecast days and a snow reading"**:
   assert `result.forecastDays[0].days.length` equals the fixture's daily entry count,
   `result.snowReadings[0].reading.kind === 'measured'`,
   `result.snowReadings[0].stale === false`, `result.errors.length === 0`,
   `result.hourly` is the normalized hourly array, and `result.favoriteId` matches.
5. Add test **"snow chain prefers measured over analysis and modelled"**: with all three
   sources available assert `kind === 'measured'`; with `findNearestStation` returning
   `null` assert `kind === 'analysis'`; with SYNOP and SNOWGRID failing (throwing) assert
   `kind === 'modelled'` and `source === 'Open-Meteo'`.
6. Add test **"no snow source yields reading null without fabricating data"**: all three
   sources throw; assert `{ reading: null, stale: false }`.
7. Add test **"stale readings are flagged, not hidden"**: set the clock 5 hours after a
   SYNOP timestamp (`synopMaxAgeHours: 3`) while SNOWGRID is fresh; assert the fresh
   analysis reading wins; then set the clock 40 hours ahead so every source exceeds its
   threshold and assert `stale === true`, `reading.stale === true` and
   `typeof reading.ageHours === 'number'`.
8. Add test **"snow depth metres are converted to centimetres"**: feed a raw Open-Meteo
   forecast whose `snow_depth` is `0.35` and assert the modelled reading reports
   `depthCm === 35` (via `fetchStationSnow` with only the forecast source available).
9. Add test **"daily snowfall is aggregated from hourly values"**: assert
   `processForecast(fixture).map(d => d.snowfallCm)` equals the sum of the fixture's
   hourly `snowfall` values grouped by local day, and that the value is rounded to one
   decimal.
10. Add test **"morning and afternoon icons come from the most severe window group"**:
    craft a synthetic normalized hourly array with codes for clear, snow, fog and rain in
    the 06–12 and 12–18 windows; assert `processForecast` picks the severe group and that
    `morning.labelKey` and `afternoon.labelKey` are `weather.<group>` keys present in both
    dictionaries (import `de` and `en` from `../js/i18n/de.js` / `../js/i18n/en.js` and
    assert the keys exist in both).
11. Add test **"fresh snow windows sum 24 h and 72 h correctly"**: use a synthetic hourly
    array spanning 3 days; assert `freshSnowWindowCm(hourly, fromIso, 24)` and
    `freshSnowWindowCm(hourly, fromIso, 72)` match hand-computed sums and exclude hours
    outside the window.
12. Add test **"refreshFavorite records per-station errors independently"**: give one
    station a failing forecast source and a working snow source; assert
    `forecastDays[0].days === null`, one `errors` entry with `type === 'forecast'`, and
    the snow reading still present.
13. Add test **"refreshAll refreshes favorites without concurrent overlap"**: call
    `refreshAll` on two favorites and assert both results arrive; then call
    `refreshFavorite` twice for the same favorite id while the first promise is pending
    and assert the injected `fetchForecast` was called once for that favorite (call the
    module's `_resetRefreshState()` between tests to keep them independent).

Global invariants: no network access; never assert on absolute weather values that are
not derived from fixture data; keep the mocked suite deterministic.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { refreshFavorite, refreshAll, _resetRefreshState } from '../js/core/refresh.js';
import { fetchStationSnow, isFresh, SOURCE_LABELS } from '../js/core/snow.js';
import { processForecast, freshSnowWindowCm } from '../js/core/forecast.js';
import { normalizeForecast } from '../js/api/openMeteo.js';

function weatherDeps(overrides) { /* -> { fetchForecast, fetchSynop, fetchSnowgridDepth, findNearestStation, storage, now } */ }
const stationFixture = { /* Station shape from js/core/stations.js */ };
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/integration.test.js` and `npm test`
- [ ] **Behavioral Assertion:** the source-priority chain, staleness flagging, m→cm
  conversion and hourly-authoritative aggregation all pass deterministically with the
  recorded fixtures.
- [ ] **Regression Assertion:** `npm test` stays green; no test performs a real fetch.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a "Weather pipeline" section to `tests/integration.test.js` (no production code touched). New
  imports: `refreshFavorite`, `refreshAll`, `_resetRefreshState` from `js/core/refresh.js`;
  `fetchStationSnow`, `isFresh`, `SOURCE_LABELS` from `js/core/snow.js`; `processForecast`,
  `aggregateDailySnowfall`, `freshSnowWindowCm` from `js/core/forecast.js`; `normalizeForecast` from
  `js/api/openMeteo.js`; and the `de`/`en` default-export dictionaries from `js/i18n/de.js` /
  `js/i18n/en.js` for label-key assertions. Two fixtures drive the section: `stationFixture` (Station
  shape at `TEST_COORDINATE`, `elevation: 1189`, `elevationSource: 'open-meteo'`, `isTerminal: true`,
  `id: 'osm-1'`) and `stationFixtureB` (a second station offset to `47.15050, 9.77050`) for multi-station
  favorites. `weatherDeps(overrides)` builds a fresh harness per scenario with a `makeFakeClock` starting
  at `2026-12-08T12:00:00Z`, a `makeFakeStorage()`, and injected sources: `fetchForecast` returning
  `normalizeForecast(loadFixture('open-meteo-forecast-best-match'))`, `fetchSynop` returning
  `{ depthCm: 42, timestamp: '2026-12-08T11:00:00Z' }`, `fetchSnowgridDepth` returning
  `{ depthCm: 35, timestamp: '2026-12-08T09:00:00Z' }` and `findNearestStation` returning
  `{ id: '11704', name: 'Teststation' }`; every override is spread last so a scenario can swap one source
  for a throwing implementation. A local `rawSnowDepthForecast(depthM, time)` helper produces a minimal raw
  Open-Meteo payload for the m→cm test. Eleven `node:test` cases were added: the `refreshFavorite` result
  shape (day count derived from the fixture's `daily.time.length`, `hourly` deep-equal to the normalized
  hourly array, `favoriteId`, zero errors), the SYNOP → SNOWGRID → Open-Meteo priority chain (including the
  `SOURCE_LABELS` kind→i18n-key mapping), the `{ reading: null, stale: false }` no-fabrication case,
  staleness flagging (SYNOP aged past `synopMaxAgeHours: 3` loses to fresh SNOWGRID; at 40 h every source
  exceeds its threshold so the highest-priority reading is kept with `stale: true` and
  `ageHours === 40`, plus direct `isFresh` checks), the `0.35 m → 35 cm` conversion, hourly-authoritative
  daily snowfall aggregation (expected sums recomputed from the fixture's hourly `snowfall` values grouped
  by local day, deliberately *not* the provider's `snowfall_sum`, and a fractional case proving the
  one-decimal rounding), morning/afternoon severity icons (synthetic codes `0,0,3,45,71,0,51,3,0,95`:
  morning picks snow `71`, afternoon picks rain `51`, the 19:00 thunderstorm stays outside both windows,
  and both `weather.snow` / `weather.rain` keys exist in `de` and `en`), 24 h / 72 h fresh-snow windows
  with hand-computed sums and an empty-array case, per-station error independence (station A's forecast
  throws, its `days` become `null`, exactly one `errors` entry of type `forecast`, both snow readings
  survive), and the `refreshAll` overlap guard (two favorites resolve concurrently; a second `refreshAll`
  for the same favorite id while the first is gated returns the identical result object and fetches once;
  after completion a third refresh fetches again). `_resetRefreshState()` is called before the
  refresh-orchestration tests so the module-level in-flight map never leaks.

- **Terminal & Test Outputs:**

```text
$ node --check tests/integration.test.js
SYNTAX OK

$ node --test tests/integration.test.js
✔ identifyResort finds one candidate at the fixed coordinate (2.817208ms)
✔ identifyResort caches the result for 30 days (1.028417ms)
✔ identifyResort expands the radius once when the first query is empty (0.265875ms)
✔ clusterComponents keeps distant stations in separate components (0.411833ms)
✔ scoreCandidate rewards area containment and decays with distance (0.092791ms)
✔ detectStations resolves elevation from the injected source (0.549167ms)
✔ detectStations keeps OSM ele when present (0.191042ms)
✔ filterRelevantStations excludes non-passenger aerialways (0.057167ms)
✔ attachStationsToLifts marks way endpoints (0.093667ms)
✔ refreshFavorite returns per-station forecast days and a snow reading (1.70225ms)
✔ snow chain prefers measured over analysis and modelled (4.270334ms)
✔ no snow source yields reading null without fabricating data (0.204041ms)
✔ stale readings are flagged, not hidden (0.410958ms)
✔ snow depth metres are converted to centimetres (0.12825ms)
✔ daily snowfall is aggregated from hourly values (0.215708ms)
✔ morning and afternoon icons come from the most severe window group (0.090333ms)
✔ fresh snow windows sum 24 h and 72 h correctly (0.088916ms)
✔ refreshFavorite records per-station errors independently (0.301291ms)
✔ refreshAll refreshes favorites without concurrent overlap (0.554958ms)
ℹ tests 19
ℹ suites 0
ℹ pass 19
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 96.773292

$ npm test
> skiwetter@1.0.0 test
> node --test tests/*.test.js

i18n: 55 key(s) not yet referenced in app sources
✔ de and en have identical key sets (0.777708ms)
✔ no empty or whitespace-only values in either dictionary (0.207042ms)
✔ every dictionary key is referenced in app sources (10.124ms)
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS (1.321417ms)
✔ index.html has no literal user-visible text outside data-i18n mechanism (0.242875ms)
✔ identifyResort finds one candidate at the fixed coordinate (1.491084ms)
✔ identifyResort caches the result for 30 days (0.599375ms)
✔ identifyResort expands the radius once when the first query is empty (0.25575ms)
✔ clusterComponents keeps distant stations in separate components (0.226334ms)
✔ scoreCandidate rewards area containment and decays with distance (0.094458ms)
✔ detectStations resolves elevation from the injected source (0.529125ms)
✔ detectStations keeps OSM ele when present (0.187167ms)
✔ filterRelevantStations excludes non-passenger aerialways (0.05775ms)
✔ attachStationsToLifts marks way endpoints (0.092291ms)
✔ refreshFavorite returns per-station forecast days and a snow reading (1.610458ms)
✔ snow chain prefers measured over analysis and modelled (1.546458ms)
✔ no snow source yields reading null without fabricating data (0.150292ms)
✔ stale readings are flagged, not hidden (0.291292ms)
✔ snow depth metres are converted to centimetres (0.104125ms)
✔ daily snowfall is aggregated from hourly values (0.197291ms)
✔ morning and afternoon icons come from the most severe window group (0.084958ms)
✔ fresh snow windows sum 24 h and 72 h correctly (0.082167ms)
✔ refreshFavorite records per-station errors independently (0.285917ms)
✔ refreshAll refreshes favorites without concurrent overlap (0.553625ms)
ℹ tests 24
ℹ suites 0
ℹ pass 24
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 79.604
```

- **Discovered Anomalies/Edge Cases:**
  1. **The overlap test initially failed (`2 !== 1`).** The spec asks that the injected `fetchForecast` be
     called once per favorite, but `fetchStationSnow` *also* calls the injected `fetchForecast` (with
     `days: 1`) to obtain the modelled `snow_depth`, so a naive call counter saw two calls per station.
     The implementation is correct — the snow chain legitimately reuses the forecast client — so the test
     was changed, not the code: the counter now records only `days === 7` forecast requests, which is the
     refresh path the guard is about.
  2. **Cache reuse across scenarios.** `fetchStationSnow` caches per station key
     (`snow-synop-<id>`, `snow-snowgrid-<lat3>-<lon3>`, `snow-om-<lat3>-<lon3>-<elevation>`). Each scenario
     therefore gets a fresh `makeFakeStorage()` from `weatherDeps()`; sharing one storage would make the
     first scenario's cached reading invisible to later ones.
  3. **`deps.now` accepts a function or a number.** `js/core/snow.js` normalizes it internally
     (`resolveNow` / `cacheDeps`), so passing `clock.now` works for both the freshness checks and the TTL
     cache; advancing the clock via `clock.set()` changes staleness without touching real time.
  4. **Fixture daily values are intentionally ignored.** The fixture's `daily.snowfall_sum` is
     `[0, 8.51, 10.97, 16.66, 0.28, 1.26, 0]` while its 24 hourly `snowfall` entries are all `0`, so
     `processForecast` reports `0` for the single covered day. The test asserts the hourly-authoritative
     sum (REQ-FC-03) and additionally records `normalized.daily[1].snowfallSumCm === 8.51` to prove the
     daily provider value is carried but never used as the day's snowfall.
  5. **Only one fixture day is covered.** The fixture has 7 daily entries but 24 hourly entries (one day),
     so days 2–7 aggregate to `0`; the loop asserts every day against the recomputed hourly sums rather
     than hardcoding a single value.
  6. **Pre-existing informational output:** `npm test` prints `i18n: 55 key(s) not yet referenced in app
     sources` from the i18n suite's audit (keys reserved for later UI tasks). It is not a failure and was
     already present before this subtask; no dictionary or UI file was touched.
