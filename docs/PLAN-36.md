# Task Spec: PLAN-36 - Final verification against SPEC §10 (Subtask Registry)

This file is the **subtask registry** for Task 36. The task is split into small, atomic
subtasks 36.1–36.6, each specified in its own file `docs/PLAN-36.<n>.md`. The global
lifecycle, Consistency Audit & Recovery Protocol and Definition of Done apply as defined
in `docs/PLAN.md` (§3, §4).

Task 36 is the closing verification pass: it proves the implementation satisfies the SPEC
§10 coverage checklist, runs the manual browser checks, reconciles every task status, and
audits deliverable hygiene. It must not introduce new features.

## 0. Task-Level Metadata

- **Current Status:** [X] Completed _(all subtasks 36.1–36.6 completed; verification results recorded in each spec)_
- **Target File:** `docs/SPEC.md` §10 (read-only reference); verification results are
  recorded in each subtask's section 6
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33, PLAN-34, PLAN-35 (all suites, README and CI
  must exist)
- **Global Invariants (apply to every subtask):**
  - Verification only: production code changes are allowed solely to fix a genuine failure
    discovered by a verification step, and each such fix must be documented in section 6.
  - Results must be recorded honestly, including failures and anything that cannot be
    verified in this environment.
  - Deliverables must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [X] **36.1:** Full automated suite run and syntax checks -> `docs/PLAN-36.1.md` (target: `tests/integration.test.js`) — completed: 24 modules + sw.js syntax-clean, mocked suite 217 pass / 4 skipped, asset check 49 paths, live run 219 pass / 2 provider skips
- [X] **36.2:** SPEC §10 coverage checklist audit -> `docs/PLAN-36.2.md` (target: `docs/SPEC.md` §10, read-only) — completed: all 26 items mapped to named tests; freezing-level labelling and attribution rendering documented as gaps checked manually
- [X] **36.3:** Manual browser verification at the fixed coordinate -> `docs/PLAN-36.3.md` (target: `index.html`) — completed: picker/candidate/detail/theme/language/offline/375×667/attributions all observed in the browser; REQ-NET-03 cached-data fallback implemented, iOS-only behaviour and live providers recorded as not verifiable here
- [X] **36.4:** iOS-specific behaviours documented as unverifiable -> `docs/PLAN-36.4.md` (target: `README.md`) — completed: all seven iOS behaviours listed; icon, safe-area and status-bar were undocumented and are now covered in a German README subsection plus API-RESEARCH §8, all marked as unverified because no iOS device exists here
- [X] **36.5:** Deliverable hygiene audit (no plan references, no fabricated data, attribution, CSP) -> `docs/PLAN-36.5.md` (target: `index.html`) — completed: plan refs, innerHTML, CSP hosts, attributions, licences, dependencies, tracking and geolocation all audited; only a comment mentioning innerHTML needed rewording
- [X] **36.6:** Task registry reconciliation and final consistency audit -> `docs/PLAN-36.6.md` (target: `docs/PLAN.md`) — completed: 88 planning files audited, registry and task-file statuses agree, no `[X]` file lacked filled results, Task 36 closed in PLAN.md §1

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-36.<n>.md` file
(never fabricate results). This registry only tracks status._
