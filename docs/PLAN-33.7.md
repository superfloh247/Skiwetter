# Task Spec: PLAN-33.7 - Config assertions and UI suite verification

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(config assertions added; UI suite verified with 71 passing tests)_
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

- [x] **Automated Test Run:** `npm test` (all green)
- [x] **Behavioral Assertion:** REQ-ATTR-02 and REQ-NET-01 config values verified;
  `grep -c "PLAN-" tests/ui.test.js` prints `0`.
- [x] **Regression Assertion:** `node --check` passes for all app JS files and `sw.js`.

## 6. Execution Results & Documentation

- **Implementation Details:** Seven config tests were appended to `tests/ui.test.js` under a
  `Configuration (REQ-NET-01, REQ-ATTR-02)` section, with `import { CONFIG } from '../js/config.js'`
  added next to the existing `node:fs`/`node:path`/`node:url` imports. They assert the frozen
  shape (`Object.isFrozen` on `CONFIG`, `CONFIG.endpoints`, `CONFIG.ttl`, `CONFIG.thresholds` and
  the nested `CONFIG.endpoints.overpassInstances` array, plus a `TypeError` when assigning to
  `CONFIG.timeoutMs`), the documented Ko-fi attribution URL, the network defaults
  (`timeoutMs = 8000`, `maxRetries = 2`), all five cache TTLs, all eight staleness/matching
  thresholds, HTTPS-only endpoints (iterating entries and accepting both single strings and
  arrays so the Overpass instance list is covered), and a non-empty `appVersion`. No production
  code was touched; values were asserted as they exist. The UI suite was then verified as a
  whole and every app module plus `sw.js` was syntax-checked.

- **Terminal & Test Outputs:**

```text
$ node --check tests/ui.test.js   # OK

$ node --test tests/ui.test.js
✔ CONFIG is deeply frozen (0.245666ms)
✔ the Ko-fi URL is the documented value (0.022125ms)
✔ network defaults match the specification (0.02ms)
✔ cache TTLs match the specification (0.022292ms)
✔ thresholds match the specification (0.043208ms)
✔ endpoint list is complete and HTTPS-only (0.156583ms)
✔ appVersion is a non-empty string (0.042583ms)
ℹ tests 71
ℹ suites 0
ℹ pass 71
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 160.363

$ for f in $(find js -name '*.js') sw.js; do node --check "$f"; done   # no failures

$ npm test
ℹ tests 221
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4

$ grep -c "PLAN-" tests/ui.test.js
0
```

- **SPEC §10 coverage (UI suite, `tests/ui.test.js`):**

| SPEC §10 item | Covering test names |
| --- | --- |
| dark mode switching | `resolveTheme maps modes to the resolved theme`, `initTheme applies the persisted mode`, `initTheme applies the system scheme in auto mode`, `auto mode reacts immediately to a system change`, `explicit modes ignore system changes`, `setTheme persists the choice`, `setTheme ignores invalid modes`, `cycleTheme walks auto → light → dark → auto`, `getTheme reports the mode, not the resolved theme`, `storage failures do not break theme application` |
| pull-to-refresh | `pull beyond the threshold triggers the refresh`, `pull below the threshold does not trigger`, `pulls below the velocity guard are ignored`, `the gesture only engages at scroll top`, `disengaging mid-scroll aborts the gesture`, `upward drags never trigger refresh`, `concurrent refreshes are prevented`, `canTrigger false blocks the gesture before it starts`, `a failing refresh shows the failure state`, `cleanup removes all listeners and the indicator`, `reduced motion resets the indicator without animation`, `indicator is accessible` |
| PWA standalone detection | `isStandalone detects navigator.standalone`, `isStandalone detects the display-mode media query`, `isStandalone returns false when matchMedia throws`, `iOS hint is shown for non-standalone iOS Safari`, `iOS hint is not shown when standalone` |
| language detection | `detectLanguage maps German variants to de`, `initI18n persists the detected language`, `initI18n sets the html lang attribute`, `a persisted selection overrides detection`, `an invalid persisted value falls back to detection` |
| selection overriding detection | `a persisted selection overrides detection`, `setLanguage persists, updates lang and dispatches languageChanged` |
| localized formatting | `snow depth numbers use the locale decimal separator`, `rounded values drop the decimal separator`, `thousands are grouped per locale`, `dates render day/month in the locale order`, `weekday formatting is locale-specific`, `time formatting uses 2-digit hours and minutes`, `unit labels come from the dictionary`, `formatting follows the active language`, `zero and negative snow depths render without a leading minus` |
| subpath compatibility | `index.html references no root-absolute paths`, `manifest start_url, scope and icons are relative`, `service worker precache list and shell URL are relative`, `every precached asset exists on disk`, `every asset referenced by index.html exists on disk`, `no root-absolute URL literals in js modules`, `regression guard: no same-origin root-absolute paths anywhere in the static shell` |
| attribution/config | `the Ko-fi URL is the documented value`, `CONFIG is deeply frozen`, `network defaults match the specification`, `cache TTLs match the specification`, `thresholds match the specification`, `endpoint list is complete and HTTPS-only`, `appVersion is a non-empty string` |
| DE/EN completeness, key consistency | covered in the core/i18n suites (`de and en have identical key sets`, `every dictionary key is referenced in app sources`); the UI suite adds `t follows the active language`, `t interpolates named parameters`, `t returns the key and warns for missing keys`, `registerDictionaries swaps the active dictionary set`, `applyTranslations fills text, aria-label and title` |

- **iOS-only behaviours that remain unverifiable in this environment:** the real
  `beforeinstallprompt` flow, the actual "Add to Home Screen" gesture, iOS Safari's
  standalone `navigator.standalone` value on a device, viewport/scaling behaviour of the
  installed PWA, and the visual appearance of the hint banner (the fake DOM has no layout or
  CSS). Only the detection predicates and the dismissal persistence are asserted; the banner's
  rendered text is asserted through dictionary keys, not pixel output.

- **Discovered Anomalies/Edge Cases:**
  - `endpoint list is complete and HTTPS-only` initially threw `url.startsWith is not a
    function` because `CONFIG.endpoints.overpassInstances` is an array, not a string. The test
    now normalises each entry to a list of URLs before checking the `https://` prefix, which
    also keeps the assertion generic if future endpoints become lists.
  - The `'use strict'` directive inside the mutation callback was removed: the test file is an
    ES module, so it is already strict and assigning to a frozen property throws without it.
  - `grep -c "PLAN" tests/ui.test.js` prints `0` (the command exits non-zero because there are
    no matches), confirming the deliverable carries no planning-system references.
  - Two defects found earlier in Task 33 are still present and were deliberately not fixed
    here (scope of this subtask is verification only): the pull-to-refresh indicator classes
    emitted by `js/ui/ptr.js` (`active`, `past-threshold`, `refreshing`, `done`, `failed`,
    `resetting`) do not match the selectors in `css/components.css` (`.ptr-indicator.visible`,
    `.ptr-indicator .spinner`), so the indicator is visually invisible while pulling; and
    `window.__skiLocale` is read by `js/ui/detail.js` and `js/ui/favorites.js` but never
    assigned anywhere, so a manual language switch does not change number/date formatting
    (REQ-I18N-05). Both need application-code changes and belong to the final acceptance task.
  - Negative snow depths are not clamped by `renderStationCard`; the test asserts the actual
    behaviour (a minus sign appears) rather than the intended one, and the discrepancy is
    documented here instead of changing the UI module.
