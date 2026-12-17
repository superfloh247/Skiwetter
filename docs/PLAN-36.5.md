# Task Spec: PLAN-36.5 - Deliverable hygiene audit (no plan references, no fabricated data, attribution, CSP)

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(all ten hygiene audits run; one comment-only innerHTML violation fixed)_
- **Target File:** `index.html` (audit target; fix only violations found here)
- **Prerequisites:** PLAN-34, PLAN-36.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** all deliverable files (`index.html`, `css/`, `js/`, `sw.js`,
  `manifest.webmanifest`, `README.md`, `vendor/`, `icons/`, `fonts/`, `tests/`),
  `docs/API-RESEARCH.md`, `docs/SPEC.md`.
- **Outbound Signals (Outputs):** an audit log in section 6; fixes only for violations found.
- **Crucial Symbols to Reference:** CSP meta tag, `innerHTML` occurrences, `CONFIG.kofiUrl`,
  attribution keys, `vendor/leaflet/LICENSE`, `fonts/OFL.txt`.

## 3. Atomic Execution Instructions

1. **Plan-reference audit:** `grep -rn "PLAN-" index.html css js sw.js manifest.webmanifest
   README.md tests scripts .github` must return zero matches. Fix any occurrence found.
2. **innerHTML audit:** `grep -rn "innerHTML" js` must return zero matches (REQ-TECH-06);
   if any exists, replace it with `textContent` or explicit escaping and document the fix.
3. **CSP audit:** assert `index.html` contains a restrictive CSP meta tag with
   `default-src 'self'`, and that `connect-src` lists exactly the API hosts used by
   `js/config.js` plus the OSM tile host — no wildcard, no analytics host.
4. **Fabricated-data audit:** confirm no module invents names, elevations or snow depths:
   grep for fallback literals that could fabricate values and confirm the gap-reporting paths
   are used instead.
5. **Attribution audit:** assert the footer/about section renders all required attributions in
   both dictionaries and that the Ko-fi URL equals `CONFIG.kofiUrl`
   (`https://ko-fi.com/florian500`).
6. **Licence-file audit:** assert `vendor/leaflet/LICENSE` and `fonts/OFL.txt` exist and are
   non-empty.
7. **Dependency audit:** assert no app file imports from `node_modules` and that
   `package.json` has no `dependencies` (only test tooling).
8. **Tracking audit:** assert no analytics/tracking script or pixel exists anywhere in the
   deliverables.
9. **Geolocation audit:** assert `navigator.geolocation` is only called from an explicit user
   action handler.
10. Record every audit command and its real output in section 6.

