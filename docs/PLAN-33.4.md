# Task Spec: PLAN-33.4 - i18n behaviour tests (detection, override, interpolation, events)

_Subtask of Task 33 (registry: `docs/PLAN-33.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(i18n behaviour tests appended to `tests/ui.test.js`)_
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

- [x] **Automated Test Run:** `node --test tests/ui.test.js` and `npm test`
- [x] **Behavioral Assertion:** REQ-I18N-01/02/03/04/05 hold — detection, persisted
  override, interpolation, missing-key visibility, attribute translation, change event.
- [x] **Regression Assertion:** `npm test` stays green (the existing completeness suite in
  `tests/i18n.test.js` must remain green).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended an i18n-behaviour section to `tests/ui.test.js` (14 new `node:test` cases, no production
  code touched). The import from `js/i18n/i18n.js` was expanded to
  `DEFAULT_LANGUAGE`, `STORAGE_KEY`, `SUPPORTED_LANGUAGES`, `applyTranslations`, `detectLanguage`,
  `getLanguage`, `initI18n`, `registerDictionaries`, `setLanguage` and `t`. Because `i18n.js` keeps
  module-level state (`currentLanguage`, `dictionaries`, `deps`) that the earlier theme/PTR/iOS-hint
  suites depend on, every scenario runs inside a `withI18n({ navLang, initial, storage, doc }, run)`
  wrapper: it calls `initI18n` with fresh `makeFakeStorage()`/`makeFakeDocument()` deps, executes the
  assertions, and in a `finally` block restores the real dictionaries and re-initialises the module
  with the language captured from `getLanguage()` before the scenario — so state cannot leak into
  later tests regardless of an assertion failure. A second helper, `captureWarnings(run)`, swaps
  `console.warn` for a collector and returns `{ value, warnings }`. A third helper,
  `interpolatableKey()`, discovers a dictionary key that carries exactly one `{placeholder}` and
  whose German and English strings differ, so interpolation is asserted against values read from
  `de.js`/`en.js` rather than copied text. Coverage: `detectLanguage` for `de`, `de-AT`, `de-DE`,
  `DE-at`, `de-CH` and for `en`, `en-US`, `fr`, `it`, `''`, `undefined`, `null`; persisted detection
  (`storage.getItem(STORAGE_KEY)`), persisted override, invalid stored value rewritten to the
  detected language, `<html lang>` set on init, `setLanguage` persisting + updating `lang` +
  dispatching exactly one `languageChanged` event with `detail.language`, unsupported languages
  leaving state untouched and dispatching nothing, interpolation in both languages, missing keys
  returning the raw key plus one warning naming the key, `t` following the active language,
  `applyTranslations` filling `textContent`/`aria-label`/`title` from `data-i18n`,
  `data-i18n-aria` and `data-i18n-title` (and leaving untagged nodes untouched, then re-applying
  after a language switch), tolerance for `null`/`undefined`/`{}`/empty-document roots,
  `registerDictionaries` swapping the dictionary set and restoring it, and storage whose
  `getItem`/`setItem` throw still yielding a working in-memory selection.
- **Terminal & Test Outputs:**

```text
$ node --test tests/ui.test.js
✔ detectLanguage maps German variants to de (0.052791ms)
✔ initI18n persists the detected language (0.117542ms)
✔ a persisted selection overrides detection (0.05725ms)
✔ an invalid persisted value falls back to detection (0.047833ms)
✔ initI18n sets the html lang attribute (0.076125ms)
✔ setLanguage persists, updates lang and dispatches languageChanged (0.122459ms)
✔ setLanguage ignores unsupported languages (0.048ms)
✔ t interpolates named parameters (0.224417ms)
✔ t returns the key and warns for missing keys (0.058041ms)
✔ t follows the active language (0.060125ms)
✔ applyTranslations fills text, aria-label and title (0.1705ms)
✔ applyTranslations tolerates a missing or empty root (0.113333ms)
✔ registerDictionaries swaps the active dictionary set (0.038958ms)
✔ storage failures do not break language selection (0.07675ms)
ℹ tests 48
ℹ suites 0
ℹ pass 48
ℹ fail 0
ℹ cancelled 0
ℹ todo 0
ℹ duration_ms 78.069625

$ npm test
ℹ tests 198
ℹ suites 0
ℹ pass 194
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 109.460708

$ grep -c "PLAN" tests/ui.test.js
0
```

- **Discovered Anomalies/Edge Cases:**
  1. **The interpolation key search initially chose a two-placeholder string.** The first version
     selected the first key whose German and English strings were identical and contained `{`, which
     turned out to be `favorites.forecastSummary` (`{temp} °C · {weather}`); the test then only
     checked the first placeholder and silently left `{weather}` in the output. The helper now
     counts placeholders with `matchAll(/\{(\w+)\}/g)` and requires exactly one in each language
     plus a German/English difference, which selects `favorites.lastUpdate` (`Stand: {time}` /
     `As of: {time}`) and asserts the full substituted string against `de[key].replaceAll(...)` and
     `en[key].replaceAll(...)`.
  2. **`i18n.js` holds module-level state shared across suites.** `initI18n` overwrites `deps` and
     `dictionaries`, and `setLanguage` mutates `currentLanguage`. Without restoring, the theme,
     PTR and iOS-hint suites (which translate through `t()`) would run in English or against the
     swapped dictionary. `withI18n` therefore restores dictionaries and language in a `finally`
     block; the `registerDictionaries` test does the same with its minimal `{ de: { 'x.y' }, en: … }`
     map.
  3. **`setLanguage` dispatches `CustomEvent`, which Node provides.** Node 24 exposes a global
     `CustomEvent`, so the fake document's `dispatchEvent` receives a real event object and
     `detail.language` is readable; no DOM polyfill was needed.
  4. **`applyTranslations` reads attributes, not classes.** The fake document's `querySelectorAll`
     supports `[attr]` selectors, so nodes must be attached to `document.body` to be found; nodes
     created but not appended are invisible to the translation pass. The test appends them and also
     verifies an untagged node stays empty.
  5. **`index.html` currently carries no `data-i18n` attributes** (its text nodes are empty and the
     UI renders from JS). `applyTranslations` is therefore exercised through synthetic nodes rather
     than the real markup; the existing completeness test in `tests/i18n.test.js` still guards that
     the markup contains no literal user-visible text.
  6. **No production defects found in `js/i18n/i18n.js`.** Missing keys warn and return the raw key,
     storage failures are swallowed, and unsupported languages are rejected before any state change.
