# Task Spec: PLAN-36.3 - Manual browser verification at the fixed coordinate

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(served the repository root, verified the app in the browser, fixed the defects the check exposed)_
- **Target File:** `index.html` (verification target; fix only defects this check exposes)
- **Prerequisites:** PLAN-36.1

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** a locally served copy of the app (static file server), the
  fixed test coordinate 47.14550, 9.75989, both themes, both languages, a mobile viewport,
  and the browser tooling available in this environment (page open/screenshot/read/click).
- **Outbound Signals (Outputs):** a recorded manual-verification log in section 6 stating what
  was checked, what passed and what could not be checked in this environment.
- **Crucial Symbols to Reference:** `TEST_COORDINATE` value `47.14550, 9.75989`,
  `data-theme`, `lang`, `#about`, `localStorage` keys.

## 3. Atomic Execution Instructions

1. Serve the repository root with a static server (e.g. `python3 -m http.server`) and open the
   app through a browser available in this environment; if no browser is available, state that
   honestly in section 6 and rely on the automated DOM-injection tests instead.
2. Verify at the fixed coordinate: the picker map loads, a tap selects the coordinate, the
   candidate dialog appears with the derived name, and adding the favorite produces station
   cards with elevations.
3. Verify the detail view: 7 day rows, morning/afternoon icons, fresh snow 24 h/72 h, freezing
   level labelled as freezing level, snow depth with a source label and a "Stand" timestamp.
4. Verify both themes: the header button cycles auto → light → dark, the palette changes, and
   the choice survives a reload.
5. Verify both languages: switching updates all labels, `<html lang>` changes, and the choice
   survives a reload.
6. Verify offline behaviour: with the app shell cached, a reload without network still renders
   the shell and shows cached data with an "as of" label.
7. Verify a mobile viewport (375×667): no horizontal overflow, safe-area padding present, tap
   targets ≥ 44 px.
8. Verify the footer and about section show all attributions in both languages and the Ko-fi
   link points to the configured URL.
9. Record every check as pass/fail/not-verifiable with the observed evidence; do not claim a
   pass for something not actually observed.

Global invariants: honest manual log; no feature additions.

## 4. Architectural Blueprint (Skeleton Snippet)

