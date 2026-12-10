# Task Spec: PLAN-26.2 - Header: title, language chips, theme toggle, refresh button

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(reconcile against the implementation during the Consistency Audit before starting)_
- **Target File:** `js/ui/app.js`
- **Prerequisites:** subtask 26.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** i18n keys `app.title`, `theme.label`, `theme.auto`, `theme.light`, `theme.dark`, `a11y.refresh`; `getTheme()`, `cycleTheme()` (js/ui/theme.js); `getLanguage()`, `setLanguage()`, `SUPPORTED_LANGUAGES` (js/i18n/i18n.js); `refreshAll()` (js/core/refresh.js); module-level `state`.
- **Outbound Signals (Outputs):** header DOM inside `header.app-header`: title, DE/EN chips (`.chip`, `aria-pressed`), 3-state theme toggle button, refresh button.
- **Crucial Symbols to Reference:** `renderHeader(container)`, `t`, `getTheme`, `cycleTheme`, `getLanguage`, `setLanguage`, `SUPPORTED_LANGUAGES`, `refreshAll`, `state`.

## 3. Atomic Execution Instructions

1. Render `renderHeader(container)` filling `header.app-header`: `h1` with `t('app.title')`.
2. Language selector: one `.chip` per `SUPPORTED_LANGUAGES` entry, label uppercased language code, `aria-pressed` reflecting `getLanguage()`; click calls `setLanguage(lang)` (the `languageChanged` listener from 26.1 re-renders).
3. Theme toggle: button labeled with the current mode via `t('theme.' + getTheme())`; click calls `cycleTheme()` then re-renders the header.
4. Refresh button: `aria-label` `t('a11y.refresh')`; click triggers `refreshAll(state.favorites)` and re-renders the current screen when the promise settles (REQ-PTR-02).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
function renderHeader(container) { /* h1 + language chips + theme toggle + refresh button */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check in a static server: chips switch language, theme toggle cycles auto→light→dark, refresh button triggers a refresh and re-render.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_