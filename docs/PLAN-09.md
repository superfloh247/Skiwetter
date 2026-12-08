# Task Spec: PLAN-09 - TTL cache layer

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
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

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_