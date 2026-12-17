# Task Spec: PLAN-36.5 - Deliverable hygiene audit (no plan references, no fabricated data, attribution, CSP)

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(deliverable hygiene audit: plan refs, innerHTML, CSP, attributions, licences)_
- **Target File:** `index.html` (audit target; fix only violations found here)
- **Prerequisites:** PLAN-34, PLAN-36.2

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** all deliverable files (`index.html`, `css/`, `js/`, `sw.js`,
  `manifest.webmanifest`, `README.md`, `vendor/`, `icons/`, `fonts/`, `tests/`),
  `docs/API-RESEARCH.md`, `docs/SPEC.md`.
- **Outbound Signals (Outputs):** an audit log in section 6; fixes only for violations found.
- **Crucial Symbols to Reference:** CSP meta tag, `innerHTML` occurrences, `CONFIG.kofiUrl`,
  attribution keys, `vendor/leaflet/LICENSE`, `fonts/OFL.txt`.

## 3. Atomic Execution Instructions

1. **Plan-reference audit:** `grep -rn "PLAN-" index.html css js sw.js manifest.webmanifest
   README.md tests scripts .github` must return zero matches. Fix any occurrence found.
2. **innerHTML audit:** `grep -rn "innerHTML" js` must return zero matches (REQ-TECH-06);
   if any exists, replace it with `textContent` or explicit escaping and document the fix.
3. **CSP audit:** assert `index.html` contains a restrictive CSP meta tag with
   `default-src 'self'`, and that `connect-src` lists exactly the API hosts used by
   `js/config.js` plus the OSM tile host — no wildcard, no analytics host.
4. **Fabricated-data audit:** confirm no module invents names, elevations or snow depths:
   grep for fallback literals that could fabricate values and confirm the gap-reporting paths
   are used instead.
5. **Attribution audit:** assert the footer/about section renders all required attributions in
   both dictionaries and that the Ko-fi URL equals `CONFIG.kofiUrl`
   (`https://ko-fi.com/florian500`).
6. **Licence-file audit:** assert `vendor/leaflet/LICENSE` and `fonts/OFL.txt` exist and are
   non-empty.
7. **Dependency audit:** assert no app file imports from `node_modules` and that
   `package.json` has no `dependencies` (only test tooling).
8. **Tracking audit:** assert no analytics/tracking script or pixel exists anywhere in the
   deliverables.
9. **Geolocation audit:** assert `navigator.geolocation` is only called from an explicit user
   action handler.
10. Record every audit command and its real output in section 6.

Global invariants: audit only; fixes limited to violations.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
grep -rn "PLAN-" index.html css js sw.js manifest.webmanifest README.md tests scripts .github
grep -rn "innerHTML" js
grep -n "Content-Security-Policy" index.html
grep -rn "node_modules" js
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `npm test` green after any fix
- [ ] **Behavioral Assertion:** plan-reference grep returns 0 matches; `innerHTML` grep returns
  0 matches; CSP present; licence files present.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
