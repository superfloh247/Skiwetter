# Task Spec: PLAN-34.7 - PWA-Installation, Sprachen und Themes section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(appended `## Als App installieren`, `## Sprachen` and `## Themes` to `README.md`)_
- **Target File:** `README.md` (append after `## Deployment auf GitHub Pages`)
- **Prerequisites:** PLAN-34.1, PLAN-34.6

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `manifest.webmanifest`, iOS meta tags in `index.html`,
  `js/ui/iosHint.js`, `js/ui/theme.js`, `js/i18n/i18n.js`, `js/ui/ptr.js`.
- **Outbound Signals (Outputs):** `README.md` sections `## Als App installieren`,
  `## Sprachen` and `## Themes` in German.
- **Crucial Symbols to Reference:** `DISMISS_KEY`, `THEME_MODES`, `THEME_STORAGE_KEY`,
  `SUPPORTED_LANGUAGES`, `DEFAULT_LANGUAGE`, `PTR_THRESHOLD_PX`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Als App installieren` in German:
   - Android/Chromium: browser menu → "Installieren"/"App hinzufügen".
   - iOS Safari: share button → "Zum Home-Bildschirm"; note that iOS shows no automatic
     install prompt, which is why the app displays a one-time hint banner that can be
     dismissed (dismissal is remembered).
   - Note that the installed app and Safari keep separate local storage on iOS.
2. Append an H2 section `## Sprachen` in German: German is the default, English is
   selectable via the header chips; the browser language is detected on first use and an
   explicit choice is persisted; all texts come from the two dictionaries, and the test
   suite verifies key parity.
3. Append an H2 section `## Themes` in German: three modes (auto, light, dark) cycled by the
   header button; `auto` follows the system setting immediately without a reload; the choice
   is persisted and applied before first paint to avoid a flash.
4. Mention pull-to-refresh in German as the refresh gesture on touch devices (works at the
   top of the list; animations degrade under `prefers-reduced-motion`).
5. Keep every statement verifiable against the modules listed in the boundary.

Global invariants: German prose; no invented iOS behaviour beyond what `docs/API-RESEARCH.md`
documents.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Als App installieren

<German paragraphs for Android and iOS>

## Sprachen

<German paragraph>

## Themes

<German paragraph>
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` -> 221 tests, 217 pass, 0 fail, 4 skipped
- [X] **Behavioral Assertion:** README names `auto`, `light` and `dark`, matching
  `THEME_MODES = Object.freeze(['auto', 'light', 'dark'])`; README names `de`/`en` (`DE`/`EN`
  chips), matching `SUPPORTED_LANGUAGES = ['de', 'en']`; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Appended three H2 sections to `README.md` after
  `## Deployment auf GitHub Pages` (README grew from 252 to 292 lines): `## Als App
  installieren`, `## Sprachen` and `## Themes`, plus a closing paragraph about pull-to-refresh
  inside `## Themes`. Every statement was read out of the modules named in the context
  boundary rather than assumed. `## Als App installieren` describes the manifest fields as they
  are written (`display: standalone`, relative `start_url`/`scope`, the three icons including
  the maskable one), the Android/Chromium install path via the browser menu, and the iOS path:
  iOS has no `beforeinstallprompt`, so installation is Share → „Zum Home-Bildschirm“, and the
  app compensates with the one-time banner built by `initIosHint()` — shown only when
  `isIosSafari()` and `!isStandalone()` hold and the flag `DISMISS_KEY`
  (`ski-ios-hint-dismissed`) is unset, and the dismiss button writes `'1'` into
  `localStorage`. The separate-storage fact for Safari vs. the installed app is taken from
  `docs/API-RESEARCH.md` §8. `## Sprachen` states German as `DEFAULT_LANGUAGE`, English as the
  second entry of `SUPPORTED_LANGUAGES`, the header chips rendered from that list in
  `js/ui/app.js`, detection via `detectLanguage(navigator.language)` on first use, persistence
  under `STORAGE_KEY` (`ski-lang`), and the dictionary key-parity check performed by
  `tests/i18n.test.js`. `## Themes` names the three modes from `THEME_MODES`, the cycling
  through `cycleTheme()` on the header button, the immediate `auto` reaction to
  `prefers-color-scheme` via the media-query listener in `initTheme()`, persistence under
  `THEME_STORAGE_KEY` (`ski-theme`), and the inline script in `index.html` that sets
  `data-theme` before first paint. The pull-to-refresh paragraph states the gesture only at
  `scrollTop === 0`, the `PTR_THRESHOLD_PX = 80` threshold, and that under
  `prefers-reduced-motion: reduce` the animations are reduced — matching both the CSS media
  queries in `css/base.css`/`css/tokens.css` and the `reducedMotion()` branch in
  `resetIndicator()`. No other file was touched.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ npm test
