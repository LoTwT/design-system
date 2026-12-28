---
title: Badge & kbd
description: Zero-JavaScript status badges, neutral tags, and monospace keyboard shortcut caps.
section: Recipes
---

# Badge & kbd

Zero-JavaScript status pills, neutral tags, and keyboard shortcut caps backed by WCAG AA semantic pairs across Paper and Ink modes.

::recipe-showcase{name="badge"}
::

## Token notes

- **Status roles**: always pair `--status-*-fg`, `--status-*-bg`, and `--status-*-border` together instead of mixing raw foundation ramps.
- **Accent pill**: pair `--accent-soft` background with `--text-accent` text (`>= 5.2:1` in Paper, `>= 7.7:1` in Ink).
- **Keyboard caps**: use `--font-mono`, `--text-xs` (`12px`), `--surface-elevated`, and `--border-default`.
