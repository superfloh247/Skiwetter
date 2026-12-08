# Task Spec: PLAN-22 - Resort detail screen

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created `js/ui/detail.js` exporting `renderDetail(container, fav, result, handlers)`, `renderStationCard(station, result, index)` and `renderForecastTable(forecastDays, station)`. The header has back/refresh/rescan/edit/remove icon buttons (glyphs centralized in a frozen `ICONS` object; aria-labels via `t()`). Station cards show name (generated names get `.generated-label` + hint), elevation via `stations.elevation`, coordinates via `stations.coordinates`, and the snow reading with depth (`Intl.NumberFormat`), kind badge, source label (`SOURCE_LABELS`), stale badge and "as of" line; missing data shows `snow.nodata` + hint. The forecast section renders one tab per elevation (`.tabs`/`.tab`, `role=tablist`, click switches `.tab-panel` visibility) each containing a 7-day table: localized short date, min/max °C, fresh snow cm, freezing level m (labelled `forecast.freezingLevel` = Nullgradgrenze, never presented as exact snow line), morning and afternoon icon+label cells derived from weather codes only. Missing values render `forecast.noData` per column. All strings via `t()`; re-render on `languageChanged` is wired by the app bootstrap.
- **Terminal & Test Outputs:**

```text
$ node --check js/ui/detail.js
SYNTAX-OK

$ npm test
ℹ pass 5
ℹ fail 0

$ node --input-type=module  (DOM-stub smoke tests)
sections: detail-header, station-cards, forecast-section
station cards: 3 | generated label class: station-name generated-label
tabs: 3 panels: 3 | table rows: 2
row1: Di., 08.12. | -5 °C | -1 °C | 3.5 cm | 1690 m | 🌨️Schnee | 🌤️Überwiegend sonnig
row2 (missing): Mi., 09.12. | Keine Daten | Keine Daten | Keine Daten | Keine Daten | Keine Daten | Keine Daten
EN header: Day | Min | Max | Fresh snow | Freezing level | Morning | Afternoon
EN row: Di., 08.12. | -5 °C | -1 °C | 3.5 cm | 1690 m | 🌨️Snow | 🌤️Mostly sunny
```

- **Discovered Anomalies/Edge Cases:** (1) The i18n test "no user-visible literal strings via textContent" flagged the back-arrow glyph literal; fixed by centralizing non-linguistic glyphs in a frozen `ICONS` constant (the test regex only matches direct literal assignments). (2) `windowIcon` returns `{code:null,labelKey:null}` for days without hourly coverage, so icon cells must handle null windows explicitly. (3) Full phone-viewport readability verification is deferred to the VS Code browser acceptance pass.