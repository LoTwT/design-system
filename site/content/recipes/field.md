---
title: Field & input
description: Accessible labeled text inputs with helper descriptions, live error states, and calibrated focus rings.
section: Recipes
---

# Field & input

Accessible form fields with automatic `id` / `for` / `aria-describedby` wiring, `--border-strong` control boundaries (`>= 3:1` non-text contrast), and `--status-danger-border` / `--status-danger-fg` invalid states.

::recipe-boundary-banner
::

::recipe-showcase{name="field"}
::

## Accessibility & token notes

- **Control borders**: inputs use `--border-width-control` (`1px`) with `--border-strong` so resting field boundaries clear WCAG 1.4.11 (`>= 3:1`) on every surface.
- **Placeholders & helper copy**: `--text-muted` maintains `>= 5.37:1` contrast across canvas, panel, and elevated surfaces.
- **Error feedback**: pair `--status-danger-border` on `[aria-invalid="true"]` with an explicit text message in `--status-danger-fg` rather than relying on border color alone.
