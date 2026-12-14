# Task Spec: PLAN-31 - Fixed test coordinate integration tests (Subtask Registry)

This file is the **subtask registry** for Task 31. The task is split into small, atomic
subtasks 31.1–31.7, each specified in its own file `docs/PLAN-31.<n>.md`. The global
lifecycle, Consistency Audit & Recovery Protocol and Definition of Done apply as defined
in `docs/PLAN.md` (§3, §4).

## 0. Task-Level Metadata

- **Current Status:** [X] Completed _(all subtasks 31.1–31.7 completed; mocked suite green with live tests skipped, opt-in live run documented)_
- **Target File:** `tests/integration.test.js` (subtask 31.1 targets `tests/helpers.js`)
- **Prerequisites:** PLAN-14, PLAN-15, PLAN-16, PLAN-17 (all `[X] Completed`)
- **Global Invariants (apply to every subtask):**
  - The regular suite must never touch public APIs; all mocked calls use injected
    `deps` (`fetchSkiAreaData`, `reverseGeocode`, `fetchElevation`, `fetchForecast`,
    `fetchSnowgridDepth`, `fetchSynop`, `fetchJson`, `storage`, `now`).
  - Live API calls only inside the opt-in section guarded by `SKI_LIVE_TESTS`.
  - Assertions derive resort/station names from fixture data; never hardcode names
    that could change with new OSM data.
  - Fixed test coordinate: `{ lat: 47.14550, lon: 9.75989 }` (Bürserberg/Tschengla,
    Vorarlberg).
  - Runner: `node:test` with `assert`; no external dependencies; no framework.
  - Final deliverables must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or
    task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [X] **31.1:** Shared test helpers (fake storage, fetch, clock, fixture loader, DOM) -> `docs/PLAN-31.1.md` (target: `tests/helpers.js`)
- [X] **31.2:** Mocked discovery pipeline at the fixed coordinate -> `docs/PLAN-31.2.md` (target: `tests/integration.test.js`; prereq: 31.1)
- [X] **31.3:** Mocked forecast + snow pipeline at the fixed coordinate -> `docs/PLAN-31.3.md` (target: `tests/integration.test.js`; prereq: 31.1, 31.2)
- [X] **31.4:** Neighbouring-resort separation with the Seefeld fixture -> `docs/PLAN-31.4.md` (target: `tests/integration.test.js`; prereq: 31.1, 31.2)
- [X] **31.5:** Sparse-area gap reporting with the Osttirol fixture -> `docs/PLAN-31.5.md` (target: `tests/integration.test.js`; prereq: 31.1, 31.2)
- [X] **31.6:** Opt-in live integration section (`SKI_LIVE_TESTS=1`) -> `docs/PLAN-31.6.md` (target: `tests/integration.test.js`; prereq: 31.2, 31.3)
- [X] **31.7:** Integration suite verification and fixture coverage audit -> `docs/PLAN-31.7.md` (target: `tests/integration.test.js`; prereq: 31.1–31.6)

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-31.<n>.md` file
(never fabricate results). This registry only tracks status._
