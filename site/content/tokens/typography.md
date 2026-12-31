---
title: Typography
description: Four font stacks, a 13-step type scale, and a long-form reading layer.
section: Tokens
---

# Typography

Four font stacks (`--font-display`, `--font-sans`, `--font-reading`, `--font-mono`), a 13-step type scale from `--text-2xs` (`10px`, restricted) to `--text-7xl` (`72px`), and a long-form reading layer from `packages/theme/src/foundation/typography.css`.

## Type scale

Readable body copy uses `--text-base` (`16px`) or `--text-sm` (`14px`); auxiliary metadata must not drop below `--text-xs` (`12px`). `--text-2xs` (`10px`) is restricted. Use `font-variant-numeric: tabular-nums` for dynamic or column-aligned numerals.

`--text-5xl` (`1.1`), `--text-6xl` (`1.05`), and `--text-7xl` (`1`) use display line heights tighter than native line boxes. Do not pair them directly with `overflow: hidden` or `line-clamp`, which clips descenders (`g`, `y`, `p`, `q`, `j`).

::type-scale
::

## Font families

| Token | Stack | Use |
| --- | --- | --- |
| `--font-display` | Source Sans 3 + `"LXGW WenKai Opt-In"` | Page titles, hero text, compact UI labels |
| `--font-sans` | Source Sans 3 + `"LXGW WenKai Opt-In"` | Body copy and regular UI controls |
| `--font-reading` | Source Sans 3 + `"LXGW WenKai Opt-In"` | Long-form reading body and headings (`65ch · 1.7`) |
| `--font-mono` | Paper Mono (`100..800`) + `"LXGW WenKai Opt-In"` | Code, tokens, dates, and technical metadata |

With `@ayingott/theme/fonts.css`, Chinese glyphs use unmodified upstream LXGW WenKai (`400` / `500`) under the opt-in `@font-face` alias `"LXGW WenKai Opt-In"` with CJK `unicode-range` so Latin routes never download CJK fonts. See [Bundled fonts](/fonts) for the live 400 vs 500 WenKai specimen and loading details.

## Reading leading

| Token | Value | Use |
| --- | --- | --- |
| `--leading-reading` | `1.7` | Long-form paragraph rhythm |
