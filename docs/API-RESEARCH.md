# API Research — Skiwetter

All facts below were verified empirically with real HTTP requests on **2026-12-08**
unless explicitly marked as *unverified*. Trimmed real responses are stored in
`tests/fixtures/`.

---

## 1. Open-Meteo

### 1.1 Elevation API

- Endpoint: `https://api.open-meteo.com/v1/elevation?latitude={lat}&longitude={lon}`
- Verified response at test coordinate (47.14550, 9.75989): `{"elevation":[1189.0]}`
  (fixture: `tests/fixtures/open-meteo-elevation.json`)
- CORS: `access-control-allow-origin: *` — usable directly from the browser.
- Rate limit headers observed: `X-RateLimit-Limit: 600`, window 60 s
  (i.e. 600 requests/minute, 5,000/hour, <10,000/day per the published terms).
- No API key required.

### 1.2 Forecast API

- Endpoint: `https://api.open-meteo.com/v1/forecast`
- Verified working parameters (fixture: `tests/fixtures/open-meteo-forecast-best-match.json`):
  - `hourly`: `temperature_2m`, `snowfall` (unit **cm**), `snowfall_height` (m, hourly only),
    `freezing_level_height` (m, hourly only), `weather_code`, `snow_depth` (m, hourly only)
  - `daily`: `temperature_2m_min`, `temperature_2m_max`, `snowfall_sum` (cm)
  - `elevation=1189` — accepted; the model grid cell is downscaled to this elevation.
  - `timezone=auto` — returns `Europe/Vienna` for the test coordinate.
  - `forecast_days=7` — returns 7 daily entries.
- **Invalid parameters (verified, HTTP 400):**
  - `snowfall_cm` does not exist (snowfall is already in cm).
  - `freezing_level_height` is **not available as a daily variable** — only hourly.
    Daily snow-line values must therefore be aggregated from hourly data by the app.
- Models verified available for the test coordinate: `best_match` (resolved to ICON),
  `icon_seamless`, `icon_d2`, `icon_eu`, `gfs_seamless`, `ecmwf_ifs025`.
  - `best_match` grid resolution at test coordinate: ~2.8 km (grid point 47.12984/9.769951).
  - Multi-model requests suffix variable keys (e.g. `snowfall_icon_seamless`).
  - `ecmwf_ifs025` returned `freezing_level_height` with unit `"undefined"` at the test
    coordinate (coarse grid 47.25/9.75) — **do not rely on freezing level from ECMWF**;
    use ICON-D2/ICON-EU or best_match for snow-line data.
- Transient HTTP 503 responses were observed during research; the client must retry
  with backoff.
- CORS: `*`. No API key.

### 1.3 Archive API (context only)

- `https://archive-api.open-meteo.com/v1/archive` responds (verified reachable).
- Not used by the app (climate/historical data must never be presented as current).

### 1.4 Terms, licence, Ko-fi compatibility

- Open-Meteo free tier: non-commercial use, CC BY 4.0 attribution for the data.
- The published terms explicitly permit **tip-jar / donation income** (including
  Ko-fi) for non-commercial apps. **Conclusion: the Ko-fi link in the footer is
  compatible with the Open-Meteo free tier.** Attribution ("Open-Meteo.com") is
  required and will be shown in the footer/about section.
- Limits: <10,000 calls/day, 5,000/hour, 600/minute per IP. The app's cache TTLs
  (see SPEC) keep usage far below these limits.

---

## 2. GeoSphere Austria

### 2.1 API hub layout

- Dataset API: `https://dataset.api.hub.geosphere.at/v1/...`
- CKAN catalog: `https://data.hub.geosphere.at/`
- `api.geosphere.at` does **not** resolve (verified).
- Metadata pattern: `/v1/{timeseries|station|grid}/{historical|forecast}/{dataset-id}/metadata`
- CORS: `*`. No API key required for open datasets.
- Rate limiting: HTTP 429 observed after ~5 rapid requests — the client must
  serialize requests and handle 429 with backoff.

### 2.2 SNOWGRID-CL (modelled snow depth analysis)

- Dataset id: `snowgrid_cl-v2-1d-1km` (timeseries endpoint).
- Required params: `parameters`, `start`, `end`, `lat_lon`.
- Verified parameters: `snow_depth` (unit **m**), `swe_tot`.
- Verified response at test coordinate: `snow_depth = 0.06` m (fixture:
  `tests/fixtures/geosphere-snowgrid-timeseries.json`); timestamps are daily 00:00 UTC.
