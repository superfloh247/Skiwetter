# Skiwetter — Specification

Status: **Phase 1 draft, pending approval.**
Language: English (per project conventions). Companion document: `docs/API-RESEARCH.md`.

---

## 1. Overview

Skiwetter is a fully static, mobile-first ski weather web app. Users pick a coordinate
inside a ski resort (map or device location), the app identifies the resort from OSM
data, detects valley/mid/summit lift stations, and shows current snow conditions plus a
7-day forecast per station elevation. Favorites persist in localStorage. The app is
deployed on GitHub Pages under a repository subpath, supports German (default) and
English, light/dark themes, and works as an installable PWA.

Non-negotiables (from the project brief): no frameworks, no build step, no backend,
no API keys, no runtime Node/npm; npm only for test tooling; only openly licensed data
sources; never fabricate data.

## 2. Requirements

Stable IDs.

### 2.1 Technology & hosting

- **REQ-TECH-01** The app consists solely of static HTML, CSS and ES-module JavaScript.
  No frameworks, no bundler, no build step required to run or deploy, no backend, no
  API keys, no accounts.
- **REQ-TECH-02** Node.js/npm are never required at runtime. npm is used only for test
  tooling (`devDependencies`, pinned versions, documented in README). No app code
  imports from `node_modules`.
- **REQ-TECH-03** Native browser APIs only: fetch, async/await, localStorage, service
  worker, web manifest, CSS grid/flexbox, `Intl`, `matchMedia`, `AbortController`.
- **REQ-TECH-04** The only third-party runtime library is Leaflet 1.9.4 (BSD-2-Clause),
  vendored locally under `vendor/leaflet/` with pinned version, licence file and
  attribution. (User-confirmed decision.)
- **REQ-TECH-05** All URLs are relative or resolved via `new URL(..., import.meta.url)`
  so the app works under the GitHub Pages subpath `/Skiwetter/` and from any plain
  static file server. No server-side routing.
- **REQ-TECH-06** OSM-derived strings are never inserted via `innerHTML`; only
  `textContent` or explicit escaping. A restrictive CSP meta tag is set. No analytics
  or tracking. Geolocation is requested only on explicit user action. The README
  documents which data (coordinates) is sent to which third party.

### 2.2 Resort selection

- **REQ-SEL-01** Two selection methods: (a) interactive Leaflet map with tap/click
  coordinate selection, (b) device current location via `navigator.geolocation`
  (permission requested only on button press). No name search.
- **REQ-SEL-02** After a coordinate is chosen, the resort is identified from OSM data:
  reverse geocoding (Nominatim) provides a hint; Overpass queries for
  `landuse=winter_sports`, `piste:type=downhill`, `aerialway=*` within a radius
  determine the ski area. Proximity + ski-area geometry + lift/piste density are
  combined into a candidate score.
- **REQ-SEL-03** The user confirms the identified name, can pick among nearby candidate
  resorts when ambiguous (score gap < threshold), or edit the name manually.
  Neighboring independent resorts are never merged: candidate clustering uses connected
  components of the ski-area/lift graph (see §6.2).
- **REQ-SEL-04** OSM/Nominatim/Overpass are called directly from the browser, results
  are cached (geo cache TTL: 30 days, stored with the favorite), requests are
  serialized (no parallelism), and expensive Overpass queries run only when a favorite
  is added or explicitly rescanned — never during weather refresh.

### 2.3 Station detection

- **REQ-STA-01** Valley station = lowest-elevation relevant lift terminal; summit
  station = highest-elevation relevant lift terminal. "Relevant" = passenger-capable
  aerialway stations (`aerialway=station`, or lift ways with `aerialway:station`),
  preferring explicitly tagged stations and stations with verified elevation.
- **REQ-STA-02** Mid station: prefer an explicitly mapped intermediate station
  (`aerialway=station` with a name, or a station that is neither the lowest nor
  highest terminal of its lift) whose elevation lies within the middle third of the
  resort's station elevation range; otherwise derive a representative point from the
  elevation distribution of stations within the ski area (median elevation, nearest
  mapped station to it). Never an arbitrary geographic midpoint.
- **REQ-STA-03** Each station shows name, elevation (m a.s.l.), lat, lon. OSM `name`
  is used when present; otherwise a generated localized label ("Talstation",
  "Mittelstation", "Bergstation" + optional lift name) rendered in a visually
  distinguished style (italic/secondary color, marked as generated).
