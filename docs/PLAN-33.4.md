# Task Spec: PLAN-33.4 - i18n behaviour tests (detection, override, interpolation, events)

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `tests/ui.test.js` (append the i18n behaviour tests)
- **Prerequisites:** PLAN-31.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `makeFakeStorage()`, `makeFakeDocument()`, a
  navigator-like object with `language`, the `de` and `en` dictionaries.
- **Outbound Signals (Outputs):** `node:test` cases asserting language detection, persisted
  override, interpolation, missing-key handling, `applyTranslations` and the
  `languageChanged` event; no production code changes.
- **Crucial Symbols to Reference:** `STORAGE_KEY`, `SUPPORTED_LANGUAGES`,
  `DEFAULT_LANGUAGE`, `detectLanguage`, `initI18n`, `setLanguage`, `getLanguage`, `t`,
  `applyTranslations`, `registerDictionaries`, `makeFakeStorage`, `makeFakeDocument`.

## 3. Atomic Execution Instructions

1. Append an i18n-behaviour section to `tests/ui.test.js` importing `../js/i18n/i18n.js`
   and both dictionaries.
2. Add test **"detectLanguage maps German variants to de"**: assert `'de'` for `de`,
   `de-AT`, `de-DE`, `DE-at`; assert `'en'` for `en-US`, `fr`, `it`, `''`, `undefined`.
3. Add test **"initI18n persists the detected language"**: empty storage with
   `navigator.language = 'en-US'`; assert `getLanguage() === 'en'` and
   `storage.getItem(STORAGE_KEY) === 'en'`.
4. Add test **"a persisted selection overrides detection"**: prefill storage with `'de'`
   while the navigator reports `en-US`; assert `getLanguage() === 'de'`.
5. Add test **"an invalid persisted value falls back to detection"**: prefill `'xx'`;
   assert detection applies and the stored value is rewritten to the detected language.
6. Add test **"initI18n sets the html lang attribute"**: assert the fake document element
   carries `lang === 'de'` (or `'en'`) after init.
7. Add test **"setLanguage persists, updates lang and dispatches languageChanged"**: call
   `setLanguage('en')`; assert storage updated, `lang` attribute updated, and exactly one
   event named `languageChanged` recorded with `detail.language === 'en'`.
8. Add test **"setLanguage ignores unsupported languages"**: `setLanguage('fr')` leaves the
   language and storage unchanged and dispatches no event.
9. Add test **"t interpolates named parameters"**: pick a dictionary key containing
   `{...}` placeholders (find one from `de.js`), call `t(key, { name: 'X' })` and assert the
   placeholder is replaced in both languages.
10. Add test **"t returns the key and warns for missing keys"**: call `t('no.such.key')`;
   assert the return value is the key itself and that a warning is emitted (capture
   `console.warn` temporarily).
11. Add test **"t follows the active language"**: assert the same key yields the `de` value
   and then the `en` value after `setLanguage('en')`.
12. Add test **"applyTranslations fills text, aria-label and title"**: build a fake root
    whose `querySelectorAll` returns nodes carrying `data-i18n`, `data-i18n-aria` and
    `data-i18n-title`; assert `textContent`, `aria-label` and `title` are set to the
    dictionary values for the active language.
13. Add test **"applyTranslations tolerates a missing or empty root"**: assert no throw for
    `null` and for a root without `querySelectorAll`.
14. Add test **"registerDictionaries swaps the active dictionary set"**: register a minimal
    `{ de: { 'x.y': 'DE' }, en: { 'x.y': 'EN' } }` and assert `t('x.y')` follows the
    language; restore the real dictionaries afterwards.
15. Add test **"storage failures do not break language selection"**: use a storage fake
    whose `getItem`/`setItem` throw; assert detection still applies and `setLanguage` does
    not throw.

Global invariants: no network; never assert literal dictionary text — always compare with
values read from `de.js`/`en.js`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
import { STORAGE_KEY, SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, detectLanguage, initI18n,
  setLanguage, getLanguage, t, applyTranslations, registerDictionaries } from '../js/i18n/i18n.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';

function i18nDeps({ navLang = 'de-AT', initial = {} } = {}) { /* -> { storage, navigator, document, dictionaries } */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [ ] **Behavioral Assertion:** REQ-I18N-01/02/03/04/05 hold — detection, persisted
  override, interpolation, missing-key visibility, attribute translation, change event.
- [ ] **Regression Assertion:** `npm test` stays green (the existing completeness suite in
  `tests/i18n.test.js` must remain green).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
