# Task Spec: PLAN-35.5 - CI verification and README consistency

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(running the CI pipeline locally and reconciling README commands)_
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

- [ ] **Automated Test Run:** the full local CI pipeline exits 0
- [ ] **Behavioral Assertion:** YAML parses; no secrets; no live trigger in CI; no plan
  references in `.github/` or `scripts/`.
- [ ] **Regression Assertion:** `npm test` green; `README.md` commands match reality.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
