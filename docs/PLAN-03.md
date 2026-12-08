# Task Spec: PLAN-03 - Base and component CSS

## 1. Task Lifecycle Metadata

- **Current Status:** [ ] Open
- **Target File:** `css/base.css`
- **Prerequisites:** PLAN-02

## 2. Context Isolation Boundary

- **Inbound Signals:** Tokens from `css/tokens.css`.
- **Outbound Signals:** Class-based styles for all UI components used by T20–T30.
- **Crucial Symbols to Reference:** `.card`, `.btn`, `.btn-primary`, `.chip`, `.dialog`, `.sheet`, `.tabs`, `.tab`, `.station-card`, `.forecast-table`, `.ptr-indicator`, `.ios-hint`, `.footer`, `.generated-label` (visually distinguished generated station names, REQ-STA-03), `.stale-badge`.

## 3. Atomic Execution Instructions

1. `css/base.css`: modern reset, typography, `body` layout with safe-area padding, `prefers-reduced-motion` media query disabling transitions/animations.
2. `css/components.css`: all component classes; every rounded element uses `border-radius: var(--radius-*)` + `corner-shape: var(--corner-shape)`.
3. Responsive: mobile-first; favorites grid single column on phones, 2 columns ≥600 px; forecast table becomes tabs on narrow screens (`.tabs` pattern).
4. Keyboard focus styles (`:focus-visible`) and ARIA-friendly hit targets ≥44 px.
5. `css/app.css`: screen-specific layout (favorites list, detail, picker map container with fixed height, footer).

## 4. Architectural Blueprint (Skeleton Snippet)

```css
.card {
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  corner-shape: var(--corner-shape);
  padding: var(--space-4);
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `grep -L "corner-shape" css/components.css || echo MISSING`
- [ ] **Behavioral Assertion:** No hardcoded pixel radii in component CSS (all via tokens); reduced-motion block present; focus-visible styles present.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** _[Developer Agent]_
- **Terminal & Test Outputs:**

```text
[Developer Agent]
```

- **Discovered Anomalies/Edge Cases:** _[Developer Agent]_