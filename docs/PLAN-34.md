# Task Spec: PLAN-34 - README.md entirely in German (Subtask Registry)

This file is the **subtask registry** for Task 34. The task is split into small, atomic
subtasks 34.1–34.9, each specified in its own file `docs/PLAN-34.<n>.md`. The global
lifecycle, Consistency Audit & Recovery Protocol and Definition of Done apply as defined
in `docs/PLAN.md` (§3, §4).

`README.md` does not exist yet. Every subtask appends one section to the same file, so the
sections must be written in the registry order to produce a coherent document.

## 0. Task-Level Metadata

- **Current Status:** [X] Completed _(all subtasks 34.1–34.9 completed; `README.md` is a German-only
  334-line document whose claims were verified against the code, config and vendored licences)_
- **Target File:** `README.md` (single file for all subtasks)
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33 (test suites must exist so the README can
  describe the real test commands), PLAN-07 (config), PLAN-30 (footer/attribution)
- **Global Invariants (apply to every subtask):**
  - The entire README is written in **German** (REQ: Task 34). Technical terms and API
    names stay as-is.
  - Every factual claim must match the actual repository: file names, commands, endpoints,
    licence names, TTL values, the Ko-fi URL.
  - Never invent data sources, URLs or licence terms; take them from `docs/API-RESEARCH.md`
    and `js/config.js`.
  - The README must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or task IDs.
  - No markdown links to files inside `docs/` are required; describe content instead of
    linking to planning artifacts.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [X] **34.1:** README skeleton, Projektübersicht and Funktionen -> `docs/PLAN-34.1.md` (target: `README.md`) — completed: README.md created with title, overview, Projektübersicht and Funktionen
- [X] **34.2:** Technologie und Architektur section -> `docs/PLAN-34.2.md` (target: `README.md`; prereq: 34.1) — completed: Technologie/Architektur sections plus a validated repository tree and module table
- [X] **34.3:** Datenquellen und APIs table -> `docs/PLAN-34.3.md` (target: `README.md`; prereq: 34.2) — completed: Datenquellen/APIs table with endpoints, licences and TTLs copied from the code
- [X] **34.4:** Datenschutz section (which data goes to which third party) -> `docs/PLAN-34.4.md` (target: `README.md`; prereq: 34.3) — completed: Datenschutz section naming per-host data, CSP limits and the five localStorage keys
- [X] **34.5:** Lokale Entwicklung und Tests section -> `docs/PLAN-34.5.md` (target: `README.md`; prereq: 34.1) — completed: static-server instructions and the real test commands, including the SKI_LIVE_TESTS opt-in
- [X] **34.6:** GitHub Pages Deployment section -> `docs/PLAN-34.6.md` (target: `README.md`; prereq: 34.5) — completed: Deployment auf GitHub Pages section covering the Pages subpath, .nojekyll, plain repo content and the service-worker caching strategy
- [X] **34.7:** PWA-Installation, Sprachen und Themes section -> `docs/PLAN-34.7.md` (target: `README.md`; prereq: 34.1, 34.6) — completed: PWA install paths for Android/iOS, languages and theme modes as implemented, plus pull-to-refresh
- [X] **34.8:** Lizenzen, Quellenangaben (Ko-fi) and Bekannte Einschränkungen -> `docs/PLAN-34.8.md` (target: `README.md`; prereq: 34.7) — completed: attribution list, Ko-fi URL and documented platform/provider limitations
- [X] **34.9:** README verification (German-only, factual accuracy, no plan references) -> `docs/PLAN-34.9.md` (target: `README.md`; prereq: 34.1–34.8) — completed: README verified against the repository; four inaccurate attribution claims and three wording errors fixed

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-34.<n>.md` file
(never fabricate results). This registry only tracks status._
