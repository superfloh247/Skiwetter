# Task Spec: PLAN-33.5 - Localized formatting tests (numbers, dates, units)

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/ui.test.js` (append the localized-formatting tests)
- **Prerequisites:** PLAN-31.1, PLAN-33.4

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the active language from `getLanguage()`; `Intl`
  formatters; the `de`/`en` dictionaries for unit labels.
- **Outbound Signals (Outputs):** `node:test` cases asserting that numbers and dates render
  with locale-correct separators and patterns; no production code changes.
- **Crucial Symbols to Reference:** `Intl.NumberFormat`, `Intl.DateTimeFormat`,
  `setLanguage`, `getLanguage`, `t`, `de`, `en`.

## 3. Atomic Execution Instructions

1. Append a formatting section to `tests/ui.test.js`.
2. Add test **"snow depth numbers use the locale decimal separator"**: assert
   `new Intl.NumberFormat('de').format(12.5) === '12,5'` and
   `new Intl.NumberFormat('en').format(12.5) === '12.5'`.
3. Add test **"rounded values drop the decimal separator"**: assert
   `new Intl.NumberFormat('de').format(Math.round(12.5)) === '13'` (no comma).
4. Add test **"thousands are grouped per locale"**: assert `new Intl.NumberFormat('de')
   .format(1234)` contains a thousands separator and `new Intl.NumberFormat('en')
   .format(1234) === '1,234'`; assert the German grouping is not a plain comma.
5. Add test **"dates render day/month in the locale order"**: assert
   `new Intl.DateTimeFormat('de', { day: '2-digit', month: 'short' }).format(date)` starts
   with the day and the `en` variant starts with the month; derive expectations from the
   formatter output, not hardcoded strings.
6. Add test **"weekday formatting is locale-specific"**: assert the `de` weekday for a
   known date differs from the `en` weekday for the same date.
7. Add test **"time formatting uses 2-digit hours and minutes"**: assert
   `new Intl.DateTimeFormat('de', { hour: '2-digit', minute: '2-digit' }).format(date)`
   matches `/^\d{2}:\d{2}$/` after normalizing the separator, and the `en` variant renders
   the same instant.
8. Add test **"unit labels come from the dictionary"**: assert the value keys used by the
   UI (`snow.depthValue`, `forecast.snowfallValue`, `forecast.snowfallEstimated`,
   `a11y.snowDepth`) exist in both `de.js` and `en.js` and that each contains the `{cm}`
   placeholder; assert `t('snow.depthValue', { cm: 12 })` renders `12 cm` in both
   languages.
9. Add test **"formatting follows the active language"**: after `setLanguage('en')`, assert
   the number formatter used by the UI path yields the `en` rendering; after
   `setLanguage('de')`, the `de` rendering.
10. Add test **"zero and negative values render without a leading minus for snow depth"**:
   assert `Math.max(0, -1)` renders as `0` (the UI clamps negative depths); document the
   clamping expectation.

Global invariants: no network; expectations derived from `Intl` output and dictionary keys.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { setLanguage, getLanguage, t } from '../js/i18n/i18n.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';

const SAMPLE_DATE = new Date('2026-12-08T07:30:00Z');
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-I18N-05 holds — numbers, dates and unit labels render
  per active language (German comma decimal, day-first dates).
- [ ] **Regression Assertion:** `npm test` stays green.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
