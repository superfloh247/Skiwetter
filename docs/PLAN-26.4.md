# Task Spec: PLAN-26.4 - Favorites screen wiring incl. pull-to-refresh

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(automated checks pass; manual browser assertion pending)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtasks 26.1, 26.3

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `renderFavorites(container, favs, results, handlers)` (js/ui/favorites.js) with handlers `{ onOpen, onAdd, onRemove, onRename, onMoveUp, onMoveDown, onRefresh }`; `setupPullToRefresh(element, { onRefresh, canTrigger })` (js/ui/ptr.js); `reorderFavorites`, `removeFavorite`, `renameFavorite` (js/core/store.js); `refreshAll`, `refreshFavorite` (js/core/refresh.js); `confirmDialog`, `promptName` (js/ui/dialog.js); module-level `state`.
- **Outbound Signals (Outputs):** favorites screen rendered into `main.app-main`; PTR attached only while the favorites screen is active (cleanup on screen switch); updated `state.favorites` / `state.results`.
- **Crucial Symbols to Reference:** `renderFavoritesScreen`, `renderFavorites`, `setupPullToRefresh`, `reorderFavorites`, `removeFavorite`, `renameFavorite`, `refreshAll`, `refreshFavorite`, `confirmDialog`, `promptName`, `showScreen`, `state`.

## 3. Atomic Execution Instructions

1. Implement `renderFavoritesScreen()`: call `renderFavorites` with `state.favorites` and `state.results`; wire `onOpen` → `showScreen('detail', { id })` + set `state.selectedFavoriteId`; `onAdd` → start add flow (implemented in 26.6, placeholder call site here); `onRemove` → `confirmDialog` then `removeFavorite` + re-render; `onRename` → `promptName` then `renameFavorite` + re-render; `onMoveUp/onMoveDown` → `reorderFavorites` + re-render; `onRefresh` → `refreshFavorite` for that favorite then re-render.
2. Attach `setupPullToRefresh` to the scroll container with `onRefresh: () => refreshAll(state.favorites)` and `canTrigger: () => state.screen === 'favorites'`; store the cleanup function and call it when leaving the screen.
3. After any `refreshAll`, store results keyed by favorite id in `state.results` and re-render.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
function renderFavoritesScreen() { /* renderFavorites + handlers + PTR attach/cleanup */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: empty state shows, add button present, PTR works from scroll top, reorder/rename/remove work. _(manual browser check pending; not executed in this environment)_

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Implemented `renderFavoritesScreen()` in `js/ui/app.js`:
  it calls `renderFavorites(mainEl, state.favorites, state.results, handlers)` with
  `onOpen` (sets `state.selectedFavoriteId`, then `showScreen('detail', { favoriteId })`),
  `onAdd` (placeholder call site: `showScreen('picker')`, full flow in 26.6),
  `onRemove` (`confirmDialog` with `dialog.removeFavorite`/`dialog.removeFavoriteText`
  then `removeFavorite` + result cleanup + re-render), `onRename` (`promptName` then
  `renameFavorite` + re-render), `onMoveUp`/`onMoveDown` (id-list swap +
  `reorderFavorites` + re-render) and `onRefresh` (`refreshFavorite` for that
  favorite, result stored in `state.results`, re-render). Pull-to-refresh is attached
  via `setupPullToRefresh(mainEl, { onRefresh, canTrigger: () => state.screen ===
  'favorites' })`; the returned cleanup is stored in `ptrCleanup` and invoked both at
  the start of `renderFavoritesScreen()` and on every screen switch in `showScreen()`,
  so PTR only lives while the favorites screen is active. A shared
  `refreshAllIntoState(favs)` helper stores every result keyed by favorite id in
  `state.results` and re-renders; it is used by PTR and by the header refresh button
  (which previously dropped results). New imports: `renderFavorites` (favorites.js),
  `setupPullToRefresh` (ptr.js), `confirmDialog`/`promptName` (dialog.js),
  `reorderFavorites`/`removeFavorite`/`renameFavorite` (store.js), `refreshFavorite`
  (refresh.js).

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/app.js
SYNTAX OK

$ npm test
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 88.261792
```

- **Discovered Anomalies/Edge Cases:** `renderFavorites` renders only the empty state
  when there are no favorites, so the `onAdd` handler is not reachable from the empty
  state until an add button is added there (out of scope for this subtask; noted for
  Task 36 acceptance). `renderFavorites` passes no arguments to `onOpen`/`onRemove`/
  `onRename`/`onMoveUp`/`onMoveDown`/`onRefresh` in the current favorites.js
  implementation — the handlers here therefore close over the `fav` from the render
  loop instead of using event arguments. The manual behavioral assertion was not
  executed in this environment.