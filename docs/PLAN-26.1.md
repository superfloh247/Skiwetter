# Task Spec: PLAN-26.1 - App shell skeleton, state and bootstrap order

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** PLAN-20, PLAN-21, PLAN-22, PLAN-23, PLAN-24, PLAN-25 (all `[X] Completed`); subtask 26.1 has no subtask prerequisites.

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** DOM `#app`; `initTheme()` (js/ui/theme.js); `initI18n()` and the `languageChanged` event (js/i18n/i18n.js); default dictionaries `de` (js/i18n/de.js) and `en` (js/i18n/en.js); `loadFavorites()` (js/core/store.js).
- **Outbound Signals (Outputs):** rendered app shell (`header.app-header` + `main.app-main` inside `#app`); module-level `state` object; top-level `initApp()` bootstrap call.
- **Crucial Symbols to Reference:** `initApp()`, `state = { screen, favorites, results, selectedFavoriteId }`, `initTheme`, `initI18n`, `loadFavorites`, `languageChanged`, `showScreen` (call site only; implemented in 26.3).

## 3. Atomic Execution Instructions

1. Create `js/ui/app.js` with module-level `const state = { screen: 'favorites', favorites: [], results: {}, selectedFavoriteId: null }`.
2. Implement `export async function initApp()`: call `initTheme()`, then `initI18n({ dictionaries: { de, en } })` (import default dicts from `../i18n/de.js` / `../i18n/en.js`), then `state.favorites = loadFavorites()`.
3. Build the shell: `header.app-header` (empty for now, filled by 26.2) and `main.app-main` appended to `#app`; render the initial screen via `showScreen('favorites')` (stub acceptable until 26.3, but the call site must exist).
4. Register `document.addEventListener('languageChanged', ...)` that re-renders header + current screen.
5. End the file with the bootstrap call `initApp();` (top-level, module scope).

Global invariants: all user-visible strings via `t(key)`; OSM/user strings only via `textContent`, never `innerHTML`; plain ES module, no framework/bundler.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function initApp() { /* initTheme -> initI18n -> loadFavorites -> shell -> render -> languageChanged listener */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js` and `npm test`
- [ ] **Behavioral Assertion:** shell renders in a static server; `npm test` stays green (no new hardcoded strings).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_