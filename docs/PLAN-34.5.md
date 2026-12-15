# Task Spec: PLAN-34.5 - Lokale Entwicklung und Tests section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(Lokale Entwicklung and Tests sections appended; commands verified against package.json and real test runs)_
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

- [x] **Automated Test Run:** `npm test` passes and `SKI_LIVE_TESTS=1 npm test` is documented
  with its real outcome
- [x] **Behavioral Assertion:** every command in the section exists in `package.json` or is a
  plain Node invocation; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation

- **Implementation Details:** Appended `## Lokale Entwicklung` and `## Tests` to `README.md`
  after `## Datenschutz`. The development section states that no build step exists — any static
  file server serves the repository (`python3 -m http.server 8000`, then
  `http://localhost:8000/`) — and that Node.js is needed only for the tests; it also notes that
  the map and geolocation require HTTPS or `localhost`. The test section documents exactly the
  commands that exist: `npm install` (truthfully described as installing nothing, since
  `package.json` declares no dependencies or devDependencies and only the `test` script),
  `npm test` (= `node --test tests/*.test.js`) with the four suites and what each covers,
  `SKI_LIVE_TESTS=1 npm test` for the opt-in live API tests, and the plain Node syntax loop
  `for f in $(find js -name '*.js') sw.js; do node --check "$f"; done`. It names the recorded
  fixtures in `tests/fixtures/`, states that the regular suite never contacts public APIs and
  that a guard test asserts zero `fetch` calls, and explains the fixed test coordinate
  **47.14550, 9.75989** as a real ski area with sparse OpenStreetMap data, which exercises few
  station nodes, missing elevations and multiple candidate resorts. No `npm run build` or lint
  command is documented because neither exists.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ npm test
ℹ tests 221
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4

$ SKI_LIVE_TESTS=1 npm test
ℹ tests 221
ℹ pass 219
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ duration_ms 214747.618416

$ node -e "console.log(JSON.stringify(require('./package.json').scripts))"
{"test":"node --test tests/*.test.js"}

$ node -e "const p=require('./package.json'); console.log('dependencies:',JSON.stringify(p.dependencies||{}),'devDependencies:',JSON.stringify(p.devDependencies||{}))"
dependencies: {} devDependencies: {}
```

The live run's real outcome is 219 passing and 2 skipped tests: the four live tests execute,
and two of them skip on provider instability (`t.skip('Overpass instances unavailable —
provider instability')` in `tests/integration.test.js`) rather than failing. That is documented
in the README as an opt-in run against the real APIs, not as a guaranteed green run.

- **Discovered Anomalies/Edge Cases:**
  - `npm test` reports 4 skipped tests while `SKI_LIVE_TESTS=1 npm test` reports 2: the four
    live tests are skipped by the `LIVE_SKIP` gate in the default run, and with the opt-in
    enabled two of them still skip because the Overpass mirrors were unavailable at run time.
    The README therefore describes the live run as opt-in provider-dependent instead of
    promising a fixed count.
  - The live run took about 215 seconds (real network requests with retries and backoff), so it
    is documented as a separate command rather than part of the default verification.
  - German wording corrections applied while drafting: `nur den Skript` → `nur das Skript`, and
    the duplicated phrase „aufgezeichneten Antworten“ was rewritten so the fixture sentence
    reads naturally.
  - `python3 -m http.server` is an example command, not a repository script; it is presented as
    such, and the only documented repository command is `npm test`.
  - No application code was changed; the default suite stayed at 221 tests / 217 pass / 4
    skipped.
