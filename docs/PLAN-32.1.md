# Task Spec: PLAN-32.1 - Geo clustering and candidate scoring unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(target file `tests/core.test.js` does not exist)_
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

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
