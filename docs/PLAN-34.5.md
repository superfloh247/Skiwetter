# Task Spec: PLAN-34.5 - Lokale Entwicklung und Tests section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Lokale Entwicklung` and `## Tests` to `README.md`)_
- **Target File:** `README.md` (append after `## Datenschutz`)
- **Prerequisites:** PLAN-34.1, PLAN-31, PLAN-32, PLAN-33 (the real test files must exist so
  the commands documented here are truthful)

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `package.json` scripts, the existing test files
  (`tests/i18n.test.js`, `tests/core.test.js`, `tests/ui.test.js`,
  `tests/integration.test.js`), `tests/fixtures/`, the `SKI_LIVE_TESTS` opt-in, the fact
  that a plain static server is enough to run the app.
- **Outbound Signals (Outputs):** `README.md` sections `## Lokale Entwicklung` and
  `## Tests` in German.
- **Crucial Symbols to Reference:** `npm test`, `node --test tests/*.test.js`,
  `SKI_LIVE_TESTS=1 npm test`, `node --check`, `tests/fixtures/`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Lokale Entwicklung` in German explaining that no build step is
   needed: open `index.html` with any static file server (e.g. `python3 -m http.server`) and
   visit the served URL; Node.js is only needed for the tests.
2. Append an H2 section `## Tests` in German documenting exactly:
   - `npm install` (installs nothing beyond the empty dependency set — state truthfully that
     the app has no runtime dependencies),
   - `npm test` runs the mocked suite with Node's built-in test runner,
   - `SKI_LIVE_TESTS=1 npm test` additionally runs the opt-in live integration tests against
     the real APIs at the fixed test coordinate 47.14550, 9.75989,
   - `node --check js/ui/app.js` style syntax checks for all app JS files,
   - the recorded fixtures in `tests/fixtures/` and that the regular suite never contacts
     public APIs.
3. State the fixed test coordinate in German and explain why it is used (a real ski area with
   sparse OSM data).
4. Do not document commands that do not exist (no `npm run build`, no lint script).

Global invariants: German prose; commands must be exactly as in `package.json`.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Lokale Entwicklung

<German paragraph>

## Tests

```bash
npm test
SKI_LIVE_TESTS=1 npm test
```
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` passes and `SKI_LIVE_TESTS=1 npm test` is documented
  with its real outcome
- [ ] **Behavioral Assertion:** every command in the section exists in `package.json` or is a
  plain Node invocation; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
