# Task Spec: PLAN-33 - UI/behavior unit tests (Subtask Registry)

This file is the **subtask registry** for Task 33. The task is split into small, atomic
subtasks 33.1–33.7, each specified in its own file `docs/PLAN-33.<n>.md`. The global
lifecycle, Consistency Audit & Recovery Protocol and Definition of Done apply as defined
in `docs/PLAN.md` (§3, §4).

Task 33 covers browser-facing behaviour that is testable through injected dependencies
(theme, pull-to-refresh, standalone detection, i18n, localized formatting) plus static
subpath-safety and config assertions. iOS-specific behaviours that cannot be verified in
this environment are documented as unverifiable rather than asserted.

## 0. Task-Level Metadata

- **Current Status:** [X] Completed _(all subtasks 33.1–33.7 completed; `tests/ui.test.js`
  holds 71 tests — 11 theme, 12 pull-to-refresh, 11 standalone/iOS-hint, 14 i18n,
  9 formatting, 7 subpath-safety and 7 config assertions — all passing)_
- **Target File:** `tests/ui.test.js` (single file for all subtasks)
- **Prerequisites:** PLAN-20, PLAN-24, PLAN-28, PLAN-29, PLAN-04, PLAN-05, PLAN-07
  (all `[X] Completed`); PLAN-31.1 for the shared helpers
- **Global Invariants (apply to every subtask):**
  - `js/ui/ptr.js` and `js/ui/iosHint.js` import `t`, so the test file must call
    `registerDictionaries({ de, en })` (or `initI18n`) before exercising them.
  - Modules that read global `document`/`window` are exercised via `installGlobals()` from
    `tests/helpers.js`, with `restore()` called after each test.
  - No network access; no real browser required.
  - Assertions compare against dictionary keys and config values, never against literal
    user-visible text copied from the dictionaries.
  - Final deliverables must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or
    task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [X] **33.1:** Theme module unit tests (auto/light/dark, system reaction) -> `docs/PLAN-33.1.md` (target: `tests/ui.test.js`; prereq: 31.1) — completed: 11 tests, all passing
- [X] **33.2:** Pull-to-refresh synthetic touch tests -> `docs/PLAN-33.2.md` (target: `tests/ui.test.js`; prereq: 31.1, 33.1) — completed: 12 tests, all passing
- [X] **33.3:** Standalone detection and iOS install hint tests -> `docs/PLAN-33.3.md` (target: `tests/ui.test.js`; prereq: 31.1, 33.1) — completed: 11 tests, all passing
- [X] **33.4:** i18n behaviour tests (detection, override, interpolation, events) -> `docs/PLAN-33.4.md` (target: `tests/ui.test.js`; prereq: 31.1) — completed: 14 tests, all passing
- [X] **33.5:** Localized formatting tests (numbers, dates, units) -> `docs/PLAN-33.5.md` (target: `tests/ui.test.js`; prereq: 31.1, 33.4) — completed: 9 tests, all passing
- [X] **33.6:** Subpath compatibility scan of index.html, manifest and sw.js -> `docs/PLAN-33.6.md` (target: `tests/ui.test.js`; prereq: 31.1) — completed: 7 tests, all passing
- [X] **33.7:** Config assertions and UI suite verification -> `docs/PLAN-33.7.md` (target: `tests/ui.test.js`; prereq: 33.1–33.6) — completed: 7 config tests, UI suite verified (71 tests green)

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-33.<n>.md` file
(never fabricate results). This registry only tracks status._
