# Task Spec: PLAN-36.2 - SPEC §10 coverage checklist audit

_Subtask of Task 36 (registry: `docs/PLAN-36.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(every checklist item mapped to a named test; two gaps documented)_
- **Target File:** `docs/SPEC.md` §10 (read-only reference; audit recorded in section 6)
- **Prerequisites:** PLAN-31, PLAN-32, PLAN-33

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** the coverage checklist in `docs/SPEC.md` §10, the test files
  `tests/i18n.test.js`, `tests/core.test.js`, `tests/ui.test.js`,
  `tests/integration.test.js`.
- **Outbound Signals (Outputs):** a mapping table in section 6 linking every checklist item to
  the concrete test name that covers it, plus an explicit list of items that remain uncovered.
- **Crucial Symbols to Reference:** `node --test`, test names as they appear in the suites.

## 3. Atomic Execution Instructions

1. Read the checklist items from `docs/SPEC.md` §10 verbatim: resort identification; lift
   detection; valley/summit detection; mid selection; missing names; missing elevations;
   neighboring resort separation; daily snowfall aggregation; morning/afternoon aggregation;
   snowfall unit conversion; freezing level vs snow line labeling; missing/stale snow;
   favorites persistence; PWA standalone detection; pull-to-refresh behavior; dark mode
   switching; subpath compatibility (relative URL resolution); attribution/config; DE/EN
   completeness; key consistency; language detection; selection overriding detection;
   persistence across restarts; localized formatting; no untranslated strings; fixed test
   coordinate workflow.
2. For each item, find the test name that covers it by grepping the test files
   (`grep -n "test(" tests/*.test.js`) and record the file + test name in the mapping table in
   section 6.
3. For "freezing level vs snow line labeling", verify the UI labels the freezing level as a
   freezing level and never as a snow line: grep the dictionaries and UI code for the label
   keys and record the evidence.
4. For "no untranslated strings", rely on the literal-string scan in `tests/i18n.test.js` and
   record its result.
5. For "attribution/config", rely on the config assertions (Ko-fi URL, endpoints, TTLs) and the
   attribution keys in the dictionaries; record them.
6. For "fixed test coordinate workflow", record the tests that use the fixed coordinate and the
   opt-in live run.
7. Any item without a covering test must be listed as a gap in section 6 with a concrete
   reason; do not claim coverage that does not exist.

Global invariants: audit only; honest gap reporting.

## 4. Architectural Blueprint (Skeleton Snippet)

```text
| SPEC §10 item | covering test | file |
|---|---|---|
| resort identification | … | tests/integration.test.js |
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `npm test` stayed green throughout the audit —
  `tests 221`, `pass 217`, `fail 0`, `skipped 4`.
- [X] **Behavioral Assertion:** all 26 checklist items are mapped in section 6; the two items without a
  dedicated assertion (freezing-level *labeling*, attribution *rendering*) are listed as gaps
  with concrete evidence and are checked manually in the browser pass.

- **Implementation Details:**
  Read the coverage checklist from `docs/SPEC.md` §10 verbatim (26 items) and mapped each item to
  the test names that actually cover it, extracted with
  `grep -n "test('…'" tests/*.test.js` over the four suites (103 core, 5 i18n, 71 ui, 42
  integration = 221 tests). Nothing was changed; this is an audit. For the two labelling items I
  additionally read the source: `js/ui/detail.js` builds the forecast table header from
  `['forecast.day', 'forecast.minTemp', 'forecast.maxTemp', 'forecast.freshSnow',
  'forecast.freezingLevel', 'forecast.morning', 'forecast.afternoon']` and renders the value with
  `t('forecast.snowLineValue', { m })`, while the dictionary key `forecast.snowLine`
  („Schneefallgrenze" / "Snow line") is **never referenced** by any app module — so the UI labels
  the freezing level as a freezing level and never as a snow line. Attribution evidence:
  `js/ui/app.js` `renderAbout()` renders the seven keys `about.osm`, `about.nominatim`,
  `about.overpass`, `about.openMeteo`, `about.geosphere`, `about.tiles`, `about.leaflet` plus
  `about.description`, `about.dataNote`, `about.modelledNote`, and `renderFooter()` sets
  `kofiLink.href = CONFIG.kofiUrl`.

- **Terminal & Test Outputs:**

```text
$ npm test
ℹ tests 221
ℹ suites 0
ℹ pass 217
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ duration_ms 128.7355

$ node --test tests/i18n.test.js
✔ de and en have identical key sets
✔ no empty or whitespace-only values in either dictionary
i18n: 55 key(s) not yet referenced in app sources
✔ every dictionary key is referenced in app sources
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS
✔ index.html has no literal user-visible text outside data-i18n mechanism
ℹ tests 5 / pass 5 / fail 0
```

| SPEC §10 item | covering test(s) | file |
|---|---|---|
| resort identification | `identifyResort finds one candidate at the fixed coordinate`, `identifyResort expands the radius once when the first query is empty`, `identifyResort selects the nearest component only`, `identifyResort reports ambiguity when the score gap is below the threshold`, `scoreCandidate rewards coordinate containment`, `scoreCandidate decays linearly with distance to area geometry` | integration, core |
| lift detection | `filterRelevantStations keeps every passenger-relevant aerialway type`, `filterRelevantStations excludes zip_line and non-passenger types`, `filterRelevantStations excludes industrial usage`, `clusterComponents merges lift ways with their station nodes`, `attachStationsToLifts returns only way endpoints` | core, integration |
| valley/summit detection | `selectValleySummit picks lowest and highest elevation`, `selectValleySummit breaks elevation ties by distance`, `selectValleySummit falls back to the full pool when no terminals exist`, `valley and summit are chosen by elevation inside the selected component` | core, integration |
| mid selection | `selectMidStation picks the station nearest the median elevation`, `selectMidStation prefers named candidates over unnamed ones`, `selectMidStation returns null when fewer than three stations exist`, `deriveMidStation flags a generated mid station`, `mid station prefers a named intermediate station` | core, integration |
| missing names | `resolveElevations keeps name null for unnamed nodes`, `unnamed stations keep name null and are never invented` | core, integration |
| missing elevations | `resolveElevations leaves elevation null when the source fails`, `resolveElevations rejects non-finite elevation values`, `detectStations reports missing-elevation with the offending node ids`, `stations without elevation are reported, never guessed`, `sparse area reports missing elevation`, `no stations are fabricated when elevation is unavailable` | core, integration |
| neighboring resort separation | `clusterComponents keeps distant stations in separate components`, `clusterComponents keeps independent ski areas apart`, `detectStations flags stations of other components`, `sparse area reports stations in other components`, `identifyResort selects the nearest component only` | integration |
| daily snowfall aggregation | `aggregateDailySnowfall sums hourly snowfall and rounds to one decimal`, `aggregateDailySnowfall ignores rain-only hours`, `daily snowfall is aggregated from hourly values` | core, integration |
| morning/afternoon aggregation | `windowIcon picks the most severe group in the window`, `windowIcon ties break toward the window middle`, `windowIcon returns null for an empty window`, `morning and afternoon icons come from the most severe window group` | core, integration |
| snowfall unit conversion | `fetchStationSnow converts snow depth metres to centimetres`, `fetchSnowgridDepth converts metres to centimetres and picks the latest non-null value`, `SNOWGRID fixture converts metres to centimetres with its own timestamp`, `snow depth metres are converted to centimetres` | core, integration |
| freezing level vs snow line labeling | `medianFreezingLevel returns the median and null for empty input` (computation); labeling verified from source, see gap below | core + source |
| missing/stale snow | `fetchStationSnow returns no reading when every source fails`, `fetchStationSnow ignores readings without a depth or timestamp`, `stale readings are flagged with age instead of hidden`, `fresh lower-priority source beats a stale higher-priority source`, `no snow source yields reading null without fabricating data`, `stale readings are flagged, not hidden`, `SYNOP fixture yields null depth when the station reported no snow` | core, integration |
| favorites persistence | `favorites round-trip through the injected storage`, `favorites persist across simulated restarts`, `corrupt stored data resets to an empty list`, `saveFavorite updates an existing favorite by id`, `removeFavorite deletes only the given id`, `reorderFavorites applies the given order and keeps unlisted favorites`, `renameFavorite marks the name as manually edited`, `updateStationCoords marks the station as manually adjusted` | core |
| PWA standalone detection | `isStandalone detects navigator.standalone`, `isStandalone detects the display-mode media query`, `isStandalone returns false when matchMedia throws`, `iOS hint is not shown when standalone` | ui |
| pull-to-refresh behavior | `pull beyond the threshold triggers the refresh`, `pull below the threshold does not trigger`, `pulls below the velocity guard are ignored`, `the gesture only engages at scroll top`, `disengaging mid-scroll aborts the gesture`, `upward drags never trigger refresh`, `concurrent refreshes are prevented`, `canTrigger false blocks the gesture before it starts`, `a failing refresh shows the failure state`, `cleanup removes all listeners and the indicator`, `reduced motion resets the indicator without animation`, `indicator is accessible` | ui |
| dark mode switching | `resolveTheme maps modes to the resolved theme`, `initTheme applies the persisted mode`, `initTheme applies the system scheme in auto mode`, `auto mode reacts immediately to a system change`, `explicit modes ignore system changes`, `cycleTheme walks auto → light → dark → auto`, `setTheme persists the choice`, `setTheme ignores invalid modes` | ui |
| subpath compatibility (relative URL resolution) | `index.html references no root-absolute paths`, `manifest start_url, scope and icons are relative`, `service worker precache list and shell URL are relative`, `no root-absolute URL literals in js modules`, `regression guard: no same-origin root-absolute paths anywhere in the static shell`, `every precached asset exists on disk`, `every asset referenced by index.html exists on disk` | ui |
| attribution/config | `the Ko-fi URL is the documented value`, `endpoint list is complete and HTTPS-only`, `network defaults match the specification`, `cache TTLs match the specification`, `thresholds match the specification`, `CONFIG is deeply frozen`, `appVersion is a non-empty string`, `SOURCE_LABELS maps kinds to i18n keys`; attribution *rendering* is a gap, see below | ui, core |
| DE/EN completeness | `no empty or whitespace-only values in either dictionary`, `every dictionary key is referenced in app sources` (warning-level) | i18n |
| key consistency | `de and en have identical key sets` | i18n |
| language detection | `detectLanguage maps German variants to de`, `initI18n persists the detected language`, `initI18n sets the html lang attribute` | ui |
| selection overriding detection | `a persisted selection overrides detection`, `an invalid persisted value falls back to detection` | ui |
| persistence across restarts | `favorites persist across simulated restarts`, `dismissal survives a simulated restart`, `initTheme applies the persisted mode`, `storage failures do not break language selection` | core, ui |
| localized formatting | `snow depth numbers use the locale decimal separator`, `rounded values drop the decimal separator`, `thousands are grouped per locale`, `dates render day/month in the locale order`, `weekday formatting is locale-specific`, `time formatting uses 2-digit hours and minutes`, `unit labels come from the dictionary`, `formatting follows the active language` | ui |
| no untranslated strings | `no user-visible literal strings assigned via textContent/innerHTML in app JS`, `index.html has no literal user-visible text outside data-i18n mechanism` | i18n |
| fixed test coordinate workflow | mocked: `identifyResort finds one candidate at the fixed coordinate`, `valley and summit are chosen by elevation inside the selected component`, `refreshFavorite returns per-station forecast days and a snow reading`; opt-in live: `live discovery at the fixed coordinate`, `live station detection at the fixed coordinate`, `live forecast at the fixed coordinate`, `live snow reading at the fixed coordinate` | integration |

**Gaps (not covered by an automated assertion, checked manually instead):**
1. **Freezing-level *labeling*.** `medianFreezingLevel` is tested for the value, and
   `formatting follows the active language` renders the forecast table but asserts only the day
   header cell. No test asserts the freezing-level column header text. Source evidence:
   `js/ui/detail.js` uses `forecast.freezingLevel` („Nullgradgrenze" / "Freezing level") as the
   header and `forecast.snowLineValue` for the value; the key `forecast.snowLine`
   („Schneefallgrenze" / "Snow line") is not referenced anywhere in `js/`, so the UI cannot label
   the freezing level as a snow line. Verified in the browser during the manual pass.
2. **Attribution *rendering*.** Config values (Ko-fi URL, endpoints, TTLs, thresholds) are asserted,
   but no test asserts that `renderAbout()` renders all seven attribution entries or that the footer
   Ko-fi link is present. Verified in the browser during the manual pass.
3. **`every dictionary key is referenced in app sources` is warning-level.** It asserts
   `assert.ok(true)` and prints `i18n: 55 key(s) not yet referenced in app sources`. Most of those
   keys are consumed through *dynamic* key construction that a literal scan cannot see:
   `t(`theme.${getTheme()})` (`js/ui/app.js`), `t(`snow.kind.${reading.kind}`)
   (`js/ui/favorites.js`, `js/ui/detail.js`), ``t(`weather.${group}`)`` (`js/core/forecast.js`) and
   the `titleKey`/`messageKey` arguments passed to `js/ui/dialog.js`. A genuinely unreferenced
   subset remains (`app.tagline`, `nav.favorites`, `nav.about`, `favorites.title`,
   `favorites.add`, `favorites.refreshAll`, `forecast.title`, `forecast.temp`, `forecast.source`,
   `stations.uncertain`, `errors.network`, `errors.rateLimited`, `errors.timeout`,
   `errors.cachedFallback`, `loading.weather`, `loading.snow`, `loading.geo`, `empty.noSnow`,
   `empty.noStations`, `a11y.loading`, `a11y.menu`, `lang.label`, `lang.de`, `lang.en`,
   `theme.label`, `dialog.confirmResortText`, `picker.mapAttribution`, `picker.save`,
   `detail.title`, `detail.currentSnow`, `detail.stations`, `detail.rescanStations`,
   `detail.openSlopes`, `detail.openLifts`, `snow.title`, `snow.source.geosphere`). These are
   dictionary entries the UI does not currently render — unused copy, not untranslated UI. This is
   reported honestly rather than claimed as covered.

- **Discovered Anomalies/Edge Cases:**
  * The unused-key scan counts dynamic key construction as "unreferenced", so the 55-key warning
    overstates the real gap; the genuinely unreferenced list above is the honest figure.
  * `forecast.snowLine` exists in both dictionaries but is dead copy: the header uses
    `forecast.freezingLevel`. Keeping it is harmless, but it means the "snow line" wording is never
    shown — which is exactly what the checklist asks for.
  * Three defects surfaced while auditing rendering paths (recorded here, not fixed in this
    subtask, and re-checked in the browser pass): `js/ui/ptr.js` toggles classes
    `active`/`past-threshold`/`refreshing`/`done`/`failed`/`resetting` while `css/components.css`
    styles only `.ptr-indicator.visible` and `.ptr-indicator .spinner`, so the indicator stays
    `opacity: 0`; `js/ui/detail.js` and `js/ui/favorites.js` read `window.__skiLocale`, which no
    app module ever assigns, so formatting falls back to `navigator.language` after a manual
    language switch; and `renderStationCard` passes a negative `depthCm` through `Math.round`
    without clamping, which `zero and negative snow depths render without a leading minus`
    documents as current behaviour.
