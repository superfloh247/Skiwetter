# Task Spec: PLAN-33.7 - Config assertions and UI suite verification

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending config assertions to `tests/ui.test.js`)_
- **Target File:** `tests/ui.test.js` (append config assertions; verification only)
- **Prerequisites:** PLAN-33.1, PLAN-33.2, PLAN-33.3, PLAN-33.4, PLAN-33.5, PLAN-33.6

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `js/config.js` (`CONFIG`), `docs/API-RESEARCH.md` facts,
  the completed `tests/ui.test.js`, `package.json`.
- **Outbound Signals (Outputs):** `node:test` cases asserting the frozen config values and
  attribution URL; a verified UI suite; a coverage statement in section 6. No production
  code changes.
- **Crucial Symbols to Reference:** `CONFIG`, `Object.isFrozen`, `npm test`,
  `node --check`.

## 3. Atomic Execution Instructions

1. Append a config section to `tests/ui.test.js` importing `CONFIG` from
   `../js/config.js`.
2. Add test **"CONFIG is deeply frozen"**: assert `Object.isFrozen(CONFIG)` and that
   `Object.isFrozen(CONFIG.endpoints)` and `Object.isFrozen(CONFIG.ttl)` and
   `Object.isFrozen(CONFIG.thresholds)` are all true.
3. Add test **"the Ko-fi URL is the documented value"**: assert
   `CONFIG.kofiUrl === 'https://ko-fi.com/florian500'` (never invented, REQ-ATTR-02).
4. Add test **"network defaults match the specification"**: assert
   `CONFIG.timeoutMs === 8000` and `CONFIG.maxRetries === 2`.
5. Add test **"cache TTLs match the specification"**: assert `CONFIG.ttl.geoDays === 30`,
   `CONFIG.ttl.forecastHours === 3`, `CONFIG.ttl.snowHours === 1`,
   `CONFIG.ttl.snowModelHours === 3`, `CONFIG.ttl.elevationDays === 30`.
6. Add test **"thresholds match the specification"**: assert
   `CONFIG.thresholds.synopMaxAgeHours === 3`, `CONFIG.thresholds.snowgridMaxAgeHours === 36`,
   `CONFIG.thresholds.omSnowDepthMaxAgeHours === 24`,
   `CONFIG.thresholds.synopMaxDistanceKm === 15`,
   `CONFIG.thresholds.synopMaxElevationDiffM === 300`,
   `CONFIG.thresholds.overpassRadiusM === 2500`,
   `CONFIG.thresholds.resortRadiusM === 3000`,
   `CONFIG.thresholds.candidateScoreGap === 0.2`.
7. Add test **"endpoint list is complete and HTTPS-only"**: assert every value in
   `CONFIG.endpoints` starts with `https://` and that
   `CONFIG.endpoints.overpassInstances` has at least two entries.
8. Add test **"appVersion is a non-empty string"**: assert `typeof CONFIG.appVersion ===
   'string'` and `CONFIG.appVersion.length > 0`.
9. Run `node --check tests/ui.test.js` and `node --test tests/ui.test.js`; fix only
   assertion mistakes in this file.
10. Run `npm test` and confirm zero failures across all suites.
11. Record in section 6 which SPEC §10 items (dark mode switching, pull-to-refresh,
    standalone detection, localized formatting, subpath compatibility, attribution/config,
    language detection) are covered by which test names, and explicitly list the iOS-only
    behaviours that remain unverifiable in this environment.
12. Confirm `grep -c "PLAN-" tests/ui.test.js` prints `0`.

Global invariants: verification only; config values are asserted as they exist, never
adjusted to make a test pass.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { CONFIG } from '../js/config.js';

test('CONFIG is deeply frozen', () => { /* Object.isFrozen on CONFIG and nested objects */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (all green)
- [ ] **Behavioral Assertion:** REQ-ATTR-02 and REQ-NET-01 config values verified;
  `grep -c "PLAN-" tests/ui.test.js` prints `0`.
- [ ] **Regression Assertion:** `node --check` passes for all app JS files and `sw.js`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
