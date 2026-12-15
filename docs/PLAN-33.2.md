# Task Spec: PLAN-33.2 - Pull-to-refresh synthetic touch tests

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(pull-to-refresh synthetic touch tests appended to `tests/ui.test.js`)_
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

- [x] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [x] **Behavioral Assertion:** REQ-PTR-01/REQ-PTR-02/REQ-PTR-03 hold — scroll-top-only
  engagement, velocity guard, threshold, no concurrent refreshes, reduced-motion support.
- [x] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a pull-to-refresh section to `tests/ui.test.js` (12 new `node:test` cases, no production
  code touched). The section reuses the shared fakes from `tests/helpers.js` and adds four local
  helpers: `makeFakeTimers()` installs a `setTimeout`/`clearTimeout` pair through `installGlobals`
  so the indicator's 600 ms feedback window and the 300 ms reset animation can be advanced
  deterministically via `timers.flush()` (which returns the scheduled delays and skips callbacks
  cancelled through `clearTimeout`); `settle()` awaits one `setImmediate` turn so the `async`
  `touchend` handler finishes its awaited `onRefresh` before assertions run;
  `makeScrollableElement(doc)` builds a fake container from `makeFakeDocument()` with a mutable
  `scrollTop`; `touch(type, clientY, stats)` produces `{ touches: [{ clientY }], cancelable: true,
  preventDefault() }` and counts `preventDefault()` calls. `ptrSetup()` wires everything: it
  installs `document`, `window.matchMedia` (configurable `(prefers-reduced-motion: reduce)`) and the
  fake timers, calls `setupPullToRefresh(element, { onRefresh, canTrigger })` with a wrapper that
  counts refresh invocations, and returns the element, the indicator (`element.children[0]`), the
  label (`indicator.querySelector('.ptr-label')`), the timer fake, the counters, the cleanup
  function and a `teardown()` that restores the globals. Dictionaries are registered once at module
  scope with `registerDictionaries({ de, en })` because `js/ui/ptr.js` calls `t()` during
  construction. Tests drive the gesture by dispatching synthetic touch events on the fake element,
  which invokes the recorded handlers. Coverage: threshold trigger (`PTR_THRESHOLD_PX * 2 + 40`
  delta → halved pull above the threshold, one refresh, `refreshing` then `done` state, native
  scrolling cancelled), sub-threshold pull, velocity guard (`delta < 12` never arms and never calls
  `preventDefault`), scroll-top-only engagement (`scrollTop = 200` before `touchstart`), mid-scroll
  disengagement, upward drags (negative deltas, no `preventDefault`), in-flight protection (a
  pending `onRefresh` gate drops the second gesture), `canTrigger() === false`, rejected refresh
  (`failed` class + `ptr.failed` label, rejection swallowed), cleanup (every handler list empty and
  the indicator removed), reduced motion (height `0px`, no `resetting` class, no timer scheduled)
  and accessibility (`role="status"`, `aria-live="polite"`, label text taken from the `de`
  dictionary keys `ptr.pull`/`ptr.release`/`ptr.refreshing`/`ptr.done`, with the `en` keys asserted
  to exist so a language switch cannot invent text).
- **Terminal & Test Outputs:**

```text
$ node --test tests/ui.test.js
✔ resolveTheme maps modes to the resolved theme (0.86025ms)
✔ initTheme applies the persisted mode (0.434792ms)
✔ initTheme falls back to auto for unknown stored values (0.094625ms)
✔ initTheme applies the system scheme in auto mode (0.66875ms)
✔ auto mode reacts immediately to a system change (0.133ms)
✔ explicit modes ignore system changes (0.100083ms)
✔ setTheme persists the choice (0.074833ms)
✔ setTheme ignores invalid modes (0.069791ms)
✔ cycleTheme walks auto → light → dark → auto (0.1015ms)
✔ getTheme reports the mode, not the resolved theme (0.115583ms)
✔ pull beyond the threshold triggers the refresh (3.350625ms)
✔ pull below the threshold does not trigger (0.269292ms)
✔ pulls below the velocity guard are ignored (0.213167ms)
✔ the gesture only engages at scroll top (0.181667ms)
✔ disengaging mid-scroll aborts the gesture (0.402542ms)
✔ upward drags never trigger refresh (0.297084ms)
✔ concurrent refreshes are prevented (0.281375ms)
✔ canTrigger false blocks the gesture before it starts (0.303375ms)
✔ a failing refresh shows the failure state (0.376208ms)
✔ cleanup removes all listeners and the indicator (0.194125ms)
✔ reduced motion resets the indicator without animation (0.358ms)
✔ indicator is accessible (0.711375ms)
✔ storage failures do not break theme application (0.2145ms)
ℹ tests 23
ℹ suites 0
ℹ pass 23
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 70.804583

$ npm test
ℹ tests 173
ℹ suites 0
ℹ pass 169
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 104.945291

$ grep -c "PLAN" tests/ui.test.js
0
```

- **Discovered Anomalies/Edge Cases:**
  1. **The indicator's label is a child element.** `setupPullToRefresh` prepends a
     `.ptr-indicator` div containing a `span.ptr-label`, so reading
     `indicator.textContent` on the fake element returns `''` (the fake's getter reports only the
     element's own text and assigning it clears children). Every label assertion now reads
     `label.textContent` obtained via `indicator.querySelector('.ptr-label')`.
  2. **`resetIndicator()` always writes `height = '0px'`.** Tests that expected the inline style to
     stay `undefined` after a non-triggering gesture failed with actual `'0px'`; the assertions were
     corrected to `'0px'` plus "no `active`/`past-threshold` class", which is what actually proves
     the gesture never armed.
  3. **The feedback window is a timer chain, not a single callback.** `showDone()` schedules a
     600 ms callback that removes `done` and *then* calls `resetIndicator()`, which schedules a
     further 300 ms reset. A single `timers.flush()` therefore lands in the reset animation: the
     label still reads `ptr.done` and `resetting` is present. The tests assert the `done` state
     *before* flushing, then flush twice to observe the fully idle state (`height = '0px'`, no
     `resetting`, label back to `ptr.pull`).
  4. **The `ptr.refreshing` label is only observable while the refresh is in flight.** With an
     immediately-resolving `onRefresh`, `await settle()` already runs `showDone()`, so the label
     reads `ptr.done` instead of `ptr.refreshing`. The accessibility test uses a pending promise
     gate, releases it, and then checks `ptr.done` — the same technique as the concurrency test.
  5. **`removeEventListener` leaves an empty array in the fake listener map**, so `listeners.size`
     never shrinks; the cleanup test asserts each recorded handler list is `[]` instead of counting
     the map.
  6. **CSS/JS class mismatch noted, not fixed (scope creep rule).** `css/components.css` styles
     `.ptr-indicator.visible` and `.ptr-indicator .spinner`, but `js/ui/ptr.js` never adds
     `visible` or a spinner element — it uses `active`, `past-threshold`, `refreshing`, `done`,
     `failed` and `resetting`. The indicator is therefore visually invisible while pulling. This is
     a styling defect in files outside this subtask's target; it is recorded here for a later task
     and no production file was modified.
