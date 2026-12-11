# Task Spec: PLAN-29 - iOS install hint

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

## 6. Execution Results & Documentation

- **Implementation Details:** Created `js/ui/iosHint.js` exporting `initIosHint(container, deps = {})`, `isIosSafari(nav)`, `isStandalone(nav, matchMedia)` and `DISMISS_KEY = 'ski-ios-hint-dismissed'. `isIosSafari` checks the UA string for iPhone/iPad/iPod plus Safari while excluding Chrome/CriOS/Firefox. `isStandalone` checks `navigator.standalone` and the `(display-mode: standalone)` media query with injected `matchMedia` fallback to `window.matchMedia`. `initIosHint` shows the banner only when iOS Safari AND not standalone AND not previously dismissed; the banner is a `.ios-hint` div appended to the container (defaulting to `<main>` inside `#app` when no container is passed, matching the no-arg call in `js/ui/app.js`), with localized text via `t('ios.hint', { share: t('ios.hintShare') })` and a dismiss button labeled with `t('ios.hintDismiss')`. Dismissal sets `hidden` on the banner and persists `'1'` to the injected storage (fallback `localStorage`), following the `theme.js` deps-injection pattern. `beforeinstallprompt` is not used (unsupported on iOS).

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/iosHint.js && echo "syntax OK"
syntax OK
```

- **Discovered Anomalies/Edge Cases:** The spec mentions localized steps via `ios.hint.step1/2/3`, but the dictionaries (`js/i18n/de.js`, `js/i18n/en.js`) only provide `ios.hint`, `ios.hintShare` and `ios.hintDismiss` — a single interpolated sentence (`{share}` placeholder) plus the dismiss label. The implementation uses the actual dictionary keys instead of the nonexistent step keys. `js/ui/app.js` calls `initIosHint()` with no arguments, so the module resolves a default container (`<main>` inside `#app`) rather than requiring one. Behavioral assertions (iOS Safari + not standalone → shown; dismissed → never again; Android/standalone → hidden) are deferred to Task 33 per the spec.