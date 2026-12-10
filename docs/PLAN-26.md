# Task Spec: PLAN-26 - App bootstrap and screen routing (Subtask Registry)

This file is the **subtask registry** for Task 26. The task is split into small,
atomic subtasks 26.1–26.8, each specified in its own file `docs/PLAN-26.<n>.md`.
The global lifecycle, Consistency Audit & Recovery Protocol and Definition of Done
apply as defined in `docs/PLAN.md` (§3, §4).

## 0. Task-Level Metadata

- **Current Status:** [ ] Open _(implementation is the source of truth; `js/ui/app.js` does not exist yet — reconciled from `[/] In Progress` during the 2026-12-10 consistency audit)_
- **Target File:** `js/ui/app.js` (single file for all subtasks)
- **Prerequisites:** PLAN-20, PLAN-21, PLAN-22, PLAN-23, PLAN-24, PLAN-25 (all `[X] Completed`)
- **Global Invariants (apply to every subtask):**
  - All user-visible strings via `t(key)`; no hardcoded literals (enforced by `tests/i18n.test.js`).
  - OSM/user strings only via `textContent`, never `innerHTML`.
  - No framework, no bundler; plain ES module, syntax-checked with `node --check`.
  - `index.html` already loads `js/ui/app.js` as `<script type="module">` into `#app`.
  - Final deliverables must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [ ] **26.1:** App shell skeleton, state object and bootstrap order -> `docs/PLAN-26.1.md` (target: `js/ui/app.js`)
- [ ] **26.2:** Header: title, language chips, theme toggle, refresh button -> `docs/PLAN-26.2.md` (target: `js/ui/app.js`; prereq: 26.1)
- [ ] **26.3:** Screen router `showScreen()` with `history.pushState` back handling -> `docs/PLAN-26.3.md` (target: `js/ui/app.js`; prereq: 26.1)
- [ ] **26.4:** Favorites screen wiring incl. pull-to-refresh -> `docs/PLAN-26.4.md` (target: `js/ui/app.js`; prereq: 26.1, 26.3)
- [ ] **26.5:** Detail screen wiring (back, refresh, rescan, edit, rename, remove) -> `docs/PLAN-26.5.md` (target: `js/ui/app.js`; prereq: 26.1, 26.3)
- [ ] **26.6:** Add-favorite flow (picker → identify → confirm → stations → save → refresh → detail) -> `docs/PLAN-26.6.md` (target: `js/ui/app.js`; prereq: 26.1, 26.3, 26.4)
- [ ] **26.7:** Error boundary and localized fatal error screen -> `docs/PLAN-26.7.md` (target: `js/ui/app.js`; prereq: 26.1)
- [ ] **26.8:** Optional integration hooks (SW update prompt T28, iOS hint T29) + full verification -> `docs/PLAN-26.8.md` (target: `js/ui/app.js`; prereq: 26.1–26.7)

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-26.<n>.md` file
(never fabricate results). This registry only tracks status._