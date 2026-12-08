# Task Spec: PLAN-21 - Favorites list screen

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_