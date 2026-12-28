---
title: Focus ring
description: Three keyboard-only :focus-visible utilities calibrated across Paper, Ink, and forced-colors.
section: Utilities
---

# Focus ring

Three keyboard-only `:focus-visible` utilities calibrated across Paper, Ink, and `forced-colors`: `focus-ring`, `focus-ring-inset`, and `focus-ring-on-accent`.

## Live focus specimens

<div class="focus-demo-grid">
  <div class="focus-demo-box">
    <span class="focus-demo-label">.focus-ring (offset: 2px)</span>
    <input class="theme-input focus-ring-preview" type="text" value="Neutral surface focus" readonly>
  </div>
  <div class="focus-demo-box">
    <span class="focus-demo-label">.focus-ring-inset (offset: -4px)</span>
    <button type="button" class="theme-action focus-ring-preview focus-ring-preview--inset w-full">Clipped list item</button>
  </div>
  <div class="focus-demo-box">
    <span class="focus-demo-label">.focus-ring-on-accent (offset: -4px)</span>
    <button type="button" class="theme-action theme-action--primary focus-ring-preview--on-accent">Save changes</button>
  </div>
</div>

The preview above forces the ring shape for inspection. In products, these utilities apply only on `:focus-visible` so pointer clicks never leave a persistent outline.

## Keyboard behavior

<div class="grid gap-4 sm:grid-cols-3 my-4">
  <button type="button" class="theme-action focus-ring">Tab focus-ring</button>
  <button type="button" class="theme-action focus-ring-inset">Tab focus-ring-inset</button>
  <button type="button" class="theme-action theme-action--primary focus-ring-on-accent">Tab focus-ring-on-accent</button>
</div>

Under `prefers-contrast: more`, outlines thicken to 3px and focus shadows are removed. Under `forced-colors: active` they use the system `Highlight` outline.

## Usage

```html
<button class="focus-ring rounded-control px-4">Cancel</button>
<button class="focus-ring-inset w-full px-4 text-left">Menu item</button>
<button class="focus-ring-on-accent bg-[var(--accent-primary)] text-[var(--accent-contrast)] px-4">
  Publish
</button>
```
