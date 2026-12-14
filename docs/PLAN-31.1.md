# Task Spec: PLAN-31.1 - Shared test helpers (fake storage, fetch, clock, fixtures, DOM)

_Subtask of Task 31 (registry: `docs/PLAN-31.md`). Global lifecycle, Consistency Audit &
Recovery Protocol and DoD apply as defined in `docs/PLAN.md` (§3, §4)._

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `tests/helpers.js`
- **Prerequisites:** None (no other subtask of Task 31).

## 2. Context Isolation Boundary

- **Inbound Signals (Inputs):** `tests/fixtures/*.json` files read from disk via
  `node:fs`; ISO timestamp strings for the clock; route maps keyed by URL substring for
  the fake fetch.
- **Outbound Signals (Outputs):** ES-module exports used by `tests/integration.test.js`,
  `tests/core.test.js` and `tests/ui.test.js`: fake `localStorage`-compatible objects,
  fake `fetch` implementations, a controllable clock, parsed fixture objects, and a
  minimal DOM fake.
- **Crucial Symbols to Reference:** `makeFakeStorage`, `makeFakeFetch`,
  `makeFakeClock`, `loadFixture`, `makeFakeDocument`, `installGlobals`,
  `TEST_COORDINATE`, `FIXTURE_DIR`.

## 3. Atomic Execution Instructions

1. Create `tests/helpers.js` as a plain ES module (`package.json` sets
   `"type": "module"`; the npm test glob is `tests/*.test.js`, so this file is never
   executed as a test itself).
2. Export `const TEST_COORDINATE = { lat: 47.14550, lon: 9.75989 }` and
   `const FIXTURE_DIR` resolved with `fileURLToPath(import.meta.url)` to
   `tests/fixtures`.
3. Export `loadFixture(name)` returning the parsed JSON of
   `tests/fixtures/<name>.json` (append `.json` if the caller omits it).
4. Export `makeFakeStorage(initial = {})`: an object with `getItem`, `setItem`,
   `removeItem`, `clear`, `key`, `length` matching the `localStorage` contract
   (string values only, `getItem` returns `null` for missing keys), plus a
   `dump()` helper returning the current key/value map for assertions.
5. Export `makeFakeClock(startIsoOrMs)`: returns `{ now(), advance(ms), set(value) }`
   where `now()` returns milliseconds and accepts an ISO string start.
6. Export `makeFakeFetch(routes)`: routes is an object mapping a URL substring to
   either a plain JSON object (returned as `response.json()`) or a function
   `(url, opts) => Response-like`. The returned `fetchImpl(url, opts)` must:
   - honour `opts.signal` (reject with an `AbortError`-named error when the signal is
     already aborted),
   - record every call in a `calls` array (`{ url, method, body }`) for assertions,
   - support route entries shaped `{ status, headers, body }` to simulate 429/500/404,
   - throw a `TypeError`-like network error for unmatched URLs.
7. Export `makeFakeDocument()`: a minimal DOM fake sufficient for `js/i18n/i18n.js`,
   `js/ui/theme.js`, `js/ui/ptr.js` and `js/ui/iosHint.js`:
   `documentElement` with `setAttribute`, `createElement(tag)` returning an element with
   `tagName`, `textContent`, `setAttribute`/`getAttribute`, `classList`
   (`add`/`remove`/`toggle`/`contains`), `style`, `appendChild`, `prepend`,
   `insertBefore`, `remove`, `querySelector`, `querySelectorAll`, `addEventListener`,
   `dispatchEvent`, and a `children` array; `document.querySelector`/`getElementById`
   resolving registered nodes; `document.addEventListener`/`dispatchEvent` recording
   dispatched events (accept `CustomEvent` instances).
8. Export `makeFakeMatchMedia(responses)`: a function `(query) => ({ matches,
   addEventListener, dispatch })` driven by a map of query → boolean, so theme tests can
   flip `(prefers-color-scheme: dark)` and fire the `change` listener.
9. Export `installGlobals({ document, window, navigator, localStorage })`: assign the
   provided fakes onto `globalThis` and return a `restore()` function that puts the
   previous values back. `ptr.js` and `iosHint.js` read global `document`/`window`, so
   UI subtasks need this.

Global invariants: no network access; no hardcoded user-visible strings (test files are
not scanned by the i18n literal-string check, but keep strings out of them anyway);
plain JS, no framework.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export const TEST_COORDINATE = { lat: 47.14550, lon: 9.75989 };
export const FIXTURE_DIR = /* absolute path to tests/fixtures */;

