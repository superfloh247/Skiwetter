# Task Spec: PLAN-32.5 - Forecast aggregation and weather grouping unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(13 forecast/weather tests appended to `tests/core.test.js`; 50/50 core tests pass, `npm test` 93 pass / 4 skipped / 0 fail)_
- **Target File:** `tests/core.test.js` (append the forecast tests)
- **Prerequisites:** PLAN-31.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic normalized hourly arrays
  (`{ time, temperature, snowfallCm, snowfallHeightM, freezingLevelM, weatherCode,
  snowDepthM }`) and daily arrays (`{ date, tMin, tMax, snowfallSumCm }`); raw WMO weather
  codes.
- **Outbound Signals (Outputs):** `node:test` cases asserting `processForecast()`,
  `aggregateDailySnowfall()`, `medianFreezingLevel()`, `windowIcon()`,
  `freshSnowWindowCm()`, `weatherGroup()` and `WEATHER_SEVERITY`; no production code
  changes.
- **Crucial Symbols to Reference:** `processForecast`, `aggregateDailySnowfall`,
  `medianFreezingLevel`, `windowIcon`, `freshSnowWindowCm`, `weatherGroup`,
  `WEATHER_SEVERITY`.

## 3. Atomic Execution Instructions

1. Append a forecast section to `tests/core.test.js`.
2. Add test **"aggregateDailySnowfall sums hourly snowfall and rounds to one decimal"**:
   hourly values `[0.1, 0.2, 0.35]` → `0.7`; non-numeric and missing values are ignored.
3. Add test **"aggregateDailySnowfall ignores rain-only hours"**: hours with
   `snowfallCm: 0` contribute nothing; assert sum `0`.
4. Add test **"medianFreezingLevel returns the median and null for empty input"**: odd
   count returns the middle value, even count returns the rounded mean of the two middle
   values, empty array returns `null`.
5. Add test **"weatherGroup maps WMO codes to severity groups"**: assert
   `weatherGroup(0) === 'sunny'`, `weatherGroup(1) === 'mostlySunny'`,
   `weatherGroup(2) === 'partlyCloudy'`, `weatherGroup(3) === 'overcast'`,
   `weatherGroup(45) === 'fog'`, `weatherGroup(48) === 'fog'`,
   `weatherGroup(51) === 'rain'`, `weatherGroup(67) === 'rain'`,
   `weatherGroup(71) === 'snow'`, `weatherGroup(77) === 'snow'`,
   `weatherGroup(80) === 'rain'`, `weatherGroup(85) === 'snow'`,
   `weatherGroup(95) === 'thunderstorm'`, and `weatherGroup(7)`, `weatherGroup(78)`,
   `weatherGroup(null)`, `weatherGroup(undefined)` all return `null`.
