# Task Spec: PLAN-22 - Resort detail screen

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
- **Target File:** `js/ui/detail.js`
- **Prerequisites:** PLAN-19

## 2. Context Isolation Boundary

- **Inbound Signals:** Single `Favorite`, refresh result, `t()`.
- **Outbound Signals:** Rendered detail screen; actions: refresh, rescan stations, edit stations, rename, remove, back.
- **Crucial Symbols to Reference:** `renderDetail(container, fav, result, handlers)`, `renderStationCards`, `renderForecastTable(forecastDays, locale)`, elevation tabs (`.tabs`/`.tab`), generated-name styling (`.generated-label`), freezing-level label `t('forecast.freezingLevel')`.

## 3. Atomic Execution Instructions

1. Three station cards: name (generated ones visually distinguished), elevation m a.s.l. (`stations.elevation` label), lat/lon, snow reading with kind/source/age (REQ-SNOW-02).
2. Forecast table per elevation: columns day (localized short date), min/max °C, fresh snow cm, freezing level m, morning icon+label, afternoon icon+label (REQ-FC-01/04/05).
3. Narrow screens: elevation selector as tabs (Talstation/Mittelstation/Bergstation) — one table visible at a time, no horizontal scrolling (REQ-UI-04).
4. Weather icons: emoji or inline SVG per WMO group; label localized; icon never derived from temperature.
5. Missing day values → `t('snow.nodata')`-style localized placeholder per column.
6. All strings via `t()`; re-render on `languageChanged`.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function renderDetail(container, fav, result, handlers) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/detail.js`
- [ ] **Behavioral Assertion:** Manual check (T36): 7-day table readable on phone viewport in both themes/languages; tabs switch elevations.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_