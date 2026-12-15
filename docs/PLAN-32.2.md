# Task Spec: PLAN-32.2 - Station filtering and lift attachment unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(7 station filtering / lift attachment tests appended to `tests/core.test.js`; 16/16 core tests pass, `npm test` 59 pass / 4 skipped / 0 fail)_
- **Target File:** `tests/core.test.js` (append the station-filtering tests)
- **Prerequisites:** PLAN-31.1, PLAN-32.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic Overpass elements with varied
  `tags.aerialway` values (`station`, `gondola`, `cable_car`, `chair_lift`,
  `drag_lift`, `drag_lift_bar`, `drag_lift_t_bar`, `drag_lift_platter`,
  `drag_lift_rope`, `zip_line`, `shop`, `mass_conveyance`), nodes with
  `tags['aerialway:usage'] = 'industrial'`, ways with `nodes` arrays.
- **Outbound Signals (Outputs):** `node:test` cases asserting `filterRelevantStations()`
  and `attachStationsToLifts()`; no production code changes.
- **Crucial Symbols to Reference:** `filterRelevantStations`, `attachStationsToLifts`,
  `haversineM`.

## 3. Atomic Execution Instructions

1. Append a station-filtering section to `tests/core.test.js`.
2. Add test **"filterRelevantStations keeps every passenger-relevant aerialway type"**:
   feed one node per supported type (`station`, `gondola`, `cable_car`, `chair_lift`,
   `drag_lift`, `drag_lift_bar`, `drag_lift_t_bar`, `drag_lift_platter`,
   `drag_lift_rope`); assert all 9 survive.
3. Add test **"filterRelevantStations excludes zip_line and non-passenger types"**: feed
   nodes tagged `zip_line`, `shop`, `mass_conveyance`, `power`; assert none survive.
4. Add test **"filterRelevantStations excludes industrial usage"**: feed a `station` node
   with `tags['aerialway:usage'] = 'industrial'`; assert it is filtered out while a
   station without usage survives.
5. Add test **"filterRelevantStations ignores non-node elements"**: feed a way and a
   relation carrying aerialway tags; assert the result contains only nodes.
6. Add test **"attachStationsToLifts returns only way endpoints"**: feed one way with
   node ids `[10, 11, 12, 13]`; assert the returned `Set` is exactly `{10, 13}`.
7. Add test **"attachStationsToLifts unions endpoints across multiple ways"**: feed two
   ways `[20, 21]` and `[21, 22]`; assert the set is `{20, 21, 22}`.
8. Add test **"attachStationsToLifts ignores ways without aerialway tags and single-node
   ways"**: feed a way without `tags.aerialway` and a way with one node id; assert the
   returned set is empty.

Global invariants: synthetic inputs only; no network.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { filterRelevantStations, attachStationsToLifts } from '../js/core/stations.js';

test('filterRelevantStations keeps every passenger-relevant aerialway type', () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-STA-01 holds — only passenger-relevant aerialway
  nodes are considered, and terminals are exactly lift endpoints.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a station-filtering section to `tests/core.test.js` with seven `node:test`
  cases for `filterRelevantStations()` and `attachStationsToLifts()` from
  `js/core/stations.js`, and extended the existing import to include those two symbols
  alongside `haversineM`. Inputs reuse the synthetic helpers from subtask 32.1
  (`node()`, `way()`, `relation()`, `latNorth()`, `lonEast()`), so no fixtures and no
  network are involved. The passenger-type list is declared once as `PASSENGER_TYPES`
  (the nine types named by the spec) and asserted both by count and by the exact ordered
  `tags.aerialway` sequence, which proves input order is preserved. Exclusion cases cover
  `zip_line` (explicitly excluded), `shop`, `mass_conveyance`, `power` (not passenger
  relevant) and a node without any `aerialway` tag. The industrial case mixes an
  `aerialway:usage=industrial` station with a plain station 200 m away and asserts only
  the latter survives by node id. Non-node elements (aerialway-tagged way and relation)
  are dropped while one aerialway node survives. Terminal collection asserts the return
  is a `Set`, that a four-node lift way yields exactly `{10, 13}`, that two chained ways
  `[20,21]` and `[21,22]` union to `{20,21,22}`, and that a non-aerialway way, a
  single-node way and an empty-node way all yield an empty set. No production code was
  modified.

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
✔ filterRelevantStations keeps every passenger-relevant aerialway type (0.246209ms)
✔ filterRelevantStations excludes zip_line and non-passenger types (0.065791ms)
✔ filterRelevantStations excludes industrial usage (0.053ms)
✔ filterRelevantStations ignores non-node elements (0.042458ms)
✔ attachStationsToLifts returns only way endpoints (0.068375ms)
✔ attachStationsToLifts unions endpoints across multiple ways (0.056042ms)
✔ attachStationsToLifts ignores ways without aerialway tags and single-node ways (0.03625ms)
ℹ tests 16
ℹ suites 0
ℹ pass 16
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 73.869458

$ npm test
ℹ tests 63
ℹ suites 0
ℹ pass 59
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 93.486375
```

- **Discovered Anomalies/Edge Cases:**
  1. `filterRelevantStations()` only excludes `zip_line` by name (`EXCLUDED_TYPES`); every
     other aerialway value is rejected implicitly because it is absent from
     `RELEVANT_TYPES`. The spec's `shop`, `mass_conveyance` and `power` therefore pass
     through the "not relevant" branch rather than an explicit exclusion — behaviour is
     identical, so the test asserts the outcome, not the mechanism.
  2. `aerialway:usage === 'industrial'` is checked **before** the `station` shortcut, so an
     industrial station is dropped even though `station` is always relevant. Verified by
     the mixed-input test.
  3. `attachStationsToLifts()` requires `nodeIds.length >= 2`; a way with exactly one node
     contributes nothing, and a way with an empty `nodes` array is skipped rather than
     producing `undefined` in the set. Both are asserted.
  4. Ways whose `nodes` reference ids that are not present as Overpass nodes still produce
     terminal ids (the function does not cross-check node existence). Not asserted here
     because elevation resolution in `detectStations()` handles missing nodes via the
     `missing-elevation` gap; noted for the elevation subtask.
  5. The pre-existing `fetchElevation()` array-parse bug in `js/api/openMeteo.js` remains
     untouched (out of scope for this subtask; see the earlier documentation).
