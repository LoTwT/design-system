# @ayingott/theme

CSS-first Tailwind CSS v4 theme package for Ayingott projects.

Tailwind CSS `^4.0.0` is a required peer dependency. The package itself has no runtime JavaScript dependencies.

## Install

```bash
pnpm add @ayingott/theme tailwindcss
```

## Usage

```css
@import "tailwindcss";
@import "@ayingott/theme";
```

The theme includes tokens, semantic runtime variables, the reading long-form layer, base styles, and small utilities. It does not load web fonts by default.

Opt in to bundled fonts:

```css
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";
@import "@ayingott/theme";
```

`fonts.css` provides Bricolage Grotesque, Space Mono, Literata, and original
LXGW WenKai (霞鹜文楷) v1.522. WenKai supplies Chinese glyphs in all four font
roles, while Latin text keeps Bricolage Grotesque for display, system UI for
body, Literata for reading, and Space Mono for code. Loading remains opt-in.
The bundled faces use the private CSS family name `"Ayingott WenKai"`, so a
locally installed LXGW WenKai does not replace Latin body or code text when
`fonts.css` is not loaded.

WenKai includes real Regular `400` and Medium `500` faces. Use `font-regular`
for normal text or `font-medium` for a slightly heavier treatment, including
on a body/reading container if preferred. The default body weight stays `400`.
WenKai is not variable: `300`, `600`, and `700` do not select additional bundled
weights. In Chrome, Chinese text at `600` or heavier is synthesized from the
Medium face, so `font-semibold`, `font-bold`, and heavier weights look identical;
use `font-medium` as the strongest Chinese emphasis. Chinese glyph widths are not
guaranteed to equal two Space Mono cells.

The self-hosted WOFF2 files preserve all upstream glyphs. CSS `unicode-range`
limits WenKai to Han characters, CJK punctuation, and related Chinese ranges,
excluding emoji/text presentation selectors (`FE0E` / `FE0F`),
so Latin-only text does not request it. Each requested weight downloads a full
file (Regular 7.65 MiB; Medium 8.54 MiB); these are not subsets. All faces use `font-display: swap`. When a
loaded face is unavailable, the browser follows each role's system fallback
stack. See `THIRD_PARTY_NOTICES.md` for source, sizes, checksums,
and the included font license.

## Paper & Ink

Paper is the default semantic theme on `:root`. Ink is its `.dark` companion:

```html
<html class="dark">
  ...
</html>
```

The pair keeps typography, spacing, layout, component anatomy, radius, icons, copy, and interaction structure unchanged. Semantic color, border, accent, focus, status, reading, and depth roles respond to the active mode.

## Neo-Brutalism opt-in

Import the family entry after the default theme:

```css
@import "tailwindcss";
@import "@ayingott/theme";
@import "@ayingott/theme/brutal.css";
```

Apply `.brutal` to the theme root. Keep using `.dark` for the scheme, and place both classes on that same root:

```html
<html class="brutal dark">
  ...
</html>
```

The entry remaps the complete semantic and reading role set, maps card/control radius to zero, remaps `--border-width-surface` and `--border-width-control` to `--border-width-heavy`, and adds zero-blur hard shadows. Removing `.brutal` falls back to Paper or Ink without changing the `.dark` mechanism.

V0 supports the four co-located root states: no classes for Paper, `.dark` for Ink, `.brutal` for Neo Light, and `.brutal.dark` for Neo Dark. Arbitrary mixed nested theme islands are unsupported because splitting the family and scheme axes across nested scopes can produce hybrid mappings.

Keep consumer styles on semantic roles and the two structure roles. `--border-width-surface` and `--border-width-control` are foundation roles that default to `--border-width-thin`; `.brutal` remaps them to `--border-width-heavy`. Importing `brutal.css` makes `--shadow-hard-color` and the `--shadow-hard-sm` / `md` / `lg` size tokens available at `:root`. The family-local `--brutal-*` palette variables are contract-owned implementation details, not a consumer direct-use API.

Physical hard shadows default to `currentColor` in all four root states. Neo card/panel shadows and `pressable` feedback use a separate family depth color, so overriding `--shadow-hard-color` does not recolor them.

Neo Dark uses warm charcoal surfaces, ivory text, separate default/strong borders, dark high-chroma status badges, and dark hard shadows. Use `--border-default` or `--border-strong` for essential control boundaries; `--border-subtle` is decorative. `--accent-soft` is the deep-purple selected surface in Neo Dark and the soft-lavender `#e8dbff` selected surface in Neo Light, where deepened `--text-accent` (`#2542e8`) passes at `5.29:1`; pair selected rows with an accent indicator or border and keep body links underlined across all four modes. The independent depth color preserves Neo Light's existing shadows; consumers continue to use `--shadow-card`, `--shadow-panel`, and `pressable`.

