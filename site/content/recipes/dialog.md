---
title: Dialog
description: Centered modal dialog and confirmation alert dialog over --scrim with focus containment and calm exit pacing.
section: Recipes
---

# Dialog

Centered modal and destructive confirmation dialogs rendered on `--surface-elevated` above `--scrim`, with focus containment, `Escape` dismissal, and `340ms` enter / `180ms` exit motion choreography.

::recipe-boundary-banner
::

::recipe-showcase{name="dialog"}
::

## Accessibility & motion notes

- **Ink surface separation**: `--shadow-panel` flattens to `none` in Ink mode, so dialogs must always retain `--border-default` to separate `--surface-elevated` from `--scrim`.
- **Destructive actions**: confirmation dialogs use the verified soft danger trio (`--status-danger-bg`, `--status-danger-fg`, `--status-danger-border`) for high contrast in both modes.
- **Motion & reduced motion**: entry runs at `--motion-duration-enter` (`340ms`) with `--ease-emphasized`; exit runs at `--duration-normal` (`180ms`) with `--ease-in-soft`. Under `prefers-reduced-motion: reduce`, spatial travel is removed and transitions degrade to a `120ms` (`--duration-fast`) opacity fade.
