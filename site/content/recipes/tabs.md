---
title: Tabs
description: Accessible roving-tabindex tabs with 44px hit targets and a 2px --text-accent underline indicator.
section: Recipes
---

# Tabs

Accessible horizontal tabs with roving-tabindex arrow-key navigation, `44px` (`--touch-target-min`) tab triggers, and a `2px` `--text-accent` active underline indicator.

::recipe-boundary-banner
::

::recipe-showcase{name="tabs"}
::

## Accessibility & token notes

- **Keyboard navigation**: `ArrowLeft` / `ArrowRight` move focus across tabs while keeping the whole tablist as a single `Tab` stop.
- **Focus inside clipped rails**: apply `focus-ring-inset` on tab triggers so focus rings never clip against overflow containers.
- **Indicator contrast**: the `2px` active underline uses `--text-accent` (`5.84:1` Paper / `10.09:1` Ink) for clear non-text contrast in both modes.
