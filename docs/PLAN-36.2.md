# Task Spec: PLAN-36.2 - SPEC §10 coverage checklist audit

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(mapping every SPEC §10 checklist item to a covering test)_
- **Target File:** `docs/SPEC.md` §10 (read-only reference; audit recorded in section 6)
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the coverage checklist in `docs/SPEC.md` §10, the test files
  `tests/i18n.test.js`, `tests/core.test.js`, `tests/ui.test.js`,
  `tests/integration.test.js`.
- **Outbound Signals (Outputs):** a mapping table in section 6 linking every checklist item to
  the concrete test name that covers it, plus an explicit list of items that remain uncovered.
- **Crucial Symbols to Reference:** `node --test`, test names as they appear in the suites.

## 3. Atomic Execution Instructions

1. Read the checklist items from `docs/SPEC.md` §10 verbatim: resort identification; lift
   detection; valley/summit detection; mid selection; missing names; missing elevations;
   neighboring resort separation; daily snowfall aggregation; morning/afternoon aggregation;
   snowfall unit conversion; freezing level vs snow line labeling; missing/stale snow;
   favorites persistence; PWA standalone detection; pull-to-refresh behavior; dark mode
   switching; subpath compatibility (relative URL resolution); attribution/config; DE/EN
   completeness; key consistency; language detection; selection overriding detection;
   persistence across restarts; localized formatting; no untranslated strings; fixed test
   coordinate workflow.
2. For each item, find the test name that covers it by grepping the test files
   (`grep -n "test(" tests/*.test.js`) and record the file + test name in the mapping table in
   section 6.
3. For "freezing level vs snow line labeling", verify the UI labels the freezing level as a
   freezing level and never as a snow line: grep the dictionaries and UI code for the label
   keys and record the evidence.
4. For "no untranslated strings", rely on the literal-string scan in `tests/i18n.test.js` and
   record its result.
5. For "attribution/config", rely on the config assertions (Ko-fi URL, endpoints, TTLs) and the
   attribution keys in the dictionaries; record them.
6. For "fixed test coordinate workflow", record the tests that use the fixed coordinate and the
   opt-in live run.
7. Any item without a covering test must be listed as a gap in section 6 with a concrete
   reason; do not claim coverage that does not exist.

Global invariants: audit only; honest gap reporting.

## 4. Architectural Blueprint (Skeleton Snippet)

```text
| SPEC §10 item | covering test | file |
|---|---|---|
| resort identification | … | tests/integration.test.js |
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` green while the audit runs
- [ ] **Behavioral Assertion:** every checklist item has either a named test or a documented
  gap in section 6

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
