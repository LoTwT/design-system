---
title: Drawer
description: Edge-anchored side drawer over --scrim with scrollbar-thin scrolling and keyboard Escape return.
section: Recipes
---

# Drawer

Edge-anchored side sheet over `--scrim` using `--surface-elevated`, `--border-default`, and opt-in `scrollbar-thin` for long overflow bodies.

::recipe-boundary-banner
::

::recipe-showcase{name="drawer"}
::

## Accessibility & token notes

- **Z-index & scrim**: pair `--z-modal` with `--scrim` (never `--opacity-overlay`) so backdrop attenuation stays balanced in Paper (`36%`) and Ink (`64%`).
- **Scroll containment**: apply `scrollbar-thin` and `overscroll-behavior: contain` on the inner scrolling region so long drawers never scroll-chain into the background page.
- **Close affordance**: header close icon button enforces `--touch-target-min` (`44px × 44px`) and returns keyboard focus to the trigger on `Escape` or dismiss.
