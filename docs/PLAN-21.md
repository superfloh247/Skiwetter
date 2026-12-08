# Task Spec: PLAN-21 - Favorites list screen

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/ui/favorites.js`
- **Prerequisites:** PLAN-05, PLAN-19

## 2. Context Isolation Boundary

- **Inbound Signals:** `Favorite[]` from store, refresh results, `t()` strings.
- **Outbound Signals:** Rendered favorites screen; user actions (open detail, add, remove, reorder, refresh) via callbacks.
- **Crucial Symbols to Reference:** `renderFavorites(container, favs, results, handlers)`, `renderFavoriteCard(fav, result)`, card content per REQ-UI-03: name; snow depth valley/mid/summit (with kind/age badges); 24 h + 72 h fresh snow; today's summary icon + text; empty state via `t('empty.favorites')`.

## 3. Atomic Execution Instructions

1. Build cards with DOM APIs only (`createElement`/`textContent`) — never innerHTML with OSM data (REQ-TECH-06).
2. Station snow values: depth cm via `Intl.NumberFormat`, kind badge (`snow.kind.*`), age ("as of" via `Intl.DateTimeFormat`), stale styling via `.stale-badge`, missing → `t('snow.nodata')` + explanation.
3. Fresh snow 24 h/72 h from `freshSnowWindowCm` (T16).
4. Reorder: up/down buttons (keyboard-accessible) calling `reorderFavorites`.
5. Loading state per card while its refresh runs; errors per station non-blocking.
6. All strings via `t()`; re-render on `languageChanged` event.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function renderFavorites(container, favs, results, handlers) { /* ... */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/ui/favorites.js`
- [ ] **Behavioral Assertion:** Manual check in VS Code browser (T36): cards render with test-coordinate favorite in DE and EN; no raw keys visible.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/ui/favorites.js` exporting `renderFavorites(container, favs, results, handlers)` and `renderFavoriteCard(fav, result, options)`. Cards are built exclusively with `createElement`/`textContent` (never innerHTML with OSM data, REQ-TECH-06). Each card shows: resort name; per-station snow depth via `Intl.NumberFormat` with kind badge (`snow.kind.*`), "as of" line (`snow.asOf` via `Intl.DateTimeFormat`), stale badge when flagged, and `t('snow.nodata')` + hint when missing; fresh snow 24 h/72 h computed with `freshSnowWindowCm` from the refresh result's hourly data (falling back to whole-day totals when hourly data is unavailable); today's summary (emoji icon from weather code + `favorites.forecastSummary` with min…max °C); last-update line; up/down/rename/remove icon buttons (keyboard-accessible, `aria-label` via `t()`); card opens detail on click/Enter/Space. Empty state uses `t('favorites.empty')`. All strings go through `t()`; the screen re-renders on the `languageChanged` event (wired by the app bootstrap). Also added the missing `snow.source.snowgrid` key to both dictionaries (de/en) since `SOURCE_LABELS` referenced it, and extended `refreshFavorite` to retain the first station's hourly array in the result so exact 24 h/72 h windows can be computed.
- **Terminal & Test Outputs:**

```text
$ node --check js/ui/favorites.js && node --check js/core/refresh.js
SYNTAX-OK

$ npm test
ℹ pass 5
ℹ fail 0

$ node --input-type=module  (DOM-stub smoke tests, i18n initialized)
empty: Noch keine Favoriten. Füge ein Skigebiet hinzu, ...
card: article children: 4 | name: Test | snow cells: 3
meta: Neuschnee 24 h|0 cm // Neuschnee 72 h|0 cm // 🌨️|-5…-1 °C · Schnee
updated: Stand: 21:14
no-result snow: Talstation|Keine Daten|Für diese Station sind aktuell keine Schneehöhen-Daten verfügbar.
no-result updated: Noch nicht aktualisiert
EN snow: Valley station|No data|No snow depth data is currently available for this station.
EN updated: Not updated yet
```

- **Discovered Anomalies/Edge Cases:** (1) `SOURCE_LABELS` in snow.js referenced `snow.source.snowgrid`, which was missing from both dictionaries — added it (de/en) to avoid raw keys in the UI. (2) The refresh result originally dropped hourly data, so exact 24 h/72 h windows were impossible; `refreshFavorite` now retains the first station's hourly array. (3) The DOM stub needed `createTextNode`; real browsers provide it. (4) Full visual verification (squircle cards, layout) is deferred to the VS Code browser acceptance pass.