# Task Spec: PLAN-33.1 - Theme module unit tests (auto/light/dark, system reaction)

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(created `tests/ui.test.js` with 11 theme tests; 11/11 pass,
  `npm test` 157 pass / 4 skipped / 0 fail)_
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

- **Implementation Details:**
  Created `tests/ui.test.js` (the Task 33 deliverable) with eleven theme tests. It imports
  `THEME_MODES`, `THEME_STORAGE_KEY`, `resolveTheme`, `initTheme`, `setTheme`, `getTheme` and
  `cycleTheme` from `js/ui/theme.js` plus `makeFakeStorage`, `makeFakeDocument` and
  `makeFakeMatchMedia` from `tests/helpers.js`. A local `themeDeps({ dark, initial })` helper
  builds a fresh `{ storage, matchMediaImpl, document }` triple per test, so the module's
  module-level `currentMode` is always re-initialised by `initTheme()` before assertions and no
  media-query listener from a previous test can fire. `data-theme` is read through
  `document.documentElement.getAttribute('data-theme')` on the fake document, and system
  changes are simulated with `matchMediaImpl('(prefers-color-scheme: dark)').dispatch(true|false)`,
  which invokes the `change` listeners recorded by `initTheme()`. Persistence is asserted from
  `storage.dump()[THEME_STORAGE_KEY]`. No production code was modified.

- **Terminal & Test Outputs:**

```text
$ node --check tests/ui.test.js   # OK

$ node --test tests/ui.test.js
✔ resolveTheme maps modes to the resolved theme (1.116958ms)
✔ initTheme applies the persisted mode (0.463625ms)
✔ initTheme falls back to auto for unknown stored values (0.127417ms)
✔ initTheme applies the system scheme in auto mode (0.146042ms)
✔ auto mode reacts immediately to a system change (0.125458ms)
✔ explicit modes ignore system changes (0.100166ms)
✔ setTheme persists the choice (0.271833ms)
✔ setTheme ignores invalid modes (0.087416ms)
✔ cycleTheme walks auto → light → dark → auto (0.116625ms)
✔ getTheme reports the mode, not the resolved theme (0.319666ms)
✔ storage failures do not break theme application (0.184875ms)
ℹ tests 11
ℹ pass 11
ℹ fail 0
ℹ skipped 0
ℹ duration_ms 86.684541

$ npm test
ℹ tests 161
ℹ pass 157
ℹ fail 0
ℹ skipped 4
ℹ duration_ms 115.4515
```

  All eleven tests passed on the first run; the four skipped tests are the opt-in live tests in
  `tests/integration.test.js`.

- **Discovered Anomalies/Edge Cases:**
  1. **`theme.js` keeps module-level state.** `currentMode`, `mediaQuery`, `mediaListener` and
     `depsRef` are module-scope variables, so tests must call `initTheme()` before asserting;
     otherwise `getTheme()` would report the mode left over from the previous test. `depsRef` is
     assigned in `initTheme()` but never read, and `mediaQuery`/`mediaListener` are only needed
     for the legacy `addListener` branch — dead state that is not asserted here (out of scope
     for this subtask, which forbids production changes).
  2. **The listener is registered even in explicit modes.** `initTheme()` always attaches the
     `change` listener; the guard lives inside the callback (`if (currentMode === 'auto')`), so
     "explicit modes ignore system changes" is verified by dispatching a real change event
     rather than by asserting the listener was never added.
  3. **`setTheme()` returns the current mode on invalid input** instead of `undefined`, so the
     invalid-mode test asserts the returned value equals the unchanged mode and that storage was
     not written.
  4. **A throwing storage fake is fully tolerated.** `loadMode()` and `persistMode()` both wrap
     storage access in `try`/`catch`, so a fake whose `getItem`/`setItem` throw still yields
     `auto` and applies `data-theme`; `setTheme('dark', deps)` succeeds and updates the DOM even
     though the write fails.
  5. **`makeFakeMatchMedia` caches one object per query string**, so `dispatch()` reaches the
     listener registered by `initTheme()` on the same object; a fresh helper per test keeps the
     handler sets isolated.
