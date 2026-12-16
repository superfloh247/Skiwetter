# Task Spec: PLAN-36.3 - Manual browser verification at the fixed coordinate

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(serving the repository root and verifying the app in the browser)_
- **Target File:** `index.html` (verification target; fix only defects this check exposes)
- **Prerequisites:** PLAN-36.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** a locally served copy of the app (static file server), the
  fixed test coordinate 47.14550, 9.75989, both themes, both languages, a mobile viewport,
  and the browser tooling available in this environment (page open/screenshot/read/click).
- **Outbound Signals (Outputs):** a recorded manual-verification log in section 6 stating what
  was checked, what passed and what could not be checked in this environment.
- **Crucial Symbols to Reference:** `TEST_COORDINATE` value `47.14550, 9.75989`,
  `data-theme`, `lang`, `#about`, `localStorage` keys.

## 3. Atomic Execution Instructions

1. Serve the repository root with a static server (e.g. `python3 -m http.server`) and open the
   app through a browser available in this environment; if no browser is available, state that
   honestly in section 6 and rely on the automated DOM-injection tests instead.
2. Verify at the fixed coordinate: the picker map loads, a tap selects the coordinate, the
   candidate dialog appears with the derived name, and adding the favorite produces station
   cards with elevations.
3. Verify the detail view: 7 day rows, morning/afternoon icons, fresh snow 24 h/72 h, freezing
   level labelled as freezing level, snow depth with a source label and a "Stand" timestamp.
4. Verify both themes: the header button cycles auto → light → dark, the palette changes, and
   the choice survives a reload.
5. Verify both languages: switching updates all labels, `<html lang>` changes, and the choice
   survives a reload.
6. Verify offline behaviour: with the app shell cached, a reload without network still renders
   the shell and shows cached data with an "as of" label.
7. Verify a mobile viewport (375×667): no horizontal overflow, safe-area padding present, tap
   targets ≥ 44 px.
8. Verify the footer and about section show all attributions in both languages and the Ko-fi
   link points to the configured URL.
9. Record every check as pass/fail/not-verifiable with the observed evidence; do not claim a
   pass for something not actually observed.

Global invariants: honest manual log; no feature additions.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
python3 -m http.server 8000   # then open http://localhost:8000/
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` stays green after any defect fix
- [ ] **Behavioral Assertion:** section 6 lists each manual check with its observed result

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
