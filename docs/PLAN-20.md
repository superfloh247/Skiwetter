# Task Spec: PLAN-20 - Theme module

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/ui/theme.js`
- **Prerequisites:** PLAN-03

## 2. Context Isolation Boundary

- **Inbound Signals:** localStorage `ski-theme` (`auto|light|dark`), `matchMedia('(prefers-color-scheme: dark)')`; injected `storage`, `matchMediaImpl`, `document`.
- **Outbound Signals:** `data-theme` attribute on `<html>` (always resolved to light|dark); toggle API; immediate reaction to system changes in auto mode.
- **Crucial Symbols to Reference:** `initTheme(deps)`, `setTheme(mode)`, `getTheme()`, `resolveTheme(mode, systemDark)`, `THEME_STORAGE_KEY = 'ski-theme'`.

## 3. Atomic Execution Instructions

1. Segelwetter pattern: `data-theme` attribute set before paint (bootstrap inline script in index.html from T01) and maintained by this module.
2. `auto` mode: follow system; `matchMedia` change listener updates immediately without reload (REQ-UI-07/dark mode requirement).
3. Explicit choice persisted in `ski-theme`; overrides system.
4. Three-state cycle for the toggle button: auto → light → dark → auto.
5. Injectable deps for tests.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function initTheme(deps = {}) { /* ... */ }
export function setTheme(mode) { /* 'auto'|'light'|'dark' */ }
export function resolveTheme(mode, systemDark) { /* returns 'light'|'dark' */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/theme.js`
- [ ] **Behavioral Assertion:** Unit tests: resolveTheme matrix; system change in auto mode updates attribute; persistence (covered in T33).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_