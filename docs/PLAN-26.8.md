# Task Spec: PLAN-26.8 - Optional integration hooks (SW update prompt, iOS hint) + full verification

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtasks 26.1–26.7

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** future `sw.js` update-prompt API (Task 28) and `js/ui/iosHint.js` (Task 29) — neither exists yet; dynamic `import()` inside try/catch.
- **Outbound Signals (Outputs):** guarded extension points in the bootstrap order; verified full app.
- **Crucial Symbols to Reference:** `initApp`, dynamic `import('../ui/iosHint.js')`, bootstrap order.

## 3. Atomic Execution Instructions

1. In `initApp()`, after the initial render, attempt `await import('../ui/iosHint.js')` inside try/catch; if it resolves, call its init export. Same pattern for a future service-worker update hook (documented as a no-op until Task 28 lands).
2. Bootstrap order must read: initTheme → initI18n → loadFavorites → render header + current screen → `languageChanged` re-render → SW update hook (no-op) → PTR (via favorites screen) → iOS hint (guarded).
3. Run full verification: `node --check` on all `js/**/*.js`, `npm test`, and a manual pass in the VS Code browser from empty storage (both languages, both themes, back navigation, no console errors).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
// inside initApp(), after initial render:
try { const mod = await import('../ui/iosHint.js'); /* call mod init if present */ } catch { /* module not present yet */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` and `node --check` on all `js/**/*.js`
- [ ] **Behavioral Assertion:** manual smoke per `docs/PLAN.md` §3 DoD: full flow from empty storage, both languages/themes, no console errors.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_