# Task Spec: PLAN-34.6 - GitHub Pages Deployment section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(appended `## Deployment auf GitHub Pages` to `README.md`)_
- **Target File:** `README.md` (append after `## Tests`)
- **Prerequisites:** PLAN-34.5

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `.nojekyll`, the repository-root app layout, the GitHub Pages
  subpath `/Skiwetter/`, `sw.js` versioned cache and update prompt, `manifest.webmanifest`.
- **Outbound Signals (Outputs):** `README.md` section `## Deployment auf GitHub Pages` in
  German.
- **Crucial Symbols to Reference:** `.nojekyll`, `sw.js`, `CACHE_NAME`,
  `manifest.webmanifest`, `start_url`, `scope`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Deployment auf GitHub Pages` in German.
2. Explain that the app lives at the repository root and is served under the Pages subpath
   `/Skiwetter/`; because all references are relative, the app also works from any other
   static host.
3. Explain the role of `.nojekyll` (prevents Jekyll from processing/ignoring files).
4. Explain in German that the deployed artifact is the plain repository content — no build,
   no `node_modules`; test and documentation directories are inert on Pages.
5. Explain the service-worker behaviour: versioned app-shell cache, network-first for
   navigations, cache-first for static assets, and an update prompt when a new version is
   ready; API responses are **not** cached by the service worker (app-level TTL cache instead).
6. Mention that GitHub Pages can cache HTML aggressively, which is why the versioned cache
   plus reload prompt exists.
7. Do not describe a deployment workflow that does not exist yet; if the CI workflow is not
   present at the time of writing, describe deployment as "Pages serves the repository root"
   and mention the CI workflow only once it exists.

Global invariants: German prose; no invented deployment steps.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Deployment auf GitHub Pages

<German paragraphs>
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` -> 221 tests, 217 pass, 0 fail, 4 skipped
- [X] **Behavioral Assertion:** `.nojekyll` exists (0 bytes, tracked); `sw.js` builds
  `CACHE_NAME` as `skiwetter-v${VERSION}` with `VERSION = '1'`, matching the README's
  `skiwetter-v1`; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Appended the H2 section `## Deployment auf GitHub Pages` to
  `README.md` immediately after `## Tests` (README grew from 227 to 252 lines). Five German
  paragraphs cover the five required points: (1) the app sits in the repository root and is
  served by GitHub Pages under the subpath `/Skiwetter/`, and because every reference is
  relative (`index.html`, `manifest.webmanifest`, `sw.js`, the modules under `js/`) the same
  tree works on any other static host without configuring a base path; (2) the empty
  `.nojekyll` file in the root stops Pages from running Jekyll, which would otherwise drop
  files and directories whose names start with an underscore; (3) the deployed artifact is the
  plain repository content — no build step, no `node_modules`, and `tests/` plus `docs/` are
  inert because no shipped code references them; (4) the service-worker behaviour as implemented
  in `sw.js`: a versioned app-shell cache (`CACHE_NAME = \`skiwetter-v${VERSION}\`` with
  `VERSION = '1'`, so `skiwetter-v1`), network-first navigations with the precached
  `./index.html` as fallback, cache-first for same-origin static assets, and an `update-ready`
  message that `registerUpdatePrompt()` turns into the localized reload hint; API responses and
  map tiles are explicitly *not* cached by the service worker — the app-level TTL cache in
  `js/core/cache.js` handles that; (5) GitHub Pages can cache HTML aggressively, which is why
  the versioned cache plus reload prompt exist. Instruction 7 was honoured: `.github/workflows/`
  does not exist yet (it belongs to Task 35), so the section says only "Pages serves the
  repository root" and never mentions a CI workflow. No other file was touched.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ test -f .nojekyll && echo "nojekyll exists: $(wc -c < .nojekyll) bytes" && git ls-files .nojekyll
nojekyll exists:        0 bytes
.nojekyll

$ grep -n "CACHE_NAME\|VERSION =" sw.js
9:const VERSION = '1';
10:const CACHE_NAME = `skiwetter-v${VERSION}`;
74:    caches.open(CACHE_NAME)
96:        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
122:        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));

$ grep -n "skiwetter-v1" README.md
245:(`CACHE_NAME` = `skiwetter-v1`, erhöht mit `VERSION`). Navigationen laufen network-first mit

$ grep -rn "from '\.\./tests\|from '\./tests\|from '\.\./docs\|from '\./docs" js/ sw.js index.html | wc -l
0

$ npm test
✔ service worker precache list and shell URL are relative (0.254083ms)
✔ every precached asset exists on disk (0.45825ms)
✔ every asset referenced by index.html exists on disk (0.157792ms)
✔ no root-absolute URL literals in js modules (1.820334ms)
✔ regression guard: no same-origin root-absolute paths anywhere in the static shell (1.609875ms)
✔ CONFIG is deeply frozen (0.25525ms)
✔ the Ko-fi URL is the documented value (0.023625ms)
✔ network defaults match the specification (0.02ms)
✔ cache TTLs match the specification (0.022875ms)
✔ thresholds match the specification (0.037625ms)
✔ endpoint list is complete and HTTPS-only (0.07175ms)
✔ appVersion is a non-empty string (0.020709ms)
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 141.910333
```

- **Discovered Anomalies/Edge Cases:** The first draft wrote "Die App liegt im
  Repository-Wurzelverzeichnis" and "Die Datei `.nojekyll` in der Repository-Wurzel"; both were
  rewritten as "im Wurzelverzeichnis des Repositorys" / "im Wurzelverzeichnis" for correct German
  compound wording. `CACHE_NAME` in `sw.js` is a template literal
  (`\`skiwetter-v${VERSION}\``), so the README states the resolved value `skiwetter-v1` and
  mentions that it is raised with `VERSION` — a literal grep for `skiwetter-v1` in `sw.js` finds
  nothing, which is expected and not a mismatch. The claim that `tests/` and `docs/` are inert on
  Pages was verified by grepping the shipped code for imports of those directories (0 hits); the
  only mention of `tests/` anywhere in `js/` is a comment in `js/ui/picker.js` about the test
  bootstrap, which is not a URL reference and is not fetched. Tiles are excluded from the
  service-worker cache because the fetch handler ignores cross-origin requests and non-GET
  requests, so the README wording matches the implementation rather than an assumed policy.
