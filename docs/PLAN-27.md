# Task Spec: PLAN-27 - PWA manifest, icons, iOS meta tags

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- [X] **Automated Test Run:** `node -e "JSON.parse(require('fs').readFileSync('manifest.webmanifest'))" && ls icons/`
- [X] **Behavioral Assertion:** Manifest parses; all icon files exist; index.html references manifest relatively; no absolute paths anywhere.

## 6. Execution Results

- **Implementation Details:** Created `manifest.webmanifest` with `name`/`short_name` "Skiwetter", German description, `lang: "de"`, relative `start_url: "./"` and `scope: "./"` (subpath-safe), `display: "standalone"`, portrait orientation, `theme_color: "#1565c0"` (matching `--color-primary`), `background_color: "#f2f5f9"` (matching `--color-bg`), and three icon entries: `./icons/icon-192.png` and `./icons/icon-512.png` (purpose `any`), `./icons/icon-maskable-512.png` (purpose `maskable`). Authored two self-made SVG sources (`icons/icon.svg`, `icons/icon-maskable.svg` — blue background, white sun, white mountain with light-blue snow caps; maskable variant scaled to 80% for the safe zone) and rendered PNGs locally with `rsvg-convert`: `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, plus `apple-touch-icon.png` (180px). Updated `index.html`: added `theme-color` meta, `<link rel="manifest" href="manifest.webmanifest">`, favicon link (`icon-192.png`), `apple-touch-icon` link, `mobile-web-app-capable`, `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style` (default), and `apple-mobile-web-app-title` — all with relative paths. The existing CSP already whitelists `manifest-src 'self'`, so no CSP change was needed.
- **Terminal & Test Outputs:**

```text
$ node -e "JSON.parse(require('fs').readFileSync('manifest.webmanifest'))" && echo "MANIFEST OK" && ls icons/ && grep -n 'manifest\|apple-touch\|theme-color' index.html && grep -c 'src="/\|href="/' manifest.webmanifest index.html || true
MANIFEST OK
apple-touch-icon.png
icon-192.png
icon-512.png
icon-maskable-512.png
icon-maskable.svg
icon.svg
6:  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; ... manifest-src 'self' ...">
8:  <meta name="theme-color" content="#1565c0">
9:  <link rel="manifest" href="manifest.webmanifest">
11:  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
manifest.webmanifest:0
index.html:0

$ npm test
ℹ tests 5
ℹ pass 5
ℹ fail 0
```

- **Discovered Anomalies/Edge Cases:** Icons were generated locally from self-authored SVG sources via `rsvg-convert` (Homebrew); no external assets or downloads were used. `sharp`/`cairosvg` were unavailable, so `rsvg-convert` was chosen. The Leaflet library is still not loaded in `index.html` (documented in Task 26); unrelated to this task but noted for the PWA shell work. The i18n literal-text test still passes because no user-visible strings were added to `index.html` beyond meta/link attributes.