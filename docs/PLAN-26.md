# Task Spec: PLAN-26 - App bootstrap and screen routing

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/ui/app.js`
- **Prerequisites:** PLAN-20, PLAN-21, PLAN-22, PLAN-23, PLAN-24, PLAN-25

## 2. Context Isolation Boundary

- **Inbound Signals:** DOM `#app`, all module APIs; `languageChanged` event.
- **Outbound Signals:** Rendered app state machine: favorites ↔ detail ↔ picker; header controls (language, theme, refresh).
- **Crucial Symbols to Reference:** `initApp()`, `showScreen(name, params)`, `state = { screen, favorites, results, selectedFavoriteId }`, header render with language selector + theme toggle + refresh button.

## 3. Atomic Execution Instructions

1. Bootstrap order: initTheme → initI18n → loadFavorites → render current screen → register `languageChanged` re-render → register service-worker update prompt hook (T28) → init PTR (T24) → init iOS hint (T29).
2. State-driven screen switching (no hash routing needed; back button handled via `history.pushState` for detail/picker so mobile back works).
3. Header: app title (`app.title`), language selector (DE/EN chips), theme toggle (3-state), refresh button (triggers `refreshAll`, REQ-PTR-02).
4. Add-favorite flow: picker → identify → confirm dialog → station detection → save favorite → refresh → detail.
5. Error boundary: top-level try/catch around init; fatal error shows localized error screen (never blank page).
6. All strings via `t()`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export async function initApp() { /* ... */ }
export function showScreen(name, params) { /* 'favorites'|'detail'|'picker' */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** Manual check (T36): full flow works in VS Code browser from empty storage; back navigation works; no console errors.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_