# Task Spec: PLAN-34.9 - README verification (German-only, factual accuracy, no plan references)

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(README.md verified: German-only prose, factual accuracy, no plan references)_
- **Target File:** `README.md` (verification only; fix only README wording errors)
- **Prerequisites:** PLAN-34.1, PLAN-34.2, PLAN-34.3, PLAN-34.4, PLAN-34.5, PLAN-34.6,
  PLAN-34.7, PLAN-34.8

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the completed `README.md`, `js/config.js`, `package.json`,
  `docs/API-RESEARCH.md`, the repository tree, `vendor/leaflet/LICENSE`, `fonts/OFL.txt`.
- **Outbound Signals (Outputs):** a verified README; a verification log in section 6. No
  production code changes.
- **Crucial Symbols to Reference:** `grep`, `CONFIG.kofiUrl`, `CONFIG.ttl`,
  `SUPPORTED_LANGUAGES`, `THEME_MODES`.

## 3. Atomic Execution Instructions

1. Verify the README is written in German: run
   `grep -cE "[äöüÄÖÜß]" README.md` and confirm a substantial count; then scan the headings
   (`grep -n "^#" README.md`) and confirm every heading is German.
2. Verify no English prose paragraphs remain (technical terms, API names, commands and URLs
   are allowed).
3. Verify factual accuracy:
   - every path mentioned in the README exists (`ls`),
   - every command mentioned exists in `package.json` or is a valid Node invocation,
   - every TTL number equals `CONFIG.ttl`,
   - every endpoint mentioned equals `CONFIG.endpoints`,
   - the Ko-fi URL equals `CONFIG.kofiUrl`,
   - the theme modes equal `THEME_MODES` and the languages equal `SUPPORTED_LANGUAGES`,
   - the Leaflet version mentioned equals the vendored file's version.
4. Verify no planning references: `grep -c "PLAN-" README.md` prints `0` and
   `grep -c "docs/PLAN" README.md` prints `0`.
5. Verify the README contains no fabricated feature, data source or licence.
6. Run `npm test` and confirm the suite is still green.
7. Record the verification commands and their real output in section 6.

Global invariants: verification only; fix README wording, never the implementation.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
grep -cE "[äöüÄÖÜß]" README.md
grep -n "^#" README.md
grep -c "PLAN-" README.md
grep -n "ko-fi.com/florian500" README.md
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` -> 221 tests, 217 pass, 0 fail, 4 skipped; `node --check` clean for all `js/**/*.js` and `sw.js`
- [X] **Behavioral Assertion:** all 16 headings are German and the strict English-prose scan
  returns 0 hits; `grep -c "PLAN-" README.md` and `grep -c "docs/PLAN" README.md` both print `0`;
  every referenced path exists (34 tree entries, 0 missing, 0 uncovered tracked files) and every
  command matches `package.json` (`test`) or a valid Node/Python invocation; TTLs, endpoints,
  Ko-fi URL, languages, theme modes and the Leaflet version all equal the code.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Verification-only pass over the finished `README.md` (334 lines,
  16 headings). A Python script compared the README against the repository: every path in inline
  code and in the ```text tree block was checked with `pathlib.Path.exists()` and against
  `git ls-files` (excluding `.agents/` and `docs/`) so that no tracked file is uncovered and no
  entry points at a non-existent path; every URL in the README was compared with the URL set in
  `js/config.js` (both directions empty); the TTL sentence was compared with `CONFIG.ttl`
  (`geoDays 30`, `forecastHours 3`, `snowHours 1`, `snowModelHours 3`, `elevationDays 30`); the
  Ko-fi URL, `SUPPORTED_LANGUAGES`, `THEME_MODES` and the Leaflet version were compared with
  `js/config.js`, `js/i18n/i18n.js`, `js/ui/theme.js` and the vendored `vendor/leaflet/leaflet.js`
  header. German-only prose was checked with `grep -cE "[äöüÄÖÜß]"` plus a heading scan, plus a
  stricter Python scan that strips code fences, table rows, inline code and URLs before looking
  for English function words. Four inaccuracies found by this pass were fixed in the README
  wording only: the data-source table claimed the Open-Meteo attribution "Open-Meteo.com" stands
  in the footer, but `js/i18n/de.js`/`en.js` render `about.openMeteo` as "Open-Meteo" and no
  string containing "Open-Meteo.com" exists in `js/`, `index.html` or `css/` — the row now says
  the source is named „Open-Meteo" in the about section; the Overpass row claimed the attribution
  „© OpenStreetMap contributors" appears in the UI, but the German label is
  „© OpenStreetMap-Mitwirkende", so the row now names the about-section label; the licences
  paragraph claimed the attributions are shown "im Footer", but `renderFooter()` only renders the
  `#about` link, the Ko-fi link and the „Datenquellen" label — it now says the attributions are in
  the about section opened from the footer link, plus the picker's „Kartendaten
  © OpenStreetMap-Mitwirkende"; and three wording errors were corrected („beide dictionaries" ->
  „beide Wörterbücher", „Hinweisbanner … das sich" -> „der sich", „GitHub Pages html-Dateien
  können lange gecacht werden" -> „GitHub Pages kann HTML-Dateien lange cachen"). No production
  code, test or configuration file was modified.

