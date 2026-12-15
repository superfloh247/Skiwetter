# Task Spec: PLAN-34.4 - Datenschutz section (which data goes to which third party)

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(Datenschutz section appended; hosts, storage keys and CSP verified against the source)_
- **Target File:** `README.md` (append after `## Datenquellen und APIs`)
- **Prerequisites:** PLAN-34.3

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the actual request paths in `js/api/*.js` (which URL receives
  which parameters), the CSP meta tag in `index.html`, absence of analytics, the
  `localStorage` keys (`ski-favorites`, `ski-theme`, `ski-lang`, `ski-cache-*`,
  `ski-ios-hint-dismissed`).
- **Outbound Signals (Outputs):** `README.md` section `## Datenschutz` in German.
- **Crucial Symbols to Reference:** `STORAGE_KEY` (i18n `ski-lang`), `THEME_STORAGE_KEY`,
  `STORAGE_KEY` (store `ski-favorites`), `CACHE_PREFIX`, `DISMISS_KEY`,
  `CONFIG.endpoints`, CSP `connect-src`.

## 3. Atomic Execution Instructions

1. Append an H2 section `## Datenschutz` in German.
2. State explicitly which data leaves the device and to whom:
   - latitude/longitude (and, for elevation queries, the rounded elevation) are sent to
     Open-Meteo;
   - latitude/longitude are sent to GeoSphere Austria (SNOWGRID) and, for station matching,
     only the curated station id is sent for SYNOP requests;
   - latitude/longitude and a radius are sent to the Overpass instance (only when a favorite
     is added or rescanned);
   - latitude/longitude are sent to Nominatim (reverse geocoding, at most one request per
     second, results cached for 30 days);
   - map tiles are loaded from the OpenStreetMap tile server when the map is opened.
3. State in German that no name, e-mail address, IP address or account data is collected by
   the app itself, and that no analytics or tracking is used.
4. State that geolocation is requested only when the user presses the location button.
5. List the `localStorage` keys the app writes and what each stores (favorites with
   coordinates and station data, theme choice, language choice, cached API responses with
   TTL, dismissed iOS hint flag).
6. Mention that the restrictive CSP (`default-src 'self'`) limits network access to the
   listed API hosts and the OSM tile host.
7. Mention the iOS-specific note that Safari and the installed home-screen app have separate
   `localStorage` (so favorites do not carry over) and that iOS may evict storage after
   about a week of non-use.

Global invariants: German prose; every claim must be traceable to code (`js/api/*`,
`index.html` CSP, storage keys).

## 4. Architectural Blueprint (Skeleton Snippet)

```markdown
## Datenschutz

<German paragraph: which data goes where>

- **Open-Meteo:** …
- **GeoSphere Austria:** …
- **Overpass / OpenStreetMap:** …
- **Nominatim:** …
- **Kartendaten:** …

### Lokale Speicherung

<German list of localStorage keys>
```

## 5. Local Verification & Acceptance Criteria

- [x] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [x] **Behavioral Assertion:** each endpoint named in the section appears in
  `js/config.js`; each storage key named appears in the source; `grep -c "PLAN-" README.md`
  prints `0`.

## 6. Execution Results & Documentation

- **Implementation Details:** Appended `## Datenschutz` (with an `### Lokale Speicherung`
  subsection) to `README.md` after `## Datenquellen und APIs`. It states per destination which
  data leaves the device, taken from the actual request builders: Open-Meteo receives
  `latitude`/`longitude` plus `elevation` only when a finite elevation is known, and the value
  is rounded (`params.set('elevation', String(Math.round(elevation)))` in
  `js/api/openMeteo.js`); the elevation endpoint gets coordinates only. GeoSphere receives
  `lat_lon` for SNOWGRID-CL and only `station_ids` for SYNOP (`js/api/geosphere.js`), never a
  bbox. Overpass receives lat/lon plus a rounded radius and only runs on add/rescan
  (`js/api/overpass.js`). Nominatim receives lat/lon with `zoom=14`, reverse geocoding only,
  serialised through the request queue and cached under `nominatim-<lat>-<lon>` for 30 days
  (`js/api/nominatim.js`). Map tiles come from `tile.openstreetmap.org` and are loaded only
  while the picker is open. The section then states in German that the app itself collects no
  name, e-mail, IP or account data, uses no analytics or tracking and no third-party scripts
  beyond the locally vendored map, that geolocation is requested only on the location button
  (`js/ui/picker.js` calls `navigator.geolocation.getCurrentPosition` inside the button's
  click handler), and that the CSP in `index.html` restricts network access to the listed API
  hosts and the tile host. Finally it lists the five `localStorage` keys with their contents:
  `ski-favorites` (`js/core/store.js`), `ski-theme` (`js/ui/theme.js`), `ski-lang`
  (`js/i18n/i18n.js`), `ski-cache-…` plus `ski-cache-version` (`js/core/cache.js`) and
  `ski-ios-hint-dismissed` (`js/ui/iosHint.js`), and the iOS notes about separate
  `localStorage` for Safari versus the home-screen app and storage eviction after roughly a
  week of non-use.

- **Terminal & Test Outputs:**

```text
$ grep -c "PLAN-" README.md
0

$ npm test
ℹ tests 221
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4

# storage keys: present in source and in README
ski-favorites source: true readme: true
ski-theme source: true readme: true
ski-lang source: true readme: true
ski-cache- source: true readme: true
ski-cache-version source: true readme: true
ski-ios-hint-dismissed source: true readme: true

# hosts: present in js/config.js and in README
api.open-meteo.com config: true readme: true
dataset.api.hub.geosphere.at config: true readme: true
overpass-api.de config: true readme: true
overpass.kumi.systems config: true readme: true
overpass.private.coffee config: true readme: true
nominatim.openstreetmap.org config: true readme: true
tile.openstreetmap.org config: true readme: true

CSP default-src 'self': true
station_ids in geosphere: true
elevation rounded in openMeteo: true
```

- **Discovered Anomalies/Edge Cases:**
  - The spec's wording “for elevation queries, the rounded elevation is sent to Open-Meteo”
    is imprecise: the rounding applies to the **forecast** request (`elevation` parameter in
    `buildForecastUrl`), while the elevation endpoint receives only lat/lon. The README states
    both cases separately so the claim stays accurate.
  - SYNOP requests are matched locally against the curated `SYNOP_STATIONS` list before any
    network call, so only the selected station id leaves the device — verified by the
    `station_ids` parameter in `js/api/geosphere.js` (the module comment explicitly forbids
    bbox queries).
  - `ski-cache-version` is not part of the spec's key list but is written by
    `js/core/cache.js` and drives the cache purge on a new app version, so it is documented
    together with the `ski-cache-…` entries rather than omitted.
  - Browsers cannot set a `User-Agent` header, so the tile/Nominatim attribution policies rely
    on the browser's own headers (`js/api/overpass.js` comment); the README therefore does not
    claim a custom User-Agent.
  - No application code was changed; the suite stayed at 221 tests / 217 pass / 4 skipped.
