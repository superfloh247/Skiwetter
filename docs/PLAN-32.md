# Task Spec: PLAN-32 - Core domain unit tests (Subtask Registry)

This file is the **subtask registry** for Task 32. The task is split into small, atomic
subtasks 32.1–32.9, each specified in its own file `docs/PLAN-32.<n>.md`. The global
lifecycle, Consistency Audit & Recovery Protocol and Definition of Done apply as defined
in `docs/PLAN.md` (§3, §4).

Task 32 covers **unit-level** behaviour of the core domain modules (pure functions and
injected-dependency behaviour). The end-to-end pipelines at the fixed test coordinate are
covered by Task 31; subtasks here must not duplicate those assertions.

## 0. Task-Level Metadata

- **Current Status:** [X] Completed _(all subtasks 32.1–32.9 completed; `tests/core.test.js`
  holds 103 unit tests covering geo, station filtering, selection, elevation, forecast, snow,
  persistence, networking and suite-level guards; `npm test` 146 pass / 4 skipped / 0 fail)_
- **Target File:** `tests/core.test.js` (single file for all subtasks)
- **Prerequisites:** PLAN-14, PLAN-15, PLAN-16, PLAN-17, PLAN-18, PLAN-08, PLAN-09
  (all `[X] Completed`); PLAN-31.1 for the shared helpers
- **Global Invariants (apply to every subtask):**
  - Unit tests use synthetic inputs built in the test file; fixtures are used only where
    a subtask explicitly names them.
  - No network access: every client call is injected (`fetchImpl`, `fetchJson`,
    `fetchElevation`, `fetchForecast`, `fetchSynop`, `fetchSnowgridDepth`, `storage`,
    `now`, `sleepImpl`).
  - Assertions derive expected values from the inputs given to the function, never from
    hardcoded resort/station names.
  - Runner: `node:test` with `assert`; no external dependencies; no framework.
  - Final deliverables must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or
    task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [X] **32.1:** Geo clustering and candidate scoring unit tests -> `docs/PLAN-32.1.md` (target: `tests/core.test.js`; prereq: 31.1) — completed: 9 synthetic geo/scoring tests, all passing
- [X] **32.2:** Station filtering and lift attachment unit tests -> `docs/PLAN-32.2.md` (target: `tests/core.test.js`; prereq: 31.1, 32.1) — completed: 7 tests, all passing
- [X] **32.3:** Valley / summit / mid selection unit tests -> `docs/PLAN-32.3.md` (target: `tests/core.test.js`; prereq: 31.1, 32.2) — completed: 8 tests, all passing
- [X] **32.4:** Elevation resolution and gap reporting unit tests -> `docs/PLAN-32.4.md` (target: `tests/core.test.js`; prereq: 31.1, 32.2) — completed: 12 tests, all passing
- [X] **32.5:** Forecast aggregation and weather grouping unit tests -> `docs/PLAN-32.5.md` (target: `tests/core.test.js`; prereq: 31.1) — completed: 13 tests, all passing
- [X] **32.6:** Snow source priority, staleness and unit conversion unit tests -> `docs/PLAN-32.6.md` (target: `tests/core.test.js`; prereq: 31.1, 32.5) — completed: 13 tests, all passing
- [X] **32.7:** Favorites persistence and TTL cache unit tests -> `docs/PLAN-32.7.md` (target: `tests/core.test.js`; prereq: 31.1) — completed: 16 tests, all passing
- [X] **32.8:** Fetcher retry/timeout/429 and client normalization unit tests -> `docs/PLAN-32.8.md` (target: `tests/core.test.js`; prereq: 31.1) — completed: 21 tests, all passing
- [X] **32.9:** SPEC §10 checklist mapping and core suite verification -> `docs/PLAN-32.9.md` (target: `tests/core.test.js`; prereq: 32.1–32.8) — completed: suite verified green, checklist mapped, 3 guard tests added

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-32.<n>.md` file
(never fabricate results). This registry only tracks status._
