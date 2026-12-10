# Task Spec: PLAN-26.7 - Error boundary and localized fatal error screen

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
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

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check: temporarily throwing in init shows the localized error screen, not a blank page.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_