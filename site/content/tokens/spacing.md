---
title: Spacing & sizing
description: 0.25rem step-scale spacing tokens and icon, control, and avatar sizing tokens.
section: Tokens
---

# Spacing & sizing

Spacing tokens come from `packages/theme/src/foundation/spacing.css`. Prefer integer `4px` multiples (`--spacing-1`, `-2`, `-3`, `-4`, `-6`, `-8`, `-12`, `-16`+) over half-steps.

::token-preview{source="spacing" prefix="spacing-" preview="spacing"}
::

## Sizing

Sizing tokens cover icons, controls, and avatars. Composing `--size-control-md` (`40px`) with `touch-target` (`44px`) expands control height to `44px`.

::token-preview{source="sizing" prefix="size-" preview="spacing"}
::
