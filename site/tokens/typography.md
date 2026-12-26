# Typography

Typography tokens come from `packages/theme/src/foundation/typography.css`.

## Font families

<FontRoleSpecimen />

With `@ayingott/theme/fonts.css`, all four roles use unmodified upstream LXGW WenKai for Chinese glyphs, registered under the opt-in CSS `@font-face` family alias `"LXGW WenKai Opt-In"` so a locally installed `"LXGW WenKai"` does not take over Latin body or monospace code text when `fonts.css` is omitted. Latin text retains Bricolage Grotesque, system UI, Space Mono, and Literata respectively. Without the opt-in import, the font stacks use available local/system fallbacks.

WenKai ships real `400` (Regular) and `500` (Medium) faces. Use `font-medium` for slightly heavier Chinese text; the theme's `600` / `700` tokens do not add real WenKai weights. See [Fonts](/fonts) for a weight comparison and loading details.

## Reading leading

| Token | Value | Use |
| --- | --- | --- |
| `--leading-reading` | `1.7` | Long-form paragraph rhythm |

## Type scale

Readable body copy uses `--text-base` (`16px`) or `--text-sm` (`14px`); auxiliary metadata must not drop below `--text-xs` (`12px`). `--text-2xs` (`10px`) is restricted. Use `font-variant-numeric: tabular-nums` for dynamic or column-aligned numerals.

<TypeScale />
