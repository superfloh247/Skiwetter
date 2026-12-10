# Task Spec: PLAN-26.3 - Screen router showScreen() with history back handling

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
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

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: opening detail/picker and pressing browser back returns to the previous screen without a reload.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_