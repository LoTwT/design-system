---
title: Scrollbar
description: Opt-in standard-CSS-first scrollbar utilities and Paper & Ink semantic scrollbar tokens.
section: Utilities
---

# Scrollbar

Scrollbar styling in `@ayingott/theme` is strictly opt-in. `base.css` does not alter native browser scrollbars; consumers choose where to apply `scrollbar-thin`, `scrollbar-none`, or the `--scrollbar-*` semantic variables.

```txt
scrollbar-thin
scrollbar-none
```

## Preview

::scrollbar-demo
::

## How it works

`scrollbar-thin` uses standard CSS properties first (`scrollbar-width: thin` and `scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)`), so macOS overlay scrollbars remain non-intrusive without reserving a permanent gutter. Legacy engines that do not support `scrollbar-color` receive a `::-webkit-scrollbar` fallback gated by `@supports not (scrollbar-color: auto)` (`6px × 6px`, `--radius-full`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, and `--scrollbar-track`).

- Under `prefers-contrast: more`, `scrollbar-thin` switches the thumb color to `var(--border-strong)`.
- Under `forced-colors: active`, `scrollbar-thin` resets `scrollbar-color: auto` so system colors take over.
- `scrollbar-none` sets `scrollbar-width: none` and hides `::-webkit-scrollbar` while preserving wheel, touch, and keyboard scrolling. Use it only when overflow is clearly communicated by another visual cue such as edge-clipped items or explicit scroll controls.

## Usage

Scoped container utilities:

```html
<div class="overflow-y-auto scrollbar-thin">...</div>
<nav class="overflow-x-auto scrollbar-none">...</nav>
```

Optional global opt-in in consumer CSS (keeps native width while applying Paper and Ink semantic scrollbar colors):

```css
html {
  scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
```
