# Task Spec: PLAN-01 - Project skeleton, base-path-safe assets, .nojekyll, .gitignore

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created the full directory skeleton (`css/`, `js/i18n/`, `js/api/`, `js/core/`, `js/ui/`, `vendor/leaflet/`, `icons/`, `tests/` already existed, plus `scripts/`). `index.html` contains: viewport meta with `viewport-fit=cover`, a restrictive CSP meta tag allowing only `'self'` plus the five verified API/tile origins for connect/img, an inline pre-paint theme bootstrap script (Segelwetter pattern reading `ski-theme` and `prefers-color-scheme`), relative stylesheet links (tokens/base/components/app) and the module entry `js/ui/app.js`. Added empty `.nojekyll`, `package.json` (private, `"type": "module"`, `npm test` → `node --test tests/`, no dependencies), and extended `.gitignore` with `node_modules/`.

- **Terminal & Test Outputs:**

```text
$ ls index.html .nojekyll package.json
.nojekyll
index.html
package.json
$ ! grep -qE '(src|href)="/' index.html && echo "no absolute paths"
no absolute paths
$ grep -q "Content-Security-Policy" index.html && echo "CSP present"
CSP present
$ grep -q node_modules .gitignore && echo "gitignore ok"
gitignore ok
```

- **Discovered Anomalies/Edge Cases:** `js/ui/app.js` and the CSS files do not exist yet (created by later tasks); the browser would 404 on them until then, which is expected for a skeleton. Empty directories are not tracked by git; they materialize when their first file is committed.