- Licence: **CC BY 4.0** (GeoSphere Austria). Attribution required.
- Kind of data: **modelled analysis** (not a measurement) — must be labelled as such.

### 2.3 SYNOP station observations

- Dataset id: `synop-v1-1h` (station endpoint).
- Requires `station_ids` — **bbox queries are NOT supported** (HTTP 422 verified).
- 104 parameters available; verified relevant ones: `schnee` (total snow depth, cm),
  `nschnee` (fresh snow, cm), `T` (temperature, °C), `RRR` (precipitation).
- Station 11345 verified working (fixture: `tests/fixtures/geosphere-synop-station.json`).
- Some station IDs return "not allowed" (HTTP 400) — the curated station list must be
  validated at build time.
- **No station-discovery endpoint exists** — the app ships a curated, versioned list of
  Austrian SYNOP station IDs with coordinates (see SPEC §Data model).
- Licence: CC BY 4.0 (GeoSphere Austria). Kind of data: **measured observations**.

---

## 3. OpenStreetMap / Overpass API

### 3.1 Overpass API

- Main instance: `https://overpass-api.de/api/interpreter`
- A proper `User-Agent` header is **required** (HTTP 406 without it).
- CORS: `*` — usable from the browser.
- **Reliability problem (verified):** the main instance frequently returns HTTP 502
  "overpass-api is currently overloaded / at capacity". During research, waits of
  5–10 minutes between attempts were sometimes needed. The client must implement
  exponential backoff and graceful degradation (show cached geo data / "No data").
- Mirrors `overpass.kumi.systems` and `overpass.private.coffee` were both **broken**
  on 2026-12-08 (osm3s_osm_base socket errors). They are kept as configured fallbacks
  but must not be assumed working.
- Usage policy: no aggressive parallelism; expensive queries only on explicit user
  action (add favorite / rescan), never during weather refresh.

### 3.2 Verified ski-area queries (test coordinate 47.14550, 9.75989)

- Query for `aerialway` ways + station nodes within ~2 km returned real stations:
  Talstation Bürserberg, Mittelstation Einhorn, Faregglift (×2), Dorfbahn – Bergstation,
  Gulmabahn, Panoramabahn, Niggenkopfbahn II (fixture: `tests/fixtures/overpass-stations.json`,
  trimmed to 1 element).
- The coordinate lies in the Bürserberg/Tschengla lift area (Vorarlberg, Arlberg region,
  near Warth-Schröcken) — a valid, data-rich test location.
- Large-area fixture (Seefeld/Muttereralm, 47.22500/11.35000): 33 station elements
  including Bergstation Muttereralmbahn and Patscherkofelbahn Talstation
  (fixture: `tests/fixtures/overpass-seefeld-stations.json`).
- Sparse-data fixture (Osttirol, 46.95000/12.75000): 2 unnamed stations **without**
  `ele` tags (fixture: `tests/fixtures/overpass-sparse-stations.json`).
- Kaprun (47.16800/12.33600) and Stubaital (46.85000/12.90000) queries returned
  0 elements at the time of research — not used as fixtures.

### 3.3 OSM tag facts relevant to station detection

- Aerialway stations are nodes tagged `aerialway=station` (plus `aerialway=gondola`
  etc. for some lifts); lift ways are tagged `aerialway=*` with `aerialway:station`
  counts; `piste:type=downhill` ways and `landuse=winter_sports` areas exist for
  boundary detection.
- `ele` tags are present on many but **not all** stations (verified missing in the
  sparse fixture) — elevation fallback via Open-Meteo Elevation API is required.
- Names are missing on some stations (verified in sparse fixture) — generated labels
  are required.

### 3.4 Licence

- OSM data: **ODbL** (OpenStreetMap Contributors). Attribution required:
  "© OpenStreetMap contributors". Derived-database obligations apply to redistribution
  of the data itself; the app queries the live API and displays derived results, and
  the attribution is shown in the footer/about section.

---

## 4. Nominatim (reverse geocoding only)

- Endpoint: `https://nominatim.openstreetmap.org/reverse`
- Verified working at the test coordinate → "Vilschena, Tschengla, Bürserberg,
  Vorarlberg, Österreich" (fixture: `tests/fixtures/nominatim-reverse.json`).