- **REQ-STA-04** Elevation: OSM `ele` tag if present; otherwise Open-Meteo Elevation
  API; otherwise the value is unknown and flagged.
- **REQ-STA-05** Robustness: handles unmapped stations, missing `ele`, missing names,
  non-passenger aerialways (`aerialway=cable_car` without `aerialway:passengers`,
  excluded from "relevant"), multi-node lift ways (stations attached via way nodes),
  and disconnected subareas (each connected component gets its own candidate set; the
  component containing/near the chosen coordinate wins, others are offered as
  alternatives).
- **REQ-STA-06** If not all three stations can be determined reliably, nothing is
  invented: found stations are shown, missing/uncertain data is flagged, and the user
  can adjust station coordinates manually. Manual corrections persist locally with the
  favorite and are marked "manually adjusted".

### 2.4 Current snow conditions

- **REQ-SNOW-01** Per station: elevation + current snow depth (cm). Source priority:
  1. **measured** — GeoSphere SYNOP station observations (`schnee`), nearest curated
     station within 15 km and within ±300 m elevation of the lift station;
  2. **analysis** — GeoSphere SNOWGRID-CL modelled analysis at the station coordinate;
  3. **modelled** — Open-Meteo hourly `snow_depth` at the station coordinate/elevation.
- **REQ-SNOW-02** Every value carries: source name, kind (`measured` | `reported` |
  `analysis` | `modelled` | `estimated`), and timestamp. The UI shows kind and age.
  Fresh snowfall, total snow depth, SWE and modelled depth are never conflated.
- **REQ-SNOW-03** Staleness thresholds (see §6.4): SYNOP older than 3 h → labeled
  stale; SNOWGRID older than 36 h → stale; Open-Meteo `snow_depth` older than 24 h →
  stale. Stale data is shown with an "as of" label; missing data shows localized
  "No data" + short explanation. Climate/historical datasets are never shown as
  current.

### 2.5 Seven-day forecast

- **REQ-FC-01** Per station, using its actual coordinates and the `elevation`
  parameter, for 7 calendar days in the resort's local timezone (`timezone=auto`):
  min/max temperature (°C), fresh snowfall (cm), snow line/freezing level (m a.s.l.),
  and separate morning and afternoon weather icons.
- **REQ-FC-02** Provider abstraction: one internal forecast data model; primary
  provider Open-Meteo (`best_match` model, which resolves to ICON-D2/EU in the Alps);
  fallback chain: `icon_d2` → `icon_eu` → `best_match` retry → error state. Providers
  can be swapped without UI changes.
