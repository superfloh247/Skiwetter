# Task Spec: PLAN-31 - Fixed test coordinate integration tests

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/integration.test.js`
- **Prerequisites:** PLAN-15, PLAN-16, PLAN-17

## 2. Context Isolation Boundary

- **Inbound Signals:** Fixtures in `tests/fixtures/`; env var `SKI_LIVE_TESTS=1` enables the live section; `TEST_COORDINATE = { latitude: 47.14550, longitude: 9.75989 }`.
- **Outbound Signals:** Test results; live-run documentation of actual resort/station configuration and data limitations.
- **Crucial Symbols to Reference:** `TEST_COORDINATE`, fixture loaders, `identifyResort`, `detectStations`, `processForecast`, `fetchStationSnow` (mocked deps), live section guarded by `process.env.SKI_LIVE_TESTS`.

## 3. Atomic Execution Instructions

1. Mocked workflow test: run the complete discovery pipeline (identify → stations → forecast → snow) against fixtures for the test coordinate; assert: resort identified (Bürserberg/Tschengla area), ≥3 stations with valley/mid/summit ordering by elevation, 7 forecast days, snow reading with kind.
2. Large-area test: Seefeld fixture → multiple candidate resorts, none merged (REQ-SEL-03).
3. Sparse test: Osttirol fixture → generated labels, elevation fallback invoked, gaps flagged (REQ-STA-06).
4. Live section (opt-in): real API calls at TEST_COORDINATE + the two extra fixtures; assert pipeline completes; record actual resort name, stations, elevations, snow values in test output; document limitations (Overpass availability, SYNOP coverage).
5. Never hardcode an assumed resort name in assertions — derive from data; assert structural properties instead.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
const TEST_COORDINATE = { latitude: 47.14550, longitude: 9.75989 };
test('mocked discovery workflow at test coordinate', () => { /* ... */ });
test('live workflow (opt-in)', { skip: !process.env.SKI_LIVE_TESTS }, () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (mocked) and `SKI_LIVE_TESTS=1 npm test` (live, documented)
- [ ] **Behavioral Assertion:** Mocked suite green offline; live run completes against real APIs and its findings are recorded in the task's execution results.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_