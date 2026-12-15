# Task Spec: PLAN-33.6 - Subpath compatibility scan of index.html, manifest and sw.js

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending subpath-safety tests to `tests/ui.test.js`)_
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

- [ ] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-TECH-05 holds — the app works from any static server
  subpath (e.g. `/Skiwetter/`) because no reference is root-absolute.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
