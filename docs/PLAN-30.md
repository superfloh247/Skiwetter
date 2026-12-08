# Task Spec: PLAN-30 - Footer, attribution/about section, Ko-fi link

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `js/ui/app.js`
- **Prerequisites:** PLAN-26

## 2. Context Isolation Boundary

- **Inbound Signals:** `CONFIG.kofiUrl`, dictionary attribution strings.
- **Outbound Signals:** Footer on every screen; about section (dialog or screen) with full attributions.
- **Crucial Symbols to Reference:** `renderFooter()`, `renderAbout()`, attribution entries: OSM contributors (ODbL), Nominatim, Overpass API, Open-Meteo.com (CC BY 4.0), GeoSphere Austria (CC BY 4.0), Leaflet (BSD-2-Clause + licence text link to `vendor/leaflet/LICENSE`), Ko-fi link `CONFIG.kofiUrl`.

## 3. Atomic Execution Instructions

1. Footer: data-source line (`footer.sources`), about link, Ko-fi button/link (opens in new tab, `rel="noopener"`), all localized.
2. About section: per-source purpose, licence, attribution text in DE and EN (REQ-ATTR-01); Leaflet licence text linked.
3. Ko-fi URL exactly from CONFIG (`https://ko-fi.com/florian500`) — never hardcoded elsewhere, never invented (REQ-ATTR-02).
4. Footer visible on all screens including detail and picker.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
function renderFooter() { /* ... */ }
function renderAbout() { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js`
- [ ] **Behavioral Assertion:** Manual (T36): footer + about visible in both languages; Ko-fi link href equals config value; all six attributions present.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_