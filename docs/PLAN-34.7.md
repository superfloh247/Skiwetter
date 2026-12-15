# Task Spec: PLAN-34.7 - PWA-Installation, Sprachen und Themes section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Als App installieren`, `## Sprachen` and `## Themes` to `README.md`)_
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

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [ ] **Behavioral Assertion:** the theme modes named in the README equal `THEME_MODES`; the
  languages named equal `SUPPORTED_LANGUAGES`; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
