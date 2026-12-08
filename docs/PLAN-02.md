# Task Spec: PLAN-02 - Design tokens with squircle corners and fallback

## 1. Task Lifecycle Metadata

- **Current Status:** [X] Completed
- **Target File:** `css/tokens.css`
- **Prerequisites:** PLAN-01

## 2. Context Isolation Boundary

- **Inbound Signals:** None.
- **Outbound Signals:** CSS custom properties consumed by all component CSS (T03) and screens.
- **Crucial Symbols to Reference:** `--radius-sm/md/lg/xl`, `--corner-shape`, color tokens `--color-bg`, `--color-surface`, `--color-text`, `--color-text-secondary`, `--color-accent`, `--color-border`, `--color-danger`; theme override via `[data-theme="dark"]`.

## 3. Atomic Execution Instructions

1. Define `:root` tokens: radii (8/14/20/28 px), spacing scale, font stack (system), `--corner-shape: round`.
2. Add `@supports (corner-shape: squircle) { :root { --corner-shape: squircle; } }` (REQ-UI-02 progressive enhancement; iOS Safari fallback = plain border-radius).
3. Define light palette (Segelwetter-inspired blue accent) and `[data-theme="dark"]` overrides with WCAG-AA contrast pairs.
4. Define safe-area padding tokens using `env(safe-area-inset-*)` with fallbacks.
5. No component styles in this file — tokens only.

## 4. Architectural Blueprint (Skeleton Snippet)

```css
:root {
  --radius-sm: 8px; --radius-md: 14px; --radius-lg: 20px; --radius-xl: 28px;
  --corner-shape: round;
  /* colors, spacing, fonts */
}
@supports (corner-shape: squircle) {
  :root { --corner-shape: squircle; }
}
[data-theme="dark"] { /* dark overrides */ }
```

## 5. Local Verification & Acceptance Criteria

- [ ] **Automated Test Run:** `grep -c "corner-shape: squircle" css/tokens.css`
- [ ] **Behavioral Assertion:** `@supports (corner-shape: squircle)` block exists; dark theme overrides exist; every radius used later references a token.

## 6. Execution Results & Documentation (To be filled out by the Developer Agent)

- **Implementation Details:** Created `css/tokens.css` as the single source of truth for the design language. Defines corner radii (`--radius-sm/md/lg/xl/pill` = 8/14/20/28px, pill), a `--corner-shape` token defaulting to `round` and upgraded to `squircle` inside `@supports (corner-shape: squircle)` so unsupported browsers (incl. iOS Safari) keep plain `border-radius`. Includes a spacing scale, typography scale, light palette on `:root`, dark palette on `[data-theme="dark"]` (matching the pre-paint bootstrap in index.html), elevation shadows, iOS safe-area tokens via `env(safe-area-inset-*)`, and motion tokens collapsed under `prefers-reduced-motion: reduce`.
- **Terminal & Test Outputs:**

```text
$ grep -c "corner-shape: squircle" css/tokens.css
3
$ grep -c 'data-theme="dark"' css/tokens.css
2
$ grep -c "safe-area-inset" css/tokens.css
4
```

- **Discovered Anomalies/Edge Cases:** None. Note: `corner-shape` support is still limited (Safari 26+/Chrome 139+); the `@supports` gate is the documented fallback strategy per SPEC.