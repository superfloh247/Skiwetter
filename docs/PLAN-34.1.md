# Task Spec: PLAN-34.1 - README skeleton, Projektübersicht and Funktionen

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open _(target file `README.md` does not exist)_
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

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite must stay green)
- [ ] **Behavioral Assertion:** `grep -c "PLAN-" README.md` prints `0`; every listed feature
  exists in `js/` (spot-check by grepping the module names).

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
