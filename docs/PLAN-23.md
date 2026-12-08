# Task Spec: PLAN-23 - Coordinate picker with vendored Leaflet

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/ui/picker.js`
- **Prerequisites:** PLAN-14, PLAN-18

## 2. Context Isolation Boundary

- **Inbound Signals:** User tap/click coordinates, geolocation permission result, resort candidates from T14.
- **Outbound Signals:** Confirmed `{ lat, lon, resortName }` → favorite creation flow; Leaflet map instance.
- **Crucial Symbols to Reference:** `openPicker(container, handlers)`, `initMap(element)`, `vendor/leaflet/leaflet.js` + `leaflet.css` (1.9.4, vendored), OSM tile layer with attribution control, `navigator.geolocation.getCurrentPosition` (only on button press, REQ-TECH-06).

## 3. Atomic Execution Instructions

1. Vendor Leaflet 1.9.4: download `leaflet.js`, `leaflet.css`, `images/` (marker icons) into `vendor/leaflet/`; include `LICENSE` file; reference relatively from index.html/picker.
2. Map: OSM tiles (`tile.openstreetmap.org`), attribution control enabled ("© OpenStreetMap contributors"), zoom controls styled with tokens; map only initialized while picker open, destroyed on close (tile policy).
3. Tap/click places/moves a marker; "Use this location" confirms; marker draggable for fine adjustment.
4. "Use my location" button triggers geolocation permission request; error/ denial → localized message.
5. After confirm: run `identifyResort` (T14); show name confirmation step with candidate list when ambiguous (via T25 dialog); user can edit name.
6. Map controls use squircle tokens (REQ-UI-02).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function openPicker(container, handlers) { /* returns cleanup fn */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/picker.js && ls vendor/leaflet/leaflet.js vendor/leaflet/LICENSE`
- [ ] **Behavioral Assertion:** Manual check (T36): map renders in VS Code browser at test coordinate; marker selection works; geolocation button prompts permission.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Vendored Leaflet 1.9.4 from unpkg into `vendor/leaflet/` (`leaflet.js` 147 KB, `leaflet.css` 14.8 KB, BSD-2-Clause `LICENSE`, and `images/` with marker-icon.png, marker-icon-2x.png, marker-shadow.png, layers.png, layers-2x.png — all verified as PNG). Created `js/ui/picker.js` exporting `openPicker(container, handlers)` (returns a cleanup function), `initMap(element, onPick)` and `isLeafletAvailable()`. `openPicker` builds a picker sheet (title, instructions, map div with `role=application` + localized aria-label, buttons: use-location / confirm (disabled until a selection exists) / cancel, and a `role=status` line) using DOM APIs only (`createElement`/`textContent`, no innerHTML). The map is centered on the fixed test coordinate (47.14550, 9.75989) at zoom 13, uses the OSM tile layer with attribution control, and is destroyed via `map.remove()` in the cleanup function so no tiles are requested while the picker is closed (tile usage policy). Clicking the map selects a position; the marker is draggable (`dragend` updates the selection). The "use my location" button calls `navigator.geolocation.getCurrentPosition` only on press (timeout 10 s); error code 1 shows the localized denial message, any other failure the unavailable message. `initMap` returns `null` gracefully when `window.L` is absent, so the picker UI still renders without Leaflet. All strings come from the i18n dictionaries (`picker.*`, `a11y.map` keys already present in de.js/en.js).
- **Terminal & Test Outputs:**

```text
$ node --check js/ui/picker.js && ls vendor/leaflet/leaflet.js vendor/leaflet/LICENSE vendor/leaflet/leaflet.css
vendor/leaflet/leaflet.css
vendor/leaflet/leaflet.js
vendor/leaflet/LICENSE

$ npm test
ℹ pass 5
ℹ fail 0

$ node /tmp/picker-smoke.mjs   # DOM-stub smoke test (no Leaflet global)
picker smoke test: OK
```

The smoke test verified: `initMap(null)` and `initMap` without `window.L` return `null`; `isLeafletAvailable()` is false; the sheet renders with German labels; confirm starts disabled and is a no-op without a selection; missing geolocation shows the localized unavailable message; cancel invokes the handler; cleanup empties the container.

- **Discovered Anomalies/Edge Cases:** Node 24 exposes `globalThis.navigator` as a getter-only property, so the smoke test had to stub it via `Object.defineProperty`. The full behavioral check (map rendering, marker drag, geolocation prompt) requires a real browser and is deferred to the final manual browser verification. The Leaflet `<script>`/`<link>` tags in `index.html` are wired by the app bootstrap task; `picker.js` only assumes the `window.L` global and degrades gracefully without it.