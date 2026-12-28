---
title: Checkbox, radio & switch
description: High-contrast selection controls using --text-accent standalone indicators and 44px touch targets.
section: Recipes
---

# Checkbox, radio & switch

Checkbox, radio group, and toggle switch recipes calibrated for Paper and Ink. Standalone indicators use `--text-accent` (`>= 5.8:1` on canvas) paired with `--text-inverse` checkmarks and switch thumbs.

::recipe-boundary-banner
::

::recipe-showcase{name="selection"}
::

## Accessibility & token notes

- **Why `--text-accent` instead of `--accent-primary`**: on Paper canvas, `--accent-primary` (`#c7b6f5`) is only `~1.7:1`. Checked checkboxes, selected radio rings, and active switch tracks must use `--text-accent` (`5.84:1` Paper / `10.09:1` Ink) with `--text-inverse` foreground marks (`6.06:1` Paper / `9.86:1` Ink).
- **Touch targets**: every label row enforces `--touch-target-min` (`44px`), and the `24px` switch track expands its vertical hit area to `44px` via a `::before` pseudo-element.
- **Motion**: switch thumb travel uses `--duration-normal` (`180ms`) with `--ease-emphasized` and drops to `0s` under `prefers-reduced-motion: reduce`.
