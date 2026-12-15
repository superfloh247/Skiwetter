# Task Spec: PLAN-34.1 - README skeleton, Projektübersicht and Funktionen

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(README.md created: title, overview, Projektübersicht, Funktionen)_
- **Target File:** `README.md` (create the file with the first sections)
- **Prerequisites:** None within Task 34.

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the app's actual feature set as implemented in
  `js/ui/favorites.js`, `js/ui/detail.js`, `js/ui/picker.js`, `js/ui/dialog.js`,
  `js/ui/ptr.js`, `js/ui/theme.js`, `js/ui/iosHint.js`, `js/core/*`.
- **Outbound Signals (Outputs):** `README.md` containing the document title, a short
  overview paragraph, and a "Funktionen" bullet list.
- **Crucial Symbols to Reference:** none (documentation only).

## 3. Atomic Execution Instructions

1. Create `README.md` starting with the single H1 heading `# Skiwetter`.
2. Write a German overview paragraph (3–5 sentences) stating: static ski-weather web app,
   mobile-first, coordinate-based resort identification from OpenStreetMap, valley/mid/summit
   station detection, current snow depth, 7-day forecast per station elevation, persistent
   favorites, German and English, light/dark theme, installable PWA, hosted on GitHub Pages.
3. Add an H2 section `## Projektübersicht` with a short German paragraph describing the
   non-negotiables: no framework, no build step, no backend, no API keys, no accounts, no
   analytics or tracking, openly licensed data sources only, no fabricated data.
4. Add an H2 section `## Funktionen` with a German bullet list covering exactly the
   implemented features: coordinate selection via map and device location, resort
   identification with candidate confirmation dialog, station detection with manual
   correction, snow depth with source labelling (gemessen/analysiert/modelliert) and
   staleness ("Stand"), fresh snow over 24 h and 72 h, 7-day forecast per elevation with
   morning/afternoon conditions, freezing level labelled as freezing level (not snow line),
   favorites list with manual reordering and renaming, pull-to-refresh, offline operation
   via service worker, theme switching, language switching, iOS install hint.
5. Do not mention planned-but-unimplemented features (no resort name search, no export/import,
   no lift opening status, no accounts, no multi-country beyond Austria).
6. Keep the file free of any reference to planning files or task IDs.

Global invariants: German prose; factual claims must be verifiable against the code.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
# Skiwetter

<overview paragraph, German>

## Projektübersicht

<non-negotiables paragraph, German>

## Funktionen

- <feature bullets, German>
```

## 5. Local Verification & Acceptance Criteria

- [x] **Automated Test Run:** `npm test` (documentation-only change; suite must stay green)
- [x] **Behavioral Assertion:** `grep -c "PLAN-" README.md` prints `0`; every listed feature
  exists in `js/` (spot-check by grepping the module names).

## 6. Execution Results & Documentation

- **Implementation Details:** Created `README.md` with the required structure: a single H1
  `# Skiwetter`, a five-sentence German overview (static mobile-first ski-weather app,
  coordinate-based resort identification from OpenStreetMap, valley/mid/summit detection,
  current snow depth with source, 7-day forecast per station elevation, persistent favorites,
  DE/EN, light/dark, installable PWA, GitHub Pages hosting), an H2 `## Projektübersicht`
  paragraph stating the non-negotiables (no framework, no build step, no backend, no accounts,
  no analytics or tracking, openly licensed sources only, no fabricated data — missing data is
  shown as „Keine Daten“), and an H2 `## Funktionen` bullet list with the twelve implemented
  features. Every claim was verified against the code before writing: map + geolocation
  selection in `js/ui/picker.js` (`initMap`, `navigator.geolocation.getCurrentPosition`),
  candidate confirmation in `js/ui/dialog.js` (`chooseCandidate`), manual coordinate correction
  (`editStationCoords`), source labelling through `SOURCE_LABELS` in `js/core/snow.js`
  (`snow.source.synop` = „Messstation“, `snow.source.snowgrid` = „SNOWGRID-CL“,
  `snow.source.openMeteo` = „Open-Meteo“), the 24 h/72 h fresh-snow windows in
  `js/core/forecast.js`, the distinct `forecast.freezingLevel` („Nullgradgrenze“) label in
  `js/ui/detail.js`, favorites reordering and renaming in `js/core/store.js`
  (`reorderFavorites`, `renameFavorite`), pull-to-refresh in `js/ui/ptr.js`, the versioned
  app-shell cache in `sw.js`, theme modes auto/light/dark in `js/ui/theme.js`, language
  switching in `js/i18n/i18n.js`, and the iOS hint in `js/ui/iosHint.js`. Planned-but-unimplemented
  features (resort name search, export/import, lift status, accounts, multi-country) are not
  mentioned.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ grep -ci "plan" README.md
0

$ grep -nE "\b(the|and|with|for|from|is|of)\b" README.md
no English function words

$ npm test
ℹ tests 221
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
```

- **Discovered Anomalies/Edge Cases:**
  - The overview sentence from the spec ("static ski-weather web app, mobile-first, …") first
    rendered as an ungrammatical German fragment (`Skiwetter bewusst ohne Framework …`); the
    verb `ist` was added so both the overview and the `Projektübersicht` paragraph are complete
    sentences.
  - The source label for measured snow is the dictionary key `snow.source.synop` with the value
    „Messstation“, not „SYNOP“; the README therefore says „gemessen (Messstation)“ to match the
    text the UI actually shows.
  - `index.html` has no `data-i18n` attributes (all UI text is rendered from JS), so the README
    describes language switching as a runtime feature rather than a markup mechanism.
  - No application code was changed; the suite stayed at 221 tests / 217 pass / 4 skipped.
