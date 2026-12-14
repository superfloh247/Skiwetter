# Task Spec: PLAN-32.4 - Elevation resolution and gap reporting unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/core.test.js` (append the elevation/gap tests)
- **Prerequisites:** PLAN-31.1, PLAN-32.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic Overpass nodes (some with `tags.ele`, some
  without), an injected `fetchElevation` (number, throwing, or `NaN`), a `Set` of terminal
  ids, `storage` and `now` from `tests/helpers.js`.
- **Outbound Signals (Outputs):** `node:test` cases asserting `resolveElevations()` and the
  gap codes produced by `detectStations()`; no production code changes.
- **Crucial Symbols to Reference:** `resolveElevations`, `detectStations`,
  `filterRelevantStations`, `makeFakeStorage`, `makeFakeClock`.

## 3. Atomic Execution Instructions

1. Append an elevation/gap section to `tests/core.test.js`.
2. Add test **"resolveElevations prefers the OSM ele tag"**: node with `tags.ele = "1450"`;
   assert `elevation === 1450`, `elevationSource === 'osm'`, and that the injected
   `fetchElevation` was never called.
3. Add test **"resolveElevations rounds fractional ele values"**: `tags.ele = "1450.6"`;
   assert `elevation === 1451`.
4. Add test **"resolveElevations uses the injected elevation source"**: node without `ele`;
   assert `elevation === 1189`, `elevationSource === 'open-meteo'` when the injected
   function returns `1189.0`.
5. Add test **"resolveElevations leaves elevation null when the source fails"**: injected
   `fetchElevation` throws; assert `elevation === null`, `elevationSource === null`, and
   that the station is still returned (never dropped).
6. Add test **"resolveElevations rejects non-finite elevation values"**: injected function
   returns `NaN` and `undefined`; assert `elevation === null` in both cases.
7. Add test **"resolveElevations marks terminals from the way endpoint set"**: pass a
   terminal id set; assert `isTerminal` is true exactly for those node ids.
8. Add test **"resolveElevations keeps name null for unnamed nodes"**: node without
   `tags.name`; assert `name === null` and `nameGenerated === false`.
9. Add test **"detectStations reports missing-elevation with the offending node ids"**:
   feed two relevant nodes, one with `ele`, one without (elevation source throwing);
   assert `gaps` contains `{ code: 'missing-elevation', stationCount: 1, osmNodeIds: [id] }`.
10. Add test **"detectStations deduplicates stations shared across components"**: build a
    synthetic element set where one station node appears in two lift ways belonging to two
    different components; assert the returned station list contains that node once.
11. Add test **"detectStations reports incomplete-stations when fewer than three stations
    are available"**: assert the gap entry's `found` equals `stations.length`.
12. Add test **"detectStations returns the no-stations gap for irrelevant elements"**: feed
    only `zip_line` nodes; assert `gaps[0].code === 'no-stations'` and `stations.length === 0`.

Global invariants: no network; gap entries are structured objects with a `code`; never
fabricate elevations.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { resolveElevations, detectStations } from '../js/core/stations.js';
import { makeFakeStorage, makeFakeClock } from './helpers.js';

test('resolveElevations prefers the OSM ele tag', async () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-STA-04/REQ-STA-06 hold — OSM `ele` wins, fallback is
  the injected source, unavailable values are reported as gaps rather than invented.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
