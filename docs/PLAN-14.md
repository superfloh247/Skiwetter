# Task Spec: PLAN-14 - Resort identification and candidate clustering

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/core/geo.js`
- **Prerequisites:** PLAN-10, PLAN-12, PLAN-13

## 2. Context Isolation Boundary

- **Inbound Signals:** `{ lat, lon }`, injected clients (`fetchSkiAreaData`, `reverseGeocode`, `fetchElevation`), injected cache.
- **Outbound Signals:** `Candidate[]` sorted by score: `{ name, nameSource: 'osm'|'nominatim'|'generated', areaGeometry, liftCount, pisteCount, score, containsCoordinate }`.
- **Crucial Symbols to Reference:** `identifyResort({ lat, lon }, deps)` → `{ candidates, selected }`, `clusterComponents(elements)`, `scoreCandidate(candidate, lat, lon)`, `CONFIG.thresholds.resortRadiusM`, `candidateScoreGap`.

## 3. Atomic Execution Instructions

1. Fetch ski-area data (Overpass) within `resortRadiusM`; if empty, expand once to 2× radius.
2. Cluster elements into connected components: shared node IDs between ways; areas overlapping or within 300 m of a way/area count as connected (REQ-SEL-03, never merge independent resorts).
3. Name each component: area `name` tag → else nearest `place=village|hamlet|town` name from the same result → else Nominatim hint → else generated `Skigebiet bei {locality}` (localized key + param).
4. Score: +1.0 if coordinate inside an area; else distance-based decay; + lift/piste density factor.
5. Ambiguity: if top-2 scores within `candidateScoreGap` (20%) → both returned as selectable candidates (UI T25 shows choice).
6. Cache the full result 30 days keyed by rounded coordinate (REQ-SEL-04).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function identifyResort({ lat, lon }, deps = {}) {
  // returns { candidates: Candidate[], selected: Candidate | null }
}
export function clusterComponents(elements) { /* ... */ }
export function scoreCandidate(candidate, lat, lon) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/geo.js`
- [ ] **Behavioral Assertion:** Mocked tests with `tests/fixtures/overpass-stations.json` (single area found), `overpass-seefeld-stations.json` (multiple components → separate candidates), `nominatim-reverse.json` (name fallback chain) (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Implemented `js/core/geo.js` with `identifyResort({lat,lon}, deps)` returning `{candidates, selected}`. The Overpass fetch uses `CONFIG.thresholds.resortRadiusM` (3000 m) with one expansion to 2× when the result is empty; results are cached 30 days under key `geo-resort-{lat.toFixed(3)}-{lon.toFixed(3)}` via injected `cacheGet`/`cacheSet`. `clusterComponents(elements)` builds connected components with union-find: nodes are keyed by OSM ID, ways union with all their member nodes and with other ways sharing node IDs, aerialway stations within 1000 m union (single-linkage), and geometry centroids within 300 m connect ways/areas; components without ski-relevant elements are dropped. `buildCandidate` requires lift ways or stations, names the component from the area `name` tag (`osm`), else `Skigebiet bei {locality}` (`nominatim`), else an unnamed generated candidate; `scoreCandidate` awards +1.0 inside an area or within 500 m with linear decay to 0 at 3 km (no-area fallback via nearest station, max 0.9) plus a density factor `min(0.5, (lifts+pistes)×0.02)`. Candidates are sorted by score descending; when the top two scores are within `candidateScoreGap` (0.2), `selected` is `null` so the UI can offer a choice. Helpers: `extractGeometry`, `centroid`, `pointInPolygon` (ray-cast), `distanceToGeometryM`, `haversineM`. All dependencies (fetch, geocoder, cache, clock) are injectable for tests.
- **Terminal & Test Outputs:**

```text
$ node --check js/core/geo.js
(no output — syntax OK)

$ npm test
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ duration_ms 75

Fixture checks (mocked, node --input-type=module):
fixture1 (overpass-stations.json): 1 candidate "Skigebiet bei Bürserberg" (nameSource=nominatim), selected set, 1 fetch
seefeld (overpass-seefeld-stations.json): 9 candidates, selected "Skigebiet bei Seefeld"
cache hit on second identifyResort call: 0 additional fetches
two disconnected groups 10 km apart: 2 components
ways sharing a node: 1 component
ambiguity (top-2 within gap): selected = null
```

- **Discovered Anomalies/Edge Cases:** (1) Initial union-find only linked ways via shared node IDs, so ways were never connected to their own member nodes — two disconnected fixture groups produced 6 components instead of 2; fixed by unioning each way with its member nodes. (2) Node-only Overpass fixtures (all three fixtures contain only nodes, no ways) produced one component per node; added station-proximity clustering (1000 m single-linkage) so lift stations form components. (3) The seefeld fixture legitimately yields 9 clusters: pairwise distances between its station groups exceed the 1000 m threshold (e.g. Talstation Muttereralmbahn ↔ Nockhof 1131 m, Nockhof ↔ Talstation Nockspitzbahn 3272 m); an earlier test expectation of a single candidate was wrong and was removed. (4) Live Overpass instances were unavailable from this machine (IP ban on overpass-api.de, mirrors broken), so verification used the recorded fixtures only; live behavior must be re-checked in the integration test task.

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_