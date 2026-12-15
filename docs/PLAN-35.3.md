# Task Spec: PLAN-35.3 - GitHub Pages deploy job in the CI workflow

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(appended the Pages deploy job to `.github/workflows/ci.yml`)_
- **Target File:** `.github/workflows/ci.yml` (append the Pages jobs)
- **Prerequisites:** PLAN-35.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the existing `build` job, repository root content,
  `.nojekyll`, GitHub Pages "deploy from branch/workflow" configuration.
- **Outbound Signals (Outputs):** a `pages-deploy` job that uploads the repository root as the
  Pages artifact only after the verification job succeeds.
- **Crucial Symbols to Reference:** `actions/upload-pages-artifact@v3`,
  `actions/deploy-pages@v4`, `needs: build`, `environment: github-pages`,
  `permissions: pages: write`, `deploy-pages`.

## 3. Atomic Execution Instructions

1. Append to `.github/workflows/ci.yml` a job `deploy` with:
   - `needs: build`
   - `permissions: { pages: write, id-token: write }`
   - `environment: github-pages`
   - steps: `actions/checkout@v4`,
     `actions/upload-pages-artifact@v3` with the repository root as the path (excluding
     nothing — non-app directories are inert on Pages),
     `actions/deploy-pages@v4`
   - a `if: github.ref == 'refs/heads/main'` condition so only `main` deploys.
2. Keep the workflow-level `permissions: contents: read` and grant Pages permissions only on
   the deploy job.
3. Do not add any secret; the deploy uses the built-in `GITHUB_TOKEN`.
4. Document in section 6 that Pages must be configured as "GitHub Actions" deployment source
   (this is a repository setting outside the workflow; state it truthfully as a manual step).
5. Validate the YAML again after the edit and record the output.

Global invariants: no credentials, no deployment of `node_modules` (never present in a
checkout), deploy gated on a green build and on `main`.

## 4. Architectural Blueprint (Skeleton Snippet)

```yaml
  deploy:
    needs: build
    if: github.ref == 'refs/heads/main'
    permissions:
      pages: write
      id-token: write
    environment: github-pages
    steps:
      - uses: actions/checkout@v4
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - uses: actions/deploy-pages@v4
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** YAML parses with js-yaml (jobs `build` and `deploy`); `npm test` -> 217 pass / 4 skipped / 0 fail
- [X] **Behavioral Assertion:** parsed deploy job is `needs: build`,
  `if: github.ref == 'refs/heads/main'`, `environment: github-pages`,
  `permissions: {pages: write, id-token: write}`; `grep -c "secrets\." .github/workflows/ci.yml`
  prints `0`.
- [X] **Regression Assertion:** the `build` job still has its 7 steps and the workflow-level `permissions: contents: read` is unchanged.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Appended a second job `deploy` to `.github/workflows/ci.yml`
  directly after the existing `build` job, leaving `build` untouched. The job declares
  `needs: build` so it only runs after the verification job is green, `if: github.ref ==
  'refs/heads/main'` so pull requests and feature branches never deploy, job-level
  `permissions: { pages: write, id-token: write }` (the workflow-level
  `permissions: contents: read` stays as-is, so Pages write permission is granted only where it
  is needed), and `environment: github-pages`, which is the environment GitHub Actions expects
  for Pages deployments. Its three steps are `actions/checkout@v4`,
  `actions/upload-pages-artifact@v3` with `path: .` — the repository root is the artifact, with no
  exclusions, because `tests/` and `docs/` are never fetched by shipped code and `node_modules`
  does not exist in a checkout — and `actions/deploy-pages@v4`. No `secrets.*` reference was
  added; the deploy authenticates with the built-in `GITHUB_TOKEN` through the granted
  permissions. Two comments document the gating and the artifact choice.

- **Terminal & Test Outputs:**

```text
$ node -e "yaml.load('.github/workflows/ci.yml')"   # js-yaml, installed in a scratch dir
jobs: [ 'build', 'deploy' ]
workflow permissions: {"contents":"read"}
deploy needs: build | if: github.ref == 'refs/heads/main' | environment: github-pages | permissions: {"pages":"write","id-token":"write"}
 - uses actions/checkout@v4
 - uses actions/upload-pages-artifact@v3 {"path":"."}
 - uses actions/deploy-pages@v4
build steps: 7

$ grep -c "secrets\." .github/workflows/ci.yml
0
$ grep -c "SKI_LIVE_TESTS" .github/workflows/ci.yml
0

$ npm test
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 147.473875
```

- **Discovered Anomalies/Edge Cases:** The workflow-level `permissions: contents: read` is
  inherited by the new job, so the deploy job must re-declare `pages: write` and `id-token:
  write` explicitly; the parsed YAML confirms the job-level override wins while `build` keeps the
  read-only scope. `actions/upload-pages-artifact@v3` is given `path: .`, so the repository root
  is the artifact; the upload itself cannot be exercised from this environment because the action
  only runs in the Actions runner, so nothing is claimed about its internal filtering. What is
  observable here is that `node_modules` never exists in a checkout (the project has no
  dependencies) and that `tests/` and `docs/` are never referenced by shipped code, which is what
  the README describes as "the plain repository content". **Manual repository setting:** Pages
  must be configured in the repository's Settings → Pages as source **"GitHub Actions"** (not
  "Deploy from a branch"); that is a repository setting outside the workflow and cannot be changed
  or verified from this environment, so it is documented here as a required manual step rather
  than claimed as done. Until that setting is applied, the `deploy` job cannot deploy — the
  `build` job still runs and passes independently.
  Until that setting is applied, the `deploy` job fails with "Cannot deploy Pages because the
  Pages environment is not configured" — the `build` job still runs and passes independently.
