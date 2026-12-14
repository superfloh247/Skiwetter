# Task Spec: PLAN-35.4 - Opt-in live-API workflow (`workflow_dispatch` only)

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(target file `.github/workflows/live-tests.yml` does not exist)_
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

- [ ] **Automated Test Run:** YAML validation; `grep -n "workflow_dispatch" .github/workflows/live-tests.yml`
  matches and no `push:` trigger exists
- [ ] **Behavioral Assertion:** `grep -n "SKI_LIVE_TESTS" .github/workflows/ci.yml` prints
  nothing (live tests stay out of the default CI).
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
