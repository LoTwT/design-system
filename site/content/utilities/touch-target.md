---
title: Touch target
description: 44px minimum hit target utilities for standalone controls and inline links.
section: Utilities
---

# Touch target

V0 ships two touch utilities with different minimum-size rules:

- `touch-target` sets both the minimum width and minimum height.
- `touch-target-inline` sets the minimum height and adds horizontal padding for text links; it does not independently guarantee a 44px minimum width.

Consumers must choose a layout that honors minimum sizes, such as `inline-flex`, `block`, or a grid item. Ordinary `display: inline` links ignore these minimum sizes. Neither utility sets display or alignment.

```txt
touch-target
touch-target-inline
```

## Preview

<div class="grid gap-4 sm:grid-cols-2 my-4">
  <button type="button" class="touch-target rounded-control border demo-control">
    44px target
  </button>
  <a class="inline-flex items-center touch-target-inline rounded-control border no-underline demo-control" href="#preview" style="color: var(--text-accent);">
    inline touch target
  </a>
</div>

`--touch-target-min` defaults to `2.75rem` (44px).
