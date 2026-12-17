# Task Spec: PLAN-36.4 - iOS-specific behaviours documented as unverifiable

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(documenting iOS behaviours that cannot be verified without an iOS device)_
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

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [ ] **Behavioral Assertion:** `grep -c "PLAN-" README.md` prints `0`; each listed iOS item
  appears in `docs/API-RESEARCH.md` §8.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
