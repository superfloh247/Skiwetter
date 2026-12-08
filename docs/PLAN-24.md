# Task Spec: PLAN-24 - Pull-to-refresh gesture

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- [ ] **Automated Test Run:** `node --check js/ui/ptr.js`
- [ ] **Behavioral Assertion:** Unit tests with synthetic touch event sequences: no trigger when scrolled; trigger past threshold; no trigger while in flight (covered in T33). iOS-native feel verified manually where possible, documented otherwise.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_