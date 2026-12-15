# Task Spec: PLAN-32.7 - Favorites persistence and TTL cache unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending favorites persistence and TTL cache cases to `tests/core.test.js`)_
- **Target File:** `tests/core.test.js` (append the store/cache tests)
- **Prerequisites:** PLAN-31.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic Favorite objects; `makeFakeStorage()` from
  `tests/helpers.js`; `makeFakeClock()`; a storage fake whose `setItem` throws to simulate
  quota exhaustion.
- **Outbound Signals (Outputs):** `node:test` cases asserting `js/core/store.js` and
  `js/core/cache.js` behaviour; no production code changes.
- **Crucial Symbols to Reference:** `STORAGE_KEY`, `SCHEMA_VERSION`, `loadFavorites`,
  `saveFavorite`, `removeFavorite`, `reorderFavorites`, `renameFavorite`,
  `updateStationCoords`, `updateFavoriteCoordinate`, `requestPersistentStorage`,
  `CACHE_PREFIX`, `cacheSet`, `cacheGet`, `cacheGetStale`.

## 3. Atomic Execution Instructions

1. Append a persistence section to `tests/core.test.js` importing `../js/core/store.js`
   and `../js/core/cache.js`.
2. Add test **"favorites round-trip through the injected storage"**: save two favorites,
   reload with a fresh `loadFavorites({ storage })` call and assert both are present in
   insertion order; assert the raw stored JSON has `v === SCHEMA_VERSION` and a
   `favorites` array under `STORAGE_KEY`.
3. Add test **"favorites persist across simulated restarts"**: keep the same fake storage
   object, call `loadFavorites` again (new module-level state is irrelevant since storage is
   injected) and assert the data survives.
4. Add test **"corrupt stored data resets to an empty list"**: prefill the storage with
   `"not json"` and with `{"v": 99, "favorites": []}`; assert `loadFavorites()` returns
   `[]` and the corrupt key is removed.
5. Add test **"saveFavorite updates an existing favorite by id"**: save the same id twice
   with different names; assert only one entry exists and it holds the newer name.
6. Add test **"saveFavorite ignores favorites without an id"**: assert the list is
   unchanged.
7. Add test **"removeFavorite deletes only the given id"**: assert the remaining ids.
8. Add test **"reorderFavorites applies the given order and keeps unlisted favorites"**:
   ids `['b','a']` over favorites `a,b,c`; assert the result order is `b,a,c`.
9. Add test **"renameFavorite marks the name as manually edited"**: assert
   `name === newName` and `nameEdited === true` (selection overrides detection).
10. Add test **"updateStationCoords marks the station as manually adjusted"**: assert the
    station's `coordinate` is replaced and `manuallyAdjusted === true`, and that an unknown
    station id leaves the favorite untouched.
11. Add test **"updateFavoriteCoordinate replaces the favorite coordinate"**: assert the
    new lat/lon are stored.
12. Add test **"requestPersistentStorage is best-effort and never throws"**: inject a
    `navigator.storage.persist` that rejects and one that throws synchronously; assert no
    exception escapes.
13. Add test **"cacheGet returns fresh entries only"**: `cacheSet(key, value, ttlMs)` then
    advance the clock past the TTL; assert `cacheGet` returns `null` after expiry and
    `{ value, cachedAt }` before.
14. Add test **"cacheGetStale ignores the TTL for offline fallback"**: after expiry assert
    `cacheGetStale` still returns the value with its original `cachedAt`.
15. Add test **"cache entries are invalidated when the cache version changes"**: write an
    entry, then set the storage key `ski-cache-version` to a different value in the fake
    storage; assert `cacheGet` returns `null` and all `CACHE_PREFIX` entries are cleared.
16. Add test **"cacheSet survives quota errors by dropping oldest entries"**: make
    `setItem` throw for the first N writes; assert the final entry is stored after the
    drop-and-retry path and that no exception escapes.
17. Add test **"cacheGet returns null when storage is unavailable"**: pass
    `storage: undefined` with `globalThis.localStorage` absent; assert `null` and no throw.

Global invariants: no network; no reliance on real `localStorage` (Node has none).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { STORAGE_KEY, SCHEMA_VERSION, loadFavorites, saveFavorite, removeFavorite,
  reorderFavorites, renameFavorite, updateStationCoords, updateFavoriteCoordinate,
  requestPersistentStorage } from '../js/core/store.js';
import { CACHE_PREFIX, cacheSet, cacheGet, cacheGetStale } from '../js/core/cache.js';
import { makeFakeStorage, makeFakeClock } from './helpers.js';
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/core.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-UI-05/REQ-NET-02 hold — favorites survive restarts,
  corrupt data self-heals, manual corrections are flagged, TTL expiry and stale fallback
  behave as specified.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
