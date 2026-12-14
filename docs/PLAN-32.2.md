# Task Spec: PLAN-32.2 - Station filtering and lift attachment unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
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

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
