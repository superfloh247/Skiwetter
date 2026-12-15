# Task Spec: PLAN-35 - GitHub Actions CI and Pages deployment (Subtask Registry)

This file is the **subtask registry** for Task 35. The task is split into small, atomic
subtasks 35.1–35.5, each specified in its own file `docs/PLAN-35.<n>.md`. The global
lifecycle, Consistency Audit & Recovery Protocol and Definition of Done apply as defined
in `docs/PLAN.md` (§3, §4).

Nothing exists yet: there is no `.github/` directory and `scripts/` is empty. The repository
is `https://github.com/superfloh247/Skiwetter` with the app at the repository root, served
under the Pages subpath `/Skiwetter/`.

## 0. Task-Level Metadata

- **Current Status:** [X] Completed _(35.1–35.5 all completed: asset checker, CI workflow, Pages deploy job,
  manual live-tests workflow, and a README that matches the real scripts and workflows)_
- **Target File:** `.github/workflows/ci.yml` (subtasks 35.2/35.4 add further workflow files)
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33 (test suites must exist), PLAN-34 (README
  documents the commands CI runs)
- **Global Invariants (apply to every subtask):**
  - CI runs the **mocked** suite only; live API tests stay opt-in and never run on push.
  - No secrets, no API keys, no credentials beyond the built-in `GITHUB_TOKEN` with
    `pages: write` permission for the Pages deploy job.
  - The deployed artifact is the repository root content; `node_modules/` is never deployed.
  - Workflow YAML must be valid and lint-free (no deprecated actions, pinned action versions).
  - Final deliverables must never reference `PLAN.md`, any `PLAN-<taskID>.md` file or task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any
subtask. Statuses below mirror the `Current Status` field of each subtask file._

- [X] **35.1:** Static asset verification script -> `docs/PLAN-35.1.md` (target: `scripts/check-assets.mjs`) — completed: dependency-free asset checker plus the `check-assets` npm script
- [X] **35.2:** CI workflow: install, test, syntax check, asset verification -> `docs/PLAN-35.2.md` (target: `.github/workflows/ci.yml`; prereq: 35.1) — completed: CI workflow with npm ci, mocked tests, syntax check, asset check and .nojekyll assertion, plus an empty lockfile
- [X] **35.3:** GitHub Pages deploy job in the CI workflow -> `docs/PLAN-35.3.md` (target: `.github/workflows/ci.yml`; prereq: 35.2) — completed: deploy job gated on a green build and main, uploading the repository root via upload-pages-artifact/deploy-pages
- [X] **35.4:** Opt-in live-API workflow (`workflow_dispatch` only) -> `docs/PLAN-35.4.md` (target: `.github/workflows/live-tests.yml`; prereq: 35.2) — completed: manual-only live suite run, serialized and time-capped; also fixed the deploy job's missing runs-on
- [ ] **35.5:** CI verification and README consistency -> `docs/PLAN-35.5.md` (target: `.github/workflows/ci.yml`; prereq: 35.1–35.4)

## 2. Execution Results

_Per-subtask results are documented in section 6 of each `docs/PLAN-35.<n>.md` file
(never fabricate results). This registry only tracks status._
