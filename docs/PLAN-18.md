# Task Spec: PLAN-18 - Favorites store

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/core/store.js`
- **Prerequisites:** PLAN-09

## 2. Context Isolation Boundary

- **Inbound Signals:** Favorite objects per SPEC §3.1; injected `storage`.
- **Outbound Signals:** Persisted favorites list; mutation API; `storagepersisted` best-effort request.
- **Crucial Symbols to Reference:** `loadFavorites(deps)`, `saveFavorite(fav, deps)`, `removeFavorite(id, deps)`, `reorderFavorites(ids, deps)`, `renameFavorite(id, name, deps)`, `updateStationCoords(id, stationId, lat, lon, deps)`, `STORAGE_KEY = 'ski-favorites'`, `SCHEMA_VERSION = 1`.

## 3. Atomic Execution Instructions

1. Persist array of `Favorite` under `ski-favorites` with schema version wrapper `{ v: 1, favorites: [...] }`; corrupt JSON → reset to empty with console warning (never crash).
2. Manual station coordinate edits set `manuallyAdjusted: true` and `elevationSource: 'manual'` when elevation re-resolved (REQ-STA-06).
3. Reorder via id array; rename sets `nameEdited: true`.
4. On init, request `navigator.storage.persist()` if available; ignore failure (REQ-UI-05).
5. All storage access through injected `storage` for tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function loadFavorites(deps = {}) { /* returns Favorite[] */ }
export function saveFavorite(fav, deps = {}) { /* ... */ }
export function removeFavorite(id, deps = {}) { /* ... */ }
export function reorderFavorites(ids, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/store.js`
- [ ] **Behavioral Assertion:** Mocked tests: add/remove/reorder/rename round-trip; persistence across "restarts" (fresh load from same fake storage); corrupt data recovery (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_