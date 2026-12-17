# Master Architecture & Implementation Plan

Derived from the approved `docs/SPEC.md` (Phase 1). Requirement IDs (REQ-*) refer to
that document. This file is the master registry; each task has a dedicated
`PLAN-<taskID>.md` spec in this directory.

## 1. System-Level Architecture & Data Flow

- **Global Strategy:** Build a fully static, mobile-first ski weather PWA (vanilla HTML/
  CSS/ES-module JS, no build step, no backend) reusing Segelwetter's proven patterns
  (i18n module trio, theme.js, pull-to-refresh, iOS install overlay, Ko-fi footer).
  Data flow: UI screens → core domain modules (geo, stations, forecast, snow, refresh)
  → API clients (openMeteo, geosphere, overpass, nominatim) → shared fetcher
  (timeout/retry/backoff) → network. API responses are normalized into internal models
  (Favorite, Station, SnowReading, ForecastDay — see SPEC §3.1), cached in
  localStorage with per-type TTLs, and rendered through the i18n system. Favorites and
  geo data persist long-term; weather/snow are short-term caches.
- **Data & State Lifecycle:** Coordinate chosen (picker) → Overpass/Nominatim resort
  identification → station detection (valley/mid/summit, elevation via OSM `ele` or
  Open-Meteo) → favorite persisted → per-refresh: snow (SYNOP → SNOWGRID → Open-Meteo
  fallback chain) + forecast (Open-Meteo best_match with model fallbacks) → normalized
  readings with kind/source/timestamp → UI with staleness labels. Service worker
  precaches the app shell; API caching is app-level only.
- **Architectural Guardrails:**
  - No framework, no bundler, no runtime Node/npm; npm only for `node:test` tooling.
  - All URLs relative or via `new URL(..., import.meta.url)` (GitHub Pages subpath).
  - OSM strings only via `textContent`, never `innerHTML`.
  - No hardcoded user-visible strings; everything through `t(key)`.
  - Never fabricate data: missing → localized "No data" + explanation.
  - Overpass queries only on add/rescan, never during refresh; requests serialized.
  - Every fetch has 8 s timeout + max 2 retries with backoff; 429 honors Retry-After.
  - Ko-fi URL is the config value `https://ko-fi.com/florian500` (never invented).
- **Breaking Changes & Regressions:** Greenfield project — no regressions possible;
  highest-risk areas are iOS Safari behaviors (unverifiable here, must be documented),
  Overpass instability (mitigated by backoff/cache), and subpath path bugs (covered by
  dedicated tests).

## 2. Project Task Registry

_Current System State Dashboard. Status markers: `[ ] Open`, `[/] In Progress`,
`[X] Completed`. When completing a task, append a one-sentence resolution summary._

