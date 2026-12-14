# Task Spec: PLAN-32.6 - Snow source priority, staleness and unit conversion unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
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

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
