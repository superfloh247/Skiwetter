# Task Spec: PLAN-25 - Dialogs

## 1. Task Lifecycle Metadata

- **Current Status:** [/] In Progress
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

- [ ] **Automated Test Run:** `node --check js/ui/dialog.js`
- [ ] **Behavioral Assertion:** Manual check (T36): dialogs open/close, keyboard operable, both languages.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_