- [X] **Task 01:** Project skeleton, base-path-safe assets, .nojekyll, .gitignore -> Resolved: directory skeleton, CSP-protected index.html with pre-paint theme bootstrap, .nojekyll, package.json and extended .gitignore created; all acceptance checks pass. → Target File: `index.html`
- [X] **Task 02:** Design tokens with squircle corners and fallback -> Resolved: css/tokens.css created with radii, spacing, typography, light/dark palettes, elevation, safe-area and motion tokens; squircle via @supports with plain border-radius fallback. → Target File: `css/tokens.css`
- [X] **Task 03:** Base and component CSS -> Resolved: base.css (reset, safe-area body layout, focus-visible, reduced-motion), components.css (all component classes with token radii + corner-shape) and app.css (mobile-first screens, favorites grid 1→2 columns, tabs pattern) created; all acceptance checks pass. → Target File: `css/base.css`
- [X] **Task 04:** i18n infrastructure -> Resolved: js/i18n/i18n.js created with detection, persistence override, interpolation, languageChanged event and data-attribute translation; syntax check passes. → Target File: `js/i18n/i18n.js`
- [X] **Task 05:** German and English dictionaries -> Resolved: js/i18n/de.js and en.js created with 149 identical keys covering all namespaces and fixed DE/EN terminology; syntax and key-parity checks pass. → Target File: `js/i18n/de.js`
- [X] **Task 06:** Translation completeness test suite -> Resolved: tests/i18n.test.js with 5 checks (key parity, non-empty values, warning-level unused-key report, hardcoded-string scan, index.html text scan); npm test passes and negative check verified; package.json test glob fixed for Node 24. → Target File: `tests/i18n.test.js`
- [X] **Task 07:** Config module (endpoints, TTLs, thresholds, Ko-fi URL) -> Resolved: js/config.js created with frozen CONFIG (endpoints, TTLs, thresholds, exact Ko-fi URL, appVersion); syntax and freeze checks pass. → Target File: `js/config.js`
- [X] **Task 08:** Fetcher with timeout, retry, backoff, 429 handling -> Resolved: js/api/fetcher.js created with AbortController timeout, typed errors, exponential backoff with jitter and Retry-After handling; injectable deps; syntax check passes. → Target File: `js/api/fetcher.js`
- [X] **Task 09:** TTL cache layer over localStorage -> Resolved: js/core/cache.js created with versioned schema, fresh/stale reads and quota-resilient writes; smoke test confirms fresh hit, expiry miss and stale retrieval. → Target File: `js/core/cache.js`
- [X] **Task 10:** Open-Meteo client (elevation + forecast) -> Resolved: js/api/openMeteo.js created with cached elevation lookup, model fallback chain and normalized forecast model; verified against the recorded best_match fixture (7 daily, hourly cm snowfall). → Target File: `js/api/openMeteo.js`
- [X] **Task 11:** GeoSphere client (SNOWGRID + SYNOP + curated station list) -> Resolved: js/api/geosphere.js created with 23 verified curated SYNOP stations, haversine station matching with distance/elevation windows, SNOWGRID m→cm conversion and serialized requests; fixture and live checks pass. → Target File: `js/api/geosphere.js`
- [X] **Task 12:** Overpass client (ski-area/station query, mirrors, backoff) -> Resolved: js/api/overpass.js created with union ski-area query, instance fallback and typed exhaustion error; mocked behavior tests pass (live instances currently unavailable, documented). → Target File: `js/api/overpass.js`
- [X] **Task 13:** Nominatim reverse-geocoding client -> Resolved: js/api/nominatim.js created with 30-day cache, single-flight dedupe and null-on-failure; fixture parse, cache hit and failure path verified. → Target File: `js/api/nominatim.js`
- [X] **Task 14:** Resort identification and candidate clustering → Target File: `js/core/geo.js` → Implemented identifyResort with union-find clustering, scoring, ambiguity detection and 30-day cache; verified against all fixtures
- [X] **Task 15:** Station detection algorithm (valley/mid/summit) → Target File: `js/core/stations.js` → Implemented detectStations with terminal detection, elevation resolution, valley/summit/mid selection and gap reporting; verified against fixtures
- [X] **Task 16:** Forecast processing and aggregation → Target File: `js/core/forecast.js` → Implemented processForecast with hourly-authoritative snowfall sums, freezing-level medians, severity-based morning/afternoon icons and 24/72 h fresh-snow windows; verified against fixture
- [X] **Task 17:** Snow source selection and staleness logic → Target File: `js/core/snow.js` → Implemented SYNOP→SNOWGRID→Open-Meteo priority chain with per-source caching, staleness flags and injectable clock; all mocked scenarios pass.
- [X] **Task 18:** Favorites store (persistence, schema, manual corrections) → Target File: `js/core/store.js` → Implemented versioned favorites persistence with corrupt-data recovery, rename/reorder/station-edit mutations and best-effort persistent storage request.
- [X] **Task 19:** Refresh orchestration (per-favorite, independent) → Target File: `js/core/refresh.js` → Implemented per-favorite serialized forecast+snow refresh with parallel favorites, in-flight guard and per-station error recording.
- [X] **Task 20:** Theme module (auto/light/dark, immediate system reaction) → Target File: `js/ui/theme.js` → Implemented auto/light/dark theme with persisted choice, immediate system reaction and three-state cycle.
- [X] **Task 21:** Favorites list screen with cards → Target File: `js/ui/favorites.js` → Implemented favorites cards with per-station snow, 24/72 h fresh snow, summary, reorder buttons and empty state; added missing snowgrid source key.
- [X] **Task 22:** Resort detail screen (station cards, forecast tabs) → Target File: `js/ui/detail.js` → Implemented detail screen with station cards and per-elevation forecast tabs/table in DE and EN.
- [X] **Task 23:** Coordinate picker with vendored Leaflet map → Target File: `js/ui/picker.js` -> Leaflet 1.9.4 vendored; picker sheet with map, marker, geolocation and cleanup implemented and smoke-tested
- [X] **Task 24:** Pull-to-refresh gesture → Target File: `js/ui/ptr.js` -> Touch-based PTR with threshold, velocity guard, in-flight guard and reduced-motion support implemented and smoke-tested
- [X] **Task 25:** Dialogs (confirm resort, edit name/stations, remove) → Target File: `js/ui/dialog.js` -> Native <dialog>-based confirm/prompt/candidate/station-coords dialogs implemented and smoke-tested
- [X] **Task 26:** App bootstrap and screen routing → Target File: `js/ui/app.js` (split into atomic subtasks 26.1–26.8; registry: `docs/PLAN-26.md`, specs: `docs/PLAN-26.1.md` … `docs/PLAN-26.8.md`; all subtasks completed)
- [X] **Task 27:** PWA: manifest, icons, iOS meta tags → Target File: `manifest.webmanifest` -> Added relative-path web manifest, self-authored SVG/PNG icon set (192/512/maskable/180), and iOS/theme-color meta tags in index.html
- [X] **Task 28:** Service worker with versioned app-shell cache → Target File: `sw.js` → Implemented versioned cache `skiwetter-v1`, full shell precache, network-first navigations, cache-first static assets, update-ready notification, and `registerUpdatePrompt()` hook; `node --check sw.js` passes.
- [X] **Task 29:** iOS install hint → Target File: `js/ui/iosHint.js` → Implemented `initIosHint`, `isIosSafari`, `isStandalone` with persisted dismissal flag; `node --check js/ui/iosHint.js` passes.
- [X] **Task 30:** Footer, attribution/about section, Ko-fi link → Target File: `js/ui/app.js` → Implemented `renderFooter()`/`renderAbout()` with six attributions, Ko-fi link from CONFIG and Leaflet licence link; `node --check js/ui/app.js` passes.
- [X] **Task 31:** Fixed test coordinate integration tests (mocked + opt-in live) → Resolved: `tests/integration.test.js` now covers discovery, neighbouring-resort separation, sparse-area gaps, forecast/snow pipelines, fixture-coverage and no-network audits plus four `SKI_LIVE_TESTS=1` live tests; default run 43 pass / 4 skipped, live run 45 pass / 2 skipped. → Target File: `tests/integration.test.js` (split into atomic subtasks 31.1–31.7; registry: `docs/PLAN-31.md`, specs: `docs/PLAN-31.1.md` … `docs/PLAN-31.7.md`; all subtasks completed)
- [X] **Task 32:** Core domain unit tests (geo, stations, forecast, snow, store) → Resolved: `tests/core.test.js` holds 103 unit tests across geo clustering/scoring, station filtering, valley/summit/mid selection, elevation resolution and gap reporting, forecast aggregation, snow priority/staleness/conversion, favorites persistence, TTL cache, fetcher retry/timeout/429 and API client normalization, plus no-network, module-coverage and no-plan-reference guards; `npm test` 146 pass / 4 skipped / 0 fail. → Target File: `tests/core.test.js` (split into atomic subtasks 32.1–32.9; registry: `docs/PLAN-32.md`, specs: `docs/PLAN-32.1.md` … `docs/PLAN-32.9.md`; all subtasks completed)
- [X] **Task 33:** UI/behavior unit tests (theme, PTR, standalone, subpath, config) → Target File: `tests/ui.test.js` (split into atomic subtasks 33.1–33.7; registry: `docs/PLAN-33.md`, specs: `docs/PLAN-33.1.md` … `docs/PLAN-33.7.md`) -> 71 UI tests covering theme, pull-to-refresh, standalone/iOS hint, i18n, localized formatting, subpath safety and config values; iOS-only behaviours documented as unverifiable
- [X] **Task 34:** README.md (entirely German) → Target File: `README.md` (split into atomic subtasks 34.1–34.9; registry: `docs/PLAN-34.md`, specs: `docs/PLAN-34.1.md` … `docs/PLAN-34.9.md`) -> Completed: German-only README with overview, features, architecture, data sources, privacy, development, tests, deployment, PWA, languages, themes, licences and known limitations, verified against the repository
- [X] **Task 35:** CI workflow and GitHub Pages deployment verification → Target File: `.github/workflows/ci.yml` (split into atomic subtasks 35.1–35.5; registry: `docs/PLAN-35.md`, specs: `docs/PLAN-35.1.md` … `docs/PLAN-35.5.md`) -> added `scripts/check-assets.mjs` + `check-assets` script, a mocked CI workflow with a Pages deploy job gated on main, a manual-only live-API workflow, and a README that documents exactly the commands CI runs (Pages source must still be set to "GitHub Actions" in repository settings)
- [X] **Task 36:** Final acceptance testing (VS Code browser, both languages/themes) → Target File: `docs/SPEC.md` (split into atomic subtasks 36.1–36.6; registry: `docs/PLAN-36.md`, specs: `docs/PLAN-36.1.md` … `docs/PLAN-36.6.md`) -> Completed: full mocked suite green (231 tests, 227 pass, 4 skipped), all 24 modules + sw.js syntax-clean, asset check 49 paths, SPEC §10 mapped to named tests, app verified in the browser (picker → favorite → detail, theme/language cycle, offline cached fallback with 0 provider requests, 375×667, attributions), iOS behaviours documented as unverifiable, deliverable hygiene audited (no plan refs, no innerHTML, exact CSP hosts, licences present)

