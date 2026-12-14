# Task Spec: PLAN-31.4 - Neighbouring-resort separation with the Seefeld fixture

_Subtask of Task 31 (registry: `docs/PLAN-31.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(neighbouring-resort separation section appended to `tests/integration.test.js`; 26/26 integration tests and 31/31 `npm test` pass)_
- **Target File:** `tests/integration.test.js` (append the large-area separation tests)
- **Prerequisites:** PLAN-31.1, PLAN-31.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `tests/fixtures/overpass-seefeld-stations.json` (33
  aerialway station nodes, no ways, no relations; 8 nodes carry `ele`; the nodes form
  several disconnected groups because `clusterComponents` links stations only within
  1000 m), injected `fetchSkiAreaData`, `reverseGeocode`, `fetchElevation`, `storage`,
  `now`.
- **Outbound Signals (Outputs):** `node:test` cases proving that independent ski areas are
  never merged into one resort candidate and that stations of other components are
  reported as gaps rather than adopted; no production code changes.
- **Crucial Symbols to Reference:** `identifyResort`, `clusterComponents`,
  `detectStations`, `selectValleySummit`, `selectMidStation`, `CONFIG.thresholds
  .candidateScoreGap`, `TEST_COORDINATE`, `loadFixture`, `makeFakeStorage`,
  `makeFakeClock`.

## 3. Atomic Execution Instructions

1. Append a "neighbouring resort separation" section to `tests/integration.test.js`.
2. Define `SEEFELD_COORDINATE = { lat: 47.1940, lon: 11.3035 }` (the Seefeld/Muttereralm
   area centre used by the recorded fixture) and a `seefeldDeps()` harness reusing the
   `discoveryDeps` shape from PLAN-31.2 but with `fetchSkiAreaData` returning
   `loadFixture('overpass-seefeld-stations').elements`.
3. Add test **"clusterComponents keeps independent ski areas apart"**: assert
   `clusterComponents(fixture.elements).length > 1` and that no component contains both
   a node near Seefeld (within 2 km of `SEEFELD_COORDINATE`) and the Patscherkofelbahn
   Talstation node (the far group, > 9 km away). Derive the far node from the fixture by
   distance, not by hardcoded id.
4. Add test **"identifyResort selects the nearest component only"**: assert
   `selected.stationCount` equals the station count of the nearest component computed
   from the fixture, and that `selected.stationCount` is strictly less than the total
   number of station nodes in the fixture (proving no cross-area merge).
5. Add test **"identifyResort reports ambiguity when the score gap is below the threshold"**:
   construct a synthetic element set with two components at nearly equal distance from a
   coordinate; assert `selected === null` and `candidates.length === 2`, and that the
   relative gap between the top two scores is below `CONFIG.thresholds.candidateScoreGap`.
6. Add test **"detectStations flags stations of other components"**: call
   `detectStations({ elements: fixture.elements, lat: SEEFELD_COORDINATE.lat,
   lon: SEEFELD_COORDINATE.lon })` and assert `gaps` contains an entry with
   `code === 'other-components'` and `stationCount > 0`, and that the returned stations
   all belong to the nearest component (assert every station's distance to
   `SEEFELD_COORDINATE` is below the component radius derived from the fixture).
7. Add test **"valley and summit are chosen by elevation inside the selected component"**:
   assert the returned valley station has the lowest `elevation` and the summit the
   highest among the stations of the nearest component, both taken from the fixture's
   `ele` values (1558 m valley-side, 2039 m summit-side); assert
   `valley.elevation < summit.elevation`.
8. Add test **"mid station prefers a named intermediate station"**: assert the mid
   station is either a named station from the fixture or is flagged `derivedMid === true`
   with `nameGenerated === true`; assert `mid !== valley && mid !== summit`.
9. Add test **"stations without elevation are reported, never guessed"**: supply a
   `fetchElevation` that throws; assert `gaps` contains `code === 'missing-elevation'`
   with a `stationCount` equal to the number of fixture nodes lacking an `ele` tag in the
   nearest component, and that no returned station has a fabricated elevation.

Global invariants: no network access; never hardcode resort names; derive expected counts
from fixture data.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
const SEEFELD_COORDINATE = { lat: 47.1940, lon: 11.3035 };
function seefeldDeps(overrides) { /* -> discovery deps over the Seefeld fixture */ }

test('clusterComponents keeps independent ski areas apart', () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/integration.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-SEL-03 holds — neighbouring resorts stay separate,
  foreign stations are reported as gaps, valley/summit/mid selection uses only the
  selected component.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a "Neighbouring-resort separation" section to `tests/integration.test.js` between the existing
  discovery tests and the weather-pipeline section (no production code touched). Added `selectValleySummit`
  and `selectMidStation` to the `js/core/stations.js` import list. New scaffolding: `SEEFELD_COORDINATE`
  (`{ lat: 47.1940, lon: 11.3035 }`), a local `distanceM(lat1, lon1, lat2, lon2)` haversine helper that
  mirrors the core modules' formula so expectations are computed from fixture coordinates rather than
  hardcoded ids, a `stationNodes(elements)` filter for aerialway nodes, and `seefeldDeps(overrides)` — the
  same discovery harness shape as the Bürserberg tests but driven by
  `loadFixture('overpass-seefeld-stations').elements` (33 aerialway station nodes, no ways, no relations)
  with `reverseGeocode` mocked to `null` so no resort name can be invented and `fetchElevation` returning
  `1700` unless a scenario overrides it to throw. Seven `node:test` cases were added: (1) components stay
  separate — asserts `clusterComponents(...).length > 1`, that no component contains both a node within
  2 km of `SEEFELD_COORDINATE` and any node farther than 9 km (the far group is discovered by distance,
  not by id), and that the far group keeps its own all-far component; (2) `identifyResort` selects only the
  nearest component — the expected `selected.stationCount` is recomputed from the fixture's nearest
  component and cross-checked against the nodes within 1.5 km, and it must be strictly less than the 33
  station nodes in the fixture, with `selected.score` equal to the maximum candidate score and
  `selected.name === null`; (3) ambiguity — a synthetic pair of station nodes ~1.38 km apart (so they
  cannot cluster) at nearly equal distance yields `candidates.length === 2`, `selected === null`, and a
  relative score gap `(top - second) / top` below `CONFIG.thresholds.candidateScoreGap`; (4) foreign
  stations are gaps — `gaps` contains `code === 'other-components'` with `stationCount > 0` equal to the
  fixture's station nodes farther than 1.5 km, and every returned station lies within the radius of the
  fixture's nearest component; (5) valley/summit by elevation — with `fetchElevation` throwing, the lowest
  and highest selected elevations are `1558` (Hoadlbahn Talstation) and `2039` (Birgitzköpfl), both with
  `elevationSource === 'osm'` and both present among the fixture's `ele` tags, and `selectValleySummit`
  run directly on the detected stations agrees on the same OSM node ids; (6) mid station — three stations
  are returned, the middle one is neither valley nor summit, sits strictly between their elevations, is a
  mapped fixture node (`derivedMid === false`, `nameGenerated === false`), and a direct `selectMidStation`
  call proves named candidates win over unnamed ones closer to the median; (7) missing elevations — with
  `fetchElevation` throwing, `gaps` contains `code === 'missing-elevation'` whose `stationCount` and
  `osmNodeIds.length` equal the number of aerialway nodes in the nearest component without a parsable
  `ele` tag, and no returned station has a fabricated elevation.

- **Terminal & Test Outputs:**

```text
$ node --check tests/integration.test.js
SYNTAX OK

$ node --test tests/integration.test.js
✔ identifyResort finds one candidate at the fixed coordinate (2.777709ms)
✔ identifyResort caches the result for 30 days (1.044667ms)
✔ identifyResort expands the radius once when the first query is empty (0.271083ms)
✔ clusterComponents keeps distant stations in separate components (0.223959ms)
✔ scoreCandidate rewards area containment and decays with distance (0.089416ms)
✔ detectStations resolves elevation from the injected source (0.522125ms)
✔ detectStations keeps OSM ele when present (0.212042ms)
✔ filterRelevantStations excludes non-passenger aerialways (0.063916ms)
✔ attachStationsToLifts marks way endpoints (0.09125ms)
✔ clusterComponents keeps independent ski areas apart (0.779416ms)
✔ identifyResort selects the nearest component only (0.593333ms)
✔ identifyResort reports ambiguity when the score gap is below the threshold (0.169708ms)
✔ detectStations flags stations of other components (0.548334ms)
✔ valley and summit are chosen by elevation inside the selected component (0.427417ms)
✔ mid station prefers a named intermediate station (0.514541ms)
✔ stations without elevation are reported, never guessed (0.438792ms)
✔ refreshFavorite returns per-station forecast days and a snow reading (1.313917ms)
✔ snow chain prefers measured over analysis and modelled (2.554167ms)
✔ no snow source yields reading null without fabricating data (0.167416ms)
✔ stale readings are flagged, not hidden (0.392625ms)
✔ snow depth metres are converted to centimetres (0.114292ms)
✔ daily snowfall is aggregated from hourly values (0.203833ms)
✔ morning and afternoon icons come from the most severe window group (0.078125ms)
✔ fresh snow windows sum 24 h and 72 h correctly (0.080875ms)
✔ refreshFavorite records per-station errors independently (0.303084ms)
✔ refreshAll refreshes favorites without concurrent overlap (0.571583ms)
ℹ tests 26
ℹ suites 0
ℹ pass 26
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 96.015375

$ npm test
> skiwetter@1.0.0 test
> node --test tests/*.test.js

i18n: 55 key(s) not yet referenced in app sources
✔ de and en have identical key sets (1.132083ms)
✔ no empty or whitespace-only values in either dictionary (0.22475ms)
✔ every dictionary key is referenced in app sources (10.45775ms)
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS (1.097791ms)
✔ index.html has no literal user-visible text outside data-i18n mechanism (0.249125ms)
✔ identifyResort finds one candidate at the fixed coordinate (2.025792ms)
✔ identifyResort caches the result for 30 days (0.640459ms)
✔ identifyResort expands the radius once when the first query is empty (0.269416ms)
✔ clusterComponents keeps distant stations in separate components (0.334792ms)
✔ scoreCandidate rewards area containment and decays with distance (0.10475ms)
✔ detectStations resolves elevation from the injected source (0.6585ms)
✔ detectStations keeps OSM ele when present (0.217334ms)
✔ filterRelevantStations excludes non-passenger aerialways (0.064667ms)
✔ attachStationsToLifts marks way endpoints (0.095ms)
✔ clusterComponents keeps independent ski areas apart (1.033458ms)
✔ identifyResort selects the nearest component only (0.711958ms)
✔ identifyResort reports ambiguity when the score gap is below the threshold (0.187042ms)
✔ detectStations flags stations of other components (0.541167ms)
✔ valley and summit are chosen by elevation inside the selected component (0.452125ms)
✔ mid station prefers a named intermediate station (0.628084ms)
✔ stations without elevation are reported, never guessed (0.540084ms)
✔ refreshFavorite returns per-station forecast days and a snow reading (1.75525ms)
✔ snow chain prefers measured over analysis and modelled (1.208583ms)
✔ no snow source yields reading null without fabricating data (0.148875ms)
✔ stale readings are flagged, not hidden (0.32725ms)
✔ snow depth metres are converted to centimetres (0.109583ms)
✔ daily snowfall is aggregated from hourly values (0.214542ms)
✔ morning and afternoon icons come from the most severe window group (0.080959ms)
✔ fresh snow windows sum 24 h and 72 h correctly (0.079917ms)
✔ refreshFavorite records per-station errors independently (0.301584ms)
✔ refreshAll refreshes favorites without concurrent overlap (0.576083ms)
ℹ tests 31
ℹ suites 0
ℹ pass 31
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 84.398958
```

- **Discovered Anomalies/Edge Cases:**
  1. **The Seefeld fixture clusters into 9 components, not a handful.** `clusterComponents` links aerialway
     stations within 1000 m (single-linkage/transitive closure), so the 33 station nodes form 9 groups: the
     nearest has 11 nodes (max 1.11 km from the coordinate), the Patscherkofelbahn group has 6 nodes at
     9.63–9.82 km, and seven intermediate groups sit 2.4–5.7 km away. All expectations were derived from
     the fixture (distance thresholds 2 km / 9 km / 1.5 km chosen around those measured values) instead of
     hardcoded node ids.
  2. **`identifyResort` returns `selected.name === null` for this fixture.** The fixture has no area
     relation and no named area, and `reverseGeocode` is mocked to `null`, so `buildCandidate` leaves the
     candidate unnamed. The test asserts the absence of an invented name rather than asserting a resort
     name, which keeps the "never hardcode resort names" invariant honest.
  3. **The mid-station assertion initially failed.** The spec wording ("either a named station from the
     fixture or flagged `derivedMid === true` with `nameGenerated === true`") does not hold for this
     fixture: the selected intermediate station is node `267119028`, a *mapped* aerialway node that has no
     `name` tag, so `name` is `null` while `derivedMid`/`nameGenerated` are `false` — `selectMidStation`
     returns the mapped candidate and `detectStations` never calls `deriveMidStation`. The implementation is
     correct (a mapped station is not derived merely because it is unnamed), so the test was rewritten to
     assert the real contract: the mid station is a fixture node, is not derived, is unnamed-but-mapped,
     and lies between the valley and summit elevations. Named preference is verified separately with a
     direct `selectMidStation` call on synthetic stations.
  4. **Valley/summit are not lift terminals in this fixture.** There are no ways at all, so
     `attachStationsToLifts` yields an empty terminal set and `selectValleySummit` falls back to the full
     station pool. The test therefore asserts elevation extremes among the returned stations (1558 / 2039)
     rather than terminal flags.
  5. **Ambiguity scores are close but not identical.** The synthetic pair scores `0.84` and `0.828`, giving
     a relative gap of ~0.014, well below `candidateScoreGap: 0.2`; the nodes are placed ~1.38 km apart so
     the 1 km station-linkage rule cannot merge them into one component.
  6. **Missing-elevation count is component-scoped.** With `fetchElevation` throwing, the nearest component
     has 7 aerialway nodes without a parsable `ele` tag, so `missing-elevation.stationCount === 7` while
     the three selected stations keep their OSM elevations (1558, 1580, 2039) — nothing is guessed.
  7. **Pre-existing informational output:** `npm test` still prints `i18n: 55 key(s) not yet referenced in
     app sources` (warning-level audit from the i18n suite); it is not a failure and no dictionary file was
     touched.
