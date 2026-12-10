# Task Spec: PLAN-26 - App bootstrap and screen routing (Subtask Registry)

This file is the **subtask registry** for Task 26. The task is split into small,
atomic subtasks 26.1–26.8, each independently executable and verifiable.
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
  - Final deliverables must never reference `PLAN.md`, `PLAN-<taskID>.md` or task IDs.

## 1. Subtask Registry

_Status markers: `[ ] Open`, `[/] In Progress`, `[X] Completed`. Only one subtask
`In Progress` at a time. Run the Consistency Audit (PLAN.md §4) before starting any subtask._

- [ ] **26.1:** App shell skeleton, state object and bootstrap order -> `js/ui/app.js`
- [ ] **26.2:** Header: title, language chips, theme toggle, refresh button -> `js/ui/app.js`
- [ ] **26.3:** Screen router `showScreen()` with `history.pushState` back handling -> `js/ui/app.js`
- [ ] **26.4:** Favorites screen wiring incl. pull-to-refresh -> `js/ui/app.js`
- [ ] **26.5:** Detail screen wiring (handlers: back, refresh, rescan, edit, rename, remove) -> `js/ui/app.js`
- [ ] **26.6:** Add-favorite flow (picker → identify → confirm → stations → save → refresh → detail) -> `js/ui/app.js`
- [ ] **26.7:** Error boundary and localized fatal error screen -> `js/ui/app.js`
- [ ] **26.8:** Optional integration hooks (SW update prompt T28, iOS hint T29) + full verification -> `js/ui/app.js`

## 2. Subtask 26.1 — App shell skeleton, state and bootstrap order

- **Status:** [ ] Open
- **Prerequisites:** none (first subtask)
- **Inbound:** DOM `#app`; module APIs `initTheme()` (js/ui/theme.js), `initI18n()` + `registerDictionaries()` + `languageChanged` event (js/i18n/i18n.js), `loadFavorites()` (js/core/store.js), dictionaries `de`/`en`.
- **Outbound:** rendered shell (`header.app-header` + `main.app-main` inside `#app`); module-level `state`.
- **Instructions:**
  1. Create `js/ui/app.js` with module-level `const state = { screen: 'favorites', favorites: [], results: {}, selectedFavoriteId: null }`.
  2. Implement `export async function initApp()`: call `initTheme()`, then `initI18n({ dictionaries: { de, en } })` (import default dicts from `../i18n/de.js` / `../i18n/en.js`), then `state.favorites = loadFavorites()`.
  3. Build the shell: `header.app-header` (empty for now, filled by 26.2) and `main.app-main` appended to `#app`; render the initial screen via `showScreen('favorites')` (stub acceptable until 26.3, but the call site must exist).
  4. Register `document.addEventListener('languageChanged', ...)` that re-renders header + current screen.
  5. End the file with the bootstrap call `initApp();` (top-level, module scope).
- **Skeleton:**

```js
export async function initApp() { /* initTheme -> initI18n -> loadFavorites -> shell -> render -> languageChanged listener */ }
```

- **Verification:** `node --check js/ui/app.js` passes; `npm test` still green (no new hardcoded strings).

## 3. Subtask 26.2 — Header controls

- **Status:** [ ] Open
- **Prerequisites:** 26.1
- **Inbound:** `t('app.title')`, `t('theme.label')`, `t('theme.auto'|'theme.light'|'theme.dark')`, `t('a11y.refresh')`; `getTheme()`, `cycleTheme()` (js/ui/theme.js); `getLanguage()`, `setLanguage()`, `SUPPORTED_LANGUAGES` (js/i18n/i18n.js); `refreshAll()` (js/core/refresh.js).
- **Outbound:** header DOM: title, DE/EN chips (`.chip`, `aria-pressed`), 3-state theme toggle button, refresh button.
- **Instructions:**
  1. Render `renderHeader(container)` filling `header.app-header`: `h1` with `t('app.title')`.
  2. Language selector: one `.chip` per `SUPPORTED_LANGUAGES` entry, label uppercased language code, `aria-pressed` reflecting `getLanguage()`; click calls `setLanguage(lang)` (the `languageChanged` listener from 26.1 re-renders).
  3. Theme toggle: button labeled with the current mode via `t('theme.' + getTheme())`; click calls `cycleTheme()` then re-renders the header.
  4. Refresh button: `aria-label` `t('a11y.refresh')`; click triggers `refreshAll(state.favorites)` and re-renders the current screen when the promise settles (REQ-PTR-02).