## 3. Global Definition of Done (DoD)

1. Every individual `PLAN-<taskID>.md` file is marked `[X] Completed` and fully documented.
2. All automated tests execute successfully (`npm test`, mocked suite) with zero failures.
3. No JS syntax errors (`node --check` on all app JS files); no untranslated strings.
4. App runs from any plain static file server under a subpath; README, SPEC and plan
   are synchronized with the real state.

## 4. Consistency Audit & Recovery Protocol (Mandatory)

- `PLAN.md` and all `PLAN-<taskID>.md` files are coordination and tracking artifacts.
  They must accurately reflect the actual current state of the implementation.
- Before any task is selected or marked `In Progress`, audit the complete plan set:
  read `PLAN.md` and ALL `PLAN-<taskID>.md` files completely, inspect the actual
  implementation relevant to every registered task (source code, tests, configuration,
  build files, scripts, project metadata, documentation, comments, API documentation,
  and any other evidence), and compare every task against that implementation.
- Never determine task state from checkboxes or status fields alone; determine each
  task's real state from the implementation.
- Source of truth: the current implementation is authoritative. If plans and
  implementation disagree, NEVER modify the implementation merely to match the plans;
  update the plan files so they truthfully describe the implementation as it currently
  exists. Consistency recovery is documentation/state reconciliation, NOT
  implementation work.
