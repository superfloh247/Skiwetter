# Task Spec: PLAN-09 - TTL cache layer

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/core/cache.js`
- **Prerequisites:** PLAN-07

## 2. Context Isolation Boundary

- **Inbound Signals:** `key` (string), `value` (JSON-serializable), injected `storage` (localStorage-like).
- **Outbound Signals:** Cached value or `null` when missing/expired; `cachedAt` timestamp retrievable for "as of" labels.
- **Crucial Symbols to Reference:** `cacheSet(key, value, ttlMs, deps)`, `cacheGet(key, deps)` → `{ value, cachedAt } | null`, `cacheGetStale(key, deps)` (ignores TTL, for offline fallback), `CACHE_PREFIX = 'ski-cache-'`.

## 3. Atomic Execution Instructions

1. Store `{ v: value, t: timestamp }` JSON under `ski-cache-{key}`; versioned schema key `ski-cache-version` for bulk invalidation on app upgrade.
2. `cacheGet` returns null when `Date.now() - t > ttlMs`; `cacheGetStale` always returns the entry (REQ-NET-03 offline fallback with "as of" label).
3. Handle localStorage quota errors gracefully (drop oldest entries, never throw to callers).
4. Injectable `storage` for tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function cacheSet(key, value, ttlMs, deps = {}) { /* ... */ }
export function cacheGet(key, deps = {}) { /* returns { value, cachedAt } | null */ }
export function cacheGetStale(key, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/core/cache.js`
- [ ] **Behavioral Assertion:** Unit tests: fresh hit, expiry miss, stale retrieval, quota-error resilience (covered in T32).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/core/cache.js` with `CACHE_PREFIX = 'ski-cache-'`, a versioned schema marker (`ski-cache-version` = '1', mismatch clears all cache entries for bulk invalidation on app upgrade), `cacheSet(key, value, ttlMs, deps)` storing `{v, t, ttl}` JSON, `cacheGet(key, deps)` returning `{value, cachedAt} | null` (null when expired), and `cacheGetStale(key, deps)` ignoring TTL for offline/provider-failure fallback with "as of" labels. Quota/private-mode errors are handled by dropping the 5 oldest entries and retrying once, then failing silently as a cache miss. `storage` and `now` are injectable.
- **Terminal & Test Outputs:**

```text
$ node --check js/core/cache.js
(no errors)
$ node --input-type=module -e "…in-memory storage smoke test…"
fresh: {"value":{"a":1},"cachedAt":1000000}
expired: null
stale: {"value":{"a":1},"cachedAt":1000000}
```

- **Discovered Anomalies/Edge Cases:** None. Full unit tests (fresh hit, expiry, stale, quota resilience) are scheduled in the core test task.