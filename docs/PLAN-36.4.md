# Task Spec: PLAN-36.4 - iOS-specific behaviours documented as unverifiable

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(iOS behaviours enumerated and documented as unverifiable; README gained a German subsection)_
- **Target File:** `README.md` (append a short German subsection if any behaviour is missing
  from the documentation)
- **Prerequisites:** PLAN-34.7, PLAN-34.8, PLAN-36.3

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `docs/API-RESEARCH.md` §8 (iOS PWA limits), the iOS hint
  module, the manifest, the README sections already written.
- **Outbound Signals (Outputs):** a documented list of iOS behaviours that cannot be verified
  in this environment, recorded in section 6; optionally one German README subsection.
- **Crucial Symbols to Reference:** `DISMISS_KEY`, `isIosSafari`, `isStandalone`,
  `apple-mobile-web-app-capable`, `viewport-fit=cover`.

## 3. Atomic Execution Instructions

1. Enumerate the iOS behaviours that cannot be verified without an iOS device:
   - `apple-touch-icon` rendering and home-screen launch,
   - absence of `beforeinstallprompt` on iOS,
   - separate `localStorage` between Safari and the installed app,
   - storage eviction after roughly a week of non-use,
   - no native pull-to-refresh in standalone mode (the custom gesture is the substitute),
   - safe-area insets on devices with a notch,
   - status-bar style behaviour.
2. Confirm each of these is already documented in the README (sections on installation,
   privacy and known limitations). If any is missing, add a short German subsection to
   `README.md` stating it as documented platform behaviour, not as a verified result.
3. Record in section 6 exactly which behaviours are documented and which remain unverifiable,
   and state that no iOS device was available for testing (if true).
4. Do not claim any iOS behaviour as tested.

Global invariants: German prose in the README; honest unverifiable reporting.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
### iOS: nicht verifizierbares Verhalten

<German bullet list>
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [X] **Behavioral Assertion:** `grep -c "PLAN-" README.md` prints `0`; each listed iOS item
  appears in `docs/API-RESEARCH.md` §8.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Documentation-only subtask; no production code was touched.
  The seven iOS behaviours listed in §3 were diffed against the existing documentation.
  Four were already covered in `README.md`: absence of `beforeinstallprompt` plus the manual
  Share → „Zum Home-Bildschirm“ hint banner (`ski-ios-hint-dismissed`, `js/ui/iosHint.js`
  with `isIosSafari`/`isStandalone`/`DISMISS_KEY`), separate `localStorage` between Safari and
  the installed app (installation section and privacy section), storage eviction after roughly
  a week of non-use (privacy section and „Bekannte Grenzen“), and the missing native
  pull-to-refresh in standalone mode with the custom gesture as substitute (feature list and
  „Bekannte Grenzen“). Three were **not** documented anywhere: the `apple-touch-icon`
  rendering/home-screen launch, the safe-area insets on notch devices, and the status-bar
  style. `README.md` therefore gained a new German subsection
  `### iOS: nicht verifizierbares Verhalten` (inserted between the iOS installation/privacy
  paragraphs and the „Sprachen“ section) with one bullet per behaviour, each explicitly framed
  as documented platform behaviour and stating that no iOS device or simulator was available,
  so only the manifest, `index.html` meta tags and stylesheet rules were inspected. The
  safe-area bullet was written from the actual code rather than assumed: the insets are read
  as tokens `--safe-top/-right/-bottom/-left` from `env(safe-area-inset-*)` in
  `css/tokens.css:62-65` and applied to the body (`css/base.css:32-35`), header
  (`css/base.css:79`), footer (`css/components.css:382`), dialogs
  (`css/components.css:482`) and the iOS hint banner (`css/components.css:459`); the
  pull-to-refresh indicator (`js/ui/ptr.js`, `.ptr-indicator` at `css/components.css:404`)
  sits inside the padded body, so the README says that rather than claiming a direct inset.
  `docs/API-RESEARCH.md` §8 was extended with the three missing items plus a closing bullet
  stating that none of the iOS behaviours were tested here. Nothing in either file claims a
  verified iOS result.
