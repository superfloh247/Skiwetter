# Task Spec: PLAN-15 - Station detection algorithm

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/core/stations.js`
- **Prerequisites:** PLAN-10, PLAN-14

## 2. Context Isolation Boundary

- **Inbound Signals:** Overpass elements (from T12/T14 result), chosen coordinate, injected `fetchElevation` + cache.
- **Outbound Signals:** `{ stations: [valley, mid, summit], gaps: string[], derivedMid: boolean }` where each station is `Station` per SPEC §3.1.
- **Crucial Symbols to Reference:** `detectStations({ elements, lat, lon }, deps)`, `filterRelevantStations(elements)`, `attachStationsToLifts(elements)`, `resolveElevations(stations, deps)`, `selectValleySummit(stations)`, `selectMidStation(stations, lat, lon)`, `haversineM(a, b)`.

## 3. Atomic Execution Instructions

1. Filter relevant: nodes tagged `aerialway=station|gondola|cable_car|chair_lift|drag_lift*`; exclude `zip_line` and `aerialway:usage=industrial` (REQ-STA-01/05).
2. Attach nodes to lift ways via shared node IDs; stations on ≥1 lift way are terminals.
3. Elevations: `ele` tag → else `fetchElevation` (cached 30 d) → else null with `elevationSource: null` (REQ-STA-04).
4. Valley = lowest elevation terminal, summit = highest; ties → nearest to chosen coordinate. Stations without elevation excluded from min/max selection but still listed as uncertain (REQ-STA-06).
5. Mid: named station, neither valley nor summit, elevation closest to median of known station elevations; if none, derive: pick station nearest the median elevation and mark `nameGenerated: true`, `derivedMid: true` (REQ-STA-02).
6. Missing names → `nameGenerated: true` with localized generated label key (`stations.generated.valley` etc. + lift name param when known) (REQ-STA-03).
7. If fewer than 3 stations: return what exists + `gaps` array describing what is missing; never invent (REQ-STA-06).
8. Disconnected subareas: use the component nearest the chosen coordinate (clustering from T14); expose other components' stations count in `gaps` info.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function detectStations({ elements, lat, lon }, deps = {}) {
  // returns { stations: Station[], gaps: GapInfo[], derivedMid: boolean }
}
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/stations.js`
- [ ] **Behavioral Assertion:** Mocked tests: fixture `overpass-stations.json` → valley/mid/summit picked by elevation; `overpass-sparse-stations.json` (no names, no `ele`) → generated labels + elevation via injected mock + gaps flagged; missing-elevation station excluded from valley/summit (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_