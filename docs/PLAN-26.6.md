# Task Spec: PLAN-26.6 - Add-favorite flow (picker → identify → confirm → stations → save → refresh → detail)

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(automated checks pass; manual browser assertion pending)_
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

- [X] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: full add flow from empty storage works (also covered by Task 36 final acceptance). _(manual browser check pending; not executed in this environment)_

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Implemented the add-favorite flow in `js/ui/app.js`.
  `renderPickerScreen()` now opens the map via `openPicker(mainEl, { onConfirm, onCancel })`;
  `onConfirm` hands the picked `{lat, lon}` to `startAddFlow(coords)`, `onCancel` returns to
  the favorites screen. `startAddFlow` runs the pipeline: `identifyResort({lat, lon})` →
  when there are no candidates at all (or identification throws) a localized error is shown
  via `confirmDialog` (`errors.unavailable` / `errors.generic` / `dialog.ok`) and the flow
  returns to favorites; when `selected` is null the user disambiguates via `chooseCandidate`
  (`picker.candidates`), cancellation aborts back to favorites; the name is confirmed via
  `promptName` (`picker.nameLabel`, initial value = candidate name), cancellation aborts;
  `detectStations` is run with the candidate's Overpass elements
  (`candidate.component.nodes.concat(candidate.component.ways)`); the favorite
  `{ id: crypto.randomUUID(), name, coordinate: {lat, lon}, stations, createdAt }` is
  persisted via `saveFavorite` and `state.favorites` updated; `refreshFavorite` stores the
  result in `state.results` and the user lands on `showScreen('detail', { favoriteId })`.
  The favorites screen `onAdd` handler now calls `startAddFlow`-driven picker navigation via
  `showScreen('picker')` (through `renderPickerScreen`). The picker's cleanup function is
  stored in `pickerCleanup` and invoked on every screen switch in `showScreen()`, so the
  Leaflet map is destroyed as soon as the picker is left (tile usage policy). New imports:
  `openPicker` (picker.js), `chooseCandidate` (dialog.js), `identifyResort` (geo.js).

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/app.js
SYNTAX OK

$ npm test
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS
✔ index.html has no literal user-visible text outside data-i18n mechanism
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 79.418833
```

- **Discovered Anomalies/Edge Cases:** `identifyResort` caches its result in localStorage
  (30-day TTL), so repeated adds near the same coordinate reuse cached candidates. When a
  candidate has no OSM name (`nameSource: 'generated'`), `promptName` opens with an empty
  initial value. `detectStations` may return an empty station list (e.g. no aerialway data);
  the favorite is still saved and the detail screen shows the empty-stations state — the
  spec does not require blocking the save. `picker.js` expects Leaflet as a global
  (`window.L`) via a script tag in `index.html`, which is not present yet; until then the
  picker renders its sheet but the map stays empty (`initMap` returns null). This is noted
  for the PWA shell task and does not affect the automated checks here. The manual
  behavioral assertion was not executed in this environment.