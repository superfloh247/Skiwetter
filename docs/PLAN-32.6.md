# Task Spec: PLAN-32.6 - Snow source priority, staleness and unit conversion unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(13 snow priority/staleness/conversion tests appended to `tests/core.test.js`; 63/63 core tests pass, `npm test` 106 pass / 4 skipped / 0 fail)_
- **Target File:** `tests/core.test.js` (append the snow tests)
- **Prerequisites:** PLAN-31.1, PLAN-32.5

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic Station objects; injected `findNearestStation`,
  `fetchSnowgridDepth`, `fetchSynop`, `fetchForecast`, `storage`, `now`; raw Open-Meteo
  forecast objects whose `hourly.snow_depth` is in metres.
- **Outbound Signals (Outputs):** `node:test` cases asserting `fetchStationSnow()` and
  `isFresh()`; no production code changes.
- **Crucial Symbols to Reference:** `fetchStationSnow`, `isFresh`, `SOURCE_LABELS`,
  `CONFIG.thresholds.synopMaxAgeHours`, `CONFIG.thresholds.snowgridMaxAgeHours`,
  `CONFIG.thresholds.omSnowDepthMaxAgeHours`, `CONFIG.ttl.snowHours`,
  `CONFIG.ttl.snowModelHours`, `CACHE_PREFIX`, `makeFakeStorage`, `makeFakeClock`.

## 3. Atomic Execution Instructions

1. Append a snow section to `tests/core.test.js` importing `../js/core/snow.js` and
   `../js/config.js`.
2. Add test **"fetchStationSnow prefers measured SYNOP over analysis and modelled"**: all
   three injected sources return fresh readings; assert `reading.kind === 'measured'`,
   `reading.source` equals the injected SYNOP station name, `stale === false`.
3. Add test **"fetchStationSnow falls back to SNOWGRID analysis when no SYNOP matches"**:
   `findNearestStation` returns `null`; assert `kind === 'analysis'` and
   `source === 'SNOWGRID-CL'`.
4. Add test **"fetchStationSnow falls back to Open-Meteo model when measured and analysis
   fail"**: `fetchSynop` and `fetchSnowgridDepth` throw; assert `kind === 'modelled'`,
   `source === 'Open-Meteo'`.
5. Add test **"fetchStationSnow converts snow depth metres to centimetres"**: injected
   `fetchForecast` returns a normalized-shaped object whose latest `snowDepthM` is `0.42`;
   assert the modelled reading has `depthCm === 42`.
6. Add test **"fetchStationSnow returns no reading when every source fails"**: all three
   throw; assert `{ reading: null, stale: false }` and that nothing is fabricated.
7. Add test **"isFresh applies per-kind age thresholds"**: assert `isFresh(reading, 3, now)`
   is true at 2 h and false at 4 h; assert `isFresh({ timestamp: null }, 3, now) === false`.
8. Add test **"stale readings are flagged with age instead of hidden"**: clock 5 h after a
   SYNOP timestamp while SNOWGRID is also stale (40 h); assert `stale === true`,
   `reading.stale === true`, `reading.kind === 'measured'` (highest priority wins when
   nothing is fresh) and `reading.ageHours === 5`.
9. Add test **"fresh lower-priority source beats a stale higher-priority source"**: SYNOP
   timestamp 5 h old (threshold 3 h), SNOWGRID timestamp 1 h old (threshold 36 h); assert
   `kind === 'analysis'` and `stale === false`.
10. Add test **"snow readings are cached per source key"**: call `fetchStationSnow` twice
    with the same deps and assert each injected fetch function was called only once; assert
    the storage dump contains keys prefixed with `CACHE_PREFIX` including `snow-synop-`,
    `snow-snowgrid-` and `snow-om-`.
11. Add test **"SOURCE_LABELS maps kinds to i18n keys"**: assert the frozen
    `SOURCE_LABELS` keys cover `measured`, `analysis` and `modelled`, and that every value
    exists as a key in both `js/i18n/de.js` and `js/i18n/en.js`.
12. Add test **"deps.now accepts both a clock function and a fixed timestamp"**: pass
    `now: () => ms` and `now: ms` and assert identical staleness results.

Global invariants: no network; never assert absolute real-world values.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { fetchStationSnow, isFresh, SOURCE_LABELS } from '../js/core/snow.js';
import { CONFIG } from '../js/config.js';
import { CACHE_PREFIX } from '../js/core/cache.js';