- **Terminal & Test Outputs:**

```text
$ grep -cE "[äöüÄÖÜß]" README.md
120

$ grep -n "^#" README.md
1:# Skiwetter
12:## Projektübersicht
21:## Funktionen
42:## Technologie
55:## Architektur
120:## Datenquellen und APIs
139:## Datenschutz
167:### Lokale Speicherung
184:## Lokale Entwicklung
197:## Tests
229:## Deployment auf GitHub Pages
254:## Als App installieren
273:## Sprachen
281:## Themes
293:## Lizenzen und Quellenangaben
313:## Bekannte Einschränkungen

$ grep -c "PLAN-" README.md
0
$ grep -c "docs/PLAN" README.md
0

$ grep -c "ko-fi.com/florian500" README.md
1
$ grep -n "kofiUrl" js/config.js
11:  kofiUrl: 'https://ko-fi.com/florian500',

$ python3 - <<'PY'   # inline checks: paths, tree, URLs, TTLs, langs, themes, Leaflet
inline paths checked: 35 -> missing: ['/Skiwetter/', 'navigator.geolocation', 'tile.openstreetmap.org']
tree entries: 34 | missing: [] | uncovered tracked: []
README urls not in config: []
config urls not in README: []
CONFIG.ttl: {'geoDays': '30', 'forecastHours': '3', 'snowHours': '1', 'snowModelHours': '3', 'elevationDays': '30'}
README: Stationen 30 Tage, Vorhersage 3 Stunden, gemessene Schneehöhe 1 Stunde, modellierte
        Schneehöhe 3 Stunden, Höhenmodell 30 Tage.
README numbers: [('30', 'Tage'), ('3', 'Stunden'), ('1', 'Stunde'), ('3', 'Stunden'), ('30', 'Tage')]
langs: 'de', 'en'   themes: 'auto', 'light', 'dark'
leaflet vendored:  * Leaflet 1.9.4, a JS library for interactive maps. https://leafletjs.com
README leaflet: ['1.9.4']
english prose hits after stripping latin technical tokens: 0

$ npm test
✔ endpoint list is complete and HTTPS-only (0.061667ms)
✔ appVersion is a non-empty string (0.025334ms)
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 128.296583

$ for f in $(find js -name '*.js') sw.js; do node --check "$f"; done && echo "syntax ok"
syntax ok
```

- **Discovered Anomalies/Edge Cases:** The path check reports three "missing" entries that are
  not repository paths: `/Skiwetter/` is the Pages URL path, `navigator.geolocation` is a browser
  API and `tile.openstreetmap.org` is a host name — all three are intentional and were confirmed
  as such rather than treated as broken references. The tree block lists directories
  (`js/api/`, `js/core/`, `js/i18n/`, `js/ui/`, `tests/fixtures/`, `vendor/leaflet/`) instead of
  every file, so coverage was computed by prefix matching against `git ls-files`: 0 uncovered
  tracked files. `grep -cE "[äöüÄÖÜß]"` counts 120 lines containing German diacritics, but that
  alone cannot prove German-only prose, so the stricter scan (strip fences, tables, inline code
  and URLs, then strip remaining latin tokens before searching English function words) returned
  0 hits; the naive scan had 21 hits that were all technical terms such as `localStorage`,
  `Pull-to-Refresh` and `beforeinstallprompt`, which the spec explicitly allows. The TTL
  extraction initially produced an empty dict because `cfg.index('thresholds')` matched the
  comment text before the `ttl` block, so the slice was empty; the fix was to take the block up
  to the closing brace after the `ttl` key. Two README claims were factually wrong in a way the
  earlier per-section checks had missed because they compared dictionary keys rather than rendered
  strings — the footer does not contain the attribution texts, and "Open-Meteo.com" never appears
  in the UI. Both were reworded to match the implementation; `docs/API-RESEARCH.md` §1.4 and §3.4
  still describe the *required* attribution strings, so the README keeps the licence names
  (CC BY 4.0, ODbL) while describing where the labels actually appear. Pre-existing defects
  remain documented but untouched (out of scope for this verification subtask): the PTR indicator
  classes in `js/ui/ptr.js` are not styled by `css/components.css`, and `window.__skiLocale` is
  read by `js/ui/detail.js` and `js/ui/favorites.js` but never assigned.
