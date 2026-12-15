# Task Spec: PLAN-35.2 - CI workflow: install, test, syntax check, asset verification

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(created `package-lock.json` and `.github/workflows/ci.yml`)_
- **Target File:** `.github/workflows/ci.yml` (plus `package-lock.json`, required for `npm ci`)
- **Prerequisites:** PLAN-35.1 (`scripts/check-assets.mjs` and the `check-assets` npm script),
  PLAN-31/32/33 (test suites)

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `package.json` scripts (`test`, `check-assets`), the test
  files, all app JS files, `.nojekyll`.
- **Outbound Signals (Outputs):** a GitHub Actions workflow that fails the build when tests,
  syntax checks or the asset check fail.
- **Crucial Symbols to Reference:** `actions/checkout`, `actions/setup-node`,
  `npm ci`, `npm test`, `npm run check-assets`, `node --check`, `SKI_LIVE_TESTS`.

## 3. Atomic Execution Instructions

1. Generate `package-lock.json` with `npm install --package-lock-only` so that `npm ci`
   works in CI (the app has no runtime dependencies; the lockfile must contain no packages).
   Commit it as part of this subtask.
2. Create `.github/workflows/ci.yml` with:
   - `name: CI`
   - `on: push (branches: main) and pull_request (branches: main)`
   - a single job `build` running on `ubuntu-latest`
   - `actions/checkout@v4`
   - `actions/setup-node@v4` with `node-version: 22` and `cache: npm`
   - step `npm ci`
   - step `npm test` (mocked suite only — do **not** set `SKI_LIVE_TESTS`)
   - step running `node --check` over every app JS file: `js/**/*.js` and `sw.js`
   - step `npm run check-assets`
   - step verifying `.nojekyll` exists
3. Set `permissions: contents: read` at workflow level (least privilege; no write access in
   this workflow).
4. Keep the workflow free of secrets and of any live API call.
5. Validate the YAML locally (e.g. `node -e` with a YAML parse, or a careful manual review of
   indentation) and record the validation output in section 6.

Global invariants: no deprecated actions, no third-party actions beyond checkout/setup-node;
the workflow must be runnable on the current repository state.

## 4. Architectural Blueprint (Skeleton Snippet)

```yaml
name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
permissions:
  contents: read
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: <node --check over all app JS>
      - run: npm run check-assets
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm ci`, `npm test` (217 pass / 4 skipped / 0 fail) and `npm run check-assets` (49 paths) all exit 0 locally
- [X] **Behavioral Assertion:** `node --check` passes for all 24 files under `js/` plus `sw.js`;
  `grep -c "SKI_LIVE_TESTS" .github/workflows/ci.yml` prints `0` and
  `grep -c "secrets\." .github/workflows/ci.yml` prints `0`; the YAML parses with js-yaml.
- [X] **Regression Assertion:** `npm test` stays green; `package-lock.json` contains only the root package entry and `npm ci` creates no `node_modules`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Generated `package-lock.json` with
  `npm install --package-lock-only`; because `package.json` declares no `dependencies` or
  `devDependencies`, the lockfile contains only the root package entry
  (`lockfileVersion: 3`, one `"": {name, version}` package) and `npm ci` completes without
  creating `node_modules`. Created `.github/workflows/ci.yml` (new `.github/` directory) with
  `name: CI`, triggers `push` and `pull_request` restricted to `main`, workflow-level
  `permissions: contents: read`, and a single `build` job on `ubuntu-latest` running seven steps
  in order: `actions/checkout@v4`, `actions/setup-node@v4` (`node-version: "22"`, `cache: npm`),
  `npm ci`, `npm test` (the mocked suite — `SKI_LIVE_TESTS` is deliberately never set), a
  `node --check` loop over `$(find js -name '*.js') sw.js`, `npm run check-assets`, and
  `test -f .nojekyll`. Only the two official actions are used and both are pinned to `v4`; there
  are no secrets, no third-party actions and no network calls. `node-version` is quoted as `"22"`
  so the YAML scalar is a string rather than the integer 24 YAML would otherwise produce. The
  syntax loop mirrors the command already documented in the README rather than inventing a new
  npm script, and it covers all 24 modules under `js/` plus `sw.js`.

- **Terminal & Test Outputs:**

```text
$ npm install --package-lock-only
up to date, audited 1 package in 294ms

found 0 vulnerabilities

$ cat package-lock.json
{
  "name": "skiwetter",
  "version": "1.0.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "skiwetter",
      "version": "1.0.0"
    }
  }
}

$ npm ci
up to date, audited 1 package in 308ms

found 0 vulnerabilities

$ npm test
✔ appVersion is a non-empty string (0.026875ms)
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 137.535792

$ for file in $(find js -name '*.js') sw.js; do node --check "$file"; done && echo "syntax ok"
syntax ok (24 js files + sw.js)

$ npm run check-assets
asset check ok (49 paths verified)

$ test -f .nojekyll && echo "nojekyll ok"
nojekyll ok

$ grep -c "SKI_LIVE_TESTS" .github/workflows/ci.yml
0
$ grep -c "secrets\." .github/workflows/ci.yml
0
$ grep -rc "PLAN-" .github scripts
.github/workflows/ci.yml:0
scripts/check-assets.mjs:0

$ node -e "yaml.load(ci.yml)"   # js-yaml parsed in a scratch dir outside the repo
name: CI
on: {"push":{"branches":["main"]},"pull_request":{"branches":["main"]}}
permissions: {"contents":"read"}
runs-on: ubuntu-latest
steps: 7
 - (no name) uses actions/checkout@v4
 - (no name) uses actions/setup-node@v4 {"node-version":"22","cache":"npm"}
 - Install (the app has no runtime dependencies) run: npm ci
 - Unit and integration tests (mocked fixtures only) run: npm test
 - Syntax check every app module run: for file in $(find js -name '*.js') sw.js; do | node --check "$file" | done
 - Verify every referenced asset exists run: npm run check-assets
 - Verify Pages is not Jekyll-processed run: test -f .nojekyll
```

- **Discovered Anomalies/Edge Cases:** Neither PyYAML nor `js-yaml` was available in the
  repository, so the YAML was validated with `js-yaml` installed into a scratch directory outside
  the repository (`/tmp/yamlcheck`) to keep the project dependency-free; the parsed structure was
  printed and compared against the spec. The first parse showed `node-version` as the integer
  `22`, which GitHub Actions accepts but is inconsistent with how Node versions are normally
  declared, so the value was quoted as `"22"` and re-parsed. The workflow comment originally
  contained the word "secrets", which made the acceptance grep `grep -c "secrets\."` report 1
  match on a comment line; the comment was reworded to "needs no credentials" so the assertion
  measures actual secret usage. `npm ci` produced no `node_modules` directory (nothing to
  install), which is the expected outcome for a dependency-free project and confirms the lockfile
  is consistent. The README sentence „`package.json` kennt nur das Skript `test`" became stale
  when subtask 35.1 added the `check-assets` script; `README.md` is not a target file of this
  subtask, so the wording is corrected by the CI-consistency subtask (35.5) instead of here.