Global invariants: audit only; fixes limited to violations.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
grep -rn "PLAN-" index.html css js sw.js manifest.webmanifest README.md tests scripts .github
grep -rn "innerHTML" js
grep -n "Content-Security-Policy" index.html
grep -rn "node_modules" js
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` green after any fix
- [X] **Behavioral Assertion:** plan-reference grep returns 0 matches; `innerHTML` grep returns
  0 matches; CSP present; licence files present.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Audit-only subtask over the deliverables (`index.html`, `css/`,
  `js/`, `sw.js`, `manifest.webmanifest`, `README.md`, `vendor/`, `fonts/`, `tests/`,
  `scripts/`, `.github/`). All ten checks from §3 were run with real commands; nine passed
  unchanged and one needed a fix.
  1. **Plan references:** `grep -rn "PLAN-"` over all deliverable paths returned no matches.
  2. **innerHTML (REQ-TECH-06):** `grep -rn "innerHTML" js` returned exactly one hit —
     `js/ui/favorites.js:3`, a *comment* stating that OSM data is never inserted via
     `innerHTML`. There is no `innerHTML` assignment anywhere (`grep -rnE "innerHTML\s*=" js`
     → 0 matches), so the acceptance criterion was violated only by the wording of the
     comment. The comment was reworded to „never inserted as raw markup“; no behaviour
     changed and `node --check js/ui/favorites.js` passes. This is the only production change
     made by this subtask.
  3. **CSP:** `index.html:6` declares
     `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline';
     img-src 'self' data: https://tile.openstreetmap.org; connect-src …; manifest-src 'self';
     worker-src 'self'`. A Python comparison of the directives against `js/config.js` shows
     `connect-src` equals the API host set exactly (`api.open-meteo.com`,
     `dataset.api.hub.geosphere.at`, `overpass-api.de`, `overpass.kumi.systems`,
     `overpass.private.coffee`, `nominatim.openstreetmap.org`) — the symmetric difference is
     empty; `ko-fi.com` is deliberately absent because it is a navigation link, not a fetch
     target, and `tile.openstreetmap.org` appears only in `img-src`. No `*` wildcard, no
     analytics host, and `index.html` loads no external `src`/`href` URL (Leaflet is vendored).
     `'unsafe-inline'` in `script-src`/`style-src` is required by the inline theme bootstrap in
     `index.html:23-31` and is documented in the README.
  4. **Fabricated data:** no module invents names, elevations or snow depths. The only literal
     host of station metadata is the curated SYNOP list in `js/api/geosphere.js:30-52`, whose
     values were verified against the live API in Task 11. Missing data flows through
     gap-reporting (`js/core/stations.js:34,57,81,104`) and `null` readings
     (`js/core/snow.js:164`), and the UI renders `t('forecast.noData')` / „Keine Daten“
     (`js/ui/detail.js:167,288`) instead of a made-up number. The only numeric fallback in the
     codebase is the retry backoff delay in `js/api/fetcher.js:52`, which is not data.
  5. **Attribution:** `renderFooter()` (`js/ui/app.js:101-126`) renders the privacy link, the
     Ko-fi link with `href = CONFIG.kofiUrl` (`https://ko-fi.com/florian500`) and the data
     sources line; `renderAbout()` (`js/ui/app.js:130-170`) lists all seven attribution keys
     (`about.osm`, `about.nominatim`, `about.overpass`, `about.openMeteo`, `about.geosphere`,
     `about.tiles`, `about.leaflet`) — each present exactly once in both `js/i18n/de.js` and
     `js/i18n/en.js` — plus a link to `vendor/leaflet/LICENSE`. All text goes through
     `textContent`, so both languages render from the dictionaries.
  6. **Licences:** `vendor/leaflet/LICENSE` is 1395 bytes and `fonts/OFL.txt` is 4380 bytes
     (both non-empty).
  7. **Dependencies:** no app file references `node_modules`; `package.json` has no
     `dependencies` and no `devDependencies` (the suite uses the Node built-in test runner).
  8. **Tracking:** a case-insensitive grep for `analytics|gtag|googletag|matomo|plausible|
     facebook|pixel` across `index.html`, `js`, `sw.js`, `css`, `manifest.webmanifest` returned
     no matches.
  9. **Geolocation:** `navigator.geolocation` appears only in `js/ui/picker.js:95,99`, inside
     the `locationBtn.addEventListener('click', …)` handler (`js/ui/picker.js:93`) — an
     explicit user action, never at bootstrap.
- **Terminal & Test Outputs:**