```bash
python3 -m http.server 8000   # then open http://localhost:8000/
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` stays green after any defect fix
- [X] **Behavioral Assertion:** section 6 lists each manual check with its observed result

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Manual verification log (observed in the browser, coordinate 47.14550, 9.75989):**
  1. **Picker map loads** — PASS. `.picker-map` renders with Leaflet attribution
     ("Leaflet | © OpenStreetMap contributors"), zoom controls, and the hint
     "Tippe auf die Karte, um eine Position im Skigebiet zu wählen."
  2. **Tap selects the coordinate** — PASS. Clicking the map centre produced a
     `.leaflet-marker-icon` and un-disabled "Position bestätigen".
  3. **Candidate dialog with derived name** — PASS. The name dialog opened pre-filled with
     "Skigebiet bei Bürserberg" (reverse-geocoded from the fixture), "Speichern" persisted the
     favorite under `ski-favorites` (`v:1`, one entry, `createdAt` set).
  4. **Station cards with elevations** — PASS. Three cards: Talstation 1189 m ü. NN
     (47.19439, 11.29051), Hoadlbahn Talstation 1558 m ü. NN (47.19537, 11.30210),
     Birgitzköpfl 2039 m ü. NN (47.19478, 11.31652).
  5. **Detail view** — PASS. Seven day rows (Di., 08.12. … Mo., 14.12.), morning and afternoon
     cells each carry an icon plus a label ("☁️ Bedeckt"), the freezing level is labelled
     "Nullgradgrenze" (1690 m on day 1), snow depth shows value + source label + timestamp:
     "6 cm / Analyse / SNOWGRID-CL / Veraltet / Stand: 01:00". Days 2–7 show "Keine Daten"
     because the fixture's hourly arrays only cover day 1 — a fixture limitation, not a defect.
  6. **Themes** — PASS. The header button cycled Hell → Dunkel → Automatisch with
     `data-theme` light → dark → dark (auto follows the OS dark preference here) and body
     background rgb(239,242,246) → rgb(19,24,31) → rgb(16,21,28); `ski-theme` was written each
     time and survived a reload ("Hell", `data-theme="light"`).
  7. **Languages** — PASS. Switching to EN re-rendered every label ("Add favorite",
     "Pull to refresh", "7-day forecast", "Freezing level", "Fresh snow", "Valley station",
     "Stale", "As of: 01:00 AM"), `<html lang>` became `en`, `window.__skiLocale` was `en`, and
     the choice survived a reload (`ski-lang=en`, `lang="en"`). Switching back to DE restored
     the German labels.
  8. **Offline behaviour** — PASS after the fix described above. With the shell cached
     (`caches` held `skiwetter-v1` with 57 entries including `index.html`) and
     `navigator.onLine === false`, a reload still rendered the full shell (header, favorite
     card, footer) from the service worker cache. Opening the favorite and pressing
     "Aktualisieren" rendered the cached readings — "6 cm / Analyse / SNOWGRID-CL / Veraltet /
     Stand: 01:00" on all three stations — plus the cached forecast table with
     "Veraltet / Stand: 03:56", and **zero** network requests were issued (a request listener
     recorded 0 requests, none to any provider origin). With `localStorage` cache entries
     deleted and still offline, the app honestly reported "Keine Daten" with
     "Für diese Station sind aktuell keine Schneehöhen-Daten verfügbar." and
     "Keine Vorhersage verfügbar." instead of inventing data.
  9. **Mobile viewport 375×667** — PASS. `documentElement.scrollWidth === clientWidth === 375`
     (no horizontal overflow); the wide forecast table scrolls inside `.tab-panels`
     (`overflow-x: auto`, scrollWidth 525 vs clientWidth 343) rather than overflowing the page.
     Safe-area padding is present (`--safe-*` tokens from `env(safe-area-inset-*)` applied in
     `css/base.css`); in desktop Chromium these resolve to 0px, so the *iOS* inset itself is
     not verifiable here. Tap targets measured 44px (`.theme-toggle`, `.favorites-add`,
     `.chip`, `.icon-button`, `.tab`, `.dialog-input` all enforce `min-height/min-width: 44px`).
  10. **Attributions and Ko-fi** — PASS in both languages. Footer shows "Datenschutz" /
     "Unterstütze mich auf Ko-fi" / "Datenquellen" and the EN equivalents; the Ko-fi link is
     `https://ko-fi.com/florian500`. The about dialog lists OpenStreetMap/ODbL, Nominatim,
     Overpass API, Open-Meteo, GeoSphere Austria (CC BY 4.0), map tiles, and Leaflet with a
     "Lizenz"/"License" link to `vendor/leaflet/LICENSE` (verified served: HTTP 200, 1395 bytes).
  11. **Service worker** — PASS. Registration scope `http://localhost:8123/`, active script
     `http://localhost:8123/sw.js`, `navigator.serviceWorker.controller` true after
     `clients.claim()`, 49 precached assets plus runtime-cached modules (57 entries).
  12. **Not verifiable in this environment** — real iOS Safari behaviour (standalone launch,
     `apple-mobile-web-app-*`, safe-area insets, the iOS storage/quota hint), real provider
     responses (Overpass/Open-Meteo/GeoSphere are unreachable here, so all provider payloads came
     from fixtures), and live map tiles (aborted by the route, so the map rendered without tile
     imagery — the tile origin is CSP-allowed and the request path is exercised).
  The app was served from the repository root with `python -m http.server 8123 --bind 127.0.0.1`
  (PID 74050) and driven through the VS Code integrated browser at
  `http://localhost:8123/index.html`. Live providers are not reachable in this environment
  (Overpass answered 502 / `ERR_INTERNET_DISCONNECTED`, Open-Meteo requests aborted), so the
  provider endpoints were routed to the repository's own test fixtures
  (`tests/fixtures/overpass-seefeld-stations.json`, `nominatim-reverse.json`,
  `open-meteo-elevation.json`, `open-meteo-forecast-best-match.json`,
  `geosphere-synop-station.json`, `geosphere-snowgrid-timeseries.json`) and
  `**/tile.openstreetmap.org/**` was aborted. Everything else — markup, CSS, modules, the
  service worker, `localStorage` — was the real deliverable.
  The check exposed genuine defects, which Task 36 explicitly allows to be fixed. Fixed in
  earlier commits (`0133da1`, `de0bd23`, `eb2e5b8`): wrong service-worker import path
  (`../sw.js` -> `../../sw.js`), wholesale CSS/markup class mismatch (rewrote
  `css/components.css`, `css/app.css`, `.app-header` in `css/base.css`), missing Leaflet
  script and stylesheet in `index.html`, missing "Add favorite" button and `onAdd` routing,
  missing marker on map click, candidate components serialized without `type` (so
  `filterRelevantStations` rejected every node), `makeIconButton` handler arity,
  `window.__skiLocale` never set at startup, the picker pushing a history entry, the Leaflet
  license link path and label (new key `about.leafletLicense`), and the module-worker
  service-worker registration (`{ type: 'module' }`, plus `self.registration.active` instead
  of `navigator.serviceWorker.controller`).
  This segment fixed the REQ-NET-03 gap that the offline check exposed: cached data was never
  served when the network was gone. `isOffline()` was added as an export in `js/core/cache.js`
  (true only when `globalThis.navigator.onLine === false`; `undefined` counts as online).
  `js/api/openMeteo.js` now caches every forecast under `om-forecast-<lat>-<lon>-<elev>-<days>`
  with `CONFIG.ttl.forecastHours` (`cacheDeps()` normalizes `deps.now`, `forecastCacheKey()`
  builds the key): offline it returns `cacheGetStale()` with a `cachedAt` marker and never
  touches a provider, online it prefers a fresh `cacheGet()`, and on total provider failure it
  falls back to the expired entry with `cachedAt`. `js/core/snow.js` uses
  `deps.offline ?? isOffline()` and gives SYNOP, SNOWGRID and Open-Meteo each an offline branch
  that reads `cacheGetStale()` without calling providers, plus a stale-cache fallback inside the
  online `catch`. `js/core/refresh.js` copies `raw.cachedAt` into `forecastDays[i].cachedAt`.
  `js/ui/detail.js` renders a `.stale-badge` (`snow.stale`) and a `.forecast-asof` span
  (`snow.asOf`) only when that number exists, and `css/components.css` styles `.forecast-asof`
  alongside the other muted timestamps. Ten focused tests were added
  (`tests/core.test.js`, `tests/integration.test.js`, `tests/ui.test.js`).
