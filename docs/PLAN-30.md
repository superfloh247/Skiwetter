# Task Spec: PLAN-30 - Footer, attribution/about section, Ko-fi link

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/ui/app.js`
- **Prerequisites:** PLAN-26

## 2. Context Isolation Boundary

- **Inbound Signals:** `CONFIG.kofiUrl`, dictionary attribution strings.
- **Outbound Signals:** Footer on every screen; about section (dialog or screen) with full attributions.
- **Crucial Symbols to Reference:** `renderFooter()`, `renderAbout()`, attribution entries: OSM contributors (ODbL), Nominatim, Overpass API, Open-Meteo.com (CC BY 4.0), GeoSphere Austria (CC BY 4.0), Leaflet (BSD-2-Clause + licence text link to `vendor/leaflet/LICENSE`), Ko-fi link `CONFIG.kofiUrl`.

## 3. Atomic Execution Instructions

1. Footer: data-source line (`footer.sources`), about link, Ko-fi button/link (opens in new tab, `rel="noopener"`), all localized.
2. About section: per-source purpose, licence, attribution text in DE and EN (REQ-ATTR-01); Leaflet licence text linked.
3. Ko-fi URL exactly from CONFIG (`https://ko-fi.com/florian500`) — never hardcoded elsewhere, never invented (REQ-ATTR-02).
4. Footer visible on all screens including detail and picker.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
function renderFooter() { /* ... */ }
function renderAbout() { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** Manual (T36): footer + about visible in both languages; Ko-fi link href equals config value; all six attributions present.

## 6. Execution Results

- **Implementation Details:** Added `renderFooter()` and `renderAbout()` to `js/ui/app.js`. `buildShell()` now creates a `<footer class="footer">` appended to `#app` alongside header and main, stored in a module-level `footerEl`. `renderFooter()` renders three localized elements: an attribution link (`footer.attribution`) that opens the about dialog on click, a Ko-fi link (`footer.kofi`) whose `href` is taken verbatim from `CONFIG.kofiUrl` (`https://ko-fi.com/florian500`) with `target="_blank"` and `rel="noopener"`, and a data-sources line (`footer.dataSources`). `renderAbout()` builds a native `<dialog>` (`about-dialog`) with `about.title`, `about.description`, `about.dataNote`, a `ul.about-section` list of seven attribution items (`about.osm`, `about.nominatim`, `about.overpass`, `about.openMeteo`, `about.geosphere`, `about.tiles`, `about.leaflet`), the `about.modelledNote` paragraph, and a `dialog.close` button; the Leaflet item carries a licence link resolved via `new URL('./vendor/leaflet/LICENSE', import.meta.url)` to `vendor/leaflet/LICENSE` (BSD-2-Clause). The footer is rendered once in `initApp()` after `buildShell`, re-rendered on `languageChanged`, and also rendered on the fatal-error screen, so it stays visible on all screens including detail and picker (the shell footer is outside `mainEl`, which is cleared per screen). All strings come from `t(key)`; no hardcoded URLs.

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/app.js && echo "syntax OK"
syntax OK
```

- **Discovered Anomalies/Edge Cases:** The spec (section 3, item 1) references a `footer.sources` dictionary key, but the dictionaries (`js/i18n/de.js`, `js/i18n/en.js`) only provide `footer.attribution`, `footer.kofi` and `footer.dataSources` — the data-sources line was implemented with `footer.dataSources` instead. The about dialog uses the existing `dialog.close` key for its close button. The first edit accidentally removed the `function render()` header line, causing a `SyntaxError: Unexpected token '}'` at line 191; this was fixed by restoring the function header, after which `node --check` passed.