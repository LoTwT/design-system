---
title: Typography
description: Font families, reading leading, and the 13-step type scale.
section: Tokens
---

# Typography

Typography tokens come from `packages/theme/src/foundation/typography.css`.

## Font families

::font-role-specimen
::

With `@ayingott/theme/fonts.css`, all four roles use unmodified upstream LXGW WenKai for Chinese glyphs, registered under the opt-in CSS `@font-face` family alias `"LXGW WenKai Opt-In"` so a locally installed `"LXGW WenKai"` does not take over Latin body or monospace code text when `fonts.css` is omitted. Latin text retains Bricolage Grotesque, system UI, Space Mono, and Literata respectively. Without the opt-in import, the font stacks use available local/system fallbacks.

WenKai ships real `400` (Regular) and `500` (Medium) faces. Use `font-medium` for slightly heavier Chinese text; the theme's `600` / `700` tokens do not add real WenKai weights. See [Bundled fonts](/fonts) for a weight comparison and loading details.

## Reading leading

| Token | Value | Use |
| --- | --- | --- |
| `--leading-reading` | `1.7` | Long-form paragraph rhythm |

## Type scale

Readable body copy uses `--text-base` (`16px`) or `--text-sm` (`14px`); auxiliary metadata must not drop below `--text-xs` (`12px`). `--text-2xs` (`10px`) is restricted. Use `font-variant-numeric: tabular-nums` for dynamic or column-aligned numerals.

`--text-5xl` (`1.1`), `--text-6xl` (`1.05`), and `--text-7xl` (`1`) use display line heights tighter than the native line boxes of Bricolage Grotesque, Literata, and Space Mono. Do not pair them directly with `overflow: hidden` or `line-clamp`, which clips descenders (`g`, `y`, `p`, `q`, `j`).

::type-scale
::
