# Task Spec: PLAN-35.5 - CI verification and README consistency

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(local CI pipeline verified, README reconciled with the real scripts and workflows)_
- **Target File:** `.github/workflows/ci.yml` (verification only; fix workflow/script errors)
- **Prerequisites:** PLAN-35.1, PLAN-35.2, PLAN-35.3, PLAN-35.4, PLAN-34.5

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `.github/workflows/ci.yml`, `.github/workflows/live-tests.yml`,
  `scripts/check-assets.mjs`, `package.json`, `package-lock.json`, `README.md`, `.nojekyll`.
- **Outbound Signals (Outputs):** a verified CI setup and a README that documents exactly the
  commands CI runs. Verification log in section 6.
- **Crucial Symbols to Reference:** `npm ci`, `npm test`, `npm run check-assets`,
  `node --check`, `workflow_dispatch`, `actions/upload-pages-artifact@v3`,
  `actions/deploy-pages@v4`.

## 3. Atomic Execution Instructions

1. Run the full CI pipeline locally in the same order the workflow uses:
   `npm ci` → `npm test` → `node --check` over every app JS file and `sw.js` →
   `npm run check-assets` → confirm `.nojekyll` exists. Record the real output.
2. Validate both workflow YAML files (parse them and assert the job/step structure matches the
   intended steps).
3. Assert the default CI workflow contains no live-API trigger:
   `grep -c "SKI_LIVE_TESTS" .github/workflows/ci.yml` prints `0`.
4. Assert the live workflow has no `push` or `pull_request` trigger.
5. Assert no workflow references secrets: `grep -c "secrets\." .github/workflows/*.yml` prints
   `0`.
6. Assert no workflow or script references planning files:
   `grep -rc "PLAN-" .github scripts` prints `0` matches.
7. Cross-check `README.md`: every command documented in the README must exist in
   `package.json` or be a valid Node invocation, and the README must mention the CI pipeline
   only if it actually exists (it does after this task).
8. If `npm ci` fails because the lockfile is missing or inconsistent, fix the lockfile
   (`npm install --package-lock-only`) — never change app code.
9. Record in section 6 whether GitHub Pages deployment was actually enabled and verified
   (repository settings outside the workflow); if it cannot be verified from this
   environment, state that honestly.

Global invariants: verification only; honest reporting of anything that cannot be verified.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
npm ci
npm test
node --check sw.js
npm run check-assets
grep -c "SKI_LIVE_TESTS" .github/workflows/ci.yml
grep -c "secrets\." .github/workflows/ci.yml
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm ci` (exit 0, no packages installed), `npm test` (217 pass / 4 skipped / 0 fail),
  `node --check` over 24 `js/**/*.js` files plus `sw.js` (exit 0), `npm run check-assets`
  (`asset check ok (49 paths verified)`), `test -f .nojekyll` — all exit 0.
- [X] **Behavioral Assertion:** both workflows parse; `ci.yml` triggers are
  `{"push":{"branches":["main"]},"pull_request":{"branches":["main"]}}` with jobs `build` (7 steps)
  and `deploy` (`needs: build`, `if: github.ref == 'refs/heads/main'`,
  `permissions: {pages: write, id-token: write}`, `environment: github-pages`, 3 steps);
  `live-tests.yml` triggers are exactly `"workflow_dispatch"`. `grep -c "SKI_LIVE_TESTS" ci.yml`
  → 0, `grep -c "secrets\." *.yml` → 0 for both files, `grep -rc "PLAN-" .github scripts` → 0.
- [X] **Regression Assertion:** `npm test` green; every command documented in README bash fences is
  backed by `package.json` (`test`, `check-assets`) or is a valid Node/shell invocation — the
  check reports 0 unsupported commands, and README contains 0 references to planning files.

- **Implementation Details:**
  Ran the CI pipeline locally in the exact order `ci.yml` declares it — `npm ci`, `npm test`,
  `node --check` over every `js/**/*.js` file and `sw.js`, `npm run check-assets`,
  `test -f .nojekyll` — and captured the real output below. Both workflow files were parsed with
  js-yaml (installed outside the repository in `/tmp/yamlcheck`, so the project stays
  dependency-free) and the parsed job/step structure was compared against the intended steps.
  The only implementation change was documentation: `README.md` claimed `package.json` knows only
  the `test` script, which stopped being true in Task 35.1. The `## Tests` section now documents
  `npm ci`, `npm test`, `npm run check-assets` and `SKI_LIVE_TESTS=1 npm test`, and the
  `## Deployment auf GitHub Pages` section gained a paragraph describing the two workflows exactly
  as they exist (`ci.yml` build steps in order, the `deploy` job gated on `main` after a green
  build using `upload-pages-artifact@v3` + `deploy-pages@v4` on the `github-pages` environment,
  and `live-tests.yml` as a manual-only dispatch) plus the required manual repository setting.
  No app code, script, or workflow logic was altered beyond the `runs-on` fix recorded in
  `docs/PLAN-35.4.md`.

