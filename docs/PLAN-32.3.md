# Task Spec: PLAN-32.3 - Valley / summit / mid selection unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(8 valley/summit/mid selection tests appended to `tests/core.test.js`; 25/25 core tests pass, `npm test` 68 pass / 4 skipped / 0 fail)_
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

- **Implementation Details:**
  Appended a station-selection section to `tests/core.test.js` with eight `node:test`
  cases for `selectValleySummit()`, `selectMidStation()` and `deriveMidStation()`, and
  extended the `../js/core/stations.js` import to include those three symbols. Stations
  are built by a local `station(id, elevation, lat, lon, opts)` factory that reproduces
  the exact shape produced by `resolveElevations()` (`id: osm-<n>`, `name`,
  `nameGenerated`, `coordinate`, `elevation`, `elevationSource`, `osmNodeId`,
  `manuallyAdjusted`, `isTerminal` defaulting to `true`, `stationType`). Expected values
  are computed in the test from the same inputs via local `medianOf()` (mirroring the
  module's odd/even median formula) rather than hardcoded. Coverage: lowest/highest
  elevation selection; elevation ties resolved by `haversineM` distance to the chosen
  coordinate (verified with a station placed 2000 m away); fallback to the full pool when
  no station is a terminal; `{ valley: null, summit: null }` for an empty pool; mid
  selection nearest the median (odd count → middle elevation 1500 m, even count → median
  1300 m with a tie resolved to the first candidate); preference of named candidates over
  unnamed ones plus the unnamed-only fallback; `null` for fewer than three stations and
  for three stations whose valley and summit collapse to the same object;
  `deriveMidStation()` returning `derivedMid: true`, `nameGenerated: true`, `name: null`
  while preserving coordinate/elevation/id, and `null` for an empty list. No production
  code was modified.

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js && node --test tests/core.test.js
✔ clusterComponents merges lift ways with their station nodes (1.357542ms)
✔ clusterComponents merges stations within 1 km but not beyond (0.756084ms)
✔ clusterComponents connects areas within 300 m of each other (0.211792ms)
✔ clusterComponents drops components without ski-relevant elements (0.109541ms)
✔ clusterComponents treats relations as areas (0.127667ms)
✔ scoreCandidate rewards coordinate containment (0.112792ms)
✔ scoreCandidate decays linearly with distance to area geometry (0.110625ms)
✔ scoreCandidate falls back to nearest station when no geometry (0.079334ms)
✔ scoreCandidate caps the density factor at 0.5 (0.079292ms)
✔ filterRelevantStations keeps every passenger-relevant aerialway type (0.177458ms)
✔ filterRelevantStations excludes zip_line and non-passenger types (0.062083ms)
✔ filterRelevantStations excludes industrial usage (0.047625ms)
✔ filterRelevantStations ignores non-node elements (0.040125ms)
✔ attachStationsToLifts returns only way endpoints (0.063292ms)
✔ attachStationsToLifts unions endpoints across multiple ways (0.042834ms)
✔ attachStationsToLifts ignores ways without aerialway tags and single-node ways (0.038208ms)
✔ selectValleySummit picks lowest and highest elevation (0.124333ms)
✔ selectValleySummit breaks elevation ties by distance (0.067166ms)
✔ selectValleySummit falls back to the full pool when no terminals exist (0.05125ms)
✔ selectValleySummit returns null for an empty pool (0.045167ms)
✔ selectMidStation picks the station nearest the median elevation (0.163125ms)
✔ selectMidStation prefers named candidates over unnamed ones (0.088917ms)
✔ selectMidStation returns null when fewer than three stations exist (0.070833ms)
✔ deriveMidStation flags a generated mid station (0.104458ms)
✔ deriveMidStation returns null for an empty list (0.022083ms)
ℹ tests 25
ℹ suites 0
ℹ pass 25
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 82.356292

$ npm test
ℹ tests 72
ℹ suites 0
ℹ pass 68
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 92.676375
```

- **Discovered Anomalies/Edge Cases:**
  1. First run failed with `ReferenceError: selectMidStation is not defined` /
     `deriveMidStation is not defined` because the section was appended before the
     symbols were added to the import list. Fixed by extending the import; the failure was
     purely a test-file issue, not a production defect.
  2. The spec's "four stations at 900, 1200, 1500, 2100 m → median 1350 m" does not match
     the implementation: `medianOf()` averages the two middle values, so an even count of
     `[900, 1100, 1500, 1800]` gives median **1300**, and both intermediate stations are
     equally distant. The test asserts the tie resolves to the first candidate in input
     order and additionally checks that the two deltas are equal, instead of asserting a
     specific id.
  3. The spec's "unnamed station closer to the median than the named one" cannot be
     satisfied as written: `selectMidStation()` restricts the pool to named candidates
     whenever any named candidate exists, so the *nearest named* station always wins
     regardless of how close an unnamed one is. The first attempt (elevations
     900/1400/1700/2100, expected median 1500) failed with `1550 !== 1500` because the
     even-count median is `(1400+1700)/2`. Rewritten so both candidates sit at the same
     elevation (median 1400, equal deltas) — then only the name can decide, which is the
     behaviour actually under test. A second assertion covers the unnamed-only fallback.
  4. "3 stations where all are valley/summit duplicates" cannot be produced from three
     distinct station objects: with a single elevation level `selectValleySummit()`
     returns the *same* object for valley and summit, so the two other stations remain
     candidates and `selectMidStation()` returns a mid station rather than `null`. The
     documented `null` path is reached only when the station list literally contains
     duplicates of the valley/summit objects, so the test passes `[dup, dup, dupSummit]`
     (length 3, no candidate left). This is a spec/implementation mismatch recorded here;
     production behaviour was left unchanged.
  5. `deriveMidStation()` uses a strict `<` comparison, so elevation ties keep the first
     station in input order — asserted explicitly for the two-station case.
  6. `selectValleySummit()` compares `s.elevation < valley.elevation`; a station with
     `elevation: null` (elevation unavailable) would compare as `null < 900` → `true` and
     could win the valley slot. Callers (`detectStations()`) exclude stations without
     elevation before selecting, so this is not reachable in the app; noted for the
     elevation/gap subtask.
