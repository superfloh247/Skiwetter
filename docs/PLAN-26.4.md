# Task Spec: PLAN-26.4 - Favorites screen wiring incl. pull-to-refresh

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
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

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: empty state shows, add button present, PTR works from scroll top, reorder/rename/remove work.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_