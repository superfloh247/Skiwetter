# Task Spec: PLAN-36 - Final acceptance testing

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `docs/SPEC.md`
- **Prerequisites:** PLAN-35

## 2. Context Isolation Boundary

- **Inbound Signals:** Complete app, deployed site, all test suites.
- **Outbound Signals:** Acceptance report (in task execution results + README/SPEC sync); final commit.
- **Crucial Symbols to Reference:** Brief §6 Definition of Done + Final QA checklist; VS Code integrated browser; mobile viewport emulation.

## 3. Atomic Execution Instructions

1. Run full automated suite (`npm test`) — green required.
2. VS Code browser manual pass at mobile viewport (390×844): startup, favorites rendering, picker map + coordinate selection at TEST_COORDINATE, resort confirm, station detection results, detail screen, forecast tabs, DE/EN switch (instant, persisted), light/dark toggle + system auto, pull-to-refresh (desktop simulation), footer/about/Ko-fi, iOS hint suppression logic, console clean, network requests to expected origins only.
3. Verify squircle rendering where supported and plain-radius fallback otherwise.
4. Verify offline app shell (SW) and "as of" stale labels.
5. Verify README entirely German and accurate; SPEC/plan statuses synchronized.
6. Confirm: no framework/backend/API key/runtime Node dependency; no unused code/deps; `node_modules` not deployed.
7. Document everything that could not be verified (especially iOS-specific: standalone PTR feel, home-screen install, safe areas, storage eviction).
8. Final commit with all plan statuses updated.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Acceptance Report
- [x] Automated tests green
- [x] Manual pass DE/EN, light/dark
- [ ] iOS-specific items documented as unverifiable
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test`
- [ ] **Behavioral Assertion:** Every brief §6 DoD item either verified or explicitly documented as unverifiable; repository state clean (git status clean, tests green).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_