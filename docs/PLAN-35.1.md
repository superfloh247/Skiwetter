# Task Spec: PLAN-35.1 - Static asset verification script

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(created `scripts/check-assets.mjs` and the `check-assets` npm script)_
- **Target File:** `scripts/check-assets.mjs`
- **Prerequisites:** None within Task 35.

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `index.html` (`href`/`src` attributes),
  `manifest.webmanifest` (`icons[].src`, `start_url`, `scope`), `sw.js` (`PRECACHE_LIST`,
  `SHELL_URL`), the repository file system.
- **Outbound Signals (Outputs):** an executable Node script that exits `0` when every
  referenced asset exists and exits `1` printing the missing paths; used by the CI workflow.
- **Crucial Symbols to Reference:** `PRECACHE_LIST`, `SHELL_URL`, `readFileSync`,
  `existsSync`, `statSync`, `join`.

## 3. Atomic Execution Instructions

1. Create `scripts/check-assets.mjs` as a plain ES module (no dependencies).
2. Extract from `index.html` every `href="..."` and `src="..."` value that is a local
   relative path (skip `http://`, `https://`, `#…`, `data:` and protocol-relative `//`).
3. Extract from `manifest.webmanifest` every `icons[].src` plus `start_url` and `scope`,
   resolving `./`-relative paths against the repository root.
4. Extract the `PRECACHE_LIST` entries and `SHELL_URL` from `sw.js` by parsing the array
   literal text (a regex over the `const PRECACHE_LIST = [ ... ];` block is sufficient);
   resolve `./`-relative paths against the repository root.
5. For each extracted path, assert the file or directory exists; directories must be
   non-empty.
6. Collect all missing paths, print them one per line to stderr prefixed with
   `missing asset:`, and exit with code 1 when any are missing; otherwise print
   `asset check ok (<n> paths verified)` to stdout and exit 0.
7. Add an npm script entry `check-assets` in `package.json` running
   `node scripts/check-assets.mjs` (this is test tooling only; the app itself stays
   dependency-free).
8. Do not modify any app file; the script is read-only.

Global invariants: no network; no dependencies; the script must pass on the current
repository state.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
const ROOT = /* repository root */;
function localRefs(html) { /* -> relative paths from href/src */ }
function manifestPaths() { /* -> icons + start_url + scope */ }
function precachePaths() { /* -> PRECACHE_LIST + SHELL_URL from sw.js */ }
const missing = /* paths that do not exist */;
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node scripts/check-assets.mjs` exits 0 (`asset check ok (49
  paths verified)`); `npm run check-assets` exits 0; `npm test` stays green (221 tests, 217 pass,
  0 fail, 4 skipped)
- [X] **Behavioral Assertion:** renaming `css/app.css` made the script print
  `missing asset: css/app.css` and exit 1; restoring it returned exit 0.
- [X] **Regression Assertion:** `git status --short` after the rename/restore shows only ` M package.json` and `?? scripts/` — no app file changed.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Created `scripts/check-assets.mjs` as a dependency-free ES module
  using only `node:fs` (`readFileSync`, `existsSync`, `statSync`, `readdirSync`), `node:path`
  (`dirname`, `join`) and `node:url` (`fileURLToPath`). `ROOT` is derived from the module URL by
  walking one level up from `scripts/`, so the script works from any working directory. Three
  extractors feed one list: `localRefs()` scans `index.html` with
  `/(?:href|src)\s*=\s*["']([^"']+)["']/gi` and keeps only local references — `isLocal()` rejects
  anything with a URI scheme (`http:`, `https:`, `data:`, `mailto:`), protocol-relative `//`, and
  `#`/`?` targets; `manifestPaths()` parses `manifest.webmanifest` as JSON and returns
  `start_url`, `scope` and every `icons[].src`; `precachePaths()` reads `sw.js` as text and pulls
  `const SHELL_URL = "…"` plus every quoted entry inside the
  `const PRECACHE_LIST = [ … ];` block with a regex, so no service-worker globals are executed.
  `resolve()` strips a leading `./` or `../` and joins onto `ROOT`; an empty remainder resolves to
  the root itself, which is how the manifest's `start_url: "./"` and the precache entry `'./'` are
  handled. `isPresent()` requires the path to exist and, for directories, that `readdirSync()` is
  non-empty. Duplicates are de-duplicated before checking, so the 49 unique paths cover the 8
  `index.html` references, the 5 manifest paths and the 49 sw.js entries minus overlaps. Missing
  paths are printed one per line to stderr as `missing asset: <repo-relative path>` and the script
  exits 1; otherwise it prints `asset check ok (<n> paths verified)` and exits 0. Added the
  `check-assets` script to `package.json` alongside `test`. No app file was modified.

- **Terminal & Test Outputs:**

```text
$ node scripts/check-assets.mjs
asset check ok (49 paths verified)
exit=0

$ npm run check-assets

> skiwetter@1.0.0 check-assets
> node scripts/check-assets.mjs

asset check ok (49 paths verified)
exit=0

$ mv css/app.css css/app.css.bak && node scripts/check-assets.mjs; echo "exit=$?"
missing asset: css/app.css
exit=1

$ mv css/app.css.bak css/app.css && node scripts/check-assets.mjs; echo "restored exit=$?"
asset check ok (49 paths verified)
restored exit=0

$ git status --short
 M package.json
?? scripts/

$ node --check scripts/check-assets.mjs && echo "syntax ok"
syntax ok

$ grep -c "PLAN" scripts/check-assets.mjs
0

$ npm test
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 150.151334
```

- **Discovered Anomalies/Edge Cases:** The first version of `isPresent()` checked directory
  emptiness with `statSync(abs).size > 0`, which is unreliable on APFS/Ext4 (a directory inode's
  size does not reflect its entry count); it was replaced with `readdirSync(abs).length > 0`,
  which required the extra `readdirSync` import. The leading-dot strip initially used the invalid
  quantifier `\.{2?}` (matching only two dots), so `./` entries were joined as literal `./…`
  paths; the regex is now `/^\.{1,2}\/+/`. `manifest.webmanifest` declares `start_url` and `scope`
  as `"./"`, which resolves to the repository root rather than a file — the script treats that as
  the root directory and requires it to be non-empty. `index.html` contains no remote `href`/`src`
  (Leaflet is vendored and the CSP restricts to self plus API hosts), so the HTML extractor
  contributes only the eight local references; remote filtering is still implemented because the
  spec requires it and a future CDN reference must not be asserted as a local file. The failure
  assertion was verified by renaming `css/app.css` and restoring it immediately afterwards;
  `git status` afterwards shows only `package.json` and the new `scripts/` directory, confirming
  no app file changed. Adding the `check-assets` script makes the README sentence
  „`package.json` kennt nur das Skript `test`" inaccurate; that README line is corrected by the
  CI-consistency subtask of this task rather than here, since `README.md` is not a target file of
  this subtask.
