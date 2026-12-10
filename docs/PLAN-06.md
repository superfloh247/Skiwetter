# Task Spec: PLAN-06 - Translation completeness test suite

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

## 6. Execution Results

- **Implementation Details:** Created `tests/i18n.test.js` with five `node:test` cases: (1) de/en key-set identity, (2) no empty/whitespace-only values, (3) unused-key check implemented as a warning-level assertion per the plan (reports unreferenced keys via console.warn without failing, because keys are consumed dynamically and UI modules referencing them are added in later tasks), (4) heuristic scan of all `js/**/*.js` + `sw.js` for literal strings assigned to `textContent`/`innerHTML`, (5) `index.html` text-node scan (comments, script/style and `<title>` stripped; document title is set at runtime via i18n). Also fixed `package.json` test script from `node --test tests/` (fails on Node 24: directory arg treated as module) to `node --test tests/*.test.js`.
- **Terminal & Test Outputs:**

```text
$ npm test
i18n: 79 key(s) not yet referenced in app sources (count at the time of the task run; the number decreases as later UI modules reference more keys)
ℹ tests 5
ℹ pass 5
ℹ fail 0

--- negative check: removed 'app.tagline' from en.js ---
ℹ tests 5
ℹ pass 4
ℹ fail 1
--- restored ---
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

- **Discovered Anomalies/Edge Cases:** `node --test tests/` breaks on Node 24 (MODULE_NOT_FOUND); glob pattern used instead. The unused-key check initially failed because no UI module references keys yet; converted to the plan's warning-level assertion. The `<title>Skiwetter</title>` literal in index.html is excluded from the text-node scan since the title is replaced at runtime by the i18n bootstrap.