- During recovery, do NOT change the implementation. The only permitted change to
  non-plan files is removing references to `PLAN.md`, `PLAN-<taskID>.md` files, or
  task IDs originating from the planning system.
- Reconcile, for every task: existence, ID, description, status, target files,
  prerequisites/dependencies, claimed implementation work, claimed test results,
  claimed completion state, execution-result documentation, and actual implementation
  state. `PLAN.md` and each `PLAN-<taskID>.md` must agree with each other and with the
  implementation.
- Inconsistencies that MUST trigger reconciliation include: a task `Open` whose work
  already exists; a task `Completed` whose claimed result is missing; different
  statuses in `PLAN.md` and `PLAN-<taskID>.md`; an orphaned `PLAN-<taskID>.md`; a task
  in `PLAN.md` without its `PLAN-<taskID>.md`; execution-result documentation that
  contradicts the implementation; documented tests/results that do not match the
  repository state; dependencies or target files that no longer match; more than one
  task `In Progress`; a task `In Progress` although the implementation shows it
  completed or not started.
- Recover task status from repository evidence using only `[ ] Open`, `[/] In Progress`,
  `[X] Completed`. Mark a task `Completed` only when the implementation provides
  sufficient evidence. Never fabricate execution results, test results, terminal
  output, implementation details, or historical actions.
- Once ANY inconsistency is detected, stop normal plan execution and perform a GLOBAL
  audit of `PLAN.md`, ALL `PLAN-<taskID>.md` files, and the implementation of ALL
  registered tasks. Repair all identified inconsistencies, then run a final consistency
  pass across the complete plan set.
- Normal task execution resumes ONLY when `PLAN.md` <-> all `PLAN-<taskID>.md` files
  <-> current implementation are mutually consistent.
- Execution priority: detect plan set -> audit all plan files -> compare every task
  against the implementation -> stop on inconsistency -> reconcile plan files without
  changing the implementation -> re-run the consistency check -> select the next task
  per the lifecycle -> resume execution.

## 5. Task Order & Dependency Graph

