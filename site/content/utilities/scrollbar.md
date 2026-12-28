---
title: Scrollbar
description: Opt-in standard-CSS-first scrollbar utilities and Paper & Ink semantic scrollbar tokens.
section: Utilities
---

# Scrollbar

Opt-in scrollbar utilities (`scrollbar-thin` and `scrollbar-none`) using standard `scrollbar-width` / `scrollbar-color` first, with `@supports`-isolated WebKit fallbacks and automatic `forced-colors` preservation. `base.css` never alters native browser scrollbars globally.

## Interactive scroll panes

Scroll each container with wheel, touch, or keyboard (`Tab` then arrow keys), and toggle Paper / Ink in the header to inspect live `--scrollbar-*` adaptation.

::scrollbar-demo
::

## How it works

- `scrollbar-thin` uses standard CSS properties first (`scrollbar-width: thin` and `scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)`), so macOS overlay scrollbars stay non-intrusive without reserving a permanent gutter.
- Legacy engines without `scrollbar-color` receive a `::-webkit-scrollbar` fallback gated by `@supports not (scrollbar-color: auto)` (`6px × 6px`, `--radius-full`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, and `--scrollbar-track`).
- Under `prefers-contrast: more`, `scrollbar-thin` switches the thumb color to `var(--border-strong)`. Under `forced-colors: active`, it resets `scrollbar-color: auto` so system colors take over.
- `scrollbar-none` sets `scrollbar-width: none` and hides `::-webkit-scrollbar` while preserving wheel, touch, and keyboard scrolling.

## Usage

```html
<nav class="overflow-y-auto scrollbar-thin">...</nav>
<div class="overflow-x-auto scrollbar-none">...</div>
```

```css
/* Opt in on the document root if you want Paper & Ink scrollbar colors globally */
html {
  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
```