- **Terminal & Test Outputs:**

```text
$ npm test
✔ fetchStationSnow serves expired cache entries when providers fail (0.163292ms)
✔ fetchStationSnow offline serves cached readings without touching providers (0.102791ms)
✔ fetchStationSnow offline without cache reports no data instead of inventing one (0.048833ms)
✔ fetchForecast caches the normalized response and reuses it while fresh (0.327916ms)
✔ fetchForecast serves the expired cache entry when every model fails (0.287625ms)
✔ fetchForecast offline returns cached data without requesting providers (0.158416ms)
✔ fetchForecast offline without cache throws instead of inventing data (0.049792ms)
✔ refreshFavorite offline serves cached forecast and snow without provider calls (0.578458ms)
✔ refreshFavorite offline without cache reports errors instead of inventing data (0.103042ms)
✔ cached forecast and offline snow readings are labelled with their timestamp (1.498084ms)
ℹ tests 231
ℹ suites 0
ℹ pass 227
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 143.417125

$ for f in $(find js -name '*.js') sw.js; do node --check "$f" || echo "FAIL $f"; done; echo syntax-ok
syntax-ok

$ npm run check-assets
> skiwetter@1.0.0 check-assets
> node scripts/check-assets.mjs

asset check ok (49 paths verified)

$ curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8123/vendor/leaflet/LICENSE
200

Browser observations (page http://localhost:8123/index.html):
- module freshness: js/api/openMeteo.js served at 6003 bytes containing "om-forecast" and "isOffline"
- online detail render: 3 station cards, 7 forecast rows, forecast-asof absent (fresh data)
- localStorage after online refresh: ski-cache-om-forecast-47.194-11.291-1189-1/-7,
  ski-cache-om-forecast-47.195-11.302-1558-1/-7, ski-cache-om-forecast-47.195-11.317-2039-1/-7,
  ski-cache-snow-synop-11126, ski-cache-snow-snowgrid-…, ski-cache-snow-om-…, ski-cache-version
- offline refresh: navigator.onLine false, 0 network requests recorded,
  station cards "6 cm / Analyse / SNOWGRID-CL / Veraltet / Stand: 01:00",
  forecast panel "Veraltet / Stand: 03:56"
- offline with cache cleared: "Keine Daten" + nodata hint on all three stations,
  "Keine Vorhersage verfügbar.", no stale badges
- 375x667: documentElement scrollWidth 375 == clientWidth 375; .tab-panels scrollWidth 525 vs clientWidth 343
- service worker: scope http://localhost:8123/, active script http://localhost:8123/sw.js,
  cache skiwetter-v1 with 57 entries including index.html
```

