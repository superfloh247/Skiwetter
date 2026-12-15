# Task Spec: PLAN-36.1 - Full automated suite run and syntax checks

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(running syntax checks, the mocked suite, the asset check and one live run)_
- **Target File:** `tests/integration.test.js` (only to fix failures this run exposes)
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33, PLAN-34, PLAN-35

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `tests/*.test.js`, `tests/fixtures/`, all app JS files,
  `sw.js`, `scripts/check-assets.mjs`, `package.json`.
- **Outbound Signals (Outputs):** a recorded full-suite result and a syntax-check result in
  section 6.
- **Crucial Symbols to Reference:** `npm test`, `npm run check-assets`, `node --check`,
  `SKI_LIVE_TESTS`.

## 3. Atomic Execution Instructions

1. Run `node --check` on every app JS file (`js/**/*.js`) and on `sw.js`; record the count of
   files checked and any failure.
2. Run `npm test` and record the full pass/fail/skip counts verbatim.
3. Run `npm run check-assets` and record its output.
4. Run `SKI_LIVE_TESTS=1 npm test` once and record the real outcome, including provider
   instability (Overpass 502, Open-Meteo 503) — never weaken an assertion to make a live test
   pass.
5. If any mocked test fails, fix the assertion or the underlying bug and re-run; document the
   change in section 6.
6. Confirm the default suite performs no network calls (the spy assertions added by Tasks 31
   and 32 must hold).

Global invariants: honest logs; no fabricated results.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
find js -name '*.js' -print0 | xargs -0 -n1 node --check
node --check sw.js
npm test
npm run check-assets
SKI_LIVE_TESTS=1 npm test
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` exits 0 with zero failures
- [ ] **Behavioral Assertion:** `npm run check-assets` exits 0; every `node --check` passes
- [ ] **Regression Assertion:** the live run's outcome is documented verbatim, not summarised

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
