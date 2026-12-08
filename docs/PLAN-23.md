# Task Spec: PLAN-23 - Coordinate picker with vendored Leaflet

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- [ ] **Automated Test Run:** `node --check js/ui/picker.js && ls vendor/leaflet/leaflet.js vendor/leaflet/LICENSE`
- [ ] **Behavioral Assertion:** Manual check (T36): map renders in VS Code browser at test coordinate; marker selection works; geolocation button prompts permission.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_