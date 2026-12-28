---
title: Focus ring
description: Accessible keyboard focus-visible utilities for neutral, inset, and accent surfaces.
section: Utilities
---

# Focus ring

V0 ships three focus utilities:

```txt
focus-ring
focus-ring-inset
focus-ring-on-accent
```

## Preview

<div class="grid gap-4 sm:grid-cols-3 my-4">
  <button type="button" class="theme-action focus-ring-preview">
    focus-ring
  </button>
  <button type="button" class="theme-action focus-ring-preview focus-ring-preview--inset">
    focus-ring-inset
  </button>
  <button type="button" class="theme-action theme-action--primary focus-ring-preview--on-accent">
    focus-ring-on-accent
  </button>
</div>

The page forces the ring shape for inspection. In products, the utilities apply only on `:focus-visible` so mouse interaction does not leave a persistent ring.

## Keyboard behavior

<div class="grid gap-4 sm:grid-cols-3 my-4">
  <button type="button" class="theme-action focus-ring">
    Tab focus-ring
  </button>
  <button type="button" class="theme-action focus-ring-inset">
    Tab focus-ring-inset
  </button>
  <button type="button" class="theme-action theme-action--primary focus-ring-on-accent">
    Tab focus-ring-on-accent
  </button>
</div>

Use keyboard navigation to inspect the real utility behavior. These controls render the ring only when they match `:focus-visible`.

Under `prefers-contrast: more`, outlines thicken to 3px and focus shadows are removed. Under forced colors they use the system Highlight outline. These fallbacks also apply when the utility is used through Tailwind variants or `@apply`.
