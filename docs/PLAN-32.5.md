# Task Spec: PLAN-32.5 - Forecast aggregation and weather grouping unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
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

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
