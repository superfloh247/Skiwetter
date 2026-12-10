# Task Spec: PLAN-26.3 - Screen router showScreen() with history back handling

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(automated checks pass; manual browser assertion pending)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtask 26.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** screen names `'favorites' | 'detail' | 'picker'`; `history.pushState`, `history.replaceState`, `popstate`; module-level `state`.
- **Outbound Signals (Outputs):** `export function showScreen(name, params)`; `main.app-main` content swapped per screen; `state.screen` / `state.selectedFavoriteId` updated.
- **Crucial Symbols to Reference:** `showScreen`, `state`, `renderFavoritesScreen`, `renderDetailScreen`, `renderPickerScreen` (stubs here, filled by 26.4–26.6), `popstate`.

## 3. Atomic Execution Instructions

1. Implement `showScreen(name, params)`: set `state.screen`, clear `main.app-main`, dispatch to the per-screen render functions (stubs `renderFavoritesScreen()` / `renderDetailScreen()` / `renderPickerScreen()` created empty here, filled by 26.4–26.6).
2. For `'detail'` and `'picker'`: call `history.pushState({ screen: name }, '')` before rendering so the mobile back button works; for `'favorites'`: `history.replaceState` to reset the stack.
3. Register one `popstate` listener that maps `event.state.screen` back to `showScreen(...)` without pushing new history entries.
4. No hash routing.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function showScreen(name, params) { /* 'favorites' | 'detail' | 'picker'; pushState for detail/picker */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: opening detail/picker and pressing browser back returns to the previous screen without a reload. _(manual browser check pending; not executed in this environment)_

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Replaced the 26.1 `showScreen` stub in `js/ui/app.js`
  with the exported router `showScreen(name, params)`. It sets `state.screen`, clears
  `main.app-main` (via a module-level `mainEl` reference captured in `initApp()`),
  and dispatches to the per-screen render functions `renderFavoritesScreen()`,
  `renderDetailScreen()` and `renderPickerScreen()`, created here as empty stubs to
  be filled by 26.4–26.6. For `'detail'` and `'picker'` it calls
  `history.pushState({ screen: name }, '')` before rendering so the mobile back
  button works; for `'favorites'` it calls `history.replaceState({ screen:
  'favorites' }, '')` to reset the stack. For `'detail'` it also records
  `params.favoriteId` into `state.selectedFavoriteId` when provided. A single
  `popstate` listener registered in `initApp()` maps `event.state.screen` back to
  `showScreen(...)` (falling back to `'favorites'` when state is missing) without
  pushing new history entries; `pushState`/`replaceState` do not fire `popstate`, so
  no re-entrancy guard is needed. No hash routing is used.

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/app.js
SYNTAX OK

$ npm test
> skiwetter@1.0.0 test
> node --test tests/*.test.js

✔ de and en have identical key sets
✔ no empty or whitespace-only values in either dictionary (0.207333ms)
✔ every dictionary key is referenced in app sources (12.161459ms)
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS (0.828084ms)
✔ index.html has no literal user-visible text outside data-i18n mechanism (0.18725ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 84.672166
```

- **Discovered Anomalies/Edge Cases:** The screen render functions are intentionally
  empty stubs, so switching screens currently shows an empty `main.app-main` until
  26.4–26.6 fill them in. `showScreen` is exported per the spec's Outbound Signals
  even though nothing imports it yet; later subtasks (26.4–26.6) will consume it.
  The manual behavioral assertion (browser back navigation) was not executed in this
  environment and remains unchecked.