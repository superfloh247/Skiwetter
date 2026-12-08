# Task Spec: PLAN-03 - Base and component CSS

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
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

- **Implementation Details:** Created three stylesheets. `css/base.css`: modern reset (`box-sizing`, margin resets), typography from tokens, `body` layout with `env(safe-area-inset-*)` padding, app shell (`#app`, header/main/footer), `.visually-hidden`, `:focus-visible` outline, and a `prefers-reduced-motion` block disabling all animations/transitions. `css/components.css`: all component classes (`.card`, `.btn`/`.btn-primary`/`.btn-danger`/`.btn-icon`, `.input`, `.chip`, `.badge`, `.stale-badge`, `.generated-label` with italic + `* ` prefix marker, `.tabs`/`.tab`, `.station-card`, `.forecast-table`, `.dialog` with `::backdrop`, `.sheet`, `.ptr-indicator` with spinner, `.ios-hint`, `.footer` with Ko-fi link slot, `.skeleton`, `.empty-state`, `.error-message`); every rounded element combines `border-radius: var(--radius-*)` with `corner-shape: var(--corner-shape)`; hit targets ≥44 px. `css/app.css`: mobile-first screen layouts — favorites grid single column → 2 columns ≥600 px, stations grid 1→3 columns, forecast tabs pattern for narrow screens, map container with fixed `50dvh` height, candidate list, settings row, about section.
- **Terminal & Test Outputs:**

```text
$ grep -L "corner-shape" css/components.css || echo MISSING
(no output — file contains corner-shape)
$ grep -nE "border-radius: *[0-9]" css/components.css css/app.css
css/components.css:251:  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
$ grep -c "prefers-reduced-motion" css/base.css
1
$ grep -c "focus-visible" css/base.css css/components.css
css/base.css:1
css/components.css:1
```

- **Discovered Anomalies/Edge Cases:** The only numeric radius occurrence is `0 0` on `.ptr-indicator` top corners (flush against the viewport edge by design); all non-zero radii come from tokens. `corner-shape` on multi-value `border-radius` (sheet, ptr-indicator) is valid CSS and degrades gracefully where unsupported.