---
title: Touch target
description: Guarantees a minimum 44px x 44px (2.75rem) interactive hit area via touch-target and touch-target-inline.
section: Utilities
---

# Touch target

Guarantees a minimum `44px × 44px` (`2.75rem`) interactive hit area via `touch-target` (square/block controls) and `touch-target-inline` (inline text/action controls). `--touch-target-min` defaults to `2.75rem` (44px).

## Hitbox comparison

<div class="hit-stage">
  <div class="hit-item">
    <button type="button" class="hit-box touch-target" aria-label="44 by 44 touch target specimen">×</button>
    <span class="hit-cap">.touch-target (44 × 44)</span>
  </div>
  <div class="hit-item">
    <a class="hit-box--inline touch-target-inline no-underline" href="/tokens/semantic">View tokens</a>
    <span class="hit-cap">.touch-target-inline (44px tall)</span>
  </div>
  <div class="hit-item">
    <span class="hit-box--small" aria-hidden="true">×</span>
    <span class="hit-cap">24 × 24 (Fail)</span>
  </div>
</div>

<div class="doc-callout">
  <strong>Inline display rule:</strong> Plain <code>display: inline</code> anchors ignore <code>min-height</code> and <code>min-width</code>. Combine <code>touch-target</code> or <code>touch-target-inline</code> with <code>inline-flex</code> or <code>block</code> so the 44px hit area takes effect.
</div>

## Usage

```html
<button class="touch-target focus-ring inline-flex items-center justify-center rounded-control">
  ×
</button>
<a class="touch-target-inline focus-ring inline-flex items-center" href="/tokens/semantic">
  Explore tokens
</a>
```
