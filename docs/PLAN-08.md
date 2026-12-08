# Task Spec: PLAN-08 - Fetcher with timeout, retry, backoff, 429 handling

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/api/fetcher.js`
- **Prerequisites:** PLAN-07

## 2. Context Isolation Boundary

- **Inbound Signals:** `url` (string), `options` (fetch init), injected `fetchImpl` and `sleepImpl` for tests.
- **Outbound Signals:** Parsed JSON response or thrown typed errors (`FetchTimeoutError`, `FetchHttpError` with `status`, `RetryAfterError` info).
- **Crucial Symbols to Reference:** `fetchJson(url, options, deps)`, `CONFIG.timeoutMs`, `CONFIG.maxRetries`, `AbortController`.

## 3. Atomic Execution Instructions

1. Wrap `fetch` with `AbortController` timeout of `CONFIG.timeoutMs` (REQ-NET-01).
2. Retry up to `CONFIG.maxRetries` on network errors, HTTP 5xx, and 429; exponential backoff (1 s, 2 s base, jittered); on 429 honor `Retry-After` header when present (capped at 30 s).
3. Throw typed errors after exhaustion so callers can fall back to cache (REQ-NET-03).
4. All dependencies injectable (`fetchImpl`, `sleepImpl`) for deterministic tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export class FetchHttpError extends Error { constructor(status, url) { /* ... */ } }
export class FetchTimeoutError extends Error { /* ... */ }
export async function fetchJson(url, options = {}, deps = {}) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/api/fetcher.js`
- [ ] **Behavioral Assertion:** Unit tests (in T32/T33 scope, fetcher cases live in `tests/ui.test.js` or `tests/core.test.js`): timeout aborts; 503 retried then succeeds; 429 with Retry-After waits; exhaustion throws typed error.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/api/fetcher.js` exporting `FetchHttpError` (with `status`, `url`, and `retryAfterMs` for 429), `FetchTimeoutError`, and `fetchJson(url, options, deps)`. Each attempt uses an `AbortController` with `CONFIG.timeoutMs` (8 s). Retries up to `CONFIG.maxRetries` (2) on network errors, HTTP 5xx and 429 with exponential backoff (1 s, 2 s base + up to 500 ms jitter); 429 honors `Retry-After` (seconds or HTTP date, capped at 30 s, default 2 s). Non-retryable 4xx throw immediately. All dependencies (`fetchImpl`, `sleepImpl`, `timeoutMs`, `maxRetries`) injectable for deterministic tests.
- **Terminal & Test Outputs:**

```text
$ node --check js/api/fetcher.js
OK
```

- **Discovered Anomalies/Edge Cases:** None. Behavioral tests (timeout abort, 503 retry, 429 wait, exhaustion) are scheduled in the dedicated test tasks.