- CORS: preflight returns `access-control-allow-origin: *`.
- No rate-limit response headers observed; the published policy is **1 request/second**
  and a descriptive `User-Agent` header. The app uses it only for reverse geocoding
  (never forward search), caches results, and never parallelizes.
- Licence: ODbL (same attribution as OSM).

---

## 5. Map tiles

- `https://tile.openstreetmap.org/{z}/{x}/{y}.png` verified reachable, CORS `*`,
  `Cache-Control: max-age=89011`.
- Tile usage policy: a valid HTTP `Referer`/`User-Agent` is required; heavy usage is
  not allowed. The app loads tiles only in the coordinate-picker map, only while the
  picker is open, at low zoom range — well within policy.
- Attribution "© OpenStreetMap contributors" is displayed on the map and in the footer.

---

## 6. Map library — Leaflet

- Decision (confirmed with the user): **vendor Leaflet 1.9.4 locally** (pinned),
  served from `vendor/leaflet/`.
- Licence: BSD-2-Clause. Attribution + licence text included in the about section.
- No other runtime libraries are used.

---

## 7. CSS `corner-shape: squircle` support (verified via MDN BCD, 2026-12-08)

- Supported: Safari 27.3+, Chrome/Edge 139+, Firefox 164+, Samsung Internet 30+.
- **iOS Safari: NOT supported through 27.2** — a plain `border-radius` fallback is
  mandatory and is the default for most current iOS devices.
- Strategy: progressive enhancement via `@supports (corner-shape: squircle)`;
  radius/shape centralized in CSS custom properties (see SPEC §Design tokens).

---

## 8. iOS PWA limits (documented platform behavior)

- Safari and the installed home-screen app **do not share localStorage** — accepted
  limitation, documented in README.
- No `beforeinstallprompt` event on iOS — a manual Share → "Add to Home Screen"
  hint is used instead.
- No native pull-to-refresh in standalone mode — the app implements its own
  pull-to-refresh gesture.
- Storage eviction: WebKit may evict script-writable storage after ~7 days of
  non-use of the installed web app; favorites may be lost in that case (documented).
- Safe-area insets (`env(safe-area-inset-*)`) must be respected for the header,
  footer and pull-to-refresh indicator; the viewport uses `viewport-fit=cover`.
- `apple-touch-icon` is the icon iOS renders for "Add to Home Screen"; the rendered
  icon and the launch of the installed app cannot be verified without an iOS device.
- `apple-mobile-web-app-status-bar-style` controls the status bar of the installed
  app (here `default`); its visual behaviour on iOS is unverified.
- None of the iOS behaviours above were tested on an iOS device or simulator in this
  project; they are documented platform behaviour, not verified results.

---

## 9. GitHub Pages constraints

- The app is served under a repository subpath (`/Skiwetter/`): all asset URLs must
  be relative; the service worker scope must match the subpath; the manifest
  `start_url` must be relative.
- GitHub Pages sends no cache-busting headers for HTML; the service worker uses a
  versioned cache name and a "new version available → reload" flow so users are not
  stuck on stale code.
- `.nojekyll` is added defensively.
- HTTPS is provided by GitHub Pages automatically.

---

## 10. Fixture inventory (`tests/fixtures/`)

| File | Source | Verified date |
|---|---|---|
| `open-meteo-elevation.json` | Open-Meteo Elevation API | 2026-12-08 |
| `open-meteo-forecast-best-match.json` | Open-Meteo Forecast API (trimmed) | 2026-12-08 |
| `nominatim-reverse.json` | Nominatim reverse geocoding | 2026-12-08 |
| `overpass-stations.json` | Overpass, test coordinate (trimmed) | 2026-12-08 |
| `overpass-seefeld-stations.json` | Overpass, Seefeld/Muttereralm | 2026-12-08 |
| `overpass-sparse-stations.json` | Overpass, Osttirol sparse area | 2026-12-08 |
| `geosphere-snowgrid-timeseries.json` | GeoSphere SNOWGRID-CL | 2026-12-08 |
| `geosphere-synop-station.json` | GeoSphere SYNOP station 11345 | 2026-12-08 |

### Unverified / open items

- Long-term Overpass instance stability (main instance overload pattern) — mitigated
  by backoff + caching + graceful degradation, not eliminable.
- Exact GeoSphere 429 recovery window — handled conservatively with exponential backoff.
- Whether specific SYNOP station IDs remain "allowed" over time — the curated list is
  validated by the opt-in live integration test.