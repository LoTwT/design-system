---
title: Getting started
description: Install and configure @ayingott/theme in a Tailwind CSS v4 project.
section: Guide
---

# Getting started

Install the theme package in a Tailwind CSS v4 project:

```bash
pnpm add @ayingott/theme tailwindcss
```

Import the theme CSS:

```css
@import "tailwindcss";
@import "@ayingott/theme";
```

Opt in to bundled fonts when the project should use Bricolage Grotesque, Space Mono, and Literata, plus LXGW WenKai for Chinese text:

```css
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";
@import "@ayingott/theme";
```

## Paper & Ink

Paper is active by default (`:root`). Apply `.dark` to activate Ink:

```html
<html class="dark">
  ...
</html>
```

The same semantic variables update through CSS cascade. Typography, spacing, layout, component anatomy, radius, icons, copy, and interaction structure remain unchanged. Consumers do not need a framework adapter. See [Theme overview](/guide/theme-overview) for Paper and Ink specimens, [Effects](/tokens/effects) for radius, shadow, and border-width roles, [Motion](/tokens/motion) for durations, easing curves, and motion roles, and [Semantic variables](/tokens/semantic) for mode-relative intent guidance.

## Status roles

The legacy `--status-success`, `--status-warning`, `--status-danger`, and `--status-info` variables are compatibility accent aliases. They do not carry a standalone contrast guarantee. Status text and components should use the verified foreground, background, and border roles together:

```css
.status-success {
  color: var(--status-success-fg);
  background: var(--status-success-bg);
  border-color: var(--status-success-border);
}
```

## Reduced motion

The package intentionally does not add a global `prefers-reduced-motion` override. Consumers own reduced-motion behavior at the component level: degrade displacement and scale transitions to an opacity-only fade with `var(--duration-fast)` (`120ms`), and stop decorative infinite animations (such as skeleton breathing):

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