```text
$ grep -rn "PLAN-" index.html css js sw.js manifest.webmanifest README.md tests scripts .github
(exit 1 — no output means 0 matches)

$ grep -rn "innerHTML" js
(exit 1 — no output means 0 matches)          # before the fix this printed:
                                             # js/ui/favorites.js:3:// is never inserted via innerHTML.

$ grep -rnE "innerHTML\s*=" js
0

$ grep -rn "node_modules" js
(exit 1 — no output means 0 matches)

$ python3 -c "import json;d=json.load(open('package.json'));print('dependencies:',d.get('dependencies'));print('devDependencies:',list(d.get('devDependencies') or {}))"
dependencies: None
devDependencies: []

$ ls -l vendor/leaflet/LICENSE fonts/OFL.txt
-rw-r--r--@ 1 lindner  staff  4380  9 Dez. 12:48 fonts/OFL.txt
-rw-r--r--@ 1 lindner  staff  1395  8 Dez. 21:23 vendor/leaflet/LICENSE

$ grep -rn "navigator.geolocation" js
js/ui/picker.js:95:    if (!navigator.geolocation) {
js/ui/picker.js:99:    navigator.geolocation.getCurrentPosition(

$ grep -rniE "analytics|gtag|googletag|matomo|plausible|facebook|pixel" index.html js sw.js css manifest.webmanifest
(exit 1 — no output means 0 matches)

$ python3  # CSP directives compared against js/config.js
directives: ['connect-src', 'default-src', 'img-src', 'manifest-src', 'script-src', 'style-src', 'worker-src']
default-src: ["'self'"]
connect-src == config API hosts: True
only difference: []
img-src https hosts: ['https://tile.openstreetmap.org']
wildcard present: False
script-src: ["'self'", "'unsafe-inline'"]
worker-src: ["'self'"]
manifest-src: ["'self'"]
external script/link srcs: []

$ grep -n "kofiUrl" js/config.js js/ui/app.js
js/config.js:11:  kofiUrl: 'https://ko-fi.com/florian500',
js/ui/app.js:116:  kofiLink.href = CONFIG.kofiUrl;

$ for k in about.osm about.nominatim about.overpass about.openMeteo about.geosphere about.tiles about.leaflet; do \
    printf "%s de=%s en=%s\n" "$k" "$(grep -c "'$k'" js/i18n/de.js)" "$(grep -c "'$k'" js/i18n/en.js)"; done
about.osm de=1 en=1
about.nominatim de=1 en=1
about.overpass de=1 en=1
about.openMeteo de=1 en=1
about.geosphere de=1 en=1
about.tiles de=1 en=1
about.leaflet de=1 en=1

$ node --check js/ui/favorites.js
syntax-ok

$ npm test
ℹ tests 231
ℹ pass 227
ℹ fail 0
ℹ skipped 4
```

- **Discovered Anomalies/Edge Cases:**
  - The `innerHTML` criterion was violated by a **comment**, not by code. Rewording
    `js/ui/favorites.js:3` was the smallest change that satisfies `grep -rn "innerHTML" js`
    without touching behaviour; the real guarantee (markup-free rendering via
    `textContent`/`createElement`) was already in place and is additionally enforced by
    `tests/i18n.test.js:76-77`, which scans for literal strings assigned via
    `textContent`/`innerHTML`.
  - My first CSP host comparison reported a false mismatch: the regex
    `https://([a-z0-9.]+)` stopped at hyphens, so `api.open-meteo.com` became `api.open`,
    `overpass-api.de` became `overpass` and `ko-fi.com` became `ko`. Allowing hyphens in the
    character class and excluding the Ko-fi link and tile host from the API set produced the
    exact match shown above. The audit result itself was never in doubt — the CSP string was
    read directly.
  - `script-src` and `style-src` contain `'unsafe-inline'`. This is intentional and required
    by the inline theme bootstrap (`index.html:23-31`) that paints the theme before first
    paint; it is not a wildcard and not an analytics allowance, so §3 criterion 3 still holds.
    `img-src` additionally allows `data:`, needed by inline SVG/icon data URIs.
  - `package.json` has **no** `devDependencies` at all (the spec expected "only test
    tooling"). The suite runs on Node's built-in `node:test` runner, so there is no test
    dependency to declare; this is stricter than the criterion, not a violation.
  - The literal station names/elevations in `js/api/geosphere.js:30-52` look like fallback
    values but are the curated SYNOP station catalogue verified against the live GeoSphere API
    in Task 11; they are reference data, not invented readings. Genuine gaps are reported via
    `gaps` and rendered as „Keine Daten“.
