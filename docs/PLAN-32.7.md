# Task Spec: PLAN-32.7 - Favorites persistence and TTL cache unit tests

_Subtask of Task 32 (registry: `docs/PLAN-32.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(16 favorites/cache tests appended to `tests/core.test.js`; 79/79 core tests pass, `npm test` 122 pass / 4 skipped / 0 fail)_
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

- **Implementation Details:** Appended a seventh section to `tests/core.test.js` covering
  `js/core/store.js` and `js/core/cache.js` with 16 tests (79 total in the file). Two local
  helpers were added: `favorite(id, overrides)` builds a synthetic favorite (id, name,
  coordinate, two stations with ids `<id>-valley`/`<id>-summit`) and
  `quotaStorage(failures, initial)` wraps `makeFakeStorage()` so the first `failures`
  `setItem` calls throw a `QuotaExceededError`-like error while later writes succeed. The
  imports were extended to `cacheGet`, `cacheSet`, `cacheGetStale` from
  [js/core/cache.js](/Users/lindner/VSCode/Skiwetter/js/core/cache.js), the whole favorites
  API (`STORAGE_KEY`, `SCHEMA_VERSION`, `loadFavorites`, `saveFavorite`, `removeFavorite`,
  `reorderFavorites`, `renameFavorite`, `updateStationCoords`, `updateFavoriteCoordinate`,
  `requestPersistentStorage`) from [js/core/store.js](/Users/lindner/VSCode/Skiwetter/js/core/store.js),
  and `installGlobals` from [tests/helpers.js](/Users/lindner/VSCode/Skiwetter/tests/helpers.js).
  No production code was touched. Round-trip tests assert the raw stored JSON shape
  (`{ v: SCHEMA_VERSION, favorites: [...] }` under `STORAGE_KEY`); restart simulation is a
  second `loadFavorites()` against the same fake storage object; corruption tests prefill
  `"not json"` and `{"v": 99, "favorites": [...]}` and assert both reset to `[]` and that the
  key is removed. Cache tests drive `cacheSet`/`cacheGet`/`cacheGetStale` with
  `makeFakeClock()` and assert `{ value, cachedAt }`, TTL expiry, stale fallback, version
  invalidation (all `CACHE_PREFIX` keys cleared), the drop-oldest-and-retry quota path, and
  the no-storage fallback.

- **Terminal & Test Outputs:**

```text
$ node --check tests/core.test.js && node --test tests/core.test.js
✔ favorites round-trip through the injected storage (0.07ms)
✔ favorites persist across simulated restarts (0.05ms)
✔ corrupt stored data resets to an empty list (0.08ms)
✔ saveFavorite updates an existing favorite by id (0.05ms)
✔ saveFavorite ignores favorites without an id (0.04ms)
✔ removeFavorite deletes only the given id (0.138542ms)
✔ reorderFavorites applies the given order and keeps unlisted favorites (0.115792ms)
✔ renameFavorite marks the name as manually edited (0.070917ms)
✔ updateStationCoords marks the station as manually adjusted (0.109708ms)
✔ updateFavoriteCoordinate replaces the favorite coordinate (0.058083ms)
✔ requestPersistentStorage is best-effort and never throws (0.153833ms)
✔ cacheGet returns fresh entries only (0.062125ms)
✔ cacheGetStale ignores the TTL for offline fallback (0.050834ms)
✔ cache entries are invalidated when the cache version changes (0.079083ms)
✔ cacheSet survives quota errors by dropping oldest entries (0.136375ms)
✔ cacheGet returns null when storage is unavailable (0.085ms)
ℹ tests 79
ℹ pass 79
ℹ fail 0
ℹ duration_ms 117.123625

$ npm test
ℹ tests 126
ℹ pass 122
ℹ fail 0
ℹ skipped 4
ℹ duration_ms 104.874583
```

- **Discovered Anomalies/Edge Cases:**
  - `installGlobals({ navigator })` throws `TypeError: Cannot set property navigator of
    #<Object> which has only a getter` on Node 24 — `globalThis.navigator` is a
    getter-only accessor. The persistent-storage test replaces it with
    `Object.defineProperty(globalThis, 'navigator', { configurable: true, value })` and
    restores the original descriptor in a `finally` block.
  - `installGlobals()` returns a **function**, not an object with a `.restore()` method
    (the JSDoc wording "Returns a `restore()`" is easy to misread). The no-storage test
    calls `restore()`.
  - `cacheSet()` writes the unprefixed `ski-cache-version` marker **before** the entry, so
    the quota test needs `failures = 2`: the version write fails (best-effort, swallowed),
    the entry write fails, `dropOldest(storage, 5)` removes the two seeded older entries,
    and the retry succeeds. With `failures = 1` the entry write would succeed immediately
    and the drop path would never be exercised.
  - Version invalidation also affects `cacheGetStale()`: `readEntry()` checks
    `ski-cache-version` before reading the payload, so a version bump clears entries for
    the offline fallback too, not just fresh reads. Asserted explicitly.
  - `cacheGet()`'s TTL test is exclusive (`now - entry.t > entry.ttl`), so an entry is
    still fresh exactly at the TTL boundary — consistent with `isFresh()` in
    [js/core/snow.js](/Users/lindner/VSCode/Skiwetter/js/core/snow.js).
  - `renameFavorite()` and `updateStationCoords()` mutate the parsed objects in place and
    rewrite the whole list; for unknown ids they return the list **without** writing, so a
    previous successful mutation stays persisted. The station test asserts this explicitly.
  - Fresh favorites have no `manuallyAdjusted`/`nameEdited` keys at all (they are
    `undefined`, not `false`), so consumers must treat "missing" as "not edited".
  - Corrupt-data paths emit `console.warn('Skiwetter: favorites data corrupt, resetting to
    empty list.', err)`; the warning appears in the runner output but does not fail the
    test.
  - `cacheSet()` with no storage returns early **before** writing the version marker, so
    the quota/version machinery never runs when storage is unavailable.
