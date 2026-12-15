# Task Spec: PLAN-33.3 - Standalone detection and iOS install hint tests

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending standalone detection and iOS hint tests to `tests/ui.test.js`)_
- **Target File:** `tests/ui.test.js` (append the standalone/iOS-hint tests)
- **Prerequisites:** PLAN-31.1, PLAN-33.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** synthetic `navigator` objects (`userAgent`, `standalone`,
  `maxTouchPoints`), `makeFakeMatchMedia({ '(display-mode: standalone)': true|false })`,
  `makeFakeStorage()`, `makeFakeDocument()`, a fake container element with `appendChild`.
- **Outbound Signals (Outputs):** `node:test` cases asserting PWA standalone detection and
  the iOS hint banner lifecycle; no production code changes.
- **Crucial Symbols to Reference:** `DISMISS_KEY`, `isIosSafari`, `isStandalone`,
  `initIosHint`, `installGlobals`, `makeFakeDocument`, `makeFakeStorage`,
  `makeFakeMatchMedia`, `registerDictionaries`.

## 3. Atomic Execution Instructions

1. Append a standalone/iOS-hint section to `tests/ui.test.js` importing `../js/ui/iosHint.js`
   and the i18n `registerDictionaries` (the hint renders via `t()`).
2. Add test **"isIosSafari detects iOS Safari only"**: assert `true` for an iPhone Safari
   user agent, `false` for a desktop Chrome user agent, `false` for an iOS Chrome user
   agent (per the detection logic in `js/ui/iosHint.js`), and `false` for an empty
   navigator. Read the actual detection conditions from the module and assert them.
3. Add test **"isStandalone detects navigator.standalone"**: assert `true` when
   `navigator.standalone === true`.
4. Add test **"isStandalone detects the display-mode media query"**: assert `true` when
   `matchMedia('(display-mode: standalone)')` reports `matches === true` and `false` when
   it reports `false`.
5. Add test **"isStandalone returns false when matchMedia throws"**: pass a matchMedia that
   throws; assert `false` rather than an exception.
6. Add test **"iOS hint is shown for non-standalone iOS Safari"**: assert
   `initIosHint(container, deps)` returns `true` and the container gained one child whose
   class is `ios-hint`.
7. Add test **"iOS hint is not shown when standalone"**: assert `false` and no children.
8. Add test **"iOS hint is not shown on non-iOS browsers"**: assert `false`.
9. Add test **"dismissal is persisted and the hint never reappears"**: render the hint,
   invoke the recorded `click` handler on the dismiss button, assert
   `storage.getItem(DISMISS_KEY) === '1'`, then call `initIosHint` again and assert
   `false`.
10. Add test **"dismissal survives a simulated restart"**: keep the same fake storage and a
    fresh container; assert `initIosHint` returns `false`.
11. Add test **"hint text comes from the dictionary with interpolation"**: assert the
    banner paragraph text equals `t('ios.hint', { share: t('ios.hintShare') })` for the
    active language, computed via `t()` rather than a copied literal.
12. Add test **"no container means no hint"**: pass `null` container with a document fake
    that has no `main`/`#app`; assert `false` and no throw.
13. Document in section 6 that real iOS Safari install-banner behaviour, `beforeinstallprompt`
    and iOS standalone launch cannot be verified in this environment.

Global invariants: globals installed via `installGlobals()` and restored; no network.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { DISMISS_KEY, isIosSafari, isStandalone, initIosHint } from '../js/ui/iosHint.js';
import { registerDictionaries, t } from '../js/i18n/i18n.js';

function iosNav(userAgent, standalone = false) { /* -> navigator-like object */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-PWA-03 holds — standalone detection works via both
  signals and the hint is shown once and dismissed permanently.
- [ ] **Regression Assertion:** `npm test` stays green; iOS-only behaviours documented as
  unverifiable.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
