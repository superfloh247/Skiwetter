# Task Spec: PLAN-34 - README.md (entirely German)

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `README.md`
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33

## 2. Context Isolation Boundary

- **Inbound Signals:** Actual implemented state of the app (source of truth), SPEC, API-RESEARCH, live integration test findings.
- **Outbound Signals:** German README describing the real app.
- **Crucial Symbols to Reference:** Required sections (brief §5): Projektübersicht, Funktionen, Technologie, Datenquellen und APIs, Architektur, Lokale Entwicklung, GitHub-Pages-Deployment, Installation als PWA, Sprachen und Übersetzungen, Tests, Lizenzen und Quellenangaben (incl. Ko-fi), Bekannte Einschränkungen.

## 3. Atomic Execution Instructions

1. Write entirely in German (technical names/URLs/licence names may stay as-is).
2. Datenquellen section: per source purpose, data, endpoint/docs URL, licence, attribution, limitations, rate limits, direct browser access yes/no; distinguish measured (SYNOP) vs analysis (SNOWGRID) vs modelled (Open-Meteo).
3. Privacy note: which data (coordinates) goes to which third party (Open-Meteo, GeoSphere, Overpass, Nominatim, OSM tiles).
4. Tests section: `npm ci`, `npm test`, opt-in `SKI_LIVE_TESTS=1`; document live-test findings and data limitations.
5. Bekannte Einschränkungen: incomplete OSM, unreliable elevations, missing snow reports, API limits, modelled vs measured snow, iOS offline limits, Safari vs home-screen localStorage separation, storage eviction, squircle fallback on iOS < 27.3.
6. Deployment: step-by-step GitHub Pages incl. subpath verification.
7. Describe only what is actually implemented — verify against the code.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
# Skiwetter
## Projektübersicht
## Funktionen
## Technologie
...
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `grep -cE "[äöüÄÖÜß]" README.md` (German content present)
- [ ] **Behavioral Assertion:** Manual read-through: no English prose sections; all brief §5 sections present; claims match implementation.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_