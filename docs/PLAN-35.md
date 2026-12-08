# Task Spec: PLAN-35 - CI workflow and GitHub Pages deployment verification

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `.github/workflows/ci.yml`
- **Prerequisites:** PLAN-34

## 2. Context Isolation Boundary

- **Inbound Signals:** Repository contents on push/PR.
- **Outbound Signals:** CI job results; GitHub Pages deployment of static app files.
- **Crucial Symbols to Reference:** `actions/checkout`, `actions/setup-node` (Node 20+), `npm ci`, `npm test`, `node --check` loop over `js/**/*.js` + `sw.js`, static-asset verification step (parse index.html/manifest/sw references, assert files exist), Pages deploy action.

## 3. Atomic Execution Instructions

1. Workflow `ci.yml`: on push to main + pull_request → checkout → setup-node → `npm ci` → `npm test` (mocked only; no SKI_LIVE_TESTS) → syntax check all app JS → static-asset verification script (inline `node -e` or small script under `scripts/`) → done.
2. Deployment: GitHub Pages from `main` (repo root contains the app; `tests/`, `docs/`, `.github/`, `.agents/` are inert on Pages — documented decision in SPEC §11).
3. Verify after first deploy: app loads at `https://superfloh247.github.io/Skiwetter/`, SW scope correct, manifest/icons resolve, HTTPS active.
4. No build pipeline; deploy copies static files only (Pages default behavior).

## 4. Architectural Blueprint (Skeleton Snippet)

```yaml
name: CI
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm test
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` locally green (CI mirrors it)
- [ ] **Behavioral Assertion:** After push: CI green; deployed site loads under subpath with working SW/manifest/icons.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_