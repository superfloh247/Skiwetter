# Task Spec: PLAN-34.3 - Datenquellen und APIs table

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Datenquellen und APIs` to `README.md`)_
- **Target File:** `README.md` (append after `## Architektur`)
- **Prerequisites:** PLAN-34.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `js/config.js` endpoint values, `docs/API-RESEARCH.md`
  licence and rate-limit facts, `js/api/openMeteo.js`, `js/api/geosphere.js`,
  `js/api/overpass.js`, `js/api/nominatim.js`, `vendor/leaflet/`, `fonts/OFL.txt`.
- **Outbound Signals (Outputs):** `README.md` section `## Datenquellen und APIs` with a
  Markdown table.
- **Crucial Symbols to Reference:** `CONFIG.endpoints.openMeteoForecast`,
  `CONFIG.endpoints.openMeteoElevation`, `CONFIG.endpoints.geosphereBase`,
  `CONFIG.endpoints.overpassInstances`, `CONFIG.endpoints.nominatimReverse`,
  `CONFIG.endpoints.tileUrl`, `SYNOP_STATIONS`, `SNOWGRID-CL`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Datenquellen und APIs` in German.
2. Add a Markdown table with columns `Datenquelle`, `Zweck`, `Lizenz`, `Hinweis` covering
   exactly:
   - Open-Meteo (forecast + elevation) — CC BY 4.0 — no API key, model fallbacks.
   - GeoSphere Austria SNOWGRID-CL — CC BY 4.0 — modelled snow depth analysis, metres
     converted to centimetres.
   - GeoSphere Austria SYNOP station observations — CC BY 4.0 — measured snow depth from a
     curated Austrian station list.
   - OpenStreetMap / Overpass API — ODbL — ski-area and lift-station data, request only on
     add/rescan, mirrored instances.
   - Nominatim — ODbL — reverse geocoding only, at most one request per second, 30-day cache.
   - OpenStreetMap map tiles — OSM tile server, used by the vendored Leaflet map.
   - Leaflet 1.9.4 — BSD-2-Clause, vendored locally.
   - Inter font files — SIL Open Font License (see `fonts/OFL.txt`).
3. State in German that no data source requires an API key or an account.
4. State the cache TTLs in German (geo 30 days, forecast 3 hours, snow 1 hour, modelled snow
   3 hours, elevation 30 days) — values must match `js/config.js`.
5. Do not add any data source that is not used by the code.

Global invariants: German prose; every endpoint and licence must be copied from the code or
`docs/API-RESEARCH.md`, never invented.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Datenquellen und APIs

| Datenquelle | Zweck | Lizenz | Hinweis |
|---|---|---|---|
| Open-Meteo | … | CC BY 4.0 | … |
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [ ] **Behavioral Assertion:** each licence string appears in `docs/API-RESEARCH.md`; the
  TTL numbers in the README equal `CONFIG.ttl`; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