- **Verification:** `node --check js/ui/app.js`; manual: chips/toggle/refresh visible and functional in a static server.

## 4. Subtask 26.3 — Screen router with history back handling

- **Status:** [ ] Open
- **Prerequisites:** 26.1
- **Inbound:** screen names `'favorites' | 'detail' | 'picker'`; `history.pushState`, `popstate`.
- **Outbound:** `export function showScreen(name, params)`; `main.app-main` content swapped per screen; `state.screen` / `state.selectedFavoriteId` updated.
- **Instructions:**
  1. Implement `showScreen(name, params)`: set `state.screen`, clear `main.app-main`, dispatch to the per-screen render functions (stubs `renderFavoritesScreen()` / `renderDetailScreen()` / `renderPickerScreen()` created empty here, filled by 26.4–26.6).
  2. For `'detail'` and `'picker'`: call `history.pushState({ screen: name }, '')` before rendering so the mobile back button works; for `'favorites'`: `history.replaceState` to reset the stack.
  3. Register one `popstate` listener that maps `event.state.screen` back to `showScreen(...)` without pushing new history entries.
  4. No hash routing.
- **Verification:** `node --check js/ui/app.js`; manual: opening detail/picker and pressing browser back returns to the previous screen.

## 5. Subtask 26.4 — Favorites screen wiring incl. PTR

- **Status:** [ ] Open
- **Prerequisites:** 26.1, 26.3
- **Inbound:** `renderFavorites(container, favs, results, handlers)` (js/ui/favorites.js) with handlers `{ onOpen, onAdd, onRemove, onRename, onMoveUp, onMoveDown, onRefresh }`; `setupPullToRefresh(element, { onRefresh, canTrigger })` (js/ui/ptr.js); `reorderFavorites`, `removeFavorite`, `renameFavorite` (js/core/store.js); `refreshAll` (js/core/refresh.js); `confirmDialog` (js/ui/dialog.js).
- **Outbound:** favorites screen rendered into `main.app-main`; PTR attached only while the favorites screen is active (cleanup on screen switch).
- **Instructions:**
  1. Implement `renderFavoritesScreen()`: call `renderFavorites` with `state.favorites` and `state.results`; wire `onOpen` → `showScreen('detail', { id })` + set `state.selectedFavoriteId`; `onAdd` → start add flow (implemented in 26.6, placeholder call site here); `onRemove` → `confirmDialog` then `removeFavorite` + re-render; `onRename` → `promptName` then `renameFavorite` + re-render; `onMoveUp/onMoveDown` → `reorderFavorites` + re-render; `onRefresh` → `refreshFavorite` for that favorite then re-render.
  2. Attach `setupPullToRefresh` to the scroll container with `onRefresh: () => refreshAll(state.favorites)` and `canTrigger: () => state.screen === 'favorites'`; store the cleanup function and call it when leaving the screen.
  3. After any `refreshAll`, store results keyed by favorite id in `state.results` and re-render.
- **Verification:** `node --check js/ui/app.js`; manual: empty state shows, add button present, PTR works from scroll top.

## 6. Subtask 26.5 — Detail screen wiring

- **Status:** [ ] Open
- **Prerequisites:** 26.1, 26.3
- **Inbound:** `renderDetail(container, fav, result, handlers)` (js/ui/detail.js) with handlers `{ onBack, onRefresh, onRescan, onEditStations, onRename, onRemove }`; `editStationCoords`, `updateStationCoords`, `updateFavoriteCoordinate`, `removeFavorite`, `renameFavorite` (js/core/store.js); `refreshFavorite` (js/core/refresh.js); `fetchSkiAreaData` (js/api/overpass.js) for rescan.
- **Outbound:** detail screen for `state.selectedFavoriteId` rendered into `main.app-main`.
- **Instructions:**
  1. Implement `renderDetailScreen()`: look up the favorite by `state.selectedFavoriteId`; if missing, fall back to `showScreen('favorites')`.
  2. Wire handlers: `onBack` → `history.back()`; `onRefresh` → `refreshFavorite` + re-render; `onRescan` → `fetchSkiAreaData` + `detectStations` (js/core/stations.js) + `updateStationCoords`/store update + re-render (Overpass only here, never during refresh); `onEditStations` → `editStationCoords` dialog per station + store update + re-render; `onRename` → `promptName` + `renameFavorite`; `onRemove` → `confirmDialog` + `removeFavorite` + `showScreen('favorites')`.
