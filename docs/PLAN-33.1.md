# Task Spec: PLAN-33.1 - Theme module unit tests (auto/light/dark, system reaction)

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(creating `tests/ui.test.js` with the theme module tests)_
- **Target File:** `tests/ui.test.js` (create the file; this subtask adds the theme tests)
- **Prerequisites:** PLAN-31.1 (`tests/helpers.js` exports `makeFakeStorage`,
  `makeFakeDocument`, `makeFakeMatchMedia`, `installGlobals`)

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `makeFakeStorage()`, `makeFakeDocument()` (with a
  `documentElement.setAttribute` recorder), `makeFakeMatchMedia({ '(prefers-color-scheme: dark)':
  true|false })` exposing `addEventListener` and `dispatch`.
- **Outbound Signals (Outputs):** `node:test` cases asserting theme resolution, persistence
  and immediate system reaction; no production code changes.
- **Crucial Symbols to Reference:** `THEME_STORAGE_KEY`, `THEME_MODES`, `resolveTheme`,
  `initTheme`, `setTheme`, `getTheme`, `cycleTheme`, `makeFakeStorage`,
  `makeFakeDocument`, `makeFakeMatchMedia`.

## 3. Atomic Execution Instructions

1. Create `tests/ui.test.js` importing `test` from `node:test`, `assert` from
   `node:assert`, `../js/ui/theme.js` and `./helpers.js`.
2. Add test **"resolveTheme maps modes to the resolved theme"**: assert
   `resolveTheme('dark', false) === 'dark'`, `resolveTheme('light', true) === 'light'`,
   `resolveTheme('auto', true) === 'dark'`, `resolveTheme('auto', false) === 'light'`.
3. Add test **"initTheme applies the persisted mode"**: prefill storage with
   `THEME_STORAGE_KEY = 'dark'`; assert `initTheme(deps)` returns `'dark'` and the fake
   document element carries `data-theme === 'dark'` even when the system reports dark.
4. Add test **"initTheme falls back to auto for unknown stored values"**: prefill with
   `'sepia'`; assert the returned mode is `'auto'`.
5. Add test **"initTheme applies the system scheme in auto mode"**: empty storage,
   `matchMediaImpl` reporting dark; assert `data-theme === 'dark'`.
6. Add test **"auto mode reacts immediately to a system change"**: init in auto mode with
   light; call the recorded `change` listener on the fake media query; assert
   `data-theme` becomes `dark` without a reload.
7. Add test **"explicit modes ignore system changes"**: `setTheme('light')`, then fire the
   media-query change; assert `data-theme` stays `light`.
8. Add test **"setTheme persists the choice"**: assert the storage dump contains
   `THEME_STORAGE_KEY === 'dark'` after `setTheme('dark', deps)`.
9. Add test **"setTheme ignores invalid modes"**: `setTheme('blue', deps)` leaves the
   current mode unchanged and does not write storage.
10. Add test **"cycleTheme walks auto → light → dark → auto"**: assert the sequence of
    returned modes over three cycles and that each is persisted.
11. Add test **"getTheme reports the mode, not the resolved theme"**: in auto mode with a
    dark system, assert `getTheme() === 'auto'`.
12. Add test **"storage failures do not break theme application"**: use a storage fake
    whose `getItem`/`setItem` throw; assert `initTheme` still applies `data-theme` and
    `setTheme` does not throw.

Global invariants: no real `document`/`window` needed (all injected); no network.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { THEME_STORAGE_KEY, THEME_MODES, resolveTheme, initTheme, setTheme, getTheme, cycleTheme } from '../js/ui/theme.js';
import { makeFakeStorage, makeFakeDocument, makeFakeMatchMedia } from './helpers.js';

function themeDeps({ dark = false, initial = {} } = {}) { /* -> { storage, matchMediaImpl, document } */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-UI-04/REQ-I18N-adjacent theme behaviour holds — three
  modes persist, auto reacts to `prefers-color-scheme` immediately, explicit modes win.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