6. Add test **"WEATHER_SEVERITY orders groups from calm to severe"**: assert the frozen
   map's keys are exactly `sunny, mostlySunny, partlyCloudy, cloudy, overcast, fog, rain,
   snow, thunderstorm` and that their values are strictly increasing in that order.
7. Add test **"windowIcon picks the most severe group in the window"**: hourly codes
   `[0, 3, 71]` at hours 7, 9, 11; assert `morning.code === 71` and
   `morning.labelKey === 'weather.snow'`.
8. Add test **"windowIcon ties break toward the window middle"**: two equal-severity codes
   at hours 6 and 11 for the 6–12 window; assert the hour closer to 9 is chosen.
9. Add test **"windowIcon returns null for an empty window"**: hours outside 6–12; assert
   `{ code: null, labelKey: null }`.
10. Add test **"processForecast groups hourly data by local day"**: hourly times spanning
    two dates plus daily entries for both; assert each day's `snowfallCm` equals the sum of
    that day's hours and that `morning`/`afternoon` are computed from that day's hours only.
11. Add test **"processForecast tolerates missing hourly data"**: daily entries with an
    empty hourly array; assert `snowfallCm === 0`, `freezingLevelM === null`,
    `morning.code === null`.
12. Add test **"freshSnowWindowCm sums exactly the requested window"**: hourly snowfall
    over 4 days; assert 24 h and 72 h windows match hand-computed sums and that the hour at
    the window end is excluded.
13. Add test **"freshSnowWindowCm returns 0 when no snow falls in the window"**: assert 0.

Global invariants: synthetic inputs; expected values derived from those inputs.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { processForecast, aggregateDailySnowfall, medianFreezingLevel, windowIcon,
  freshSnowWindowCm, weatherGroup, WEATHER_SEVERITY } from '../js/core/forecast.js';

function hour(time, weatherCode, snowfallCm, freezingLevelM) { /* -> normalized hourly entry */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-FC-03/REQ-FC-04/REQ-FC-05 hold — hourly sums are
  authoritative, morning/afternoon icons come from the most severe window group, fresh
  snow windows are exact.
- [ ] **Regression Assertion:** `npm test` stays green; every asserted `weather.*` key
  exists in both dictionaries.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a forecast section to `tests/core.test.js` with thirteen `node:test` cases
  covering `processForecast()`, `aggregateDailySnowfall()`, `medianFreezingLevel()`,
  `windowIcon()`, `freshSnowWindowCm()`, `weatherGroup()` and `WEATHER_SEVERITY` from
  `js/core/forecast.js`, plus a dictionary cross-check that imports the German and English
  maps directly. Two local builders keep the inputs synthetic: `hour(time, weatherCode,
  snowfallCm, freezingLevelM)` produces one normalized hourly entry (the freezing level is
  omitted rather than set to `null` so the "no values" path is exercised), and
  `dayHours(date, perHour, weatherCode)` produces a full 24-hour local day, so expected
  sums are derived arithmetically (`24 × 0.5 = 12 cm`) instead of being copied from real
  provider data. Coverage: hourly sums rounded to one decimal (`0.1+0.2+0.35 → 0.7`) with
  `NaN`, string, `undefined` and missing keys ignored; rain-only hours sum to `0`; median
  freezing level for odd (`1200`) and even (`1300`) counts, `null` for empty/non-finite
  input; the full WMO code mapping including the boundary codes 51/67, 71/77, 80/82,
  85/86, 95/99 and rejection of unmapped codes (4, 7, 68, 78, 90, 100), `null`,
  `undefined` and non-numeric input; `WEATHER_SEVERITY` key order and strictly increasing
  ranks plus `Object.isFrozen`; window icons choosing the most severe group, tie-breaking
  toward the window middle (hour 11 beats hour 6 for the 6–12 window), severity winning
  over proximity, and `{ code: null, labelKey: null }` for empty windows, hours outside
  the window and unmapped codes; `processForecast()` grouping hourly entries by local day
  with the hourly sum overriding the provider's `snowfallSumCm` (12 cm vs. the injected
  99), per-day min/max, per-day morning/afternoon icons, and graceful handling of an empty
  or missing forecast; fresh-snow windows of 24 h and 72 h with the hour exactly at the
  window end excluded, and `0` for empty windows or windows outside the data. No
  production code was modified.

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js && node --test tests/core.test.js
✔ aggregateDailySnowfall sums hourly snowfall and rounds to one decimal (0.069083ms)
✔ aggregateDailySnowfall ignores rain-only hours (0.02625ms)
✔ medianFreezingLevel returns the median and null for empty input (0.072084ms)
✔ weatherGroup maps WMO codes to severity groups (0.062375ms)
✔ WEATHER_SEVERITY orders groups from calm to severe (0.03675ms)
✔ windowIcon picks the most severe group in the window (0.161791ms)
✔ windowIcon ties break toward the window middle (0.044042ms)
✔ windowIcon returns null for an empty window (0.042417ms)
✔ processForecast groups hourly data by local day (0.307375ms)
✔ processForecast tolerates missing hourly data (0.043542ms)
✔ freshSnowWindowCm sums exactly the requested window (3.793958ms)
✔ freshSnowWindowCm returns 0 when no snow falls in the window (0.122ms)
✔ windowIcon label keys exist in both dictionaries (0.079542ms)
ℹ tests 50
ℹ suites 0
ℹ pass 50
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 100.951458

$ npm test
ℹ tests 97
ℹ suites 0
ℹ pass 93
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 95.035458
```

- **Discovered Anomalies/Edge Cases:**
  1. First run failed twice on my own arithmetic, not on production code:
     `medianFreezingLevel([1000,1400,1200,1500])` is **1300** (mean of the two middle
     values 1200 and 1400), not the 1350 I had assumed; and the 72 h fresh-snow window over
     three synthetic days is **36 cm** (12 + 6 + 18), not 27. Both expectations were
     recomputed from the inputs and the tests now pass.
  2. `WEATHER_SEVERITY` contains a `cloudy` rank and both dictionaries contain
     `weather.cloudy`, but `weatherGroup()` never returns `'cloudy'` — no WMO code maps to
     it (codes 2 → `partlyCloudy`, 3 → `overcast`). Likewise `weather.sleet` exists in the
     dictionaries while sleet codes 61–67 map to `rain`. These keys are therefore
     unreachable through `windowIcon()`; asserted as "unmapped code returns `null`" rather
     than changed in production code.
  3. `processForecast()` deliberately ignores the provider's daily `snowfallSumCm`: the
     hourly sum is authoritative (REQ-FC-03). The test injects a contradictory daily value
     (99 cm) and asserts the day reports the hourly sum (12 cm).
  4. `windowIcon()` treats `endHour` as exclusive, so hour 12 belongs to the afternoon
     window, not the morning one — asserted by the "empty window" test which places snow
     hours at 00:00, 05:00, 12:00 and 23:00 and expects `null` for the 6–12 window.
  5. `dayOf()`/`localHour()` parse the ISO string with regexes and ignore timezone
     offsets, so hourly entries must carry local times (`timezone=auto` in the client).
     Timestamps with an offset such as `2026-12-07T00:00+00:00` still group correctly by
     date and hour, but the hour is read as the literal local hour.
  6. `freshSnowWindowCm()` rounds to an integer (`Math.round(sum)`), unlike
     `aggregateDailySnowfall()` which keeps one decimal — the two functions intentionally
     use different precision, so the card value and the daily table value can differ by up
     to 0.5 cm. Documented, not changed.
