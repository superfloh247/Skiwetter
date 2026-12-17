# Task Spec: PLAN-36.6 - Task registry reconciliation and final consistency audit

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(registry reconciliation and final consistency audit)_
- **Target File:** `docs/PLAN.md` (the task list in §1 must reflect reality; this is the only
  file allowed to reference task IDs)
- **Prerequisites:** PLAN-36.1, PLAN-36.2, PLAN-36.3, PLAN-36.4, PLAN-36.5

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `docs/PLAN.md` §1 task list, every `docs/PLAN-<id>.md` and
  `docs/PLAN-<id>.<n>.md` file with its `Current Status` field, the repository file system.
- **Outbound Signals (Outputs):** reconciled status markers in `docs/PLAN.md` §1 and in the
  registry files; a final audit log in section 6.
- **Crucial Symbols to Reference:** `Current Status`, `[X] Completed`, `[/] In Progress`,
  `[ ] Open`, `Subtask Registry`.

## 3. Atomic Execution Instructions

1. Enumerate every planning file (`docs/PLAN.md`, `docs/PLAN-<id>.md`,
   `docs/PLAN-<id>.<n>.md`) and read each `Current Status` field.
2. Verify the invariant: a task file is `[X] Completed` only if every subtask file of that
   task is `[X] Completed`; a task with no subtasks is `[X] Completed` only if its target file
   exists and its acceptance criteria were executed and recorded in section 6.
3. Verify no subtask file is marked `[X] Completed` while its section 6 (Execution Results)
   is still the empty placeholder template.
4. Verify no file is marked `[/] In Progress` at the end of the project.
5. Update the §1 task list in `docs/PLAN.md` so its markers match the task files exactly.
6. Verify the deliverable set is complete: `index.html`, `css/*.css`, `js/**/*.js`, `sw.js`,
   `manifest.webmanifest`, `icons/*`, `fonts/*`, `vendor/leaflet/*`, `README.md`,
   `tests/*.test.js`, `tests/fixtures/*.json`, `scripts/check-assets.mjs`,
   `.github/workflows/*.yml`, `.nojekyll`, `package.json`, `package-lock.json`.
7. Verify the DoD items of `docs/PLAN.md` §4 hold: all suites green, README German, CI green,
   no plan references in deliverables, no fabricated data.
8. Record the reconciliation table and any discrepancy found (with how it was resolved) in
   section 6.

Global invariants: status changes must reflect executed work only; never mark a task complete
without its documented results.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
grep -n "Current Status" docs/PLAN-*.md
grep -rln "THE DEVELOPER AGENT MUST POPULATE" docs/PLAN-*.md
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` green
- [ ] **Behavioral Assertion:** `grep -c "\[/\] In Progress" docs/PLAN*.md` prints `0`; every
  `[X] Completed` file has a filled section 6.
- [ ] **Regression Assertion:** `docs/PLAN.md` §1 markers equal the task-file statuses.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
