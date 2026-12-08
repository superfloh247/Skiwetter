# Task Spec: PLAN-04 - i18n infrastructure

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/i18n/i18n.js`
- **Prerequisites:** PLAN-01

## 2. Context Isolation Boundary

- **Inbound Signals:** `navigator.language`, localStorage key `ski-lang`, dictionary objects from `de.js`/`en.js`.
- **Outbound Signals:** `t(key, params)` string; `languageChanged` custom event on `document`; persisted selection.
- **Crucial Symbols to Reference:** `initI18n(deps)`, `t(key, params)`, `setLanguage(lang)`, `getLanguage()`, `detectLanguage(navigatorLanguage)`, `applyTranslations(root)`, `STORAGE_KEY = 'ski-lang'`.

## 3. Atomic Execution Instructions

1. Implement Segelwetter-pattern i18n: dictionaries imported lazily or passed in; `t(key, params)` does `{param}` interpolation; missing key → `console.warn` + returns key (completeness test T06 prevents raw keys in UI).
2. `detectLanguage(navLang)`: starts with `de` (case-insensitive) → `'de'`, else `'en'` (REQ-I18N-01).
3. `initI18n({ storage, navigator, document })`: persisted selection overrides detection; if none, detect and persist.
4. `setLanguage(lang)`: persists, updates `<html lang>`, dispatches `languageChanged` event; UI re-renders without reload (REQ-I18N-01).
5. `applyTranslations(root)`: replaces `data-i18n` (textContent), `data-i18n-aria` (aria-label), `data-i18n-title` (title) attributes.
6. Injectable dependencies for tests (storage, navigator, document).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function initI18n({ storage, navigator: nav, document: doc }) { /* ... */ }
export function t(key, params) { /* ... */ }
export function setLanguage(lang) { /* ... */ }
export function getLanguage() { /* ... */ }
export function detectLanguage(navLang) { /* ... */ }
export function applyTranslations(root) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/i18n/i18n.js`
- [ ] **Behavioral Assertion:** Unit-testable: detection de/en, persistence override, interpolation, event dispatch (covered by T06/T33).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/i18n/i18n.js` following the Segelwetter pattern with injectable dependencies. Exports: `STORAGE_KEY = 'ski-lang'`, `SUPPORTED_LANGUAGES`, `DEFAULT_LANGUAGE`, `detectLanguage(navLang)` (German-prefixed → 'de', else 'en'), `initI18n({storage, navigator, document, dictionaries})` (persisted selection overrides detection; otherwise detection runs and is persisted; sets `<html lang>`), `setLanguage(lang)` (persists, updates `<html lang>`, dispatches `languageChanged` CustomEvent on document for reload-free re-render), `getLanguage()`, `t(key, params)` with `{param}` interpolation via `replaceAll` and console.warn + key-return on missing keys, `applyTranslations(root)` handling `data-i18n`/`data-i18n-aria`/`data-i18n-title`, and `registerDictionaries(dicts)`. All storage access is wrapped in try/catch for private-mode resilience.
- **Terminal & Test Outputs:**

```text
$ node --check js/i18n/i18n.js
OK
```

- **Discovered Anomalies/Edge Cases:** None. Behavioral coverage (detection, persistence override, interpolation, event dispatch) is deferred to the dedicated test tasks as specified.