Use the scoped interaction utility with the existing accessibility utilities:

```html
<button class="pressable focus-ring touch-target">Action</button>
```

`pressable` moves only inside `.brutal`, excludes disabled states, and owns a local reduced-motion and forced-colors fallback. The media fallbacks are preserved with Tailwind variants such as `md:pressable` and `brutal:pressable`, and with `@apply pressable`. The default entry still injects no global reduced-motion policy.

Neo-Brutalism (`brutal.css`) is temporarily frozen for Neo-specific changes. Updates to shared `:root` motion tokens (`--duration-relaxed`, `--motion-duration-*`, `--transition-*`, `--animate-pop-in`) cascade under `.brutal` as usual; `pressable` keeps its `120ms` (`--duration-fast`) contract.

## Contract

- Foundation tokens use `@theme static` so all token CSS variables are emitted. Tailwind generates utilities only for namespaces its core utilities read: color, font, text, font-weight, leading, tracking, spacing, size, radius, shadow, border-width, opacity, ease, animate, aspect, breakpoint, and container (for example `bg-lavender-500`, `size-icon-md`, `border-surface`, `opacity-disabled`).
- `--z-*`, `--duration-*`, `--transition-*`, `--grid-gap-*`, `--grid-columns-*`, and `--border-style-*` are variable-only: classes such as `z-modal` or `duration-fast` generate nothing. Use them as `var(...)` or arbitrary values like `z-(--z-modal)`.
- Motion exposes six physical durations (`--duration-instant` `0ms`, `--duration-fast` `120ms`, `--duration-normal` `180ms`, `--duration-slow` `260ms`, `--duration-relaxed` `340ms`, `--duration-slower` `420ms`) and five `:root` semantic duration roles (`--motion-duration-feedback` `120ms`, `--motion-duration-exit` `120ms`, `--motion-duration-surface` `260ms`, `--motion-duration-enter` `340ms`, `--motion-duration-layout` `420ms`). `--transition-interactive`, `--transition-surface`, `--transition-motion`, and `--animate-pop-in` reference those roles so `:root` overrides cascade; overriding a role in a local subtree requires redeclaring any dependent composite transition or animation variable in that subtree.
- Semantic variables such as `--surface-canvas` and `--text-primary` are runtime CSS variables.
- `--shadow-card`, `--shadow-panel`, and `--shadow-focus` are runtime variables remapped by Ink and Neo. The `shadow-card`, `shadow-panel`, and `shadow-focus` utilities read them, so they follow the active mode.
- `--opacity-*` values are percentages, so they work with both `opacity-disabled` and color modifiers such as `bg-black/disabled`.
- Action states use `--accent-contrast`, `--accent-contrast-hover`, and `--accent-contrast-active` with their matching accent backgrounds.
- `focus-ring`, `focus-ring-inset`, and `focus-ring-on-accent` use a 3px outline under `prefers-contrast: more` (without shadow in Paper, Ink, and Neo Light; Neo Dark retains its 2px dark inner ring on neutral and inset focus for dual-contrast visibility) and a system Highlight outline under forced colors; variants and `@apply` preserve these fallbacks.
- Neutral and accent surfaces have separate focus roles (`focus-ring` / `focus-ring-inset` vs `focus-ring-on-accent`). Status treatments expose foreground, background, and border roles while preserving the legacy status aliases. The legacy aliases (`--status-success`, `--status-warning`, …) are not contrast-checked against surfaces; use `-fg` for text and `-border` for standalone icons or outlines.
- `--text-accent` is the standalone indicator role for checked checkboxes/radios, switch tracks, progress fills, and selected-tab underlines: it keeps at least 3:1 on canvas, panel, elevated, and subtle surfaces in every family. `--accent-primary` is a surface fill (about 1.7:1 on the Paper canvas) and should carry `--accent-contrast` content.
- `--border-strong` is the control-boundary role: it keeps at least 3:1 against canvas, panel, elevated, subtle, and muted surfaces in Paper and Ink, and against all surfaces in Neo. Use it for text inputs and other controls identified by their border.
- `--color-syntax-*` code-highlighting colors respond to Paper, Ink, Neo Light, and Neo Dark, and meet 4.5:1 on the canvas and on `--reading-code-bg`.
- Long-form reading variables such as `--reading-measure`, `--reading-line-height`, and `--reading-link` live in the semantic layer and inherit light/dark runtime variables.
- `--container-reading` / `--layout-prose-width` are layout width tokens. `--reading-measure` is the font-relative measure for long-form body copy.
- The theme adds only `--container-reading`, `--container-content`, and `--container-wide`; size steps such as `max-w-md` and `@md` keep Tailwind's default container scale.
- V0 does not publish component primitives or framework adapters.
- The public exports are `.`, `./index.css`, `./brutal.css`, `./fonts.css`, and `./fonts/*`.
