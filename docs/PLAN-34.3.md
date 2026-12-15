# Task Spec: PLAN-34.3 - Datenquellen und APIs table

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(Datenquellen und APIs table appended; endpoints and licences verified against js/config.js and docs/API-RESEARCH.md)_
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

- [x] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [x] **Behavioral Assertion:** each licence string appears in `docs/API-RESEARCH.md`; the
  TTL numbers in the README equal `CONFIG.ttl`; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation

- **Implementation Details:** Appended `## Datenquellen und APIs` to `README.md` after
  `## Architektur`: a German Markdown table with columns `Datenquelle`, `Zweck`, `Lizenz`,
  `Hinweis` covering exactly the eight sources the code uses — Open-Meteo forecast and
  elevation (CC BY 4.0, no API key, models tried as `best_match`, `icon_d2`, `icon_eu` per
  `MODELS` in `js/api/openMeteo.js`), GeoSphere Austria SNOWGRID-CL (CC BY 4.0, metres
  converted to centimetres), GeoSphere Austria SYNOP (CC BY 4.0, measured values from the
  curated `SYNOP_STATIONS` list in `js/api/geosphere.js`), Overpass with all three mirrored
  instances from `CONFIG.endpoints.overpassInstances` (ODbL, queried only on add/rescan),
  Nominatim reverse geocoding (ODbL, one request per second, 30-day cache), OSM map tiles
  (`CONFIG.endpoints.tileUrl`, loaded only while the picker is open), Leaflet 1.9.4
  (BSD-2-Clause, vendored) and the Inter font files (SIL Open Font License 1.1, licence text
  in `fonts/OFL.txt`). Every endpoint string was copied from `js/config.js` and every licence
  from `docs/API-RESEARCH.md`. Two closing German sentences state that no source needs an API
  key or an account and list the cache lifetimes taken from `CONFIG.ttl`.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ npm test
ℹ tests 221
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4

# factual cross-check against js/config.js, docs/API-RESEARCH.md and fonts/OFL.txt
ttl geoDays = 30 -> README contains "30 Tage": true
ttl forecastHours = 3 -> README contains "3 Stunden": true
ttl snowHours = 1 -> README contains "1 Stunde": true
ttl snowModelHours = 3 -> README contains "3 Stunden": true
ttl elevationDays = 30 -> README contains "30 Tage": true
licence CC BY 4.0 -> API-RESEARCH: true README: true
licence ODbL -> API-RESEARCH: true README: true
licence BSD-2-Clause -> API-RESEARCH: true README: true
licence SIL Open Font License -> fonts/OFL.txt: true README: true
endpoint https://api.open-meteo.com/v1/forecast -> README: true
endpoint https://api.open-meteo.com/v1/elevation -> README: true
endpoint https://dataset.api.hub.geosphere.at/v1 -> README: true
endpoint https://overpass-api.de/api/interpreter -> README: true
endpoint https://overpass.kumi.systems/api/interpreter -> README: true
endpoint https://overpass.private.coffee/api/interpreter -> README: true
endpoint https://nominatim.openstreetmap.org/reverse -> README: true
endpoint https://tile.openstreetmap.org/{z}/{x}/{y}.png -> README: true
```

- **Discovered Anomalies/Edge Cases:**
  - The first verification pass compared the TTLs with the inflected forms `30 Tagen` and
    `1 Stunden`, which the README does not use — the German sentence names the durations in
    the nominative (`30 Tage`, `1 Stunde`). Re-checked with those forms, all five values match
    `CONFIG.ttl`.
  - `docs/API-RESEARCH.md` does not mention the Inter font or its licence, so the SIL Open Font
    License claim was verified against `fonts/OFL.txt` instead (its header reads “This Font
    Software is licensed under the SIL Open Font License, Version 1.1.”). This is the only
    licence string in the README that is not present in the research document.
  - The research document lists `https://archive-api.open-meteo.com/v1/archive` as reachable but
    explicitly unused; it is therefore not listed as a data source, matching instruction 5.
  - `CONFIG.endpoints.geosphereBase` is a single base URL used by both the SNOWGRID and SYNOP
    datasets, so the two rows repeat the same base URL rather than inventing dataset URLs; the
    dataset names (`synop-v1-1h`, SNOWGRID-CL) come from `js/api/geosphere.js`.
  - No application code was changed; the suite stayed at 221 tests / 217 pass / 4 skipped.
