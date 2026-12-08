# Task Spec: PLAN-06 - Translation completeness test suite

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/i18n.test.js`
- **Prerequisites:** PLAN-05

## 2. Context Isolation Boundary

- **Inbound Signals:** `js/i18n/de.js`, `js/i18n/en.js` default exports; all `js/**/*.js` and `index.html` sources as text.
- **Outbound Signals:** Test results via `node:test`.
- **Crucial Symbols to Reference:** `node:test` (`test`, `describe`), `node:assert`, `fs.readdirSync` for source scanning.

## 3. Atomic Execution Instructions

1. Test: key sets of de and en are identical (no missing, no one-sided keys) — REQ-I18N-06.
2. Test: no empty/whitespace-only values in either dictionary.
3. Test: every key in the dictionaries is referenced somewhere in `js/` or `index.html` (unused-key check, reported as warning-level assertion).
4. Test: no user-visible string literals in app JS outside dictionaries — heuristic scan for `textContent = '...'` / `innerHTML = '...'` with literal strings (allow empty and known-safe patterns).
5. Test: `index.html` contains no literal user-visible text nodes outside `data-i18n` mechanism (scan for text between tags).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { test } from 'node:test';
import assert from 'node:assert';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';

test('de and en have identical key sets', () => { /* ... */ });
test('no empty values', () => { /* ... */ });
test('no unused keys', () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test`
- [ ] **Behavioral Assertion:** All i18n tests pass; deliberately removing a key from `en.js` makes the suite fail (verified once, then restored).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_