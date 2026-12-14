# Task Spec: PLAN-35.2 - CI workflow: install, test, syntax check, asset verification

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(target file `.github/workflows/ci.yml` does not exist; the
  repository has no `.github/` directory)_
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

- [ ] **Automated Test Run:** `npm ci && npm test && npm run check-assets` all exit 0 locally
- [ ] **Behavioral Assertion:** `node --check` passes for every file matched by the workflow
  step; `grep -c "SKI_LIVE_TESTS" .github/workflows/ci.yml` prints `0`.
- [ ] **Regression Assertion:** `npm test` stays green; `package-lock.json` contains no
  dependencies.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