- **REQ-FC-03** Snowfall: hourly `snowfall` (cm) aggregated to daily sums. Rain never
  counts as snow (the provider's `snowfall` variable is already snow-only). If only
  water equivalent were available (not the case with the chosen provider), a documented
  density-based conversion would apply and the result labeled "estimated"; no fixed
  ratio is assumed.
- **REQ-FC-04** Snow line: `freezing_level_height` (0 °C altitude) is shown and
  labeled **Nullgradgrenze / freezing level** — never as an exact snow line. Daily
  value = median of hourly `freezing_level_height` over 06:00–18:00 local time
  (hourly-only variable, verified). If unavailable for a day, the cell shows "No data".
- **REQ-FC-05** Morning = 06:00–12:00 local, afternoon = 12:00–18:00 local. Day icon =
  most severe weather code in the respective window with tie-break toward the window
  middle; severity order: thunderstorm > snow > sleet/rain > fog > overcast > cloudy >
  partly cloudy > mostly sunny > sunny. Icons derive from `weather_code` (WMO), never
  from temperature. Icon labels/descriptions are localized. DST edge cases: local-time
  windows are computed from the provider's UTC-offset-aware hourly timestamps
  (`time` values are local ISO strings when `timezone=auto`), so DST transitions need
  no special handling; a missing hour simply does not contribute.
- **REQ-FC-06** Icon set covers: sunny, mostly sunny, partly cloudy, cloudy, overcast,
  rain, snow, sleet/mixed, thunderstorm, fog.

### 2.6 User interface

- **REQ-UI-01** Clean, modern, responsive, mobile-first, inspired by Segelwetter.
  Main screen = favorites list.
- **REQ-UI-02** Squircle corners: all rounded corners (cards, buttons, inputs,
  dialogs, chips, sheets, map controls) use `corner-shape: squircle` as progressive
  enhancement inside `@supports (corner-shape: squircle)`; fallback is plain
  `border-radius` (verified: iOS Safari unsupported through 27.2). Radius and shape
  are centralized in design tokens (CSS custom properties).
- **REQ-UI-03** Favorite card shows: resort name; snow depth at valley/mid/summit;
  expected fresh snow 24 h and 72 h (sum of hourly snowfall from the favorite's
  coordinate elevation); current forecast summary (today's icon + short text).
  Multiple favorites are easy to compare (consistent card layout, same order of
  stations).
- **REQ-UI-04** Resort detail: current snow conditions for the three stations and a
  7-day forecast table (day, min/max temp, fresh snow, snow line/freezing level,
  morning icon, afternoon icon) per elevation. On phones, elevations are shown as
  tabs or expandable sections — no excessive horizontal scrolling.
- **REQ-UI-05** Favorites management: add, remove, reorder (drag or up/down buttons),
  rename, edit resort coordinates, adjust station coordinates, rescan stations,
  refresh weather. Persisted in localStorage; `navigator.storage.persist()` requested
  where supported (failure ignored).
- **REQ-UI-06** iOS localStorage separation between Safari and the home-screen app is
  accepted and documented in README; no export/import.
- **REQ-UI-07** Accessibility: WCAG-AA contrast in both themes, ARIA labels on
  interactive elements, full keyboard operability, `prefers-reduced-motion` support
  (pull-to-refresh animation and transitions degrade gracefully), iOS safe-area insets
  respected.
- **REQ-UI-08** Buttons that start a potentially long-running action (geolocation,
  Overpass/Open-Meteo requests, station detection, refresh, rescan, station editing,
  remove) show a spinner inside the button and are disabled while the action runs, so
  they cannot be pressed twice. The spinner is decorative (`aria-hidden`) and the
  button carries `aria-busy="true"` plus an accessible name that keeps the action
  label and appends the loading state. Both the spinner and the enabled state are
  restored when the action ends — on success *and* on failure, so a failed request
  never leaves a stuck spinner. Buttons that only open a dialog or switch screens are
  not busy-wrapped (a spinner there would only flicker). Under
  `prefers-reduced-motion` the ring is static; `aria-busy` still conveys the state.

### 2.7 Pull-to-refresh

- **REQ-PTR-01** Native-feeling pull-to-refresh for touch devices (iOS Safari and
  installed iOS PWA included): triggers only when the favorites list is scrolled to
  top and the gesture starts there; a pull threshold (~80 px) plus velocity guard
  prevents accidental triggers; no concurrent refreshes (a refresh in progress ignores
  new pulls); clear loading indicator during pull/refresh and a brief completion
  feedback.
- **REQ-PTR-02** Refresh is reachable without a pull gesture: the detail screen has a
  refresh action. The favorites header carries no refresh button.
- **REQ-PTR-03** Refresh refreshes weather and snow data only — never geographic
  discovery. Each favorite refreshes independently (parallel per-favorite, but each
  favorite's requests are internally serialized); the UI never blocks.

### 2.8 Networking, caching, errors

- **REQ-NET-01** Every request has a timeout (8 s, AbortController) and retries with
  exponential backoff (max 2 retries) on network errors, 5xx and 429 (honoring
  `Retry-After` when present).
- **REQ-NET-02** Cache TTLs: geo/resort/station data 30 days (stored with the
  favorite); forecast 3 h; snow data 1 h (SYNOP/SNOWGRID) and 3 h (Open-Meteo
  snow_depth). Cache in localStorage under versioned keys.
- **REQ-NET-03** On provider failure or offline: show the last cached data with an
  "as of {timestamp}" label; if no cache exists, show a localized message naming the
  data source that failed and the reason (rate limit, timeout, network error, server
  error, rejected request, unexpected response, offline), plus a technical detail line
  (HTTP status, host or timeout). Rate limits (429/Retry-After) trigger backoff, never
  UI errors for transient cases; the reason is only shown once retries are exhausted.

### 2.9 PWA & iOS

- **REQ-PWA-01** Complete PWA: web manifest (relative `start_url`, subpath-safe
  `scope`, `display: standalone`, theme/background color), icons (192, 512, maskable),
  Apple touch icon, iOS meta tags (`apple-mobile-web-app-capable`, status bar style),
  service worker with offline-capable app shell.
- **REQ-PWA-02** Versioned caching: cache name includes an app version; on
  `controllerchange`/new-version detection the app shows a localized "update
  available — reload" prompt (no silent stale code). Precached: app shell (HTML, CSS,
  JS, manifest, icons, Leaflet). Runtime-cached: API responses per TTL (network-first
  with cache fallback).
- **REQ-PWA-03** iOS detection (Safari + standalone via `display-mode` and
  `navigator.standalone`): if not installed, show an unobtrusive, dismissible,
  localized hint (Share → "Add to Home Screen" → confirm). Dismissal persists.
  `beforeinstallprompt` is not relied upon. The app works when launched from the home
  screen.

### 2.10 Internationalization

- **REQ-I18N-01** Browser decides: the ordered preferred locales
  (`navigator.languages`, falling back to `navigator.language`) select the
  language — the first locale starting with `de` → de, otherwise en. No
  language selector in the UI and nothing persisted; a legacy `ski-lang` value
  is removed at startup, so a browser setting change applies on the next load.
- **REQ-I18N-02** Segelwetter-style i18n: `js/i18n/i18n.js` + `de.js` + `en.js`;
  `t(key)` lookup; `applyTranslations()` + custom event for dynamic re-render.
  No hardcoded user-visible strings in HTML or JS.
- **REQ-I18N-03** All user-visible text is translated: navigation, titles, buttons,
  dialogs, labels, placeholders, validation, errors, loading/empty states, resort and
  station labels, weather/snow descriptions, dates/times, units, install instructions,
  pull-to-refresh messages, footer, data-source descriptions, attributions,
  accessibility labels and tooltips.
- **REQ-I18N-04** Terminology fixed: Skigebiet, Talstation, Mittelstation, Bergstation,
  Schneehöhe, Neuschnee, Schneefallgrenze, Nullgradgrenze, Vormittag, Nachmittag,
  Höhenmeter, Geöffnete Pisten, Geöffnete Lifte (EN equivalents in `en.js`).
- **REQ-I18N-05** `Intl` for locale-aware dates, times, numbers (German decimal comma,
  English decimal point).
- **REQ-I18N-06** Automated completeness check (test): no missing keys, no keys in
  only one language, no unused keys (where practical), no raw keys rendered in the UI,
  no accidental fallback to untranslated text.

### 2.11 Attribution & licences

- **REQ-ATTR-01** Footer + linked about section show, in German and English:
  © OpenStreetMap contributors (ODbL), Nominatim, Overpass API, Open-Meteo.com
  (CC BY 4.0), GeoSphere Austria (CC BY 4.0), Leaflet (BSD-2-Clause, with licence
  text), and OSM map tile attribution. The footer itself is Segelwetter's
  attribution panel: centered paragraphs naming each provider with an inline link
  to its licence or site (ODbL, Leaflet, Open-Meteo, GeoSphere Austria), plus a
  link that opens the about dialog. Link URLs come from `CONFIG.links`.
- **REQ-ATTR-02** The Ko-fi link from Segelwetter is reused verbatim:
  `https://ko-fi.com/florian500`. It is not invented or replaced. (Config value in
  `js/config.js`.)

## 3. Architecture

```
index.html
css/
  tokens.css        design tokens (colors, spacing, radii, squircle shape)
  base.css          reset, typography, layout primitives
  components.css    cards, buttons, chips, dialogs, sheets, tabs
  app.css           screen-specific styles
js/
  config.js         constants: API endpoints, TTLs, Ko-fi URL, thresholds
  i18n/
    i18n.js         t(), setLanguage(), detectLanguage(), applyTranslations()
    de.js  en.js    dictionaries
  api/
    fetcher.js      timeout, retry/backoff, 429 handling wrapper
    openMeteo.js    elevation + forecast client
    geosphere.js    SNOWGRID + SYNOP client (+ curated station list)
    overpass.js     ski-area/station query client (backoff, mirrors)
    nominatim.js    reverse geocoding client
  core/
    store.js        favorites persistence (localStorage, versioned schema)
    cache.js        TTL cache layer over localStorage
    geo.js          resort identification + candidate clustering
    stations.js     station detection algorithm (§6.1)
    forecast.js     forecast processing/aggregation (§6.3)
    snow.js         snow source selection + staleness (§6.4)
    refresh.js      per-favorite refresh orchestration
  ui/
    app.js          bootstrap, routing between screens (hash-free, state-driven)
    favorites.js    favorites list screen + cards
    detail.js       resort detail screen (tabs/sections)
    picker.js       map coordinate picker (Leaflet)
    ptr.js          pull-to-refresh
    theme.js        dark mode (Segelwetter pattern)
    iosHint.js      iOS install hint
    dialog.js       confirm/edit dialogs
sw.js               service worker (app shell precache, versioned)
manifest.webmanifest
vendor/leaflet/     Leaflet 1.9.4 (js, css, images, LICENSE)
icons/              app icons
tests/              *.test.js (node:test) + fixtures/
docs/               SPEC.md, API-RESEARCH.md
```

Data flow: UI → core modules → api clients → fetcher (timeout/retry) → network.
API responses → normalized internal models → cache → UI. Favorites in localStorage
survive restarts; geo data cached with the favorite; weather/snow cached short-term.

### 3.1 Internal data models

```js
Favorite = {
  id, name, nameEdited: bool,
  coordinate: {lat, lon},
  resort: { osmIds, candidates: [...], selected: bool },
  stations: [Station, Station, Station],   // valley, mid, summit
  stationsManual: bool,
  geoCachedAt: timestamp
}
Station = {
  id, name, nameGenerated: bool,
  coordinate: {lat, lon}, elevation: number|null,
  elevationSource: 'osm'|'open-meteo'|'manual'|null,
  osmNodeId, manuallyAdjusted: bool
}
SnowReading = { depthCm, kind, source, timestamp }   // per station
ForecastDay = {
  date, tMin, tMax, snowfallCm, freezingLevelM|null,
  morning: {code, labelKey}, afternoon: {code, labelKey}
}
```

## 4. Provider decisions & fallbacks

| Data | Primary | Fallback | Kind |
|---|---|---|---|
| Resort/station geo | Overpass (main → mirrors) | cached data / "No data" | OSM |
| Reverse geocode hint | Nominatim | skipped (name from OSM area) | OSM |
| Elevation | OSM `ele` | Open-Meteo Elevation API | DEM |
| Snow depth | GeoSphere SYNOP (measured) | SNOWGRID-CL (analysis) → Open-Meteo snow_depth (modelled) | mixed |
| Forecast | Open-Meteo best_match | icon_d2 → icon_eu → error state | modelled |

## 5. UI screens

1. **Favorites (main):** header (app name only), favorite cards, "Add favorite" button,
   footer (attribution panel: Beerware/Ko-fi, OSM + ODbL, Leaflet, Open-Meteo,
   GeoSphere Austria, about link), iOS install hint (dismissible).
2. **Resort detail:** station summary (3 cards: name, elevation, snow depth with
   kind/age), 7-day forecast with elevation tabs (Talstation/Mittelstation/Bergstation)
   on narrow screens, table columns: day, min/max, fresh snow, freezing level, morning,
   afternoon. Actions: refresh, rescan stations, edit stations, rename, remove.
3. **Coordinate picker:** Leaflet map (OSM tiles), tap to place marker, "Use this
   location" confirm, "Use my location" button, resort-name confirmation step with
   candidate list when ambiguous.
4. **About:** full attributions and licences (de/en).

## 6. Algorithms

### 6.1 Station detection

1. From the Overpass result: collect aerialway ways (`aerialway=*`) and station nodes
   within the ski-area radius (default 2.5 km around the chosen coordinate, expanded
   once if fewer than 3 relevant stations).
2. Filter to passenger-relevant: nodes with `aerialway=station|gondola|cable_car|
   chair_lift` etc.; exclude `aerialway=cable_car` without passenger indication only
   when clearly non-passenger (e.g. `aerialway:usage=industrial`); keep it simple:
   exclude known non-passenger types (`zip_line`, `drag_lift` variants are kept —
   drag lifts have terminals too, but only gondolas/cable cars/chair lifts count as
   "relevant" for valley/summit selection).
3. Attach nodes to lift ways via shared node IDs; a station belonging to ≥1 lift way
   is a "terminal".
4. Elevations: `ele` tag → else Open-Meteo Elevation API (batched, ≤1 request per
   station, cached) → else null.
5. Valley = terminal with lowest elevation; summit = terminal with highest elevation.
   Ties broken by distance to the chosen coordinate.
6. Mid: stations that are neither valley nor summit; pick the one whose elevation is
   closest to the median of all station elevations, preferring named stations. If no
   such station exists, compute the median elevation of all stations, find the
   geographic position of the nearest station to that elevation, and mark the mid
   station as "derived" (generated label, flagged).
7. Disconnected subareas: cluster lift ways into connected components; the component
   containing the chosen coordinate (or nearest) is used; other components are
   reported as alternative resorts.
8. If <3 stations found: show what exists, flag gaps, offer manual coordinate entry.

### 6.2 Resort identification & separation

1. Overpass query: `landuse=winter_sports` areas + `piste:type=downhill` ways +
   `aerialway=*` within 3 km.
2. Cluster into connected components (shared nodes / overlapping/near areas ≤300 m).
3. Each component = one candidate resort; name from area `name` tag, else nearest
   `place=village`/`place=hamlet` name via the same query, else Nominatim reverse
   geocoding hint, else generated "Skigebiet bei {place}".
4. Score = overlap of chosen coordinate with area (or distance to area) + lift/piste
   density. If the top two candidates' scores are within 20% and both contain the
   coordinate's nearest lifts, present both for user choice.

### 6.3 Forecast aggregation

- Daily min/max: provider daily `temperature_2m_min/max` (already elevation-corrected).
- Daily fresh snow: sum of hourly `snowfall` (cm) for the local day (00:00–24:00 local
  from provider timestamps).
- Freezing level (daily): median of hourly `freezing_level_height` over 06:00–18:00
  local; null if no hourly values.
- Morning/afternoon icons: most severe WMO code in 06:00–12:00 / 12:00–18:00 local
  (severity order in REQ-FC-05); label from localized WMO map.
- 24 h/72 h fresh snow on cards: sum of hourly snowfall from now (rounded to cm).

### 6.4 Snow source selection & staleness

1. Find nearest curated SYNOP station within 15 km and ±300 m elevation of the lift
   station; fetch `schnee` (cm) + timestamp. If fresh (<3 h): kind=measured.
2. Else fetch SNOWGRID-CL `snow_depth` (m → cm) at the station coordinate. If fresh
   (<36 h): kind=analysis.
3. Else fetch Open-Meteo hourly `snow_depth` (m → cm) at station coordinate+elevation.
   If fresh (<24 h): kind=modelled.
4. Else: stale version of the best available source (labeled with age) or "No data".
   Unit conversions m→cm are exact (×100); no estimation involved.

### 6.5 Cache TTLs

| Data | TTL | Storage |
|---|---|---|
| Geo (resort, stations, candidates) | 30 days | with favorite |
| Forecast | 3 h | localStorage, versioned key |
| SYNOP/SNOWGRID snow | 1 h | localStorage |
| Open-Meteo snow_depth | 3 h | localStorage |
| Elevation lookups | 30 days | localStorage |
| Nominatim reverse | 30 days | localStorage |

## 7. Design tokens & squircle

```css
:root {
  --radius-sm: 12px; --radius-md: 14px; --radius-lg: 18px; --radius-xl: 24px;
  --corner-shape: round; /* upgraded to squircle via @supports */
}
@supports (corner-shape: squircle) {
  :root { --corner-shape: squircle; }
}
.card { border-radius: var(--radius-lg); corner-shape: var(--corner-shape); }
```

Spacing rhythm follows Segelwetter: 16px card padding, 12px grid gaps, 16px between
cards, 16px below the header. The header is a centered bar with a flat shadow line.
The footer is Segelwetter's attribution panel: a rounded 12px panel on a muted
surface, centered small text (0.82rem) with underlined links. Surfaces stay opaque —
no gradients, no translucent panels, no `backdrop-filter`.

All components use these tokens only. Colors: Segelwetter-inspired palette with light
and dark variants via `data-theme` attribute; the operating system decides through
`matchMedia`, with immediate reaction to a change. Nothing is persisted — a legacy
`ski-theme` value is removed at startup.

## 8. i18n details

- Detection: the first entry of `navigator.languages` (or `navigator.language`)
  starting with `de` → de, else en. No persisted selection; a legacy `ski-lang`
  value is removed at startup.
- `t(key, params)` with `{param}` interpolation; missing key → console warning +
  key itself in dev, never silently shown raw in production UI (completeness test
  prevents this).
- Dates: `Intl.DateTimeFormat(locale, {...})`; numbers: `Intl.NumberFormat(locale)`.
- Dictionary keys are namespaced: `favorites.title`, `detail.snow.depth`,
  `forecast.col.snow`, `snow.kind.measured`, `ptr.loading`, `ios.hint.step1`, etc.

## 9. PWA details

- `sw.js`: precache list (app shell + Leaflet + icons) with versioned cache
  `skiwetter-v{N}`; `skipWaiting` + `clients.claim` on new version, UI shows reload
  prompt; fetch handler: navigation requests → network-first with shell fallback;
  API requests → not handled by SW (handled by app-level cache with TTL).
- Manifest: relative paths (`./`, `./icons/...`), `scope: "./"`, theme color per
  scheme via separate manifest entries is not supported — single theme color
  (`#0b74c2`-family blue) used.
- iOS meta: `apple-touch-icon`, `apple-mobile-web-app-capable=yes`,
  `apple-mobile-web-app-status-bar-style=default`, `apple-mobile-web-app-title`.

## 10. Testing strategy

- Runner: Node's built-in `node:test` (no external deps for the regular suite;
  optional jsdom later only if a DOM test proves necessary — decision: **not used**,
  DOM logic is tested via injectable-dependency unit tests, matching Segelwetter's
  plain-JS test style).
- Modules take injected `fetch`, `localStorage`, `matchMedia`, `clock` where DOM/
  network-dependent (dependency-injection style consistent with Segelwetter tests).
- Mocked tests use the recorded fixtures in `tests/fixtures/`.
- Opt-in live integration test: `SKI_LIVE_TESTS=1 npm test` hits the real APIs at the
  fixed test coordinate (47.14550, 9.75989) and the two extra fixtures
  (Seefeld/Muttereralm large area; Osttirol sparse area), documenting results.
- Coverage checklist (from brief): resort identification; lift detection; valley/
  summit detection; mid selection; missing names; missing elevations; neighboring
  resort separation; daily snowfall aggregation; morning/afternoon aggregation;
  snowfall unit conversion; freezing level vs snow line labeling; missing/stale snow;
  favorites persistence; PWA standalone detection; pull-to-refresh behavior; dark mode
  switching; subpath compatibility (relative URL resolution); attribution/config;
  DE/EN completeness; key consistency; language detection from the browser locale list;
  removal of legacy stored language and theme; localized formatting; no untranslated
  strings; fixed test coordinate workflow.
- Manual testing: integrated VS Code browser at iPhone 12 dimensions (390 x 844), both
  system color schemes, both browser locales, fixed coordinate; iOS-specific behaviors
  documented as unverifiable.

## 11. Deployment & CI

- GitHub Pages from `main` (root of repo serves the app via `/Skiwetter/` subpath —
  the app lives at the repository root; `index.html` at root).
- GitHub Actions workflow: on push/PR → `npm ci` → `npm test` (mocked suite) → JS
  syntax check (`node --check` on all app JS) → static-asset verification (all files
  referenced by index.html/manifest/sw exist) → translation completeness (part of
  tests) → deploy static files only (no `node_modules`, no `tests/`, no `docs/` in
  the deployed artifact — Pages action deploys the repo root; `tests/`, `docs/`,
  `.github/` are excluded via a small deploy step that copies only app files, or
  Pages "deploy from branch" with the app at root and non-app dirs simply unused —
  decision: **deploy repo root; non-app directories are inert and harmless on Pages**).
- `.nojekyll` present.

## 12. Known limitations & open risks

- OSM data completeness varies; sparse areas yield flagged gaps, not invented data.
- Overpass main instance instability (502 overload) — backoff + mirrors + cached geo
  data mitigate; worst case: user adds favorite with cached/partial data.
- SYNOP requires a curated station list; stations outside Austria (future countries)
  need list extension — out of current scope.
- Freezing level is not a snow line; UI labels it accordingly.
- Modelled snow depth (SNOWGRID/Open-Meteo) can deviate from measured reality.
- iOS: Safari vs home-screen localStorage separation; storage eviction after ~7 days
  unused; no `beforeinstallprompt`; no native PTR in standalone.
- GitHub Pages HTML caching: mitigated by SW versioned cache + reload prompt.
- Open-Meteo transient 503s: retry + fallback chain + cached data.

## 13. Out of scope

- Resort name search; non-Alpine countries (design allows later); export/import of
  favorites; lift/piste opening status as a data feature (terminology reserved for
  future use); user accounts; analytics.