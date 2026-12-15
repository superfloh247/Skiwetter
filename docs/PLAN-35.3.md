# Task Spec: PLAN-35.3 - GitHub Pages deploy job in the CI workflow

_Subtask of Task 35 (registry: `docs/PLAN-35.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending the Pages deploy job to `.github/workflows/ci.yml`)_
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

- [ ] **Automated Test Run:** YAML validation of `.github/workflows/ci.yml`; `npm test` green
- [ ] **Behavioral Assertion:** the deploy job has `needs: build` and only writes
  `pages` permissions; no `secrets.` reference exists in the file.
- [ ] **Regression Assertion:** the `build` job is unchanged apart from formatting.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
