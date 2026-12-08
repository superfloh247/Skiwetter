# Task Spec: PLAN-29 - iOS install hint

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `js/ui/iosHint.js`
- **Prerequisites:** PLAN-26

## 2. Context Isolation Boundary

- **Inbound Signals:** UA/platform detection, `navigator.standalone`, `display-mode: standalone` media query, localStorage dismissal flag; injected deps.
- **Outbound Signals:** Dismissible hint banner (Share → "Add to Home Screen" → confirm), localized steps.
- **Crucial Symbols to Reference:** `initIosHint(container, deps)`, `isIosSafari(nav)`, `isStandalone(navigator, matchMedia)`, `DISMISS_KEY = 'ski-ios-hint-dismissed'`.

## 3. Atomic Execution Instructions

1. Detect iOS Safari (UA contains iPhone/iPad + Safari, not Chrome/criOS heuristic) and standalone mode; show hint only when iOS Safari AND not standalone AND not dismissed (REQ-PWA-03).
2. Hint: unobtrusive bottom banner with localized steps (`ios.hint.step1/2/3`), close button; dismissal persisted.
3. Do not use `beforeinstallprompt` (unsupported on iOS).
4. Segelwetter overlay pattern reused but restyled as banner.
5. Injectable deps for tests (standalone detection covered in T33).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function initIosHint(container, deps = {}) { /* ... */ }
export function isStandalone(navigator, matchMedia) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/iosHint.js`
- [ ] **Behavioral Assertion:** Unit tests: iOS Safari + not standalone → shown; dismissed → never again; Android/standalone → hidden (covered in T33).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_