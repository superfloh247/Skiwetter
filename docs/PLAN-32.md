# Task Spec: PLAN-32 - Core domain unit tests

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/core.test.js`
- **Prerequisites:** PLAN-14, PLAN-15, PLAN-16, PLAN-17, PLAN-18

## 2. Context Isolation Boundary

- **Inbound Signals:** All core modules + API clients with injected fake fetch/storage/clock; fixtures.
- **Outbound Signals:** Test results via `node:test`.
- **Crucial Symbols to Reference:** `makeFakeStorage()`, `makeFakeFetch(routes)`, `makeFakeClock(startIso)`, module imports from `js/core/*` and `js/api/*`.

## 3. Atomic Execution Instructions

1. Test helpers: fake localStorage (Map-backed), fake fetch routing by URL pattern to fixture JSON, fake clock.
2. Cover (SPEC §10 checklist): resort identification (single + multi-component); lift/station filtering (non-passenger excluded); valley/summit by elevation; mid selection + derived mid; missing names → generated labels; missing elevations → fallback + flags; neighboring resort separation; daily snowfall aggregation (hourly sum authoritative); morning/afternoon icon severity; snowfall unit conversion (m→cm exact); freezing level median + labeling (never "snow line"); missing/stale snow (all three kinds + thresholds); favorites persistence round-trip + corrupt recovery; cache TTL behavior; fetcher timeout/retry/429; client normalization from fixtures.
3. Every test deterministic (no real network, no real timers).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { test, describe } from 'node:test';
import assert from 'node:assert';
// fake helpers + module imports

describe('station detection', () => { /* ... */ });
describe('forecast aggregation', () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test`
- [ ] **Behavioral Assertion:** All core tests pass offline; each SPEC §10 checklist item maps to at least one named test.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_