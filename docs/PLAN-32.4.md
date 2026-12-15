# Task Spec: PLAN-32.4 - Elevation resolution and gap reporting unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(12 elevation/gap tests appended to `tests/core.test.js`; 37/37 core tests pass, `npm test` 80 pass / 4 skipped / 0 fail)_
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

- **Implementation Details:**
  Appended an elevation/gap section to `tests/core.test.js` with twelve `node:test`
  cases (all `async`) for `resolveElevations()` and `detectStations()`, extending the
  `../js/core/stations.js` import with `detectStations` and `resolveElevations` and adding
  `makeFakeClock`/`makeFakeStorage` from `./helpers.js`. A local `elevationDeps(result)`
  helper builds an injected `fetchElevation` that records every `(lat, lon)` call and
  either returns a value or throws the given `Error`, together with fake storage and a
  fake clock, so no network is reachable. Coverage: the OSM `ele` tag wins and the
  injected source is never consulted (`calls.length === 0`); fractional `ele` values are
  rounded (`"1450.6"` → `1451`); a node without `ele` uses the injected source and is
  labelled `elevationSource: 'open-meteo'` with the exact coordinates recorded; a throwing
  source leaves `elevation`/`elevationSource` `null` while the station is still returned
  with its terminal flag intact; non-finite values (`NaN`, `undefined`, `null`, `'abc'`)
  are rejected in a loop over four cases; terminal ids are marked exactly for the nodes in
  the supplied `Set`; unnamed nodes keep `name: null`, `nameGenerated: false`,
  `id: osm-<n>`, `manuallyAdjusted: false`, `stationType: null`, while a named node with
  `aerialway:station=top` keeps both. For `detectStations()`: the `missing-elevation` gap
  carries `stationCount: 1` and `osmNodeIds: [1401]` and no returned station has a `null`
  elevation; a station node referenced by two lift ways appears exactly once
  (`new Set(ids).size === ids.length`); when every station lacks elevation the result is
  empty and the `incomplete-stations` gap reports `found === stations.length` with
  `derivedMid: false`; a two-station area with elevations yields three stations with
  `derivedMid: true` and a `name: null`, `nameGenerated: true` mid station and no
  `incomplete-stations` gap; irrelevant elements (`zip_line`, `shop`) yield
  `gaps[0].code === 'no-stations'` and an empty station list. No production code was
  modified.

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js && node --test tests/core.test.js
✔ filterRelevantStations excludes zip_line and non-passenger types (0.065791ms)
✔ filterRelevantStations excludes industrial usage (0.049833ms)
✔ filterRelevantStations ignores non-node elements (0.042042ms)
✔ attachStationsToLifts returns only way endpoints (0.065875ms)
✔ attachStationsToLifts unions endpoints across multiple ways (0.044292ms)
✔ attachStationsToLifts ignores ways without aerialway tags and single-node ways (0.032166ms)
✔ selectValleySummit picks lowest and highest elevation (0.120125ms)
✔ selectValleySummit breaks elevation ties by distance (0.074292ms)
✔ selectValleySummit falls back to the full pool when no terminals exist (0.047ms)
✔ selectValleySummit returns null for an empty pool (0.046709ms)
✔ selectMidStation picks the station nearest the median elevation (0.173625ms)
✔ selectMidStation prefers named candidates over unnamed ones (0.068875ms)
✔ selectMidStation returns null when fewer than three stations exist (0.031125ms)
✔ deriveMidStation flags a generated mid station (0.073541ms)
✔ deriveMidStation returns null for an empty list (0.017375ms)
✔ resolveElevations prefers the OSM ele tag (0.1585ms)
✔ resolveElevations rounds fractional ele values (0.040959ms)
✔ resolveElevations uses the injected elevation source (0.061ms)
✔ resolveElevations leaves elevation null when the source fails (0.049041ms)
✔ resolveElevations rejects non-finite elevation values (0.083083ms)
✔ resolveElevations marks terminals from the way endpoint set (0.057958ms)
✔ resolveElevations keeps name null for unnamed nodes (0.055583ms)
✔ detectStations reports missing-elevation with the offending node ids (0.230708ms)
✔ detectStations reports a station shared by two lift ways only once (0.1185ms)
✔ detectStations reports incomplete-stations when fewer than three stations are available (0.074542ms)
✔ detectStations flags a derived mid station when no intermediate station is mapped (0.082874ms)
✔ detectStations returns the no-stations gap for irrelevant elements (0.038ms)
ℹ tests 37
ℹ suites 0
ℹ pass 37
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 80.660084

$ npm test
ℹ tests 84
ℹ suites 0
ℹ pass 80
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 90.897208
```

- **Discovered Anomalies/Edge Cases:**
  1. The spec's "deduplicates stations shared across **components**" is not constructible:
     `clusterComponents()` unions every way that shares a node id, so a station node used
     by two lift ways always puts those ways in the **same** component. The deduplication
     in `detectStations()` therefore protects against a node appearing twice in one
     component's node list. The test was written as "shared by two lift ways only once"
     and additionally asserts that all returned ids are unique; production behaviour was
     left unchanged.
  2. `detectStations()` selects the component nearest the coordinate and reports
     `other-components` with `stationCount` for the rest. The synthetic inputs used here
     keep stations within 1 km (`STATION_CONNECT_M`) so they cluster into one component
     and that gap is not exercised in this section — it is already covered by the
     neighbouring-resort tests in the integration suite.
  3. `incomplete-stations` is only pushed when fewer than three stations are *selectable*.
     With two stations whose elevation is unavailable, `withElevation` is empty, so
     `stations.length === 0`, `derivedMid === false` and the gap reports `found: 0`. The
     test asserts `gap.found === result.stations.length` rather than a fixed number.
  4. `resolveElevations()` forwards `deps` as the third argument to `fetchElevation`, so a
     production implementation can use the injected `storage`/`now` for caching; the
     injected test function ignores them. `parseFloat(tags.ele)` accepts numeric strings
     and rejects `"abc"`, which is why the non-finite loop covers a string value too.
  5. `selectValleySummit()` compares raw elevations, so a station with `elevation: null`
     would win the valley slot (`null < 900`). `detectStations()` filters those stations
     out before selecting, which the `missing-elevation` test verifies indirectly by
     asserting every returned station has a non-null elevation.
  6. The pre-existing `fetchElevation()` array-parse bug in `js/api/openMeteo.js` remains
     untouched (out of scope here; these tests inject the elevation function, so the
     production parser is not exercised).