- **Terminal & Test Outputs:**

```text
$ npm ci
up to date, audited 1 package in 282ms

found 0 vulnerabilities
exit=0

$ npm test
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 126.213375

$ for f in $(find js -name '*.js') sw.js; do node --check "$f"; done
checked 24 js files + sw.js, exit=0

$ npm run check-assets --silent
asset check ok (49 paths verified)
exit=0

$ test -f .nojekyll && echo ".nojekyll present"
.nojekyll present

$ node -e "... parse both workflows with js-yaml"
.github/workflows/ci.yml | on: {"push":{"branches":["main"]},"pull_request":{"branches":["main"]}} | permissions: {"contents":"read"} | jobs: build,deploy
   build runs-on: ubuntu-latest needs: null if: null permissions: null steps: actions/checkout@v4 | actions/setup-node@v4 | Install (the app has no runtime dependencies) | Unit and integration tests (mocked fixtures only) | Syntax check every app module | Verify every referenced asset exists | Verify Pages is not Jekyll-processed
   deploy runs-on: ubuntu-latest needs: build if: github.ref == 'refs/heads/main' permissions: {"pages":"write","id-token":"write"} environment: github-pages steps: actions/checkout@v4 | actions/upload-pages-artifact@v3 | actions/deploy-pages@v4
.github/workflows/live-tests.yml | on: "workflow_dispatch" | permissions: {"contents":"read"} | jobs: live
   live runs-on: ubuntu-latest steps: actions/checkout@v4 | actions/setup-node@v4 | npm ci | SKI_LIVE_TESTS=1 npm test

$ echo "SKI_LIVE_TESTS in ci.yml: $(grep -c 'SKI_LIVE_TESTS' .github/workflows/ci.yml)"
SKI_LIVE_TESTS in ci.yml: 0
$ echo "secrets. in workflows: $(grep -c 'secrets\.' .github/workflows/*.yml)"
secrets. in workflows: .github/workflows/ci.yml:0 .github/workflows/live-tests.yml:0
$ echo "workflow_dispatch in live-tests.yml: $(grep -c 'workflow_dispatch' .github/workflows/live-tests.yml)"
workflow_dispatch in live-tests.yml: 1
$ echo "push/pull_request in live-tests.yml: $(grep -c 'push:\|pull_request:' .github/workflows/live-tests.yml)"
push/pull_request in live-tests.yml: 0
$ echo "PLAN- in .github+scripts: $(grep -rc 'PLAN-' .github scripts | awk '{s+=$2} END {print s}')"
PLAN- in .github+scripts: 0
$ echo "PLAN- in README: $(grep -c 'PLAN-' README.md)"
PLAN- in README: 0
$ test -d node_modules && echo yes || echo no
no
```

A Python cross-check of the README's bash fences against `package.json` reported
`commands not backed by package.json: []` for the documented commands
`python3 -m http.server 8000`, `npm ci`, `npm test`, `npm run check-assets`,
`SKI_LIVE_TESTS=1 npm test` and the `node --check` loop.

- **Discovered Anomalies/Edge Cases:**
  * **GitHub Pages deployment is NOT enabled or verified from this environment.** The workflow is
    correct and parses, but publishing requires the repository setting Pages → Source →
    **"GitHub Actions"**, which lives outside the workflow and cannot be changed or observed here.
    Until that is set, the `deploy` job cannot publish; the `build` job runs and passes on its own.
    This is stated in `README.md` as a required manual step rather than presented as done.
  * The artifact upload (`upload-pages-artifact@v3`) and `deploy-pages@v4` only execute in the
    Actions runner, so neither can be exercised locally; nothing is claimed about their internal
    path filtering. Locally observable facts only: `node_modules` never exists (`npm ci` installs
    no packages) and no shipped code references `tests/` or `docs/`.
  * The README path cross-check lists `ci.yml` and `live-tests.yml` among inline-code tokens that
    do not resolve as repository-root paths. They are workflow file *names* inside the
    `.github/workflows/` directory, not paths, so this is intentional; the real files exist and
    parse.
  * `grep -c "secrets\."` reports per-file counts; both files are 0. The word "secrets" appears in
    a `ci.yml` comment as "no secrets are configured", which is a statement about the absence of
    credentials, not a reference to the `secrets` context.
  * Live tests remain unexecuted in this verification (they hit public APIs and take ~215 s with
    intermittent Overpass skips); the default mocked suite is what CI runs, and it is green.
