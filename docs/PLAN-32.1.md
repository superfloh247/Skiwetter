# Task Spec: PLAN-32.1 - Geo clustering and candidate scoring unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(created `tests/core.test.js` with 9 geo clustering /
  candidate scoring unit tests; `node --test tests/core.test.js` 9/9 pass, `npm test`
  52 pass / 4 skipped / 0 fail)_
- **Target File:** `tests/core.test.js` (create the file; this subtask adds the geo tests)
- **Prerequisites:** PLAN-31.1 (`tests/helpers.js`)

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic Overpass element arrays built in the test file
  (nodes with `lat`/`lon`/`tags.aerialway`, ways with `nodes` arrays and
  `tags.aerialway`/`tags.landuse`, relations with `members`), candidate objects.
- **Outbound Signals (Outputs):** `node:test` cases asserting `clusterComponents()` and
  `scoreCandidate()` behaviour; no production code changes.
- **Crucial Symbols to Reference:** `clusterComponents`, `scoreCandidate`, `haversineM`,
  `STATION_CONNECT_M` (1000 m) and `AREA_CONNECT_M` (300 m) behaviour observed through
  the public functions.

## 3. Atomic Execution Instructions

1. Create `tests/core.test.js` importing `test` from `node:test`, `assert` from
   `node:assert`, `../js/core/geo.js` and `./helpers.js`.
2. Add test **"clusterComponents merges lift ways with their station nodes"**: build one
   way with `tags.aerialway = 'gondola'` and node ids `[1, 2, 3]` plus nodes 1, 2, 3;
   assert exactly one component containing 3 nodes and 1 way.
3. Add test **"clusterComponents merges stations within 1 km but not beyond"**: place two
   station nodes 600 m apart and a third 2500 m from both; assert 2 components with sizes
   2 and 1. Compute coordinates from `haversineM` expectations rather than magic numbers.
4. Add test **"clusterComponents connects areas within 300 m of each other"**: two ways
   with `tags.landuse = 'winter_sports'` and `geometry` arrays whose centroids are ~200 m
   apart; assert they land in one component. Then move one centroid ~1500 m away and
   assert two components.
5. Add test **"clusterComponents drops components without ski-relevant elements"**: feed
   a plain node without aerialway tags and a way without aerialway/winter_sports tags;
   assert the result is an empty array.
6. Add test **"clusterComponents treats relations as areas"**: feed a relation with
   `members` of type `node` carrying lat/lon; assert it appears in `areas` of a component.
7. Add test **"scoreCandidate rewards coordinate containment"**: candidate with
   `containsCoordinate: true`, `liftCount: 0`, `pisteCount: 0` scores exactly `1`;
   assert `scoreCandidate(candidate, lat, lon) === 1`.
8. Add test **"scoreCandidate decays linearly with distance to area geometry"**: build a
   candidate with `areaGeometry` and compute scores for a point 300 m away (full score)
   and 2000 m away (partial); assert the nearer score is greater and the farther score is
   between 0 and 1.
9. Add test **"scoreCandidate falls back to nearest station when no geometry"**: candidate
   with `areaGeometry: null` and component nodes at 400 m and 3000 m; assert the 400 m
   candidate scores > 0 and the 3000 m candidate scores 0.
10. Add test **"scoreCandidate caps the density factor at 0.5"**: candidate with
    `containsCoordinate: true` and `liftCount: 100`, `pisteCount: 100`; assert the score is
    exactly `1.5`.

Global invariants: synthetic inputs only; no fixtures; no network.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { clusterComponents, scoreCandidate } from '../js/core/geo.js';

