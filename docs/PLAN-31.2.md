# Task Spec: PLAN-31.2 - Mocked discovery pipeline at the fixed test coordinate

_Subtask of Task 31 (registry: `docs/PLAN-31.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `tests/integration.test.js` (create the file; this subtask adds the
  discovery tests)
- **Prerequisites:** PLAN-31.1 (`tests/helpers.js` exports `TEST_COORDINATE`,
  `loadFixture`, `makeFakeStorage`, `makeFakeClock`)

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `tests/fixtures/overpass-stations.json` (one aerialway
  station node, no `ele` tag, no ways), `tests/fixtures/nominatim-reverse.json`
  (address with `village: "Bürserberg"`, `state: "Vorarlberg"`,
  `country: "Österreich"`), `tests/fixtures/open-meteo-elevation.json`
  (`{ elevation: [1189.0] }`); injected dependency functions from `tests/helpers.js`.
- **Outbound Signals (Outputs):** `node:test` test cases asserting the shapes returned by
  `identifyResort()` and `detectStations()`; no production code changes.
- **Crucial Symbols to Reference:** `identifyResort`, `clusterComponents`,
  `scoreCandidate`, `detectStations`, `filterRelevantStations`, `attachStationsToLifts`,
  `resolveElevations`, `selectValleySummit`, `selectMidStation`, `deriveMidStation`,
  `reverseGeocode`, `fetchElevation`, `TEST_COORDINATE`, `loadFixture`,
  `makeFakeStorage`, `makeFakeClock`.

## 3. Atomic Execution Instructions

1. Create `tests/integration.test.js` importing `test` from `node:test`, `assert` from
   `node:assert`, the helpers from `./helpers.js`, and the production modules
   `../js/core/geo.js`, `../js/core/stations.js`, `../js/api/nominatim.js`.
2. Build a mocked discovery harness inside this file: a `deps` object supplying
   `fetchSkiAreaData` (returns `loadFixture('overpass-stations').elements`),
   `reverseGeocode` (parses `loadFixture('nominatim-reverse')` into
   `{ displayName, locality, region, country }` exactly as `js/api/nominatim.js` does),
   `fetchElevation` (returns `loadFixture('open-meteo-elevation').elevation[0]`),
   `storage` (`makeFakeStorage()`) and `now` (`makeFakeClock('2026-12-08T12:00:00Z').now`).
3. Add test **"identifyResort finds one candidate at the fixed coordinate"**: assert
   `candidates.length === 1`, `selected !== null`, `selected.stationCount === 1`,
   `selected.liftCount === 0`, `selected.nameSource === 'nominatim'`, and that
   `selected.name` contains the locality derived from the fixture (`Bürserberg`) —
   derive the expected substring from the fixture address, never hardcode a resort name
   that is not present in fixture data.
4. Add test **"identifyResort caches the result for 30 days"**: call `identifyResort`
   twice with the same `deps` and assert `fetchSkiAreaData` was called only once
   (count invocations via a wrapper), and that the storage dump contains a key starting
   with `ski-cache-geo-resort-`.
5. Add test **"identifyResort expands the radius once when the first query is empty"**:
   supply a `fetchSkiAreaData` that returns `[]` for the first call and the fixture
   elements for the second; assert two calls happened and the second call used
   `radiusM === CONFIG.thresholds.resortRadiusM * 2` (import `CONFIG` from
   `../js/config.js`).
6. Add test **"clusterComponents keeps distant stations in separate components"**: feed a
   synthetic element array containing two station groups ~10 km apart plus one lift way
   connecting two nodes; assert `clusterComponents()` returns 2 components and that the
   way and its member nodes land in the same component.
7. Add test **"scoreCandidate rewards area containment and decays with distance"**:
   build synthetic candidates (one with `containsCoordinate: true`, one with
   `areaGeometry: null` and a station ~2 km away, one with a station ~4 km away) and
   assert the contained candidate scores highest, the 2 km candidate scores > 0, and the
   4 km candidate scores 0.
8. Add test **"detectStations resolves elevation from the injected source"**: call
   `detectStations({ elements: fixture.elements, lat, lon })` with the mocked
   `fetchElevation`; assert every returned station has `elevation === 1189`,
   `elevationSource === 'open-meteo'`, `isTerminal === false` (the fixture has no lift
   ways), `derivedMid === true`, `stations.length === 3`, and `gaps` contains no
   `missing-elevation` entry.
9. Add test **"detectStations keeps OSM ele when present"**: feed a synthetic node with
   `tags.ele = "1450"` and assert `elevation === 1450` and
   `elevationSource === 'osm'`, and that `fetchElevation` was not called for it.
10. Add test **"filterRelevantStations excludes non-passenger aerialways"**: feed nodes
    tagged `aerialway: zip_line`, `aerialway: shop`, a way, and a node with
    `aerialway: usage=industrial`; assert only the passenger station node survives.
11. Add test **"attachStationsToLifts marks way endpoints"**: feed two lift ways sharing
    one node; assert the returned `Set` contains exactly the four distinct endpoint node
    ids and no interior node ids.

Global invariants: no network access; assertions derive names from fixture data; keep
each test independent (fresh `deps` per test).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { test } from 'node:test';
import assert from 'node:assert';
import { CONFIG } from '../js/config.js';
import { identifyResort, clusterComponents, scoreCandidate } from '../js/core/geo.js';
import { detectStations, filterRelevantStations, attachStationsToLifts } from '../js/core/stations.js';
import { TEST_COORDINATE, loadFixture, makeFakeStorage, makeFakeClock } from './helpers.js';

function discoveryDeps(overrides) { /* -> { fetchSkiAreaData, reverseGeocode, fetchElevation, storage, now } */ }

test('identifyResort finds one candidate at the fixed coordinate', async () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/integration.test.js` and `npm test`
- [ ] **Behavioral Assertion:** all discovery tests pass with zero network calls (assert
  the fake fetch/storage call log contains no real hostnames).
- [ ] **Regression Assertion:** `npm test` passes with the existing i18n suite still green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Created `tests/integration.test.js` with a `discoveryDeps()` harness that injects `fetchSkiAreaData` (returns copies of `overpass-stations.json` elements and records `{ lat, lon, radiusM }` per call), `reverseGeocode` (parses `nominatim-reverse.json` into `{ displayName, locality, region, country }` using the same `village || hamlet || town || city || suburb` precedence as the geocoding client), `fetchElevation` (returns `open-meteo-elevation.json`'s `elevation[0]` and records calls), a fresh `makeFakeStorage()` and `makeFakeClock('2026-12-08T12:00:00Z').now` per test, plus per-test `overrides`. Nine `node:test` cases were added: single-candidate identification at `TEST_COORDINATE` (asserting `stationCount === 1`, `liftCount === 0`, `nameSource === 'nominatim'` and a name containing the fixture's `address.village`), 30-day caching (second call returns the identical result with exactly one Overpass call, one `ski-cache-geo-resort-` key whose stored `ttl` equals `CONFIG.ttl.geoDays` in ms and whose `t` equals the fake clock), single radius expansion (empty first response, second call at `CONFIG.thresholds.resortRadiusM * 2`), `clusterComponents` keeping two ~10 km-apart station groups in separate components while a lift way and its member nodes stay together, `scoreCandidate` ordering (contained area highest, ~2 km station > 0, ~4 km station exactly 0), `detectStations` elevation resolution from the injected source (three stations, all `elevation === 1189` / `elevationSource === 'open-meteo'` / `isTerminal === false`, `derivedMid === true`, no `missing-elevation` gap), OSM `ele` precedence (`elevation === 1450`, `elevationSource === 'osm'`, zero elevation lookups), `filterRelevantStations` excluding `zip_line`, `shop`, ways and `aerialway:usage=industrial` nodes, and `attachStationsToLifts` collecting exactly the four lift-way endpoints while excluding interior nodes, single-node ways and non-aerialway ways. No production code was touched.
- **Terminal & Test Outputs:**

```text
$ node --check tests/integration.test.js
SYNTAX OK
$ node --test tests/integration.test.js
✔ identifyResort finds one candidate at the fixed coordinate (2.625333ms)
✔ identifyResort caches the result for 30 days (1.105458ms)
✔ identifyResort expands the radius once when the first query is empty (0.273209ms)
✔ clusterComponents keeps distant stations in separate components (0.511292ms)
✔ scoreCandidate rewards area containment and decays with distance (0.634667ms)
✔ detectStations resolves elevation from the injected source (1.472209ms)
✔ detectStations keeps OSM ele when present (0.252166ms)
✔ filterRelevantStations excludes non-passenger aerialways (0.0595ms)
✔ attachStationsToLifts marks way endpoints (0.106916ms)
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 89.648375

$ npm test
✔ de and en have identical key sets (0.857375ms)
✔ no empty or whitespace-only values in either dictionary (0.221333ms)
✔ every dictionary key is referenced in app sources (12.116834ms)
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS (1.095041ms)
✔ index.html has no literal user-visible text outside data-i18n mechanism (0.214292ms)
✔ identifyResort finds one candidate at the fixed coordinate (2.334ms)
✔ identifyResort caches the result for 30 days (0.670041ms)
✔ identifyResort expands the radius once when the first query is empty (0.279792ms)
✔ clusterComponents keeps distant stations in separate components (0.234167ms)
✔ scoreCandidate rewards area containment and decays with distance (0.100917ms)
✔ detectStations resolves elevation from the injected source (1.354042ms)
✔ detectStations keeps OSM ele when present (0.237875ms)
✔ filterRelevantStations excludes non-passenger aerialways (0.0675ms)
✔ attachStationsToLifts marks way endpoints (0.101125ms)
ℹ tests 14
ℹ suites 0
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 80.534083
```

- **Discovered Anomalies/Edge Cases:** The spec asked for "two lift ways sharing one node" with "exactly the four distinct endpoint node ids". With ways `[1,2,3]` and `[3,4,5]` the shared node 3 is an endpoint of both ways, so `attachStationsToLifts` returns `{1,3,5}` — three ids, not four (verified directly: `[...attachStationsToLifts([...])]` → `[1, 3, 5]`). The implementation's endpoint rule is correct and intentional, so the fixture was adjusted rather than the code: ways `[1,2,3]` and `[4,2,5]` share node 2 as an *interior* node, which yields exactly the four endpoints `[1,3,4,5]` and additionally proves interior nodes are excluded. The `overpass-stations.json` fixture contains a single station node and no lift ways, so `detectStations` reports `incomplete-stations` and `derivedMid === true` — the assertions match that real behaviour instead of assuming three mapped stations. The geo cache key is derived from `lat.toFixed(3)`/`lon.toFixed(3)`, so tests must use the exact `TEST_COORDINATE` object to hit the cached entry.