function snowDeps({ synop, snowgrid, forecast, station }) { /* -> injected deps with storage + clock */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-SNOW-01/REQ-SNOW-02/REQ-SNOW-03 hold — priority chain,
  freshness thresholds, m→cm conversion, and stale labelling.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a snow section to `tests/core.test.js` with thirteen `node:test` cases for
  `fetchStationSnow()`, `isFresh()` and `SOURCE_LABELS` from `js/core/snow.js`, importing
  `CONFIG` from `js/config.js` and `CACHE_PREFIX` from `js/core/cache.js` so thresholds and
  cache keys are asserted against the real configuration rather than literals. Local
  builders: `snowStation(elevation)` reproduces the Station shape the chain reads
  (`coordinate` + `elevation`), `hoursAgoIso(h)` derives timestamps from the fixed
  `SNOW_NOW = 2026-12-08T12:00:00Z`, and `snowDeps({ synop, snowgrid, forecast, station,
  now, storage })` injects all four GeoSphere/Open-Meteo entry points plus fake storage and
  clock, counting every call so caching behaviour is observable. Passing an `Error` as a
  source value makes that source throw. Coverage: measured SYNOP wins over analysis and
  modelled with `source` taken from the injected SYNOP station object; SNOWGRID analysis is
  used when `findNearestStation` returns `null` (and no SYNOP request is issued); the
  Open-Meteo model is used when measured and analysis both throw; `0.42 m → 42 cm` with the
  *latest* hourly entry chosen; `{ reading: null, stale: false }` when every source fails or
  when readings lack a numeric depth or a timestamp; `isFresh()` at 2 h/4 h against the
  3 h SYNOP threshold, inclusive at exactly the threshold, `false` for `null` timestamp,
  empty object and `null` reading, and against the CONFIG SNOWGRID (36 h) and Open-Meteo
  (24 h) thresholds; stale handling keeps the value, sets `stale: true` on both the result
  and the reading, keeps the highest-priority kind and reports `ageHours: 5`; a fresh
  lower-priority source beats a stale higher-priority one and carries no `ageHours`; two
  calls reuse the cache (each source fetched once, station matching runs per call) and the
  storage dump contains only `CACHE_PREFIX`-prefixed keys plus the version marker, with
  `snow-synop-11345`, `snow-snowgrid-<lat>-<lon>` and `snow-om-<lat>-<lon>-1189` present;
  the modelled entry expires after `CONFIG.ttl.snowModelHours` and refetches; `SOURCE_LABELS`
  keys and values match the German and English dictionaries; `deps.now` works as both a
  clock function and a fixed number, producing identical results. No production code was
  modified.

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js && node --test tests/core.test.js
✔ fetchStationSnow prefers measured SYNOP over analysis and modelled (1.392542ms)
✔ fetchStationSnow falls back to SNOWGRID analysis when no SYNOP matches (0.11725ms)
✔ fetchStationSnow falls back to the Open-Meteo model when measured and analysis fail (0.10225ms)
✔ fetchStationSnow converts snow depth metres to centimetres (0.054708ms)
✔ fetchStationSnow returns no reading when every source fails (0.060917ms)
✔ fetchStationSnow ignores readings without a depth or timestamp (0.06825ms)
✔ isFresh applies per-kind age thresholds (0.056625ms)
✔ stale readings are flagged with age instead of hidden (0.091542ms)
✔ fresh lower-priority source beats a stale higher-priority source (0.053917ms)
✔ snow readings are cached per source key (0.267416ms)
✔ the modelled reading is cached under its own TTL key (0.107667ms)
✔ SOURCE_LABELS maps kinds to i18n keys (0.05325ms)
✔ deps.now accepts both a clock function and a fixed timestamp (0.097833ms)
ℹ tests 63
ℹ suites 0
ℹ pass 63
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 106.36025

$ npm test
ℹ tests 110
ℹ suites 0
ℹ pass 106
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 94.825791
```

- **Discovered Anomalies/Edge Cases:**
  1. Two assertions failed on the first run because of how the chain is structured, not
     because of a defect: `fetchStationSnow()` fetches **all three** sources before it
     decides which to return, so a fresh SYNOP reading does not avoid the Open-Meteo
     request (`calls.forecast === 1`, not `0`), and the model forecast I used was only 2 h
     old — i.e. *fresh* against the 24 h modelled threshold — so the "everything stale"
     scenario returned the fresh model instead of the stale SYNOP. Fixed by asserting the
     real call counts and adding `MODEL_FORECAST_STALE` (latest snow 25 h old, beyond the
     24 h threshold) for the stale test.
  2. `isFresh()` uses `now - ts <= maxAgeHours * HOUR_MS`, so a reading exactly at the
     threshold counts as fresh; asserted explicitly.
  3. Fresh candidates are chosen with `candidates.find(...)`, i.e. priority order is only
     used as a tie-break among fresh readings; when nothing is fresh the *first* candidate
     (highest priority) is returned with `stale: true` and `ageHours`. The stale reading is
     never hidden — the value is still displayed, which REQ-SNOW-02 requires.
  4. `fetchStationSnow()` does not cache the composed result, only the per-source payloads,
     and `findNearestStation()` is invoked on every call (it is a local lookup over the
     curated station list, not a network request). Asserted as `calls.findStation === 2`.
  5. Cache keys embed `lat.toFixed(3)`/`lon.toFixed(3)` and the elevation (`1189`), so
     stations that differ only in elevation get separate modelled entries; a station with
     `elevation: null` uses the `na` suffix. Not exercised here beyond the 1189 key.
  6. `cacheSet()` also writes a `ski-cache-version` marker key that is *not* prefixed with
     `CACHE_PREFIX`; the key assertion allows exactly that one exception.
  7. `latestSnowDepth()` rounds to one decimal (`Math.round(m * 100 * 10) / 10`), so
     `0.42 m → 42` exactly, while `0.425 m → 42.5`. The m→cm conversion is exact per
     SPEC §6.4; no estimation is involved.
  8. Two extra cases beyond the spec list were added because they are the paths that would
     otherwise be untested: readings lacking a numeric depth or timestamp (must yield
     `null`, never a fabricated value) and the modelled TTL expiry.
