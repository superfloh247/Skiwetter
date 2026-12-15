# Task Spec: PLAN-34.6 - GitHub Pages Deployment section

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Deployment auf GitHub Pages` to `README.md`)_
- **Target File:** `README.md` (append after `## Tests`)
- **Prerequisites:** PLAN-34.5

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `.nojekyll`, the repository-root app layout, the GitHub Pages
  subpath `/Skiwetter/`, `sw.js` versioned cache and update prompt, `manifest.webmanifest`.
- **Outbound Signals (Outputs):** `README.md` section `## Deployment auf GitHub Pages` in
  German.
- **Crucial Symbols to Reference:** `.nojekyll`, `sw.js`, `CACHE_NAME`,
  `manifest.webmanifest`, `start_url`, `scope`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Deployment auf GitHub Pages` in German.
2. Explain that the app lives at the repository root and is served under the Pages subpath
   `/Skiwetter/`; because all references are relative, the app also works from any other
   static host.
3. Explain the role of `.nojekyll` (prevents Jekyll from processing/ignoring files).
4. Explain in German that the deployed artifact is the plain repository content — no build,
   no `node_modules`; test and documentation directories are inert on Pages.
5. Explain the service-worker behaviour: versioned app-shell cache, network-first for
   navigations, cache-first for static assets, and an update prompt when a new version is
   ready; API responses are **not** cached by the service worker (app-level TTL cache instead).
6. Mention that GitHub Pages can cache HTML aggressively, which is why the versioned cache
   plus reload prompt exists.
7. Do not describe a deployment workflow that does not exist yet; if the CI workflow is not
   present at the time of writing, describe deployment as "Pages serves the repository root"
   and mention the CI workflow only once it exists.

Global invariants: German prose; no invented deployment steps.

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Deployment auf GitHub Pages

<German paragraphs>
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [ ] **Behavioral Assertion:** `.nojekyll` exists; the cache name in `sw.js` matches what the
  README states; `grep -c "PLAN-" README.md` prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
