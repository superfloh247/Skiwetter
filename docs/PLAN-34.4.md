# Task Spec: PLAN-34.4 - Datenschutz section (which data goes to which third party)

_Subtask of Task 34 (registry: `docs/PLAN-34.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress _(appending `## Datenschutz` to `README.md`)_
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

- [ ] **Automated Test Run:** `npm test` (documentation-only change; suite stays green)
- [ ] **Behavioral Assertion:** each endpoint named in the section appears in
  `js/config.js`; each storage key named appears in the source; `grep -c "PLAN-" README.md`
  prints `0`.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** _[Developer Agent: Describe exactly what you changed, refactored, or added here]_
- **Terminal & Test Outputs:**

```text
[Developer Agent: Paste passing test logs or console outputs here]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent: Note any unexpected issues encountered and how they were handled]_
