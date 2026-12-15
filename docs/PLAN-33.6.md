# Task Spec: PLAN-33.6 - Subpath compatibility scan of index.html, manifest and sw.js

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(subpath-safety scan added to `tests/ui.test.js`; 7 tests green)_
- **Target File:** `tests/ui.test.js` (append the subpath-safety tests)
- **Prerequisites:** PLAN-31.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** file contents of `index.html`, `manifest.webmanifest`,
  `sw.js`, and every JS file under `js/` (read with `node:fs`), resolved relative to the
  repository root via `fileURLToPath(import.meta.url)`.
- **Outbound Signals (Outputs):** `node:test` cases asserting that no asset reference is an
  absolute root path; no production code changes.
- **Crucial Symbols to Reference:** `readFileSync`, `readdirSync`, `statSync`,
  `fileURLToPath`, `join`, `dirname`.

## 3. Atomic Execution Instructions

1. Append a subpath-safety section to `tests/ui.test.js` with a small file-scanning helper
   (mirror the `collectJsFiles` pattern used by `tests/i18n.test.js`).
2. Add test **"index.html has no root-absolute asset references"**: assert the file contains
   no `src="/` and no `href="/` (excluding protocol-relative `//`), so every stylesheet,
   script, icon and manifest reference is relative.
3. Add test **"manifest uses relative start_url and scope"**: parse
   `manifest.webmanifest` as JSON and assert `start_url === './'`, `scope === './'`, and
   every `icons[].src` starts with `./`.
4. Add test **"service worker precaches only relative paths"**: read `sw.js` and assert
   every entry of `PRECACHE_LIST` starts with `./` and that `SHELL_URL` starts with `./`.
5. Add test **"every precached asset exists on disk"**: resolve each `PRECACHE_LIST` entry
   against the repository root and assert the file or directory exists.
6. Add test **"every asset referenced by index.html exists on disk"**: extract `href`/`src`
   values from `index.html` and assert each referenced local file exists.
7. Add test **"app JS resolves module assets relative to import.meta.url"**: assert no JS
   file under `js/` contains a root-absolute URL literal such as `"/js/`, `"/css/` or
   `"icons/` used as a fetch path; allow `https://` endpoints (API URLs are absolute by
   design).
8. Add test **"no absolute path appears in the manifest or index.html"** as a combined
   regression guard scanning for `"/` immediately after `href=`, `src=`, `"start_url":` or
   `"scope":`.

Global invariants: read-only scan; API endpoint URLs (`https://api.open-meteo.com`,
`https://dataset.api.hub.geosphere.at`, Overpass instances, Nominatim, OSM tiles) are
expected to be absolute and must not be flagged.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
function readText(relPath) { /* -> file contents */ }
```

## 5. Local Verification & Acceptance Criteria

- [x] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [x] **Behavioral Assertion:** REQ-TECH-05 holds — the app works from any static server
  subpath (e.g. `/Skiwetter/`) because no reference is root-absolute.
- [x] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation

- **Implementation Details:** Seven static-analysis tests were appended to
  `tests/ui.test.js` under a `Subpath compatibility (REQ-TECH-05)` section. The section
  adds `node:fs` (`readFileSync`, `readdirSync`, `statSync`), `node:path` (`dirname`, `join`)
  and `node:url` (`fileURLToPath`) imports and derives `ROOT` from the test file's own URL,
  so the scan works regardless of the current working directory. Helpers: `readText(relativePath)`
  reads a repo-relative file, `exists(relativePath)` returns `false` instead of throwing for
  missing assets, `collectJsFiles()` walks `js/` recursively and returns repo-relative paths
  (mirroring the `collectJsFiles` pattern used by the i18n module scan), `localReferences(html)`
  extracts `src`/`href` values while skipping `http(s):`, `data:`, `mailto:`, `tel:`, `about:`
  and fragment-only targets, `precachedPaths(swSource)` parses the entries of the
  `PRECACHE_LIST` array literal out of `sw.js`, and `isRelative(path)` rejects paths starting
  with `/` or `//`. The tests assert: (1) `index.html` has no root-absolute `src`/`href` and
  contains neither the literal `src="/` nor `href="/`; (2) the manifest's `start_url`, `scope`
  and every icon `src` are relative and the declared icons exist on disk; (3) `SHELL_URL` and
  every `PRECACHE_LIST` entry in `sw.js` are relative; (4) every precached asset exists on disk
  (`./` is treated as the directory itself and skipped); (5) every asset referenced by
  `index.html` exists; (6) no quoted root-absolute literal appears in any module under `js/`;
  (7) a combined regression guard over `index.html`, `manifest.webmanifest`, `sw.js` and all
  `js/**/*.js` that flags same-origin root-absolute strings while collecting remote origins and
  asserting each is an `https://host/` URL, so API endpoints (Open-Meteo, geosphere hub,
  Overpass, Nominatim, OSM tiles) stay untouched. No application file was modified — the scan
  only reads them.

- **Terminal & Test Outputs:**

```text
$ node --test tests/ui.test.js
✔ index.html references no root-absolute paths (0.713625ms)
✔ manifest start_url, scope and icons are relative (0.508541ms)
✔ service worker precache list and shell URL are relative (0.705ms)
✔ every precached asset exists on disk (0.585541ms)
✔ every asset referenced by index.html exists on disk (0.195291ms)
✔ no root-absolute URL literals in js modules (6.46775ms)
✔ regression guard: no same-origin root-absolute paths anywhere in the static shell (3.402375ms)
ℹ tests 64
ℹ suites 0
ℹ pass 64
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 204.699958

$ npm test
ℹ tests 214
ℹ pass 210
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
```

`grep -c "PLAN" tests/ui.test.js` → `0`, so the deliverable contains no references to the
planning artifacts.

- **Discovered Anomalies/Edge Cases:**
  - The first run of the combined regression guard failed with `ENOENT` on
    `/Users/lindner/VSCode/Skiwetter/Users/lindner/VSCode/Skiwetter/js/api/fetcher.js`:
    `collectJsFiles()` originally returned absolute paths, which were then joined onto `ROOT`
    again. Fixed by returning paths relative to `ROOT` (`full.slice(ROOT.length + 1)`), which
    also makes assertion messages readable.
  - The guard must distinguish remote origins from same-origin paths. A plain
    `["']\/(?!\/)...` scan would not flag protocol-relative URLs (`//cdn.example.com/…`), so the
    combined guard classifies `https://…` strings as remote origins and treats both `/` and `//`
    prefixed strings as offenders. Verified against a synthetic fixture:
    `"/css/app.css"` and `"//cdn.example.com/x.js"` are flagged while
    `"https://api.open-meteo.com/v1/forecast"` is classified as remote.
  - `PRECACHE_LIST` contains `./` (the directory itself), which is not a file; `exists()` would
    report it as missing, so that entry is explicitly skipped. All other entries resolve to real
    files, including the vendored Leaflet assets, icons and fonts.
  - `index.html` references are already relative (`manifest.webmanifest`, `icons/…`, `css/…`,
    `js/ui/app.js`) and `manifest.webmanifest` uses `start_url: "./"` and `scope: "./"`; the
    service worker comment confirms paths are resolved against the worker location. No defect
    was found, so nothing needed fixing.
  - The scan intentionally ignores inline `<style>`/`<script>` content and CSS `url()` values;
    the plan scopes the assertion to HTML attributes, manifest fields, the service worker list
    and quoted JS literals.