function node(id, lat, lon, tags) { /* -> Overpass node element */ }
function way(id, nodeIds, tags, geometry) { /* -> Overpass way element */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-SEL-03 holds at unit level — independent components
  are never merged; scoring rewards containment and decays with distance.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Created `tests/core.test.js` (first file of the core unit suite) with nine `node:test`
  cases covering the two exported geo functions `clusterComponents` and `scoreCandidate`
  from `js/core/geo.js`. All inputs are synthetic Overpass-shaped elements built by local
  helpers `node()`, `way()`, `relation()` and the coordinate helpers `lonEast()`,
  `latNorth()` and `squareGeometry()`, which convert metres into degrees at
  `BASE_LAT = 47.1455` (`111320 m/° latitude`, `111320·cos(lat) m/° longitude`) so no
  magic coordinates are used. `haversineM` is imported from `js/core/stations.js` and used
  to *verify* the synthetic distances before asserting on clustering behaviour.
  Coverage: lift way + its three station nodes collapse into one component (3 nodes,
  1 way, 0 areas); two stations 600 m apart merge while a third > 1 km from both stays a
  separate component (`componentSizes` sorted descending → `[2, 1]`); `landuse=winter_sports`
  ways are classified as **areas**, two whose centroids are ~200 m apart merge into one
  component with 2 areas, and a centroid moved ~1500 m away yields two components; a lone
  non-lift node and an empty element list produce `[]`; a relation with `node` members
  appears in `areas` and its members are not counted as separate nodes. For scoring:
  containment is exactly `1`; a ring 300 m away is exactly `1` while a point 2000 m away is
  strictly between 0 and 1 and matches the documented linear decay `1 - (d-500)/2500` within
  0.1; with `areaGeometry: null` a station 400 m away scores > 0 and one at ≥ 3 km scores
  exactly `0`; containment plus 100 lifts and 100 pistes is exactly `1.5` (density capped
  at 0.5), and 10+10 gives `1.4`. No production code was touched, no fixtures are loaded,
  and no network call is possible because the geo functions are called directly.

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js && node --test tests/core.test.js
✔ clusterComponents merges lift ways with their station nodes (1.200666ms)
✔ clusterComponents merges stations within 1 km but not beyond (0.806333ms)
✔ clusterComponents connects areas within 300 m of each other (0.281833ms)
✔ clusterComponents drops components without ski-relevant elements (0.123833ms)
✔ clusterComponents treats relations as areas (0.133458ms)
✔ scoreCandidate rewards coordinate containment (0.112792ms)
✔ scoreCandidate decays linearly with distance to area geometry (0.119042ms)
✔ scoreCandidate falls back to nearest station when no geometry (0.085709ms)
✔ scoreCandidate caps the density factor at 0.5 (0.071041ms)
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 74.787083

$ npm test
ℹ tests 56
ℹ suites 0
ℹ pass 52
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 88.588375
```

  (`npm test` = `node --test tests/*.test.js`: 5 i18n + 9 core + 42 integration, of which
  the 4 opt-in live tests are skipped because `SKI_LIVE_TESTS` is unset.)

- **Discovered Anomalies/Edge Cases:**
  1. The spec's "drops components without ski-relevant elements" is only true for
     **node-only** components. `clusterComponents()` pushes every way that is not an area
     into `ways` regardless of its tags, so a way tagged `highway=service` keeps its
     component alive (`relevant` is satisfied by `compWays.length > 0`). Rather than
     changing production code, the test asserts both behaviours explicitly: the plain node
     alone is dropped, and the untagged way keeps a 1-node/1-way component. Documented in
     the test comment.
  2. `scoreCandidate()` returns `0` for stations at exactly 3 km because the decay branch
     uses `minDistM < 3000`; the synthetic far station is placed at 3200 m and the test
     asserts `haversineM(...) >= 3000` so the boundary cannot flip due to rounding.
  3. `scoreCandidate()` rounds to three decimals (`Math.round(score * 1000) / 1000`), which
     makes the exact-value assertions (`1`, `1.5`, `1.4`) safe; the linear-decay assertion
     therefore uses a tolerance instead of an exact value because the haversine distance to
     a ring vertex is not exactly 2000 m.
  4. Pre-existing production bug still present and **not** touched (out of scope for this
     subtask): `js/api/openMeteo.js` `fetchElevation()` reads
     `Array.isArray(data) ? data[0] : data.elevation`, but the live elevation endpoint
     returns `{"elevation":[1189.0]}`, so it returns the array and throws
     "Open-Meteo elevation response missing elevation value". Recorded previously in the
     integration-suite documentation; a core normalization test would fail against the
     current implementation, so it is deferred to the fetcher/client subtask.
