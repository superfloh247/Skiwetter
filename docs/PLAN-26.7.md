# Task Spec: PLAN-26.7 - Error boundary and localized fatal error screen

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(automated checks pass; manual browser assertion pending)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtask 26.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** any exception thrown during `initApp()` or screen rendering; i18n keys `app.title`, `errors.generic`, `errors.unavailable`, `a11y.refresh` (reload button label may reuse an existing key).
- **Outbound Signals (Outputs):** localized fatal error screen inside `#app`; never a blank page; original error logged via `console.error` only.
- **Crucial Symbols to Reference:** `initApp`, `showScreen`, `t`, `errors.generic`, `errors.unavailable`.

## 3. Atomic Execution Instructions

1. Wrap the `initApp()` body in try/catch; on failure render a fatal screen: heading `t('app.title')`, message `t('errors.generic')`, and a reload button.
2. Wrap per-screen render dispatch in try/catch as well; on render failure show the same fatal screen (or `t('errors.unavailable')` where more specific).
3. Log the original error via `console.error` only; user-facing text exclusively via `t()`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
function renderFatalError(messageKey) { /* heading + message + reload button inside #app */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: temporarily throwing in init shows the localized error screen, not a blank page. _(manual browser check pending; not executed in this environment)_

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Implemented the error boundary in `js/ui/app.js`.
  `renderFatalError(messageKey)` builds the fatal screen inside `#app`: heading
  `t('app.title')`, message paragraph `t(messageKey)` and a reload button labeled
  `t('a11y.refresh')` that calls `window.location.reload()`. It first tears down any
  active PTR and picker listeners (`ptrCleanup`, `pickerCleanup`) so no stale
  listeners remain. The `initApp()` body is wrapped in try/catch: on failure the
  original error is logged via `console.error` only and `renderFatalError('errors.generic')`
  is shown. The render dispatch in `render()` is wrapped in try/catch as well, so any
  exception thrown while rendering a screen (favorites, detail, picker) shows the same
  localized fatal screen instead of a blank page. All user-facing text goes through `t()`;
  no literal strings are introduced.

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/app.js
SYNTAX OK

$ npm test
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS
✔ index.html has no literal user-visible text outside data-i18n mechanism
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 80.754917
```

- **Discovered Anomalies/Edge Cases:** If initialization fails before `initI18n`
  succeeds, `t()` falls back to the key itself (existing i18n behavior), so the fatal
  screen still renders with key-like text rather than crashing — acceptable for a
  last-resort screen. The reload button reuses the existing `a11y.refresh` key as
  permitted by the spec ("reload button label may reuse an existing key"); a dedicated
  key would require touching the i18n dictionaries, which are outside this subtask's
  target file. The manual behavioral assertion was not executed in this environment.