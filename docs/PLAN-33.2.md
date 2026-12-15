# Task Spec: PLAN-33.2 - Pull-to-refresh synthetic touch tests

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending synthetic touch-gesture tests for `js/ui/ptr.js` to `tests/ui.test.js`)_
- **Target File:** `tests/ui.test.js` (append the pull-to-refresh tests)
- **Prerequisites:** PLAN-31.1, PLAN-33.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** a fake scrollable element exposing `scrollTop`,
  `addEventListener`, `removeEventListener`, `dispatchEvent`, `prepend`, `firstChild`;
  synthetic touch events `{ touches: [{ clientY }], cancelable, preventDefault() }`;
  global `document` and `window.matchMedia` installed via `installGlobals()`;
  dictionaries registered through `registerDictionaries({ de, en })` because `ptr.js`
  calls `t()`.
- **Outbound Signals (Outputs):** `node:test` cases asserting gesture thresholds, guards,
  in-flight protection and cleanup; no production code changes.
- **Crucial Symbols to Reference:** `setupPullToRefresh`, `PTR_THRESHOLD_PX`,
  `installGlobals`, `makeFakeDocument`, `registerDictionaries`, `de`, `en`.

## 3. Atomic Execution Instructions

1. Append a pull-to-refresh section to `tests/ui.test.js`. Import
   `setupPullToRefresh`, `PTR_THRESHOLD_PX` from `../js/ui/ptr.js`, and
   `registerDictionaries` plus `de`/`en` dictionaries (required before any `t()` call).
2. Define a `makeScrollableElement()` fake in the test file: `scrollTop = 0`, a listener
   map, `addEventListener`/`removeEventListener` recording handlers, `dispatchEvent(type,
   event)` invoking the recorded handlers, `prepend(node)` inserting at index 0 of a
   `children` array, and a `firstChild` getter.
3. Wrap each test with `installGlobals({ document: makeFakeDocument(), window: {
   matchMedia: makeFakeMatchMedia({ '(prefers-reduced-motion: reduce)': false }) } })` and
   call the returned `restore()` in a `finally` block.
4. Add test **"pull beyond the threshold triggers the refresh"**: dispatch `touchstart` at
   `clientY: 0`, `touchmove` to `clientY: PTR_THRESHOLD_PX * 2 + 40` (resistance halves the
   delta, so the resulting pull must exceed `PTR_THRESHOLD_PX`), then `touchend`; assert
   `onRefresh` was called once.
5. Add test **"pull below the threshold does not trigger"**: move to a delta whose halved
   pull stays under `PTR_THRESHOLD_PX`; assert `onRefresh` was never called and the
   indicator height returns to `0px`.
6. Add test **"pulls below the velocity guard are ignored"**: dispatch a small delta
   (< 12 px) then `touchend`; assert no refresh.
7. Add test **"the gesture only engages at scroll top"**: set `element.scrollTop = 200`
   before `touchstart`; assert no refresh and no indicator growth.
8. Add test **"disengaging mid-scroll aborts the gesture"**: `touchstart` at scroll top,
   then set `element.scrollTop = 50` and dispatch `touchmove`; assert the pull resets to 0
   and no refresh happens on `touchend`.
9. Add test **"upward drags never trigger refresh"**: dispatch negative deltas; assert no
   refresh and `pull` stays 0.
10. Add test **"concurrent refreshes are prevented"**: give `onRefresh` a promise that
    stays pending; start a second gesture while the first is in flight and assert the
    second `onRefresh` call does not happen; also assert `canTrigger() === false` blocks
    the start.
11. Add test **"a failing refresh shows the failure state"**: `onRefresh` rejects; assert
    the indicator gains the `failed` class and the promise rejection is swallowed (the
    test must not reject).
12. Add test **"cleanup removes all listeners and the indicator"**: call the returned
    cleanup function; assert every recorded listener count drops to 0 and the indicator is
    removed from `children`.
13. Add test **"reduced motion resets the indicator without animation"**: install
    `window.matchMedia` reporting `(prefers-reduced-motion: reduce) === true`; perform a
    triggering pull and assert the indicator height returns to `0px` and no `resetting`
    class remains.
14. Add test **"indicator is accessible"**: assert the indicator element carries
    `role="status"` and `aria-live="polite"`, and that its label text comes from a
    dictionary key (`ptr.pull` / `ptr.release` / `ptr.refreshing` / `ptr.done` /
    `ptr.failed`) — compare against `de`/`en` dictionary values, not literals.

Global invariants: no real DOM library; no timers left running (use short waits or fake
timers where needed); no network.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { setupPullToRefresh, PTR_THRESHOLD_PX } from '../js/ui/ptr.js';
import { registerDictionaries } from '../js/i18n/i18n.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';

function makeScrollableElement() { /* -> { scrollTop, children, addEventListener, removeEventListener, dispatchEvent, prepend, firstChild } */ }
function touch(clientY) { /* -> { touches: [{ clientY }], cancelable: true, preventDefault() {} } */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-PTR-01/REQ-PTR-02/REQ-PTR-03 hold — scroll-top-only
  engagement, velocity guard, threshold, no concurrent refreshes, reduced-motion support.
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