```mermaid
graph TD
  T01[T01 skeleton] --> T02[T02 tokens] --> T03[T03 base/component CSS]
  T01 --> T04[T04 i18n infra] --> T05[T05 dictionaries] --> T06[T06 i18n tests]
  T01 --> T07[T07 config] --> T08[T08 fetcher] --> T09[T09 cache]
  T08 --> T10[T10 openMeteo] & T11[T11 geosphere] & T12[T12 overpass] & T13[T13 nominatim]
  T09 --> T10
  T12 --> T14[T14 geo identification]
  T13 --> T14
  T10 --> T14
  T14 --> T15[T15 station detection]
  T10 --> T15
  T10 --> T16[T16 forecast processing]
  T11 --> T17[T17 snow selection]
  T10 --> T17
  T09 --> T18[T18 favorites store]
  T15 --> T19[T19 refresh orchestration]
  T16 --> T19
  T17 --> T19
  T18 --> T19
  T03 --> T20[T20 theme]
  T05 --> T21[T21 favorites screen]
  T19 --> T21
  T19 --> T22[T22 detail screen]
  T18 --> T23[T23 picker]
  T14 --> T23
  T21 --> T24[T24 pull-to-refresh]
  T18 --> T25[T25 dialogs]
  T20 --> T26[T26 app bootstrap]
  T21 --> T26
  T22 --> T26
  T23 --> T26
  T24 --> T26
  T25 --> T26
  T26 --> T27[T27 manifest/icons] --> T28[T28 service worker]
  T26 --> T29[T29 iOS hint]
  T26 --> T30[T30 footer/about/Ko-fi]
  T15 --> T31[T31 integration tests]
  T16 --> T31
  T17 --> T31
  T14 --> T32[T32 core unit tests]
  T15 --> T32
  T16 --> T32
  T17 --> T32
  T18 --> T32
  T20 --> T33[T33 UI unit tests]
  T24 --> T33
  T28 --> T33
  T31 --> T34[T34 README]
  T32 --> T34
  T33 --> T34
  T34 --> T35[T35 CI/Pages]
  T35 --> T36[T36 final acceptance]
```

## 6. Testing Strategy

- Runner: Node built-in `node:test` via `npm test` (`node --test tests/*.test.js`; a
  directory argument is not accepted by the runner). No external
  dependencies for the regular suite.
- Mocked tests use recorded fixtures in `tests/fixtures/` (real API responses from
  2026-12-08). The regular suite never touches public APIs.
- Opt-in live integration: `SKI_LIVE_TESTS=1 npm test` runs `tests/integration.test.js`
  live section against the fixed coordinate 47.14550/9.75989 plus the Seefeld and
  Osttirol fixtures.
- Dependency injection: modules accept injected `fetch`, `localStorage`, `matchMedia`,
  and clock functions so all logic is testable without a browser.
- Coverage per SPEC §10 checklist; traceability matrix in §7.

## 7. Traceability Matrix (SPEC requirement → tasks)

| Requirement | Tasks |
|---|---|
| REQ-TECH-01/02/03 | T01, T35 |
| REQ-TECH-04 (Leaflet vendored) | T23 |
| REQ-TECH-05 (subpath) | T01, T27, T28, T33 |
| REQ-TECH-06 (security/CSP/privacy) | T01, T34 |
| REQ-SEL-01 (map + geolocation) | T23 |
| REQ-SEL-02/03 (identification, separation) | T12, T13, T14, T25 |
| REQ-SEL-04 (policy, caching, no refresh queries) | T12, T14, T19 |
| REQ-STA-01..06 (station detection) | T15, T10, T25, T32 |
| REQ-SNOW-01..03 (snow conditions) | T11, T17, T22, T32 |
| REQ-FC-01..06 (forecast) | T10, T16, T22, T32 |
| REQ-UI-01..07 (UI, squircle, a11y) | T02, T03, T21, T22, T23, T25 |
| REQ-PTR-01..03 (pull-to-refresh) | T24, T33 |
| REQ-NET-01..03 (networking/caching) | T08, T09, T19 |
| REQ-PWA-01..03 (PWA, iOS) | T27, T28, T29, T33 |
| REQ-I18N-01..06 (i18n) | T04, T05, T06, T33 |
| REQ-ATTR-01/02 (attribution, Ko-fi) | T07, T30 |
| Test coordinate coverage | T31 |
| README (German) | T34 |
| CI / Pages | T35 |
| Final QA | T36 |