- **Terminal & Test Outputs:**

```text
$ npm test
ℹ tests 231
ℹ pass 227
ℹ fail 0
ℹ skipped 4

$ grep -c "PLAN-" README.md
0
$ grep -c "PLAN-" docs/API-RESEARCH.md
0
$ awk '/^## 8\./,/^## 9\./' docs/API-RESEARCH.md | grep -c "^-"
9
$ grep -rn -- "--safe-" css/ | head
css/tokens.css:62:  --safe-top: env(safe-area-inset-top, 0px);
css/tokens.css:63:  --safe-right: env(safe-area-inset-right, 0px);
css/tokens.css:64:  --safe-bottom: env(safe-area-inset-bottom, 0px);
css/tokens.css:65:  --safe-left: env(safe-area-inset-left, 0px);
css/components.css:382:  padding-bottom: calc(var(--space-4) + var(--safe-bottom));
css/components.css:459:  bottom: calc(var(--space-4) + var(--safe-bottom));
css/components.css:482:  padding-bottom: calc(var(--space-4) + var(--safe-bottom));
css/base.css:32:  padding-top: var(--safe-top);
css/base.css:33:  padding-right: var(--safe-right);
css/base.css:34:  padding-bottom: var(--safe-bottom);
css/base.css:35:  padding-left: var(--safe-left);
css/base.css:79:  padding-top: calc(var(--space-4) + var(--safe-top));
$ grep -n "apple-touch-icon\|viewport-fit\|apple-mobile-web-app" index.html
5:  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
11:  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
13:  <meta name="apple-mobile-web-app-capable" content="yes">
14:  <meta name="apple-mobile-web-app-status-bar-style" content="default">
15:  <meta name="apple-mobile-web-app-title" content="Skiwetter">
```

No iOS device or iOS simulator was available in this environment, so none of the seven
behaviours could be exercised. Status per §3:

| iOS behaviour | Documented where | Verified? |
|---|---|---|
| `apple-touch-icon` rendering + home-screen launch | README new subsection; API-RESEARCH §8 | No — config only (`index.html:11`) |
| no `beforeinstallprompt` | README installation section; „Bekannte Grenzen“; API-RESEARCH §8 | No — hint banner logic unit-tested only |
| separate `localStorage` Safari vs installed app | README installation + privacy; „Bekannte Grenzen“; API-RESEARCH §8 | No |
| storage eviction after ~1 week | README privacy; „Bekannte Grenzen“; API-RESEARCH §8 | No |
| no native pull-to-refresh in standalone | README feature list; „Bekannte Grenzen“; API-RESEARCH §8 | Gesture itself unit-tested (`tests/ui.test.js`), iOS absence not |
| safe-area insets on notch devices | README new subsection; API-RESEARCH §8 | No — tokens resolve to `0px` in desktop Chromium |
| status-bar style | README new subsection; API-RESEARCH §8 | No — `default` declared in `index.html:14` only |

- **Discovered Anomalies/Edge Cases:** The plan assumed the README might already cover
  everything; it did not. `apple-touch-icon`, safe-area insets and the status-bar style were
  mentioned only in `docs/API-RESEARCH.md` (safe-area) or nowhere at all (icon, status bar),
  so the new subsection was required rather than optional. A second subtlety: the README
  previously implied that the pull-to-refresh area itself uses `env(safe-area-inset-*)`, but
  the grep shows `.ptr-indicator` has no inset of its own — it is only inside the body that is
  padded by `--safe-*`. The wording was corrected to describe the real layout instead of the
  intended one. The German prose was checked with an ASCII scan over the new subsection: the
  only non-ASCII characters are the German umlauts and the typographic quotes, no foreign
  language text. No iOS hardware or simulator exists in this environment, so the acceptance
  criterion "each listed iOS item appears in `docs/API-RESEARCH.md` §8" was verified by
  printing §8 rather than by running anything on iOS.