- **Verification:** `node --check js/ui/app.js`; manual: detail opens from a favorite card, back works, rename/remove work.

## 7. Subtask 26.6 — Add-favorite flow

- **Status:** [ ] Open
- **Prerequisites:** 26.1, 26.3, 26.4
- **Inbound:** `openPicker(container, { onConfirm({lat, lon}), onCancel })` (js/ui/picker.js); `identifyResort({ lat, lon })` (js/core/geo.js) → `{ candidates, selected }`; `chooseCandidate`, `promptName`, `confirmDialog` (js/ui/dialog.js); `detectStations({ elements, lat, lon })` (js/core/stations.js); `saveFavorite` (js/core/store.js); `refreshFavorite` (js/core/refresh.js).
- **Outbound:** new favorite persisted; user lands on the detail screen of the new favorite.
- **Instructions:**
  1. Implement `startAddFlow()`: `showScreen('picker')`; on `onConfirm({lat, lon})` run the pipeline below; on `onCancel` return to favorites.
  2. Pipeline: `identifyResort` → if `selected` is null and `candidates.length > 1`, `chooseCandidate`; if no candidates at all, show a localized error (existing `errors.*` keys) and return to favorites.
  3. Confirm name via `promptName` (initial value = candidate name); cancelled → abort back to favorites.
  4. `detectStations` using the candidate's Overpass elements; build the favorite object `{ id, name, coordinate: { lat, lon }, stations, createdAt }` with a unique id (e.g. `crypto.randomUUID()`); `saveFavorite`.
  5. `refreshFavorite(newFav)` → store result in `state.results` → `showScreen('detail', { id })`.
- **Verification:** `node --check js/app.js` → correct path `node --check js/ui/app.js`; manual: full add flow from empty storage works (also covered by T36).

## 8. Subtask 26.7 — Error boundary and fatal error screen

- **Status:** [ ] Open
- **Prerequisites:** 26.1
- **Inbound:** any exception thrown during `initApp()` or screen rendering.
- **Outbound:** localized fatal error screen inside `#app`; never a blank page.
- **Instructions:**
  1. Wrap the `initApp()` body in try/catch; on failure render a fatal screen: heading `t('app.title')`, message `t('errors.generic')`, and a reload button.
  2. Wrap per-screen render dispatch in try/catch as well; on render failure show the same fatal screen (or `t('errors.unavailable')` where more specific).
  3. Log the original error via `console.error` only; user-facing text exclusively via `t()`.
- **Verification:** `node --check js/ui/app.js`; manual: temporarily throwing in init shows the localized error screen, not a blank page.

## 9. Subtask 26.8 — Optional integration hooks + full verification

- **Status:** [ ] Open
- **Prerequisites:** 26.1–26.7
- **Inbound:** future `sw.js` update-prompt API (T28) and `js/ui/iosHint.js` (T29) — neither exists yet.
- **Outbound:** guarded extension points in the bootstrap order; verified full app.
- **Instructions:**
  1. In `initApp()`, after the initial render, attempt `await import('../ui/iosHint.js')` inside try/catch; if it resolves, call its init export. Same pattern for a future service-worker update hook (documented as a no-op until T28 lands).
  2. Bootstrap order must read: initTheme → initI18n → loadFavorites → render header + current screen → `languageChanged` re-render → SW update hook (no-op) → PTR (via favorites screen) → iOS hint (guarded).
  3. Run full verification: `node --check` on all `js/**/*.js`, `npm test`, and a manual pass in the VS Code browser from empty storage (both languages, both themes, back navigation, no console errors).
- **Verification:** `npm test` green; `node --check js/ui/app.js`; manual smoke per PLAN.md §3 DoD.

## 10. Execution Results

_Filled per subtask by the Developer Agent upon completion (files changed, test output, edge cases). Never fabricate results._

- **26.1:** _[Developer Agent]_
- **26.2:** _[Developer Agent]_
- **26.3:** _[Developer Agent]_
- **26.4:** _[Developer Agent]_
- **26.5:** _[Developer Agent]_
- **26.6:** _[Developer Agent]_
- **26.7:** _[Developer Agent]_
- **26.8:** _[Developer Agent]_