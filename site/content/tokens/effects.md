---
title: Effects & radii
description: Radius scale, mode-aware shadows, and surface/control border width structure roles.
section: Tokens
---

# Effects & radii

Effects cover radius, shadow, and border-width tokens. Motion durations, semantic roles, easing curves, and component recipes live on the dedicated [Motion](/tokens/motion) page.

## Radius

Radius steps follow integer multiples of `4px` (`--radius-sm` `4px`, `--radius-md` / `--radius-control` `8px`, `--radius-lg` / `--radius-card` `12px`, `--radius-xl` `16px`, `--radius-2xl` `24px`), with `--radius-xs` (`2px`) reserved for micro-elements. Keep nested elements close to an outer edge concentric (`outer ≈ inner + padding`).

::token-preview{source="radius" prefix="radius-" preview="radius" layout="grid"}
::

## Shadow

`--shadow-card`, `--shadow-panel`, and `--shadow-focus` are mode-remapped runtime variables with matching `shadow-card`, `shadow-panel`, and `shadow-focus` utilities. In Ink (`.dark`), `--shadow-card` and `--shadow-panel` flatten to `--shadow-none` so dark elevation relies on surface steps and borders.

::token-preview{source="shadow" prefix="shadow-" preview="shadow" layout="grid"}
::

## Border width

::token-preview{source="border" prefix="border-width-" preview="border" layout="grid"}
::

`--border-width-surface` and `--border-width-control` are foundation structure roles that map to `--border-width-thin` (`1px`), so consumer CSS references them directly:

```css
.card {
  border: var(--border-width-surface) solid var(--border-default);
}

.button {
  border: var(--border-width-control) solid var(--border-default);
}

.input {
  border: var(--border-width-control) solid var(--border-strong);
}
```

`--border-strong` keeps at least 3:1 against every surface in both Paper and Ink, so use it when the border alone identifies a control such as a text input.

## Motion

::effects-motion-callout
::
