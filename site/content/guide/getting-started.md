---
title: Getting started
description: Install and configure @ayingott/theme in any Tailwind CSS v4 project.
section: Guide
---

# Getting started

Install `@ayingott/theme` in any Tailwind CSS v4 project. Runtime tokens live inside `@layer theme` with zero JavaScript overhead.

## 01 · Install package

Requires `tailwindcss >= 4.0.0 < 5.0.0` as a peer dependency. No PostCSS plugin or JavaScript config is needed.

```bash
pnpm add @ayingott/theme tailwindcss
```

## 02 · Import in your CSS entry

Import `@ayingott/theme` after `tailwindcss`. Bundled webfonts are opt-in via `@ayingott/theme/fonts.css`:

```css
@import "tailwindcss";
/* Optional: opt-in bundled webfonts */
@import "@ayingott/theme/fonts.css";
@import "@ayingott/theme";
```

<div class="doc-callout">
  <strong>Cascade layer:</strong> Runtime variables (<code>:root</code> and <code>.dark</code>) live in <code>@layer theme</code>, below <code>@layer base</code> and unlayered CSS. Pair <code>:root</code> and <code>.dark</code> overrides so unlayered <code>:root</code> rules do not shadow Ink mode.
</div>

## 03 · Toggle Paper and Ink modes

Paper is active by default (`:root`). Add or remove `.dark` on `<html>` to switch every semantic token to Ink mode:

```html
<html class="dark">
  ...
</html>
```

```ts
document.documentElement.classList.toggle("dark")
```

## Status roles

The legacy `--status-success`, `--status-warning`, `--status-danger`, and `--status-info` variables are compatibility accent aliases. Status text and components should use the verified foreground, background, and border roles together:

```css
.status-success {
  color: var(--status-success-fg);
  background: var(--status-success-bg);
  border-color: var(--status-success-border);
}
```

## Reduced motion

The package intentionally does not add a global `prefers-reduced-motion` override. Consumers own reduced-motion behavior at the component level: degrade displacement and scale transitions to an opacity-only fade with `var(--duration-fast)` (`120ms`), and stop decorative infinite animations:

```css
.panel {
  transition: var(--transition-motion);
}

.panel-pop {
  animation: var(--animate-pop-in);
}

@media (prefers-reduced-motion: reduce) {
  .panel {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    transform: none;
  }

  .panel-pop {
    animation: ayingott-fade-in var(--duration-fast) var(--ease-standard);
  }
}
```

<div class="next-grid">
  <a href="/guide/theme-overview" class="next-card">
    <span class="next-card__kicker">Next · Guide</span>
    <span class="next-card__title">Theme overview →</span>
  </a>
  <a href="/tokens/semantic" class="next-card">
    <span class="next-card__kicker">Reference · Tokens</span>
    <span class="next-card__title">Semantic tokens →</span>
  </a>
</div>
