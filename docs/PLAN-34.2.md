# Task Spec: PLAN-34.2 - Technologie und Architektur section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(Technologie and Architektur sections appended; tree validated against git ls-files)_
- **Target File:** `README.md` (append after `## Funktionen`)
- **Prerequisites:** PLAN-34.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the actual directory layout (`index.html`, `css/`, `js/api/`,
  `js/core/`, `js/i18n/`, `js/ui/`, `vendor/leaflet/`, `icons/`, `fonts/`, `sw.js`,
  `manifest.webmanifest`, `tests/`), the module responsibilities, the vendored Leaflet
  version.
- **Outbound Signals (Outputs):** `README.md` sections `## Technologie` and
  `## Architektur` including a directory listing.
- **Crucial Symbols to Reference:** `vendor/leaflet/leaflet.js`, `vendor/leaflet/LICENSE`,
  `js/config.js`, `js/api/fetcher.js`, `js/core/cache.js`, `sw.js`, `manifest.webmanifest`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Technologie` in German stating: plain HTML/CSS/ES modules, no
   framework, no bundler, no build step, no backend, no runtime Node/npm (npm only for
   tests), native browser APIs (`fetch`, `localStorage`, service worker, `Intl`,
   `matchMedia`, `AbortController`, `navigator.geolocation`), and the single vendored
   third-party library Leaflet 1.9.4 under `vendor/leaflet/` with its licence file.
2. Append an H2 section `## Architektur` in German describing the layering: UI modules →
   core domain modules → API clients → shared fetcher → network, and that API responses are
   normalized into internal models and cached in `localStorage` with per-type TTLs.
3. Add a fenced code block listing the real repository tree (top level plus one level into
   `css/`, `js/`, `vendor/`, `icons/`, `fonts/`, `tests/`), generated from the actual
   directory contents — do not invent entries.
4. Add a short German table or bullet list mapping each directory/module to its
   responsibility: `js/config.js` (endpoints, TTLs, thresholds), `js/api/fetcher.js`
   (timeout, retry, backoff, 429), `js/core/cache.js` (TTL cache), `js/core/geo.js`
   (resort identification), `js/core/stations.js` (station detection), `js/core/forecast.js`
   (forecast aggregation), `js/core/snow.js` (snow source selection), `js/core/store.js`
   (favorites), `js/core/refresh.js` (refresh orchestration), `js/i18n/` (translations),
   `js/ui/` (screens and gestures), `sw.js` (app shell cache).
5. State in German that all URLs are relative so the app works under a subpath.

Global invariants: German prose; the tree must match `ls` output exactly.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Technologie

<German paragraph>

## Architektur

<German paragraph>

```text
<real repository tree>
```
```

## 5. Local Verification & Acceptance Criteria

- [x] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [x] **Behavioral Assertion:** every path in the README tree exists (`ls` comparison);
  `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation

- **Implementation Details:** Appended `## Technologie` and `## Architektur` to `README.md`
  after `## Funktionen`. `Technologie` documents plain HTML/CSS/ES modules with no framework,
  bundler, build step or backend, npm used only for tests, and the native browser APIs actually
  used in the code (`fetch`, `localStorage`, service worker, `Intl`, `matchMedia`,
  `AbortController`, `navigator.geolocation`), plus the single vendored library: Leaflet 1.9.4
  under `vendor/leaflet/` with its BSD-2-Clause licence file. `Architektur` describes the
  directed layering `js/ui/` → `js/core/` → `js/api/` → `js/api/fetcher.js` → network, the
  normalization of responses into internal models, the TTL cache in `localStorage`, and that all
  URLs are relative so the app runs under a subpath. A fenced `text` block lists the real
  repository tree (top-level files plus `css/` files and the `js/api`, `js/core`, `js/i18n`,
  `js/ui`, `tests/fixtures`, `vendor/leaflet` directories), followed by a German table mapping
  each module to its responsibility (`js/config.js`, `js/api/fetcher.js`, the four API clients,
  `js/core/cache.js`, `geo.js`, `stations.js`, `forecast.js`, `snow.js`, `store.js`,
  `refresh.js`, `js/i18n/`, `js/ui/`, `sw.js`).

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

# tree validation against git ls-files (docs/ and .agents/ excluded)
entries: 34
missing/invalid: []
tracked but not covered: []
```

The Leaflet version was read from the vendored file header rather than assumed:

```text
$ head -2 vendor/leaflet/leaflet.js
 * Leaflet 1.9.4, a JS library for interactive maps. https://leafletjs.com

$ head -5 vendor/leaflet/LICENSE
BSD 2-Clause License

Copyright (c) 2010-2023, Volodymyr Agafonkin
Copyright (c) 2010-2011, CloudMade
All rights reserved.
```

- **Discovered Anomalies/Edge Cases:**
  - The first tree listing enumerated every file inside `js/`, `tests/fixtures/` and
    `vendor/leaflet/images/` and used `*.json` / `*.png` glob placeholders. A validation script
    comparing the block with `git ls-files` reported those globs as entries that do not exist on
    disk, so the block now lists real files at the top level and real directory names
    (`js/api/`, `js/core/`, `js/i18n/`, `js/ui/`, `tests/fixtures/`, `vendor/leaflet/`) — exactly
    the "top level plus one level" the spec asks for. After the change the validation reports no
    missing entries and no tracked file left uncovered.
  - `tmp/` (scratch probe scripts) and `scripts/` (empty) exist on disk but are untracked or
    ignored (`.gitignore` lists `tmp/`), so they are deliberately not part of the README tree.
  - `.gitignore` and `.nojekyll` are tracked top-level files and are included; `.nojekyll` is
    what keeps GitHub Pages from processing the directory with Jekyll.
  - No application code was changed; the suite stayed at 221 tests / 217 pass / 4 skipped.
