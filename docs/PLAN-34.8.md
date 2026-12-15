# Task Spec: PLAN-34.8 - Lizenzen, Quellenangaben (Ko-fi) and Bekannte Einschränkungen

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Lizenzen und Quellenangaben` and `## Bekannte Einschränkungen` to `README.md`)_
- **Target File:** `README.md` (append after `## Themes`)
- **Prerequisites:** PLAN-34.7

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `docs/API-RESEARCH.md` licence facts, `vendor/leaflet/LICENSE`,
  `fonts/OFL.txt`, `CONFIG.kofiUrl`, the about/attribution section implemented in
  `js/ui/app.js`, `docs/SPEC.md` §12 known limitations.
- **Outbound Signals (Outputs):** `README.md` sections `## Lizenzen und Quellenangaben` and
  `## Bekannte Einschränkungen` in German.
- **Crucial Symbols to Reference:** `CONFIG.kofiUrl`, `vendor/leaflet/LICENSE`,
  `fonts/OFL.txt`, `footer.attribution`, `footer.kofi`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Lizenzen und Quellenangaben` in German listing, in the same order
   as the app's about section: © OpenStreetMap contributors (ODbL), Nominatim (ODbL),
   Overpass API (ODbL data via OSM), Open-Meteo.com (CC BY 4.0), GeoSphere Austria
   (CC BY 4.0), Leaflet 1.9.4 (BSD-2-Clause, licence text vendored in
   `vendor/leaflet/LICENSE`), OpenStreetMap map tiles, Inter font (SIL Open Font License,
   `fonts/OFL.txt`).
2. State in German that the app shows these attributions in the footer and in the linked
   about section, in both languages.
3. State the Ko-fi link verbatim: `https://ko-fi.com/florian500`, reused unchanged from
   Segelwetter, and note that the Open-Meteo free tier explicitly permits donation/tip-jar
   income for non-commercial apps.
4. Append an H2 section `## Bekannte Einschränkungen` in German covering: OSM data
   completeness varies (sparse areas show flagged gaps instead of invented data); Overpass
   instance instability is mitigated by backoff, mirrors and cached geo data; SYNOP covers a
   curated Austrian station list only; the freezing level is not a snow line and is labelled
   as such; modelled snow depth can deviate from measured reality; iOS separates Safari and
   home-screen storage and may evict storage after about a week of non-use; iOS has no
   `beforeinstallprompt` and no native pull-to-refresh in standalone mode; GitHub Pages can
   cache HTML (mitigated by the versioned service-worker cache); transient provider errors are
   retried and fall back to cached data.
5. Do not present any limitation as a bug; describe them as documented platform/provider
   behaviour.

Global invariants: German prose; licence strings copied from the vendored files and
`docs/API-RESEARCH.md`; Ko-fi URL copied from `js/config.js`.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Lizenzen und Quellenangaben

<German attribution list>

## Bekannte Einschränkungen

<German bullet list>
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [ ] **Behavioral Assertion:** `grep -n "ko-fi.com/florian500" README.md` matches exactly one
  URL equal to `CONFIG.kofiUrl`; `vendor/leaflet/LICENSE` and `fonts/OFL.txt` exist;
  `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
