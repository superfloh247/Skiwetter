# Task Spec: PLAN-34.9 - README verification (German-only, factual accuracy, no plan references)

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(verifying README.md: German-only prose, factual accuracy, no plan references)_
- **Target File:** `README.md` (verification only; fix only README wording errors)
- **Prerequisites:** PLAN-34.1, PLAN-34.2, PLAN-34.3, PLAN-34.4, PLAN-34.5, PLAN-34.6,
  PLAN-34.7, PLAN-34.8

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the completed `README.md`, `js/config.js`, `package.json`,
  `docs/API-RESEARCH.md`, the repository tree, `vendor/leaflet/LICENSE`, `fonts/OFL.txt`.
- **Outbound Signals (Outputs):** a verified README; a verification log in section 6. No
  production code changes.
- **Crucial Symbols to Reference:** `grep`, `CONFIG.kofiUrl`, `CONFIG.ttl`,
  `SUPPORTED_LANGUAGES`, `THEME_MODES`.

## 3. Atomic Execution Instructions

1. Verify the README is written in German: run
   `grep -cE "[äöüÄÖÜß]" README.md` and confirm a substantial count; then scan the headings
   (`grep -n "^#" README.md`) and confirm every heading is German.
2. Verify no English prose paragraphs remain (technical terms, API names, commands and URLs
   are allowed).
3. Verify factual accuracy:
   - every path mentioned in the README exists (`ls`),
   - every command mentioned exists in `package.json` or is a valid Node invocation,
   - every TTL number equals `CONFIG.ttl`,
   - every endpoint mentioned equals `CONFIG.endpoints`,
   - the Ko-fi URL equals `CONFIG.kofiUrl`,
   - the theme modes equal `THEME_MODES` and the languages equal `SUPPORTED_LANGUAGES`,
   - the Leaflet version mentioned equals the vendored file's version.
4. Verify no planning references: `grep -c "PLAN-" README.md` prints `0` and
   `grep -c "docs/PLAN" README.md` prints `0`.
5. Verify the README contains no fabricated feature, data source or licence.
6. Run `npm test` and confirm the suite is still green.
7. Record the verification commands and their real output in section 6.

Global invariants: verification only; fix README wording, never the implementation.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
grep -cE "[äöüÄÖÜß]" README.md
grep -n "^#" README.md
grep -c "PLAN-" README.md
grep -n "ko-fi.com/florian500" README.md
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (all green)
- [ ] **Behavioral Assertion:** German-only headings and prose; `grep -c "PLAN-" README.md`
  prints `0`; all referenced paths and commands exist.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