✔ cache TTLs match the specification (0.022042ms)
✔ thresholds match the specification (0.034209ms)
✔ endpoint list is complete and HTTPS-only (0.061666ms)
✔ appVersion is a non-empty string (0.022084ms)
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 128.629542

$ grep -n "^## " README.md
12:## Projektübersicht
21:## Funktionen
42:## Technologie
55:## Architektur
120:## Datenquellen und APIs
139:## Datenschutz
184:## Lokale Entwicklung
197:## Tests
229:## Deployment auf GitHub Pages
254:## Als App installieren
273:## Sprachen
281:## Themes

$ grep -n "THEME_MODES = \|SUPPORTED_LANGUAGES = \|PTR_THRESHOLD_PX = \|DISMISS_KEY = \|STORAGE_KEY = \|THEME_STORAGE_KEY = " js/ui/theme.js js/i18n/i18n.js js/ui/ptr.js js/ui/iosHint.js
js/ui/theme.js:5:export const THEME_STORAGE_KEY = 'ski-theme';
js/ui/theme.js:6:export const THEME_MODES = Object.freeze(['auto', 'light', 'dark']);
js/i18n/i18n.js:12:export const STORAGE_KEY = 'ski-lang';
js/i18n/i18n.js:13:export const SUPPORTED_LANGUAGES = ['de', 'en'];
js/ui/ptr.js:8:export const PTR_THRESHOLD_PX = 80;
js/ui/iosHint.js:9:export const DISMISS_KEY = 'ski-ios-hint-dismissed';

$ grep -n "auto\`, \`light\` und \`dark\|DE\`/\`EN\|80 px\|ski-ios-hint-dismissed\|ski-lang\|ski-theme" README.md
173:- `ski-theme`: gewähltes Theme (`auto`, `light` oder `dark`).
174:- `ski-lang`: gewählte Sprache (`de` oder `en`).
177:- `ski-ios-hint-dismissed`: Merker, dass der iOS-Hinweis ausgeblendet wurde.
266:Status wird in `localStorage` unter `ski-ios-hint-dismissed` gespeichert und erscheint danach
276:(`DE`/`EN`). Beim ersten Start wird die Sprache aus der Browser-Sprache erkannt; die bewusste
277:Wahl wird in `localStorage` unter `ski-lang` gespeichert und beim nächsten Start wieder
286:`ski-theme` gespeichert. Ein Inline-Skript in `index.html` setzt das Theme **vor dem ersten
290:(`scrollTop` = 0) löst über die Schwelle von 80 px eine vollständige Aktualisierung aus. Unter
```

- **Discovered Anomalies/Edge Cases:** The spec asks for "animations degrade under
  `prefers-reduced-motion`". The implementation does two different things: the CSS media query
  in `css/base.css` disables every animation/transition globally and `css/tokens.css` sets the
  transition tokens to `0ms`, while `js/ui/ptr.js` skips the `resetting` class in
  `resetIndicator()` and snaps the indicator to `0px` directly. The README wording ("werden die
  Zug-Animationen reduziert") covers both without claiming a specific mechanism. The iOS hint
  banner is not shown on iOS Chrome/Firefox/CriOS because `isIosSafari()` excludes those user
  agents — the README says "nur auf iOS Safari im Nicht-Standalone-Modus", which is exactly the
  predicate. The language chips render `lang.toUpperCase()`, so the README names them `DE`/`EN`
  rather than "Deutsch"/"Englisch". The separate Safari/installed-app storage claim is a
  documented platform limitation in `docs/API-RESEARCH.md` §8, not something observable in the
  code, so it is stated as a platform fact rather than an implementation detail. Pre-existing
  defects noted but not touched (out of this subtask's scope): `js/ui/ptr.js` toggles classes
  (`active`, `past-threshold`, `refreshing`, `done`, `failed`, `resetting`) that `css/components.css`
  does not style, and `window.__skiLocale` is read by `js/ui/detail.js` and `js/ui/favorites.js`
  but never assigned, so number/date formatting does not follow a manual language switch.
