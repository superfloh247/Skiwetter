# Task Spec: PLAN-27 - PWA manifest, icons, iOS meta tags

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `manifest.webmanifest`
- **Prerequisites:** PLAN-26

## 2. Context Isolation Boundary

- **Inbound Signals:** App version from CONFIG; icon files in `icons/`.
- **Outbound Signals:** Valid manifest; iOS meta tags in index.html; icons rendered.
- **Crucial Symbols to Reference:** `manifest.webmanifest` (relative `start_url: "./"`, `scope: "./"`, `display: "standalone"`, `name`/`short_name` via i18n-neutral values, theme/background color, icons 192/512 + maskable), `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `icons/apple-touch-icon.png` (180), index.html meta: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-mobile-web-app-title`, `theme-color`, `link rel="manifest" href="manifest.webmanifest"` (relative).

## 3. Atomic Execution Instructions

1. Create manifest with all-relative paths (subpath-safe, REQ-TECH-05/PWA-01).
2. Generate simple ski-themed icons (SVG source → PNG at 192/512/180/maskable) committed under `icons/`; no external assets.
3. Add iOS meta tags and manifest link to index.html (relative href).
4. `theme-color` single value (blue family matching accent token).
5. Verify all icon paths resolve under a subpath (served from `tests/` static server check in T35).

## 4. Architectural Blueprint (Skeleton Snippet)

```json
{
  "name": "Skiwetter",
  "short_name": "Skiwetter",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "icons": [ /* relative paths */ ]
}
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node -e "JSON.parse(require('fs').readFileSync('manifest.webmanifest'))" && ls icons/`
- [ ] **Behavioral Assertion:** Manifest parses; all icon files exist; index.html references manifest relatively; no absolute paths anywhere.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_