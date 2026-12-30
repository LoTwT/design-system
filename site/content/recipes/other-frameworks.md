---
title: Using with other frameworks
description: Four integration invariants and the CSS @layer template for pairing @ayingott/theme with React, Solid, Svelte, or plain HTML.
section: Recipes
---

# Using with other frameworks

`@ayingott/theme` has zero framework coupling. Apply the exact same CSS layer order, semantic tokens, and ARIA state selectors with React, Solid, Svelte, Angular, Web Components, or plain HTML.

## Four integration invariants

<ol class="invariant-list">
  <li class="invariant-row">
    <div class="invariant-head"><span class="invariant-num">01</span><span class="invariant-title">CSS entry order</span></div>
    <div class="invariant-desc">Declare optional primitive layers before <code>theme</code>, import <code>tailwindcss</code>, then opt in to <code>fonts.css</code> and <code>@ayingott/theme</code>.</div>
  </li>
  <li class="invariant-row">
    <div class="invariant-head"><span class="invariant-num">02</span><span class="invariant-title">Single .dark class</span></div>
    <div class="invariant-desc">Toggle <code>.dark</code> on <code>&lt;html&gt;</code>; avoid framework-specific dark-mode JS wrappers that duplicate CSS variables.</div>
  </li>
  <li class="invariant-row">
    <div class="invariant-head"><span class="invariant-num">03</span><span class="invariant-title">ARIA &amp; state hooks</span></div>
    <div class="invariant-desc">Style interactive states via standard <code>[aria-checked="true"]</code>, <code>[aria-selected="true"]</code>, <code>[aria-invalid="true"]</code>, or your headless library's state attributes.</div>
  </li>
  <li class="invariant-row">
    <div class="invariant-head"><span class="invariant-num">04</span><span class="invariant-title">Reduced motion</span></div>
    <div class="invariant-desc">Strip spatial transforms under <code>prefers-reduced-motion: reduce</code> and keep <code>120ms</code> (<code>--duration-fast</code>) opacity fades.</div>
  </li>
</ol>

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
