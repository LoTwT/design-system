---
title: Card & surface
description: Zero-JavaScript elevated card and quiet panel recipes using @ayingott/theme semantic surfaces.
section: Recipes
---

# Card & surface

Zero-JavaScript surface elevation patterns built strictly with `@ayingott/theme` semantic roles. Elevated cards lift subtly with `--shadow-card` in Paper mode and flatten automatically in Ink mode where `--border-default` carries the boundary.

::recipe-showcase{name="card"}
::

## Token notes

- **Elevated card**: `--surface-elevated`, `--border-default`, `--radius-card`, and `--shadow-card`.
- **Quiet panel**: `--surface-panel` and `--border-subtle` with no shadow, ideal for callouts, sidebars, and reading containers.
- **Ink parity**: never rely on shadow alone to separate cards from canvas; always keep a `1px` (`--border-width-surface`) border.
