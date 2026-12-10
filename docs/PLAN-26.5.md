# Task Spec: PLAN-26.5 - Detail screen wiring (back, refresh, rescan, edit, rename, remove)

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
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

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: detail opens from a favorite card, back works, rename/remove work, rescan updates stations.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_