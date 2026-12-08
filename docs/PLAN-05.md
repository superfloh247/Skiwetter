# Task Spec: PLAN-05 - German and English dictionaries

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `js/i18n/de.js`
- **Prerequisites:** PLAN-04

## 2. Context Isolation Boundary

- **Inbound Signals:** None.
- **Outbound Signals:** Default-exported flat key→string dictionaries for `de` and `en`.
- **Crucial Symbols to Reference:** Key namespaces: `app.*`, `nav.*`, `favorites.*`, `detail.*`, `picker.*`, `stations.*`, `snow.*` (incl. `snow.kind.measured|reported|analysis|modelled|estimated`, `snow.nodata`), `forecast.*` (cols, `forecast.freezingLevel`, `forecast.morning`, `forecast.afternoon`), `weather.*` (10 WMO icon labels), `ptr.*`, `ios.*`, `theme.*`, `lang.*`, `footer.*`, `about.*`, `dialog.*`, `errors.*`, `loading.*`, `empty.*`, `a11y.*`.

## 3. Atomic Execution Instructions

1. Create `js/i18n/de.js` and `js/i18n/en.js` with identical key sets.
2. Use fixed terminology (REQ-I18N-04): Skigebiet/Talstation/Mittelstation/Bergstation/Schneehöhe/Neuschnee/Schneefallgrenze/Nullgradgrenze/Vormittag/Nachmittag/Höhenmeter; EN: ski resort/valley station/mid station/summit station/snow depth/fresh snow/snow line/freezing level/morning/afternoon/elevation.
3. Cover every user-visible string listed in REQ-I18N-03 including install instructions, PTR messages, data-source descriptions, attributions, a11y labels.
4. Weather labels for: sunny, mostly sunny, partly cloudy, cloudy, overcast, rain, snow, sleet, thunderstorm, fog (REQ-FC-06).
5. No hardcoded strings anywhere else in the app (enforced by T06 + review).

## 4. Architectural Blueprint (Skeleton Snippet)

```js
export default {
  'app.title': 'Skiwetter',
  'favorites.add': 'Favorit hinzufügen',
  'snow.kind.measured': 'Gemessen',
  'forecast.freezingLevel': 'Nullgradgrenze',
  // ... complete set, mirrored in en.js
};
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `node --check js/i18n/de.js && node --check js/i18n/en.js`
- [ ] **Behavioral Assertion:** T06 completeness test passes: identical key sets, no empty values, no raw-key placeholders.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_