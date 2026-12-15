# Task Spec: PLAN-34.8 - Lizenzen, Quellenangaben (Ko-fi) and Bekannte Einschränkungen

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(appended `## Lizenzen und Quellenangaben` and `## Bekannte Einschränkungen` to `README.md`)_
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

- [X] **Automated Test Run:** `npm test` -> 221 tests, 217 pass, 0 fail, 4 skipped
- [X] **Behavioral Assertion:** `grep -c "ko-fi.com/florian500" README.md` prints `1` and the
  matched URL equals `CONFIG.kofiUrl` (`js/config.js:11`); `vendor/leaflet/LICENSE` (1395 bytes, 8 Dez.)
  and `fonts/OFL.txt` (4380 bytes) exist; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Appended two H2 sections to `README.md` after `## Themes`
  (README grew from 292 to 334 lines): `## Lizenzen und Quellenangaben` and
  `## Bekannte Einschränkungen`. The attribution list is a bulleted list in the exact order the
  about dialog renders its keys in `js/ui/app.js` (`about.osm`, `about.nominatim`,
  `about.overpass`, `about.openMeteo`, `about.geosphere`, `about.tiles`, `about.leaflet`), with
  the font added last since it is not part of the dialog. Licence strings were copied from the
  sources rather than recalled: ODbL and the attribution requirement from `docs/API-RESEARCH.md`
  §3/§4/§5, CC BY 4.0 for Open-Meteo (§1.4) and GeoSphere (§2/§3), BSD-2-Clause confirmed
  against the first line of `vendor/leaflet/LICENSE` ("BSD 2-Clause License"), and SIL Open Font
  License 1.1 against `fonts/OFL.txt` ("This Font Software is licensed under the SIL Open Font
  License, Version 1.1."). Leaflet 1.9.4 is the vendored version. The paragraph about the footer
  and about section matches `renderFooter()`, which appends the `#about` link
  (`t('footer.attribution')`) and the Ko-fi link (`CONFIG.kofiUrl`, `target="_blank"`,
  `rel="noopener"`), and `renderAbout()` renders the same attributions from the active
  dictionary, so they appear in both languages. The Ko-fi URL is written verbatim as
  `https://ko-fi.com/florian500` and the donation permission is quoted from
  `docs/API-RESEARCH.md` §1.4 ("The published terms explicitly permit tip-jar / donation income
  (including Ko-fi) for non-commercial apps"). `## Bekannte Einschränkungen` is a nine-item
  bullet list mirroring `docs/SPEC.md` §12 (OSM completeness, Overpass 502 overload with
  backoff/mirrors/cached geo data, curated Austrian SYNOP list, freezing level is not a snow
  line, modelled snow depth deviates, iOS storage separation plus ~7-day eviction, no
  `beforeinstallprompt` and no native PTR in standalone, Pages HTML caching mitigated by the
  versioned SW cache, transient provider 503s retried with cached fallback). Each item is phrased
  as documented platform/provider behaviour, not as a defect. No other file was touched.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ grep -c "ko-fi.com/florian500" README.md
1

$ grep -n "ko-fi.com/florian500" README.md
308:Sprachen. Der Link „Unterstütze mich auf Ko-fi“ führt zu `https://ko-fi.com/florian500`,

$ grep -n "kofiUrl" js/config.js
11:  kofiUrl: 'https://ko-fi.com/florian500',

$ ls -l vendor/leaflet/LICENSE fonts/OFL.txt
-rw-r--r--@ 1 lindner  staff  4380  9 Dez. 12:48 fonts/OFL.txt
-rw-r--r--@ 1 lindner  staff  1395  8 Dez. 12:48 vendor/leaflet/LICENSE

$ head -1 vendor/leaflet/LICENSE
BSD 2-Clause License

$ head -3 fonts/OFL.txt
Copyright (c) 2016 The Inter Project Authors (https://github.com/rsms/inter)

This Font Software is licensed under the SIL Open Font License, Version 1.1.

$ npm test
✔ endpoint list is complete and HTTPS-only (0.060625ms)
✔ appVersion is a non-empty string (0.027292ms)
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 108.684833

$ grep -n "^## " README.md
12:## Projektübersicht
21:## Funktionen
42:## Technologie
55:## Architektur
120:## Datenquellen und APIs
139:## Datenschutz
184:## Lokale Entwicklung
197:## Tests
229:## Deployment auf GitHub Pages
254:## Als App installieren
273:## Sprachen
281:## Themes
293:## Lizenzen und Quellenangaben
312:## Bekannte Einschränkungen
```

- **Discovered Anomalies/Edge Cases:** The footer link key is `footer.attribution`, but its
  German/English labels are „Datenschutz"/"Privacy" — the footer therefore shows a privacy-labelled
  link that opens the about dialog, so the README says the attributions appear "im Footer und in
  der verlinkten About-Sektion" instead of claiming the footer lists them. `docs/API-RESEARCH.md`
  does not mention the Inter licence at all, so the SIL OFL 1.1 wording was taken from
  `fonts/OFL.txt` directly (the same value already used in the `## Datenquellen und APIs` table).
  The about dialog's Leaflet entry additionally links the licence text (`t('footer.attribution')`
  on a licence link), which the README reflects by pointing at `vendor/leaflet/LICENSE`. The
  Ko-fi URL appears exactly once in the README (`grep -c` = 1) even though the earlier
  `## Funktionen` section mentions Ko-fi without the URL, so the acceptance criterion of a single
  URL match holds. Pre-existing defects noted but not touched (out of scope): the PTR indicator
  classes in `js/ui/ptr.js` are not styled by `css/components.css`, and `window.__skiLocale` is
  read by `js/ui/detail.js` and `js/ui/favorites.js` but never assigned.
