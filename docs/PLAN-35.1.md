# Task Spec: PLAN-35.1 - Static asset verification script

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(target file `scripts/check-assets.mjs` does not exist)_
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

- [ ] **Automated Test Run:** `node scripts/check-assets.mjs` exits 0; `npm run check-assets`
  exits 0; `npm test` stays green
- [ ] **Behavioral Assertion:** temporarily renaming one referenced file (then restoring it)
  makes the script exit 1 and print `missing asset:` — verify and restore afterwards.
- [ ] **Regression Assertion:** `git status` shows no app-file changes after the check.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
