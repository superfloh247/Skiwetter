# Task Spec: PLAN-20 - Theme module

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/ui/theme.js`
- **Prerequisites:** PLAN-03

## 2. Context Isolation Boundary

- **Inbound Signals:** localStorage `ski-theme` (`auto|light|dark`), `matchMedia('(prefers-color-scheme: dark)')`; injected `storage`, `matchMediaImpl`, `document`.
- **Outbound Signals:** `data-theme` attribute on `<html>` (always resolved to light|dark); toggle API; immediate reaction to system changes in auto mode.
- **Crucial Symbols to Reference:** `initTheme(deps)`, `setTheme(mode)`, `getTheme()`, `resolveTheme(mode, systemDark)`, `THEME_STORAGE_KEY = 'ski-theme'`.

## 3. Atomic Execution Instructions

1. Segelwetter pattern: `data-theme` attribute set before paint (bootstrap inline script in index.html from T01) and maintained by this module.
2. `auto` mode: follow system; `matchMedia` change listener updates immediately without reload (REQ-UI-07/dark mode requirement).
3. Explicit choice persisted in `ski-theme`; overrides system.
4. Three-state cycle for the toggle button: auto → light → dark → auto.
5. Injectable deps for tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function initTheme(deps = {}) { /* ... */ }
export function setTheme(mode) { /* 'auto'|'light'|'dark' */ }
export function resolveTheme(mode, systemDark) { /* returns 'light'|'dark' */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/theme.js`
- [ ] **Behavioral Assertion:** Unit tests: resolveTheme matrix; system change in auto mode updates attribute; persistence (covered in T33).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/ui/theme.js` with `THEME_STORAGE_KEY = 'ski-theme'` and `THEME_MODES = ['auto','light','dark']`. `resolveTheme(mode, systemDark)` implements the resolution matrix (dark→dark, light→light, auto→system). `initTheme(deps)` reads the persisted mode (falling back to `auto` on missing/corrupt storage), applies `data-theme` on `<html>`, and registers a `matchMedia('(prefers-color-scheme: dark)')` change listener (with `addListener` fallback for older Safari) that re-applies the theme immediately in auto mode without reload. `setTheme(mode, deps)` validates, persists to `ski-theme` and applies immediately; `getTheme()` returns the current mode; `cycleTheme(deps)` cycles auto → light → dark → auto for the toggle button. All deps (`storage`, `matchMediaImpl`, `document`) are injectable. The pre-paint inline script in index.html (Task 01) sets the initial attribute; this module maintains it afterwards.
- **Terminal & Test Outputs:**

```text
$ node --check js/ui/theme.js
SYNTAX-OK

$ npm test
ℹ pass 5
ℹ fail 0

$ node --input-type=module  (behavioral scenarios, fake document/matchMedia/storage)
matrix: dark light light dark          (resolveTheme('auto',true), ('auto',false), ('light',true), ('dark',false))
init auto, system light: light auto
auto reacts to system dark: dark       (immediate, no reload)
explicit light: light stored: light   (persisted, overrides system)
light ignores system change: light
explicit dark: dark
cycle: dark auto light                 (three-state cycle from light)
restart with stored auto: dark auto   (persistence across restarts)
```

- **Discovered Anomalies/Edge Cases:** (1) An early ad-hoc test created a fresh matchMedia object per call, so the listener never fired; re-verified with a shared-state fake confirming immediate reaction. (2) Older iOS Safari only supports `addListener`, so both registration paths are handled. (3) The listener only re-applies in auto mode; explicit choices must not be overridden by system changes.