---
title: Using with other frameworks
description: Four integration invariants and the CSS @layer template for pairing @ayingott/theme with React, Solid, Svelte, or plain HTML.
section: Recipes
---

# Using with other frameworks

`@ayingott/theme` has zero framework coupling. Apply the exact same CSS layer order, semantic tokens, and ARIA state selectors with React, Solid, Svelte, Angular, Web Components, or plain HTML.

## Four integration invariants

<div class="checklist-grid">
  <div class="chk-card">
    <h3>1. CSS entry order</h3>
    <p>Declare optional primitive layers before <code>theme</code>, import <code>tailwindcss</code>, then opt-in <code>fonts.css</code> and <code>@ayingott/theme</code>.</p>
  </div>
  <div class="chk-card">
    <h3>2. Single .dark class</h3>
    <p>Toggle <code>.dark</code> on <code>&lt;html&gt;</code>; avoid framework-specific dark-mode JS wrappers that duplicate CSS variables.</p>
  </div>
  <div class="chk-card">
    <h3>3. ARIA &amp; state hooks</h3>
    <p>Style interactive states via standard <code>[aria-checked="true"]</code>, <code>[aria-selected="true"]</code>, <code>[aria-invalid="true"]</code>, or your headless library's state attributes.</p>
  </div>
  <div class="chk-card">
    <h3>4. Reduced motion</h3>
    <p>Strip spatial transforms under <code>prefers-reduced-motion: reduce</code> and keep <code>120ms</code> (<code>--duration-fast</code>) opacity fades.</p>
  </div>
</div>

## Layer order template

When pairing `@ayingott/theme` with any third-party headless primitive stylesheet, place that primitive layer ahead of `theme` so semantic tokens win cleanly:

```css
@layer primitives, theme, base, components, utilities;
@import "tailwindcss";
@import "@ayingott/theme/fonts.css"; /* optional */
@import "@ayingott/theme";
```

## Mapping headless state attributes

All CSS snippets in the **Tokens & CSS** tab of each recipe depend only on `@ayingott/theme` custom properties and standard ARIA / DOM attributes. When wiring another headless primitive library (such as Radix, Ark UI, Base UI, Melt UI, or native HTML `<dialog>` / `popover`), map only the state selector:

| Component state | Standard ARIA / HTML selector | Semantic token role |
| --- | --- | --- |
| Checked / selected indicator | `[aria-checked="true"]`, `:checked` | `--text-accent` + `--text-inverse` |
| Active tab underline | `[aria-selected="true"]` | `--text-accent` |
| Invalid input border | `[aria-invalid="true"]` | `--status-danger-border` |
| Modal / drawer backdrop | `::backdrop` or overlay wrapper | `--scrim` |
| Keyboard focus outline | `:focus-visible` | `focus-ring`, `focus-ring-inset`, `focus-ring-on-accent` |
