# Task Spec: PLAN-32.9 - SPEC §10 checklist mapping and core suite verification

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(verification only: running the core suite, mapping the
  SPEC §10 coverage checklist to concrete test names, and adding the no-network / module-coverage
  guards to `tests/core.test.js`)_
- **Target File:** `tests/core.test.js` (verification only; fix only failures discovered
  in this file)
- **Prerequisites:** PLAN-32.1, PLAN-32.2, PLAN-32.3, PLAN-32.4, PLAN-32.5, PLAN-32.6,
  PLAN-32.7, PLAN-32.8

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the completed `tests/core.test.js`, `tests/helpers.js`,
  `docs/SPEC.md` §10 coverage checklist, `package.json` test script.
- **Outbound Signals (Outputs):** a verified core unit suite and a checklist mapping in
  section 6 linking each SPEC §10 item to the test name that covers it (in this file or in
  `tests/integration.test.js` / `tests/i18n.test.js`). No production code changes.
- **Crucial Symbols to Reference:** `npm test`, `node --test tests/core.test.js`,
  `node --check`.

## 3. Atomic Execution Instructions

1. Run `node --check tests/core.test.js` and `node --test tests/core.test.js`; fix only
   failures caused by incorrect assertions in this file (never modify production modules).
2. Run `npm test` and confirm zero failures across all suites.
3. Map every SPEC §10 checklist item to a concrete test name and record the mapping in
   section 6. Items already covered by Task 31 (`tests/integration.test.js`) or Task 06
   (`tests/i18n.test.js`) must be named there, not duplicated here.
4. Add a test **"core suite performs no network calls"**: install a `globalThis.fetch`
   spy via `installGlobals` from `tests/helpers.js` and assert its call count is 0 during
   the core suite.
5. Add a test **"every core module is exercised"**: assert that each of
   `js/core/geo.js`, `js/core/stations.js`, `js/core/forecast.js`, `js/core/snow.js`,
   `js/core/store.js`, `js/core/cache.js`, `js/api/fetcher.js`, `js/api/openMeteo.js`,
   `js/api/geosphere.js`, `js/api/overpass.js`, `js/api/nominatim.js` appears as an import
   in `tests/core.test.js` (scan the file source with `node:fs`).
6. Confirm no test file references `PLAN.md`, `PLAN-<taskID>.md` or task IDs
   (`grep -c "PLAN-" tests/core.test.js` must be `0`).
7. Run `node --check` over every app JS file (`js/**/*.js` and `sw.js`) and record the
   result.

Global invariants: verification only; honest documentation of anything not covered.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
test('core suite performs no network calls', () => { /* fetch spy count === 0 */ });
test('every core module is exercised by the core suite', () => { /* scan imports */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (all green)
- [ ] **Behavioral Assertion:** `grep -c "PLAN-" tests/core.test.js` prints `0`; the SPEC
  §10 checklist mapping in section 6 names a test for every item.
- [ ] **Regression Assertion:** `node --check` passes for all app JS files.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
