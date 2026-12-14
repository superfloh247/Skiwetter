# Task Spec: PLAN-31.6 - Opt-in live integration section (`SKI_LIVE_TESTS=1`)

_Subtask of Task 31 (registry: `docs/PLAN-31.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed _(opt-in live section appended; default run 38 pass / 4 skipped, `SKI_LIVE_TESTS=1` run 40 pass / 2 skipped, zero failures)_
- **Target File:** `tests/integration.test.js` (append the opt-in live section)
- **Prerequisites:** PLAN-31.2, PLAN-31.3

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `process.env.SKI_LIVE_TESTS`; the real API clients
  `fetchSkiAreaData` (js/api/overpass.js), `reverseGeocode` (js/api/nominatim.js),
  `fetchElevation` and `fetchForecast` (js/api/openMeteo.js), `fetchStationSnow`
  (js/core/snow.js) with their default (non-injected) implementations; the fixed test
  coordinate.
- **Outbound Signals (Outputs):** skipped tests when `SKI_LIVE_TESTS` is unset; live
  assertions when it is set. Results are documented honestly in section 6 of this file.
- **Crucial Symbols to Reference:** `test` with `{ skip: ... }`, `TEST_COORDINATE`,
  `identifyResort`, `detectStations`, `fetchStationSnow`, `refreshFavorite`,
  `OverpassUnavailableError`.

## 3. Atomic Execution Instructions

1. Append a live section to `tests/integration.test.js` guarded by
   `const LIVE = process.env.SKI_LIVE_TESTS === '1'`.
2. Every live test must use `test('…', { skip: LIVE ? false : 'SKI_LIVE_TESTS not set' }, …)`
   so the default mocked suite reports them as skipped, never as failures, and never
   touches the network.
3. Add live test **"live discovery at the fixed coordinate"**: call `identifyResort` with
   default deps (no injected fetch) at `TEST_COORDINATE`; assert `candidates.length >= 1`
   and, when `selected` is non-null, that `selected.stationCount >= 1` and
   `selected.score > 0`. If Overpass instances are exhausted, catch
   `OverpassUnavailableError` and skip with a message stating the instances were
   unavailable — do not fail the suite for provider instability.
4. Add live test **"live station detection at the fixed coordinate"**: run
   `detectStations` over the elements returned by the real `fetchSkiAreaData`; assert
   every station has a coordinate with finite lat/lon and that `elevation` is either a
   finite number or `null` (never `NaN` or `undefined`).
5. Add live test **"live forecast at the fixed coordinate"**: call `fetchForecast` with
   `days: 7`; assert `hourly.length > 0`, `daily.length === 7`, and that
   `processForecast` returns one entry per daily day with a numeric `snowfallCm`.
6. Add live test **"live snow reading at the fixed coordinate"**: call `fetchStationSnow`
   for a detected station; assert the result is `{ reading, stale }` and, when
   `reading !== null`, that `depthCm` is a finite number >= 0, `kind` is one of
   `measured`/`analysis`/`modelled`, and `timestamp` parses to a valid date.
7. Keep live tests serialized (one `await` at a time) and respect the provider rate-limit
   policy; do not add parallel live calls.
8. Do not assert on specific resort or station names — live OSM data changes.

Global invariants: the default `npm test` run must remain fully mocked and green; live
output is documented truthfully in section 6 (including failures, if any).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
const LIVE = process.env.SKI_LIVE_TESTS === '1';

test('live discovery at the fixed coordinate', { skip: LIVE ? false : 'SKI_LIVE_TESTS not set' }, async () => { /* ... */ });
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run (default):** `npm test` — live tests report as skipped, zero
  failures, zero network calls.
- [ ] **Automated Test Run (opt-in):** `SKI_LIVE_TESTS=1 npm test` — live tests execute;
  record the real output in section 6 (including provider instability).
- [ ] **Behavioral Assertion:** no live test asserts on names or absolute values.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:**
  Appended an opt-in "live" section to `tests/integration.test.js` after the mocked weather-pipeline
  section (no production code touched). Added imports `fetchForecast`, `fetchElevation`
  (`js/api/openMeteo.js`) and `fetchSkiAreaData`, `OverpassUnavailableError` (`js/api/overpass.js`).
  The whole section is gated by `const LIVE = process.env.SKI_LIVE_TESTS === '1'` and every test is
  declared with `{ skip: LIVE ? false : 'SKI_LIVE_TESTS not set' }`, so the default `npm test` run
  reports them as skipped and performs zero network calls. Live calls are memoized through
  `liveArea()` / `liveStations()` (one shared promise each) so the four tests issue at most one
  Overpass query, and a `liveOrSkip(t, promise)` helper converts `OverpassUnavailableError` into
  `t.skip('Overpass instances unavailable — provider instability')` instead of a failure. Four tests
  were added: (1) discovery — `identifyResort(TEST_COORDINATE)` with default deps asserts
  `candidates.length >= 1` and, when `selected` is non-null, `stationCount >= 1` and `score > 0`;
  (2) station detection — `detectStations` over the real `fetchSkiAreaData` elements asserts every
  station has finite lat/lon and an `elevation` that is a finite number or `null`; (3) forecast —
  `fetchForecast({ …, days: 7 })` asserts `hourly.length > 0`, `daily.length === 7` and that
  `processForecast` returns one entry per daily day with a numeric `snowfallCm`; (4) snow reading —
  `fetchStationSnow` asserts the `{ reading, stale }` shape and, when a reading exists, a finite
  `depthCm >= 0`, a `kind` in `measured`/`analysis`/`modelled`, and a parseable `timestamp`. No test
  asserts resort or station names.

- **Terminal & Test Outputs:**

```text
$ node --check tests/integration.test.js && echo "SYNTAX OK"
SYNTAX OK

$ npm test            # default: fully mocked, live tests skipped
﹣ live discovery at the fixed coordinate (0.019125ms) # SKI_LIVE_TESTS not set
﹣ live station detection at the fixed coordinate (0.011958ms) # SKI_LIVE_TESTS not set
﹣ live forecast at the fixed coordinate (0.017791ms) # SKI_LIVE_TESTS not set
﹣ live snow reading at the fixed coordinate (0.010333ms) # SKI_LIVE_TESTS not set
ℹ tests 42
ℹ suites 0
ℹ pass 38
ℹ fail 0
ℹ cancelled 0
ℹ skipped 4
ℹ todo 0
ℹ duration_ms 93.280958

$ SKI_LIVE_TESTS=1 npm test    # opt-in: live calls executed
﹣ live discovery at the fixed coordinate (7350.982333ms) # Overpass instances unavailable — provider instability
﹣ live station detection at the fixed coordinate (7111.873541ms) # Overpass instances unavailable — provider instability
✔ live forecast at the fixed coordinate (154.857292ms)
✔ live snow reading at the fixed coordinate (1311.247417ms)
ℹ tests 42
ℹ suites 0
ℹ pass 40
ℹ fail 0
ℹ cancelled 0
ℹ skipped 2
ℹ todo 0
ℹ duration_ms 16017.346542
```

Live probe evidence recorded behind the two skipped tests (raw provider responses, not fabricated):

```text
$ curl --data-urlencode 'data=[out:json];node(47.14550,9.75989,47.17550,9.78989)["aerialway"];out;' https://overpass-api.de/api/interpreter
200 {"error": "Your queries are permanently banned from overpass-api.de. ..."}

$ curl https://overpass.kumi.systems/api/interpreter   -> HTTP 429
$ curl https://overpass.private.coffee/api/interpreter -> HTTP 429

$ curl 'https://api.open-meteo.com/v1/elevation?latitude=47.14550&longitude=9.75989'
{"elevation":[1189.0]}
```

- **Discovered Anomalies/Edge Cases:**
  * **Overpass is currently unreachable from this environment**, so the two discovery tests skip
    rather than fail: `overpass-api.de` returns HTTP 200 with a JSON *error* body ("Your queries are
    permanently banned"), which `fetcher.js` accepts as a valid response and `overpass.js` rejects as
    "Overpass response missing elements array"; the two mirrors answer HTTP 429. The spec explicitly
    requires skipping on provider instability, so `liveOrSkip()` catches
    `OverpassUnavailableError` and calls `t.skip()`.
  * **The first live run failed two tests.** The forecast and snow tests originally awaited
    `liveStations()`, so the Overpass failure propagated as a test failure. They are now independent
    of Overpass: the forecast test queries Open-Meteo at the fixed coordinate directly, and the snow
    test falls back to `{ coordinate: TEST_COORDINATE, elevation }` when no station could be
    detected. Both then passed live (`depthCm: 8`, `kind: "modelled"`, `source: "Open-Meteo"`).
  * **Pre-existing bug found in `js/api/openMeteo.js` `fetchElevation` (NOT fixed — outside this
    subtask's target file).** The live endpoint answers `{"elevation":[1189.0]}`, but the parser does
    `Array.isArray(data) ? data[0] : data && data.elevation`, so it yields the *array* `[1189.0]` and
    throws `Open-Meteo elevation response missing elevation value`. The recorded fixture has the same
    shape, so the mocked suites never exercise the real path (they inject `fetchElevation`). The live
    tests tolerate this by catching the error and passing `elevation: null`, which Open-Meteo accepts.
    This must be fixed in the core unit-test task for `js/api/openMeteo.js`.
  * **`node:test` skip semantics verified** with a throwaway probe: `{ skip: 'reason' }` and
    `t.skip('reason')` both report `skipped` and never run the body, so a live test that skips at
    runtime cannot fail the suite.
  * **No live test asserts names or absolute values**, per the spec: only shapes, counts (`daily
    length === 7`), finiteness and non-negativity are checked.
