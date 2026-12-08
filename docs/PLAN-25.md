# Task Spec: PLAN-25 - Dialogs

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `js/ui/dialog.js`
- **Prerequisites:** PLAN-18

## 2. Context Isolation Boundary

- **Inbound Signals:** Dialog requests from picker (resort confirm/candidates/edit), detail (rename, edit station coords, rescan confirm, remove confirm).
- **Outbound Signals:** Promise resolving user choice; DOM dialogs using `<dialog>` element.
- **Crucial Symbols to Reference:** `confirmDialog({ titleKey, messageKey, confirmKey, cancelKey })`, `promptName({ titleKey, initial })`, `chooseCandidate({ titleKey, candidates })`, `editStationCoords({ titleKey, station })`, `closeAll()`.

## 3. Atomic Execution Instructions

1. Use native `<dialog>` with `showModal()`; squircle-styled via tokens; focus trap native; ESC cancels.
2. Resort confirmation: show identified name (editable input), candidate radio list when ambiguous (REQ-SEL-03).
3. Station coordinate editing: lat/lon numeric inputs with validation (localized validation messages); save sets `manuallyAdjusted` (via T18).
4. Remove confirmation: localized confirm/cancel.
5. All strings via `t()`; ARIA labels; keyboard operable.

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export function confirmDialog(opts) { /* returns Promise<boolean> */ }
export function promptName(opts) { /* returns Promise<string|null> */ }
export function chooseCandidate(opts) { /* returns Promise<Candidate|null> */ }
```

## 5. Local Verification & Acceptance Criteria

- [X] **Automated Test Run:** `node --check js/ui/dialog.js`
- [ ] **Behavioral Assertion:** Manual check (T36): dialogs open/close, keyboard operable, both languages.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `js/ui/dialog.js` exporting `confirmDialog(opts)` (Promise\<boolean\>), `promptName(opts)` (Promise\<string|null\>, trims input, ignores empty), `chooseCandidate(opts)` (Promise\<candidate|null\> with a radio list and OK disabled until a choice is made), `editStationCoords(opts)` (Promise\<{lat,lon}|null\> with numeric lat/lon inputs, range validation -90..90 / -180..180 and a localized `role=alert` error line) and `closeAll()`. All dialogs use the native `<dialog>` element with `showModal()` (native focus trap, ESC cancel), are appended to `document.body`, removed on close, and are styled via the `.app-dialog` class (squircle tokens applied in CSS). A `createDialog` helper centralizes close handling and an `openDialogs` set backs `closeAll()`. All strings come from `t()`; the only new key needed was `dialog.invalidCoords`, added to both de.js and en.js. DOM APIs only (`createElement`/`textContent`), no innerHTML.
- **Terminal & Test Outputs:**

```text
$ node --check js/ui/dialog.js
(no output — syntax OK)

$ node /tmp/dialog-smoke.mjs   # DOM-stub smoke test
dialog smoke test: OK

$ npm test
ℹ pass 5
ℹ fail 0
```

The smoke test verified: `showModal()` is called; confirm resolves true on OK and false on cancel; `promptName` trims and rejects empty input, cancel resolves null; `chooseCandidate` enables OK only after a radio change and resolves the chosen candidate; `editStationCoords` shows the localized error for out-of-range latitude and resolves valid coordinates; `closeAll()` removes all dialogs from the body.

- **Discovered Anomalies/Edge Cases:** The `dialog.invalidCoords` key did not exist yet and was added to both dictionaries (kept 1:1). The smoke-test stub had to model nested field wrappers to find the coordinate inputs. Native `<dialog>` focus trapping and ESC behavior are browser features deferred to manual verification (T36).