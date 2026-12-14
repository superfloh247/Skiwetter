# Task Spec: PLAN-32.3 - Valley / summit / mid selection unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/core.test.js` (append the selection tests)
- **Prerequisites:** PLAN-31.1, PLAN-32.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic Station objects (shape produced by
  `resolveElevations`: `{ id, name, coordinate: { lat, lon }, elevation, elevationSource,
  osmNodeId, isTerminal, stationType, nameGenerated, manuallyAdjusted }`).
- **Outbound Signals (Outputs):** `node:test` cases asserting `selectValleySummit()`,
  `selectMidStation()` and `deriveMidStation()`; no production code changes.
- **Crucial Symbols to Reference:** `selectValleySummit`, `selectMidStation`,
  `deriveMidStation`, `haversineM`.

## 3. Atomic Execution Instructions

1. Append a station-selection section to `tests/core.test.js`.
2. Define a local `station(id, elevation, lat, lon, opts)` factory producing the Station
   shape above with `isTerminal` defaulting to `true`.
3. Add test **"selectValleySummit picks lowest and highest elevation"**: three terminals at
   900, 1200, 2100 m; assert `valley.elevation === 900` and `summit.elevation === 2100`.
4. Add test **"selectValleySummit breaks elevation ties by distance"**: two terminals at
   the same elevation, one nearer the coordinate; assert the nearer one is chosen for both
   valley and summit when it is the only elevation level, and that ties at the lowest
   level resolve to the nearer station.
5. Add test **"selectValleySummit falls back to the full pool when no terminals exist"**:
   stations with `isTerminal: false`; assert valley and summit are still returned from the
   pool (never `null` when the pool is non-empty).
6. Add test **"selectValleySummit returns null for an empty pool"**: assert
   `{ valley: null, summit: null }`.
7. Add test **"selectMidStation picks the station nearest the median elevation"**: four
   stations at 900, 1200, 1500, 2100 m; assert the mid station is the one at 1500 m
   (median 1350 m, nearest is 1200 or 1500 — assert the function's documented nearest-to-
   median choice, computed in the test from the same median formula).
8. Add test **"selectMidStation prefers named candidates over unnamed ones"**: candidates
   where the unnamed station is closer to the median than the named one; assert the named
   station is returned.
9. Add test **"selectMidStation returns null when fewer than three stations exist"**:
   assert `null` for 2 stations and for 3 stations where all are valley/summit duplicates.
10. Add test **"deriveMidStation flags a generated mid station"**: two stations only;
    assert `deriveMidStation(stations)` returns an object with `derivedMid === true`,
    `nameGenerated === true`, `name === null`, and the coordinate/elevation of the station
    nearest the median.
11. Add test **"deriveMidStation returns null for an empty list"**: assert `null`.

Global invariants: synthetic inputs only; expected values computed in the test from the
same inputs, not hardcoded from real-world data.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { selectValleySummit, selectMidStation, deriveMidStation } from '../js/core/stations.js';

function station(id, elevation, lat, lon, opts = {}) { /* -> Station object */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-STA-02 holds — valley/mid/summit selection is
  elevation-driven, ties are distance-resolved, and derived mid stations are flagged.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