- **Discovered Anomalies/Edge Cases:**
  - **REQ-NET-03 was genuinely broken:** offline the app called providers, got errors, and
    rendered "Keine Daten" even though `localStorage` held cached forecast and snow readings.
    Fixed as described above; offline now reads `cacheGetStale()` and never issues a request
    (`fetchJson` retries 3× with backoff, so calling providers while offline would also burn
    the retry budget for nothing).
  - **Freshness vs. TTL are different thresholds.** The first offline tests advanced the clock
    by `CONFIG.ttl.snowHours + 1`, which expired the cache entry but left the reading *fresh*
    relative to `thresholds` (3 h SYNOP, 36 h SNOWGRID, 24 h Open-Meteo), so the "Veraltet"
    badge never appeared. Advancing 40 h past both TTL and threshold is what makes the
    "Stand:" path observable.
  - **The snow chain makes two forecast calls per station** (`days: 7` for the table and
    `days: 1` for modelled snow depth). Cache keys include `days`, so both are cached
    separately; the integration test therefore expects `calls.forecast === 2`.
  - **`fetchStationSnow` does not throw** when nothing is available — it returns
    `{ reading: null, stale: false }`, so a cold offline refresh records only one forecast
    error, not a snow error.
  - **Integration offline tests must use the real clients.** `weatherDeps` injects
    `fetchForecast` directly, which bypasses the cache entirely; the offline tests were
    rewritten to build deps from `fetchJson` + storage so the cache path is exercised.
  - **Chromium module cache:** the previously used browser page kept executing an old copy of
    `js/api/openMeteo.js` (4345 bytes, no `om-forecast`/`isOffline`) even after CDP
    `Network.setCacheDisabled` plus a reload; navigation to `http://127.0.0.1:8123` then failed
    with `net::ERR_FAILED` although `curl` returned 200, and deleting all caches left the page
    at `chrome-error://chromewebdata/`. Opening a fresh page on `http://localhost:8123` served
    the updated module (6003 bytes). Module freshness was verified by fetching the file and
    checking its byte length and markers rather than trusting a reload.
  - **Live providers are unreachable here**, so all provider payloads came from fixtures; the
    fixture forecast only covers day 1, which is why days 2–7 legitimately read "Keine Daten".
  - **Playwright tooling limits:** `require`, bare `document`/`window` outside `page.evaluate`,
    `page.navigate` and dynamic `import()` are unavailable; `reload({waitUntil:'networkidle'})`
    hangs because aborted tiles never settle, so `domcontentloaded` plus an explicit wait was
    used. CSS-selector locators timed out for some chips/footer/dialog controls, so refs from
    `readPage` snapshots were used instead.
  - **Safe-area insets resolve to 0px** in desktop Chromium; the padding rules exist but the
    iOS inset itself cannot be observed here (documented as not verifiable).
