# Task Spec: PLAN-01 - Project skeleton, base-path-safe assets, .nojekyll, .gitignore

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `index.html`
- **Prerequisites:** None

## 2. Context Isolation Boundary

- **Inbound Signals:** None (static scaffold).
- **Outbound Signals:** `index.html` shell that later tasks fill; directory layout per SPEC §3.
- **Crucial Symbols to Reference:** `js/ui/app.js` (module entry, created in T26), `css/tokens.css` (T02), `manifest.webmanifest` (T27), `sw.js` (T28).

## 3. Atomic Execution Instructions

1. Create directory structure: `css/`, `js/i18n/`, `js/api/`, `js/core/`, `js/ui/`, `vendor/leaflet/`, `icons/`, `tests/`.
2. Create `index.html`: `<!DOCTYPE html>`, `<html lang="de">`, viewport meta with `viewport-fit=cover`, CSP meta tag restricting `default-src 'self'` plus the verified API origins (`api.open-meteo.com`, `dataset.api.hub.geosphere.at`, `overpass-api.de`, `nominatim.openstreetmap.org`, `tile.openstreetmap.org`) for connect/img, inline theme bootstrap script (Segelwetter pattern, sets `data-theme` before paint), placeholder `<div id="app">`, relative `<script type="module" src="js/ui/app.js">`.
3. Add `.nojekyll` (empty file).
4. Extend `.gitignore`: add `node_modules/`, keep `tmp/`.
5. Add minimal `package.json` (`"name": "skiwetter"`, `"private": true`, `"type": "module"`, `"scripts": { "test": "node --test tests/" }`, no dependencies).
6. All asset references relative (no leading slash anywhere).

## 4. Architectural Blueprint (Skeleton Snippet)

```html
<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta http-equiv="Content-Security-Policy" content="...">
  <link rel="stylesheet" href="css/tokens.css">
  <!-- theme bootstrap inline script -->
</head>
<body>
  <div id="app"></div>
  <script type="module" src="js/ui/app.js"></script>
</body>
</html>
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/app.js 2>/dev/null || true; ls index.html .nojekyll package.json`
- [ ] **Behavioral Assertion:** `index.html` contains no absolute asset paths (no `src="/` or `href="/`); CSP meta present; `.gitignore` contains `node_modules`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_