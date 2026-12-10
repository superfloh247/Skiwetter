# Task Spec: PLAN-26.2 - Header: title, language chips, theme toggle, refresh button

_Subtask of Task 26 (registry: `docs/PLAN-26.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(automated checks pass; manual browser assertion pending)_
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

- [X] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** manual check in a static server: chips switch language, theme toggle cycles auto→light→dark, refresh button triggers a refresh and re-render. _(manual browser check pending; not executed in this environment)_

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Extended `js/ui/app.js` with `renderHeader(container)`,
  which fills `header.app-header`: an `h1` with `t('app.title')`; one `.chip` button
  per `SUPPORTED_LANGUAGES` entry (label = uppercased language code, `aria-pressed`
  reflecting `getLanguage()`, click calls `setLanguage(lang)` so the 26.1
  `languageChanged` listener re-renders header + screen); a theme toggle button
  labeled `t('theme.' + getTheme())` whose click calls `cycleTheme()` and re-renders
  the header; and a refresh button with `aria-label` `t('a11y.refresh')` whose click
  calls `refreshAll(state.favorites)` and re-renders the current screen via `render()`
  in a `.finally()` when the promise settles (REQ-PTR-02). `initApp()` now keeps the
  header reference from `buildShell()` and calls `renderHeader(header)` before the
  initial `render()`. New imports: `getTheme`/`cycleTheme` (theme.js),
  `getLanguage`/`setLanguage`/`SUPPORTED_LANGUAGES`/`t` (i18n.js), `refreshAll`
  (core/refresh.js). All strings go through `t(key)`; DOM is built exclusively with
  `createElement`/`textContent`, no `innerHTML`.

- **Terminal & Test Outputs:**

```text
$ node --check js/ui/app.js
SYNTAX OK

$ npm test
> skiwetter@1.0.0 test
> node --test tests/*.test.js

i18n: 78 key(s) not yet referenced in app sources
✔ de and en have identical key sets (1.42975ms)
✔ no empty or whitespace-only values in either dictionary (0.248417ms)
✔ every dictionary key is referenced in app sources (12.291584ms)
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS (0.823208ms)
✔ index.html has no literal user-visible text outside data-i18n mechanism (0.19425ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 81.198208
```

- **Discovered Anomalies/Edge Cases:** The i18n suite lists `theme.label` among the
  unused keys because the spec's inbound-signal list mentions it but the atomic
  instructions define no element for it; adding an aria-label for the language group
  would have misused the key semantically, so it was left for a later subtask that
  needs it. The refresh button currently has no visible glyph (icon work belongs to
  later tasks); it is accessible via its `aria-label`. The manual behavioral
  assertion (static-server browser check) was not executed in this environment and
  remains unchecked.