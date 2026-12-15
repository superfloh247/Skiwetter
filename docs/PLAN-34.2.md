# Task Spec: PLAN-34.2 - Technologie und Architektur section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Technologie` and `## Architektur` to `README.md`)_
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

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
