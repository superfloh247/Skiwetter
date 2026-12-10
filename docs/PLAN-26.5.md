# Task Spec: PLAN-26.5 - Detail screen wiring (back, refresh, rescan, edit, rename, remove)

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(automated checks pass; manual browser assertion pending)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtasks 26.1, 26.3

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `renderDetail(container, fav, result, handlers)` (js/ui/detail.js) with handlers `{ onBack, onRefresh, onRescan, onEditStations, onRename, onRemove }`; `editStationCoords`, `updateStationCoords`, `updateFavoriteCoordinate`, `removeFavorite`, `renameFavorite` (js/core/store.js); `refreshFavorite` (js/core/refresh.js); `fetchSkiAreaData` (js/api/overpass.js) and `detectStations` (js/core/stations.js) for rescan; `confirmDialog`, `promptName` (js/ui/dialog.js); module-level `state`.
- **Outbound Signals (Outputs):** detail screen for `state.selectedFavoriteId` rendered into `main.app-main`; store mutations persisted.
- **Crucial Symbols to Reference:** `renderDetailScreen`, `renderDetail`, `editStationCoords`, `updateStationCoords`, `removeFavorite`, `renameFavorite`, `refreshFavorite`, `fetchSkiAreaData`, `detectStations`, `showScreen`, `state`.

## 3. Atomic Execution Instructions

1. Implement `renderDetailScreen()`: look up the favorite by `state.selectedFavoriteId`; if missing, fall back to `showScreen('favorites')`.
2. Wire handlers: `onBack` → `history.back()`; `onRefresh` → `refreshFavorite` + re-render; `onRescan` → `fetchSkiAreaData` + `detectStations` + store update + re-render (Overpass only here, never during refresh); `onEditStations` → `editStationCoords` dialog per station + store update + re-render; `onRename` → `promptName` + `renameFavorite`; `onRemove` → `confirmDialog` + `removeFavorite` + `showScreen('favorites')`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
function renderDetailScreen() { /* renderDetail + handlers for the selected favorite */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: detail opens from a favorite card, back works, rename/remove work, rescan updates stations. _(manual browser check pending; not executed in this environment)_

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Implemented `renderDetailScreen()` in `js/ui/app.js`:
  it looks up the favorite by `state.selectedFavoriteId` and falls back to
  `showScreen('favorites')` when missing. Handlers: `onBack` → `history.back()`
  (the 26.3 `popstate` listener routes back without a reload); `onRefresh` →
  `refreshFavorite` + result stored in `state.results` + re-render; `onRescan` →
  `rescanStations(fav)`, which calls `fetchSkiAreaData` (Overpass only here, never
  during refresh, REQ-SEL-04) with `CONFIG.thresholds.resortRadiusM`, then
  `detectStations`, persists via `saveFavorite` and re-renders (stale results are
  dropped); `onEditStations` → `editStations(fav)`, which opens `editStationCoords`
  per station, persists each accepted coordinate via `updateStationCoords`, reloads
  `state.favorites` from the store and re-renders (cancel aborts without changes);
  `onRename` → `promptName` + `renameFavorite` + re-render; `onRemove` →
  `confirmDialog` + `removeFavorite` + result cleanup + `showScreen('favorites')`.
  New imports: `renderDetail` (detail.js), `editStationCoords` (dialog.js),
  `saveFavorite`/`updateStationCoords` (store.js), `fetchSkiAreaData` (overpass.js),
  `detectStations` (stations.js), `CONFIG` (config.js).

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
ℹ duration_ms 82.538333
```

- **Discovered Anomalies/Edge Cases:** `rescanStations` keeps the previous stations
  when the rescan yields none (never leaves a favorite without stations) — a
  deliberate guard beyond the spec. `editStations` applies coordinates
  station-by-station and aborts on cancel, so earlier accepted edits persist; the
  spec does not define transactional behavior here. `updateFavoriteCoordinate`
  (favorite-level coordinate edit) has no UI entry point in the spec's handler list
  and is therefore not wired. The manual behavioral assertion was not executed in
  this environment.