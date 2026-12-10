# Task Spec: PLAN-26.6 - Add-favorite flow (picker → identify → confirm → stations → save → refresh → detail)

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtasks 26.1, 26.3, 26.4

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `openPicker(container, { onConfirm({lat, lon}), onCancel })` (js/ui/picker.js); `identifyResort({ lat, lon })` (js/core/geo.js) → `{ candidates, selected }`; `chooseCandidate`, `promptName`, `confirmDialog` (js/ui/dialog.js); `detectStations({ elements, lat, lon })` (js/core/stations.js); `saveFavorite` (js/core/store.js); `refreshFavorite` (js/core/refresh.js); i18n keys `errors.*`, `picker.*`.
- **Outbound Signals (Outputs):** new favorite persisted via `saveFavorite`; user lands on the detail screen of the new favorite; `state.favorites` / `state.results` updated.
- **Crucial Symbols to Reference:** `startAddFlow`, `openPicker`, `identifyResort`, `chooseCandidate`, `promptName`, `detectStations`, `saveFavorite`, `refreshFavorite`, `showScreen`, `state`.

## 3. Atomic Execution Instructions

1. Implement `startAddFlow()`: `showScreen('picker')`; on `onConfirm({lat, lon})` run the pipeline below; on `onCancel` return to favorites.
2. Pipeline: `identifyResort` → if `selected` is null and `candidates.length > 1`, `chooseCandidate`; if no candidates at all, show a localized error (existing `errors.*` keys) and return to favorites.
3. Confirm name via `promptName` (initial value = candidate name); cancelled → abort back to favorites.
4. `detectStations` using the candidate's Overpass elements; build the favorite object `{ id, name, coordinate: { lat, lon }, stations, createdAt }` with a unique id (e.g. `crypto.randomUUID()`); `saveFavorite`.
5. `refreshFavorite(newFav)` → store result in `state.results` → `showScreen('detail', { id })`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
async function startAddFlow() { /* picker -> identifyResort -> confirm -> detectStations -> saveFavorite -> refreshFavorite -> detail */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: full add flow from empty storage works (also covered by Task 36 final acceptance).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_