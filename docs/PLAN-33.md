# Task Spec: PLAN-33 - UI/behavior unit tests

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/ui.test.js`
- **Prerequisites:** PLAN-20, PLAN-24, PLAN-28, PLAN-29

## 2. Context Isolation Boundary

- **Inbound Signals:** UI modules with injected fake document/matchMedia/storage/navigator; synthetic touch events.
- **Outbound Signals:** Test results via `node:test`.
- **Crucial Symbols to Reference:** `initTheme`/`resolveTheme`, `setupPullToRefresh`, `isStandalone`, `detectLanguage`/`setLanguage` persistence, `CONFIG` frozen check, relative-path check on index.html/manifest/sw.

## 3. Atomic Execution Instructions

1. Theme: resolveTheme matrix (auto/light/dark × system light/dark); system change updates attribute; persistence overrides.
2. PTR: synthetic touch sequences — no trigger when scrolled down; trigger past 80 px threshold; no trigger while in flight; completion feedback fires callback.
3. Standalone detection: iOS Safari + standalone matrix; hint visibility rules incl. dismissal persistence.
4. i18n behavior: detection de/en; explicit selection overrides detection; persistence across "restarts" (fresh init with same fake storage); `languageChanged` event fires.
5. Subpath compatibility: scan index.html, manifest.webmanifest, sw.js for absolute asset paths (`src="/`, `href="/`, `start_url: "/"`) — assert none.
6. Config: `CONFIG.kofiUrl` exact value; frozen.
7. Localized formatting: `Intl.NumberFormat('de')` decimal comma vs `en` decimal point for a sample value; `Intl.DateTimeFormat` short dates differ by locale.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { test, describe } from 'node:test';
describe('theme', () => { /* ... */ });
describe('pull-to-refresh', () => { /* ... */ });
describe('subpath safety', () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test`
- [ ] **Behavioral Assertion:** All UI/behavior tests pass; subpath scan fails if any absolute path is introduced.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_