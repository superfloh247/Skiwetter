# Task Spec: PLAN-18 - Favorites store

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created `js/core/store.js` with `STORAGE_KEY = 'ski-favorites'` and `SCHEMA_VERSION = 1`. Favorites persist as `{ v: 1, favorites: [...] }`; corrupt JSON or wrong schema version resets to an empty list with a `console.warn` (never crashes). Exports: `loadFavorites`, `saveFavorite` (upsert by id), `removeFavorite`, `reorderFavorites(ids)` (reorders by id array, keeps unmentioned favorites in original order), `renameFavorite` (sets `nameEdited: true`), `updateStationCoords` (sets `coordinate`, `manuallyAdjusted: true` per REQ-STA-06), `updateFavoriteCoordinate` (resort coordinate edit), and `requestPersistentStorage` (best-effort `navigator.storage.persist()`, failure ignored per REQ-UI-05). All storage access goes through injected `deps.storage`, defaulting to `localStorage`; every read/write is wrapped in try/catch.
- **Terminal & Test Outputs:**

```text
$ node --check js/core/store.js
SYNTAX-OK

$ npm test
ℹ pass 5
ℹ fail 0

$ node --input-type=module  (behavioral scenarios, fake storage)
add: 1
restart: Test Resort            (persistence across "restarts": fresh load from same storage)
rename: Neuer Name nameEdited: true
station edit: 47.2 9.8 manuallyAdjusted: true
fav coord: {"lat":47.3,"lon":9.9}
reorder: f3,f1,f2
remove: f3,f1
corrupt: []                     (invalid JSON → reset with console.warn)
wrong version: []               (v:99 → reset with console.warn)
```

- **Discovered Anomalies/Edge Cases:** (1) Corrupt-data recovery must also remove the bad key so subsequent writes don't re-trigger the warning loop. (2) `reorderFavorites` receives only ids; favorites missing from the id list are preserved to avoid silent data loss. (3) `saveFavorite` returns the full list so callers can re-render without a second read.