export function loadFixture(name) { /* -> parsed JSON object */ }
export function makeFakeStorage(initial) { /* -> { getItem, setItem, removeItem, clear, key, length, dump } */ }
export function makeFakeClock(start) { /* -> { now, advance, set } */ }
export function makeFakeFetch(routes) { /* -> Object.assign(fetchImpl, { calls }) */ }
export function makeFakeDocument() { /* -> { documentElement, createElement, querySelector, getElementById, addEventListener, dispatchEvent, events } */ }
export function makeFakeMatchMedia(responses) { /* -> (query) => { matches, addEventListener, dispatch } */ }
export function installGlobals(fakes) { /* -> restore() */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check tests/helpers.js` and `npm test`
- [ ] **Behavioral Assertion:** a scratch check confirms `makeFakeStorage().getItem('x')`
  returns `null` before writing, `makeFakeFetch` returns the fixture body for a matching
  URL substring and records the call, `makeFakeClock('2026-12-08T12:00:00Z').now()`
  equals `Date.parse('2026-12-08T12:00:00Z')`, and `makeFakeDocument().createElement('div')`
  exposes `textContent`, `classList.toggle` and `appendChild`.
- [ ] **Regression Assertion:** `npm test` still reports the existing 5 i18n tests
  passing with zero failures.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

<!-- THE DEVELOPER AGENT MUST POPULATE THIS ENTIRE SECTION EXTENSIVELY UPON TASK COMPLETION -->

- **Implementation Details:** Created `tests/helpers.js` as a plain ES module exporting the nine symbols required by the integration, core and UI suites: `TEST_COORDINATE` (`{ lat: 47.14550, lon: 9.75989 }`), `FIXTURE_DIR` (resolved with `fileURLToPath(import.meta.url)` to `tests/fixtures`), `loadFixture(name)` (reads and parses `tests/fixtures/<name>.json`, appending `.json` when omitted), `makeFakeStorage(initial)` (Map-backed `localStorage` contract with string coercion, `null` for missing keys, `key(index)`, a getter-based `length` and a `dump()` for assertions), `makeFakeClock(startIsoOrMs)` (`now()`/`advance()`/`set()` in milliseconds, ISO strings parsed via `Date.parse`), `makeFakeFetch(routes)` (URL-substring routing; plain objects serve 200, `{ status, headers, body }` simulates 429/500/404 through a Response-like object with case-insensitive `headers.get`, functions may throw or return custom responses; unmatched URLs throw a `TypeError`; every call is recorded in the `calls` array as `{ url, method, body }`; `opts.signal` rejects with an `AbortError` both when already aborted and when aborted while pending), `makeFakeDocument()` (element fake with `tagName`, `textContent`, `className` mapped onto a class `Set`, `classList` add/remove/toggle/contains, `style`, `setAttribute`/`getAttribute`/`removeAttribute`, `appendChild`/`prepend`/`insertBefore`/`removeChild`/`remove` with `parentNode` and `firstChild`, listener recording plus `dispatchEvent`, and `querySelector`/`querySelectorAll`/`matches` supporting comma lists, `[attr]`, `#id`, `.class` and tag names; document-level `getElementById`, listener recording and an `events` array), `makeFakeMatchMedia(responses)` (stable per-query objects whose `matches` reflects the mutable map, `addEventListener('change')` plus a `dispatch()` that flips the value and fires listeners, and legacy `addListener`/`removeListener`) and `installGlobals(fakes)` (assigns onto `globalThis` and returns `restore()` that deletes previously-undefined keys).
- **Terminal & Test Outputs:**

```text
$ node --check tests/helpers.js
SYNTAX OK
$ node tmp/helper-scratch.mjs   # scratch behavioral assertions, deleted afterwards
ALL HELPER ASSERTIONS PASS
$ npm test
i18n: 55 key(s) not yet referenced in app sources
✔ de and en have identical key sets (0.810792ms)
✔ no empty or whitespace-only values in either dictionary (0.221375ms)
✔ every dictionary key is referenced in app sources (8.571833ms)
✔ no user-visible literal strings assigned via textContent/innerHTML in app JS (1.373666ms)
✔ index.html has no literal user-visible text outside data-i18n mechanism (0.261083ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 74.530458
$ ls tests/*.test.js
tests/i18n.test.js
```

The scratch check verified: `makeFakeStorage().getItem('x') === null` before writing and `'42'` after `setItem('x', 42)`; `makeFakeFetch` returning the elevation fixture body for a matching URL substring and recording one call; a `{ status: 429, headers: { 'Retry-After': '2' } }` route exposing `status`, `ok === false` and case-insensitive header lookup; `TypeError` for unmatched URLs; `AbortError` for an already-aborted signal; `fetchJson` retrying a 429 route to success with an injected `sleepImpl`; `makeFakeClock('2026-12-08T12:00:00Z').now() === Date.parse('2026-12-08T12:00:00Z')` plus `advance`/`set`; `createElement('div')` exposing `textContent`, `classList.toggle` and `appendChild`; `[data-i18n]` query, `getElementById`, `prepend`/`firstChild`, `remove()`, a `CustomEvent('languageChanged')` reaching the recorded listener and being recorded in `events`; and `installGlobals`/`restore` round-tripping `document` and `window`.

- **Discovered Anomalies/Edge Cases:** `DOMException` exposes `name` as a getter-only property, so assigning `err.name = 'AbortError'` after construction threw `TypeError: Cannot set property name ... which has only a getter`; the abort error is now created via `new DOMException('The operation was aborted.', 'AbortError')` with a plain-`Error` fallback for environments without `DOMException`. `length` is defined with `Object.defineProperty` so it tracks the Map size dynamically instead of being frozen at creation time. Setting `textContent` clears children (mirrors real DOM semantics) so tests that assign text after appending children do not see stale nodes. `helpers.js` deliberately does not match the `tests/*.test.js` glob, so the runner never executes it as a test.
