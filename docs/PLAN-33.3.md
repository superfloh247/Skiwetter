# Task Spec: PLAN-33.3 - Standalone detection and iOS install hint tests

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(standalone detection and iOS install hint tests appended to `tests/ui.test.js`)_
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

- [x] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [x] **Behavioral Assertion:** REQ-PWA-03 holds — standalone detection works via both
  signals and the hint is shown once and dismissed permanently.
- [x] **Regression Assertion:** `npm test` stays green; iOS-only behaviours documented as unverifiable.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended a standalone-detection / iOS-hint section to `tests/ui.test.js` (11 new `node:test`
  cases, no production code touched). New imports: `DISMISS_KEY`, `isIosSafari`, `isStandalone`,
  `initIosHint` from `js/ui/iosHint.js` and `t` alongside the already-imported
  `registerDictionaries` from `js/i18n/i18n.js`. Two local helpers were added: `iosNav(userAgent,
  standalone)` returns a navigator-like object (`userAgent`, `standalone`, `maxTouchPoints`), and
  `hintSetup({ standalone, initial, nav })` installs a fake `document` and `window` through
  `installGlobals()`, builds a fresh `makeFakeStorage()` (optionally seeded from a previous
  dump), a `makeFakeMatchMedia({ '(display-mode: standalone)': … })`, creates a host `div`, calls
  `initIosHint(host, { storage, navigator, matchMedia, document })` and returns the host, the
  banner (`host.children[0]`), the storage, the matcher and a `teardown()`. Four user-agent
  constants drive detection: an iPhone Safari UA, a desktop Chrome UA, a `CriOS` UA and an iOS
  Firefox UA. Detection tests assert the module's real conditions (iOS device + `Safari` present +
  Chrome/CriOS/Firefox excluded), both standalone signals (`navigator.standalone`, the
  `display-mode: standalone` media query — including the fallback path that reads the installed
  `window.matchMedia`), and the `try/catch` that turns a throwing matcher into `false`. Lifecycle
  tests assert the banner is rendered exactly once for non-standalone iOS Safari (class
  `ios-hint`, a `.ios-hint-dismiss` button, `hidden === false`), that it is suppressed when
  standalone and on every non-iOS UA, that clicking the dismiss button sets `banner.hidden`,
  writes `storage.getItem(DISMISS_KEY) === '1'` and makes a second `initIosHint` call return
  `false`, and that the flag survives a simulated restart by seeding a new setup from
  `storage.dump()`. Text assertions compare against `t('ios.hint', { share: t('ios.hintShare') })`
  and `t('ios.hintDismiss')` rather than copied literals, and additionally verify the English
  dictionary carries the same keys with the `{share}` placeholder still present. A final test
  passes a `null` container against a fake document without `<main>` or `#app` and asserts `false`
  without throwing.
- **Terminal & Test Outputs:**

```text
$ node --test tests/ui.test.js
✔ resolveTheme maps modes to the resolved theme (0.844833ms)
✔ initTheme applies the persisted mode (0.832041ms)
✔ initTheme falls back to auto for unknown stored values (0.085541ms)
✔ initTheme applies the system scheme in auto mode (0.118417ms)
✔ auto mode reacts immediately to a system change (0.106542ms)
✔ explicit modes ignore system changes (0.093709ms)
✔ setTheme persists the choice (0.072875ms)
✔ setTheme ignores invalid modes (0.083ms)
✔ cycleTheme walks auto → light → dark → auto (0.093625ms)
✔ getTheme reports the mode, not the resolved theme (0.107708ms)
✔ pull beyond the threshold triggers the refresh (3.138916ms)
✔ pull below the threshold does not trigger (0.33975ms)
✔ pulls below the velocity guard are ignored (0.424917ms)
✔ the gesture only engages at scroll top (0.308916ms)
✔ disengaging mid-scroll aborts the gesture (0.244958ms)
✔ upward drags never trigger refresh (0.379459ms)
✔ concurrent refreshes are prevented (0.350125ms)
✔ canTrigger false blocks the gesture before it starts (0.2485ms)
✔ a failing refresh shows the failure state (0.62625ms)
✔ cleanup removes all listeners and the indicator (0.409208ms)
✔ reduced motion resets the indicator without animation (0.358875ms)
✔ indicator is accessible (0.352583ms)
✔ isIosSafari detects iOS Safari only (0.905291ms)
✔ isStandalone detects navigator.standalone (0.071209ms)
✔ isStandalone detects the display-mode media query (0.0565ms)
✔ isStandalone returns false when matchMedia throws (0.03725ms)
✔ iOS hint is shown for non-standalone iOS Safari (0.203125ms)
✔ iOS hint is not shown when standalone (0.04025ms)
✔ iOS hint is not shown on non-iOS browsers (0.0875ms)
✔ dismissal is persisted and the hint never reappears (0.096542ms)
✔ dismissal survives a simulated restart (0.083167ms)
✔ hint text comes from the dictionary with interpolation (0.081209ms)
✔ no container means no hint (0.099333ms)
✔ storage failures do not break theme application (0.12525ms)
ℹ tests 34
ℹ suites 0
ℹ pass 34
ℹ fail 0
ℹ cancelled 0
ℹ todo 0
ℹ duration_ms 94.843958

$ npm test
ℹ tests 184
ℹ suites 0
ℹ pass 180
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 102.363375

$ node --check tests/ui.test.js && echo OK
OK

$ grep -c "PLAN" tests/ui.test.js
0
```

- **Discovered Anomalies/Edge Cases:**
  1. **`initIosHint` builds the banner through the global `document`, not `deps.document`.** The
     module resolves `document` for the *container* lookup via `resolveDocument(deps)` but calls
     the bare global `document.createElement(...)` when constructing the banner, so a test that
     injects only `deps.document` would hit Node's missing `document`. The setup therefore installs
     a fake `document` on `globalThis` via `installGlobals()`; the injected `deps.document` is still
     exercised by the container-resolution path.
  2. **`isStandalone` falls back to `window.matchMedia`.** With no injected matcher it reads the
     global `window`, so the media-query test covers both paths: an explicitly injected matcher and
     an installed `window` fake.
  3. **Restart simulation needs a fresh storage instance.** `hintSetup()` always creates its own
     `makeFakeStorage()`, so the restart test seeds the new setup from the first setup's
     `storage.dump()` instead of reusing the object — this is what actually proves persistence
     across a reload rather than a shared in-memory map.
  4. **Unverifiable in this environment (documented, not asserted).** Real iOS Safari install
     behaviour cannot be exercised in Node: the native `beforeinstallprompt` event is not supported
     on iOS at all, iOS's `navigator.standalone` flag is only set when launched from a home-screen
     icon, the actual "Add to Home Screen" flow is OS UI, and the visual result of `.ios-hint`
     styling (including `.ios-hint[hidden]`) requires a browser. Only the pure detection logic and
     the DOM/storage lifecycle are covered here; the browser-level acceptance is deferred to the
     static-hosting and final acceptance tasks.
  5. **No production defects found in `js/ui/iosHint.js`.** Unlike the pull-to-refresh module (see
     the earlier subtask, where CSS classes do not match the JS classes), `.ios-hint` and
     `.ios-hint[hidden]` are both present in `css/components.css`, so the banner renders and hides
     as intended.
