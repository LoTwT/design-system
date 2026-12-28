---
title: Popover & tooltip
description: Floating popover panels and calm non-inverted tooltips anchored cleanly over canvas and panel surfaces.
section: Recipes
---

# Popover & tooltip

Floating popover panels and quiet tooltips rendered on `--surface-elevated` with `--border-default` and `--shadow-panel` / `--shadow-card`.

::recipe-boundary-banner
::

::recipe-showcase{name="popover"}
::

## Accessibility & token notes

- **Calm non-inverted tooltips**: Paper & Ink keeps tooltip styling consistent across modes (`--surface-elevated` + `--border-default` + `--text-primary`) rather than flashing bright inverted surfaces in Ink mode.
- **Layering & motion**: popovers use `--z-popover` with `--motion-duration-surface` (`260ms`) enter and `--motion-duration-exit` (`120ms`) exit; tooltips use `--z-tooltip` with `--duration-fast` (`120ms`).
- **Reduced motion**: strip translation and scale transforms under `prefers-reduced-motion: reduce`, keeping a `120ms` opacity fade.
