---
title: Button
description: Primary, secondary, ghost, disabled, and async pending button recipes with 44px touch targets and focus rings.
section: Recipes
---

# Button

Primary, secondary, ghost, disabled, and async-pending action buttons with guaranteed `44px` (`--touch-target-min`) hit areas and mode-calibrated focus rings.

::recipe-boundary-banner
::

::recipe-showcase{name="button"}
::

## Accessibility & motion notes

- **Primary action contrast**: pair `--accent-primary` with `--accent-contrast` (`6.19:1` Paper / `6.21:1` Ink) and use `focus-ring-on-accent` (inset `-4px`) so keyboard focus remains visible against the filled surface.
- **Disabled controls**: map disabled buttons to `--surface-muted`, `--border-subtle`, and `--text-muted` rather than lowering overall opacity.
- **Motion**: hover and press transitions use `--transition-interactive` (`120ms`) and collapse to `0s` under `prefers-reduced-motion: reduce`.
