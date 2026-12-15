# Task Spec: PLAN-35.4 - Opt-in live-API workflow (`workflow_dispatch` only)

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(created `.github/workflows/live-tests.yml`)_
- **Target File:** `.github/workflows/live-tests.yml`
- **Prerequisites:** PLAN-35.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the opt-in live tests in `tests/integration.test.js` guarded
  by `SKI_LIVE_TESTS`, `package.json` scripts.
- **Outbound Signals (Outputs):** a workflow that runs the live integration suite only when a
  maintainer triggers it manually; results appear in the Actions log.
- **Crucial Symbols to Reference:** `workflow_dispatch`, `SKI_LIVE_TESTS=1 npm test`,
  `actions/checkout@v4`, `actions/setup-node@v4`.

## 3. Atomic Execution Instructions

1. Create `.github/workflows/live-tests.yml` with:
   - `name: Live API integration tests`
   - `on: workflow_dispatch` only (no push/PR trigger, so pushes never hit public APIs)
   - `permissions: contents: read`
   - one job on `ubuntu-latest`: checkout, setup-node 22, `npm ci`, then
     `SKI_LIVE_TESTS=1 npm test`
2. Add a `timeout-minutes: 10` on the job so a hung provider request cannot stall the runner.
3. Add a `concurrency` group so two manual runs cannot overlap and exceed provider rate
   limits.
4. Do not add secrets, and do not make this workflow a required status check.
5. Validate the YAML and record the validation output in section 6.

Global invariants: live tests remain opt-in; the default CI workflow must stay fully mocked.

## 4. Architectural Blueprint (Skeleton Snippet)

```yaml
name: Live API integration tests
on:
  workflow_dispatch
permissions:
  contents: read
concurrency:
  group: live-tests
jobs:
  live:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: SKI_LIVE_TESTS=1 npm test
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** js-yaml parses the file (`on === "workflow_dispatch"`, job `live`,
  4 steps, `timeout-minutes: 10`); `grep -n "workflow_dispatch" .github/workflows/live-tests.yml`
  prints line 6 and `grep -n "push:\|pull_request"` finds nothing.
- [X] **Behavioral Assertion:** `grep -n "SKI_LIVE_TESTS" .github/workflows/ci.yml` prints nothing
  and exits 1, so live tests stay out of the default CI.
- [X] **Regression Assertion:** `npm test` reports `pass 217`, `fail 0`, `skipped 4`.

- **Implementation Details:**
  Created `.github/workflows/live-tests.yml` exactly as specified: `name: Live API integration
  tests`, a single `on: workflow_dispatch` trigger (parsed as the string `"workflow_dispatch"`,
  not a mapping, so there is no push or pull-request path), workflow-level
  `permissions: contents: read`, a `concurrency` group `live-tests` with
  `cancel-in-progress: false` so two manual runs are serialized instead of doubling request
  volume against Open-Meteo/Overpass, and one `live` job on `ubuntu-latest` with
  `timeout-minutes: 10` and four steps: `actions/checkout@v4`, `actions/setup-node@v4`
  (`node-version: "22"`, `cache: npm`), `npm ci`, and `SKI_LIVE_TESTS=1 npm test`. No secrets are
  referenced, and the workflow is not a required status check because it never runs on push or PR.
  The live suite stays opt-in: `tests/integration.test.js` gates four tests on
  `process.env.SKI_LIVE_TESTS === '1'`, so this workflow is the only place that sets it.

- **Terminal & Test Outputs:**

```text
$ node -e "const yaml=require('js-yaml'); ... parse both workflow files"
.github/workflows/ci.yml -> jobs: build,deploy | triggers: push,pull_request | permissions: {"contents":"read"}
    build runs-on: ubuntu-latest timeout: undefined needs: null if: null permissions: null steps: 7
    deploy runs-on: ubuntu-latest needs: build if: github.ref == 'refs/heads/main' environment: github-pages permissions: {"pages":"write","id-token":"write"} steps: 3
.github/workflows/live-tests.yml -> jobs: live | permissions: {"contents":"read"} | concurrency: {"group":"live-tests","cancel-in-progress":false}
    live runs-on: ubuntu-latest timeout: 10 needs: null if: null permissions: null steps: 4

$ node -e "console.log('live-tests on ===', JSON.stringify(yaml.load(...)))"
live-tests on === "workflow_dispatch"

$ grep -n "workflow_dispatch\|push:\|pull_request" .github/workflows/live-tests.yml
6:  workflow_dispatch

$ grep -n "SKI_LIVE_TESTS" .github/workflows/ci.yml ; echo "exit=$?"
exit=1

$ grep -rn "secrets\." .github/workflows/ ; echo "exit=$?"
exit=1

$ npm test
ℹ tests 221
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ duration_ms 130.523625
```

- **Discovered Anomalies/Edge Cases:**
  * **Bug found while validating the YAML written in the previous subtask:** the `deploy` job in
    `.github/workflows/ci.yml` had no `runs-on`, so GitHub Actions would reject it ("no runner
    specified"). The skeleton in `docs/PLAN-35.3.md` omitted it and the parser did not complain,
    because YAML itself is valid — only the Actions schema is. Fixed by adding
    `runs-on: ubuntu-latest` to the `deploy` job; the re-parse confirms
    `deploy runs-on: ubuntu-latest needs: build if: github.ref == 'refs/heads/main'
    environment: github-pages permissions: {"pages":"write","id-token":"write"} steps: 3`.
  * `on: workflow_dispatch` as a bare scalar parses to the string `"workflow_dispatch"` rather
    than a mapping, so the earlier structural dump printed the trigger keys as
    `0,1,2,…` (string indices). Asserting `d.on === "workflow_dispatch"` is the correct check.
  * The live suite cannot be executed here as a CI-equivalent run: it hits public APIs and takes
    ~215 s with intermittent Overpass failures (see Task 32 documentation). It is therefore only
    wired, not exercised, and the workflow's real behaviour is verifiable only in Actions.
