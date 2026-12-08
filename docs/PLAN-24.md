# Task Spec: PLAN-24 - Pull-to-refresh gesture

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/ui/ptr.js`
- **Prerequisites:** PLAN-21

## 2. Context Isolation Boundary

- **Inbound Signals:** Touch events on the favorites screen; scroll position; refresh callback.
- **Outbound Signals:** Pull indicator animation; refresh trigger; completion feedback.
- **Crucial Symbols to Reference:** `setupPullToRefresh(element, { onRefresh, canTrigger })`, `PTR_THRESHOLD_PX = 80`, `.ptr-indicator` element, Segelwetter `setupPullToRefresh` pattern from `ui.js`.

## 3. Atomic Execution Instructions

1. Listen `touchstart/touchmove/touchend` on the favorites container; engage only when `scrollTop === 0` and gesture starts at top (REQ-PTR-01).
2. Threshold 80 px + velocity guard against accidental triggers; resistance while pulling; indicator shows arrow → spinner states.
3. `canTrigger()` returns false while any refresh is in flight (no concurrent refreshes); indicator resets.
4. Completion feedback: brief "updated" state (localized `ptr.done`) then reset; respects `prefers-reduced-motion` (no bounce animation).
5. Safe-area aware: indicator positioned below the header inset.
6. Works in iOS Safari and standalone PWA (touch events only; no Pointer Events dependency).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function setupPullToRefresh(element, { onRefresh, canTrigger }) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/ptr.js`
- [ ] **Behavioral Assertion:** Unit tests with synthetic touch event sequences: no trigger when scrolled; trigger past threshold; no trigger while in flight (covered in T33). iOS-native feel verified manually where possible, documented otherwise.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/ui/ptr.js` exporting `setupPullToRefresh(element, { onRefresh, canTrigger })` (returns a cleanup function) and `PTR_THRESHOLD_PX = 80`. The function prepends a `.ptr-indicator` element (`role=status`, `aria-live=polite`) with a localized label and listens for `touchstart`/`touchmove`/`touchend`/`touchcancel` on the scrollable element (touch events only, no Pointer Events, so it works in iOS Safari and the standalone PWA). The gesture engages only when `element.scrollTop === 0` at touch start and re-checks scroll top once the velocity guard (12 px) is exceeded; upward movement disengages without fighting native scrolling. While pulling, the indicator height grows with 0.5 resistance (capped at 140 px) and the label switches between `ptr.pull` and `ptr.release` at the 80 px threshold. On release past the threshold, `canTrigger()` is re-checked (no concurrent refreshes) and `onRefresh()` is awaited; the indicator shows `ptr.refreshing` during the run, then a brief `ptr.done` state (600 ms) or `ptr.failed` on rejection, then resets. `prefers-reduced-motion: reduce` skips the reset animation. All strings come from the existing `ptr.*` i18n keys.
- **Terminal & Test Outputs:**

```text
$ node --check js/ui/ptr.js
(no output — syntax OK)

$ node /tmp/ptr-smoke.mjs   # DOM-stub smoke test with synthetic touch sequences
ptr smoke test: OK
```

The smoke test verified: indicator prepended; no trigger when scrolled (scrollTop 50); trigger past threshold calls onRefresh exactly once; no trigger while `canTrigger()` is false; no trigger below threshold; cleanup removes all listeners and the indicator.

- **Discovered Anomalies/Edge Cases:** The Segelwetter reference implementation listens on `document` and gates on `window.scrollY`; here the favorites container is the scrollable element, so listeners are attached to it and gate on its `scrollTop` instead. `touchmove` is registered non-passive so `preventDefault()` can suppress native overscroll while the gesture is armed; `touchstart`/`touchend` stay passive. iOS-native feel (rubber-band overscroll interaction) cannot be verified outside a real device and is deferred to manual verification with the documented limitation.