# Task Spec: PLAN-14 - Resort identification and candidate clustering

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_