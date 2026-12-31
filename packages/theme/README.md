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

`fonts.css` provides Source Sans 3 (variable `wght 200..900`), Paper Mono
(variable `wght 100..800`), and unmodified upstream LXGW WenKai (霞鹜文楷)
v1.522. WenKai supplies Chinese glyphs in all four font roles, while Latin text
uses Source Sans 3 for display, body (`--font-sans`), and reading
(`--font-reading`), and Paper Mono for code (`--font-mono`). Loading remains
opt-in. `fonts.css` registers those unmodified upstream WenKai files under the
opt-in CSS `@font-face` family alias `"LXGW WenKai Opt-In"` (rather than the
unscoped `"LXGW WenKai"`), so a locally installed `"LXGW WenKai"` does not take
over Latin body or monospace code text when `fonts.css` is not loaded.

WenKai includes real Regular `400` and Medium `500` faces. Use `font-regular`
for normal text or `font-medium` for a slightly heavier treatment, including
on a body/reading container if preferred. The default body weight stays `400`.
WenKai is not variable: `300`, `600`, and `700` do not select additional bundled
weights. In Chrome, Chinese text at `600` or heavier is synthesized from the
Medium face, so `font-semibold`, `font-bold`, and heavier weights look identical;
use `font-medium` as the strongest Chinese emphasis. Chinese glyph widths are not
guaranteed to equal two Paper Mono cells.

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

## Contract

- Foundation tokens use `@theme static` so all token CSS variables are emitted. Tailwind generates utilities only for namespaces its core utilities read: color, font, text, font-weight, leading, tracking, spacing, size, radius, shadow, border-width, opacity, ease, animate, aspect, breakpoint, and container (for example `bg-lavender-500`, `size-icon-md`, `border-surface`, `opacity-disabled`).
- `--z-*`, `--duration-*`, `--transition-*`, `--grid-gap-*`, `--grid-columns-*`, and `--border-style-*` are variable-only: classes such as `z-modal` or `duration-fast` generate nothing. Use them as `var(...)` or arbitrary values like `z-(--z-modal)`.
- Motion exposes six physical durations (`--duration-instant` `0ms`, `--duration-fast` `120ms`, `--duration-normal` `180ms`, `--duration-slow` `260ms`, `--duration-relaxed` `340ms`, `--duration-slower` `420ms`) and five `:root` semantic duration roles (`--motion-duration-feedback` `120ms`, `--motion-duration-exit` `120ms`, `--motion-duration-surface` `260ms`, `--motion-duration-enter` `340ms`, `--motion-duration-layout` `420ms`). `--transition-interactive`, `--transition-surface`, `--transition-motion`, and `--animate-pop-in` reference those roles so `:root` overrides cascade; overriding a role in a local subtree requires redeclaring any dependent composite transition or animation variable in that subtree.
- The default entry injects no global `prefers-reduced-motion` policy; consumers handle reduced motion at the component level.
- Semantic variables such as `--surface-canvas` and `--text-primary` (along with the package's other `:root` and `.dark` runtime CSS variables) are declared inside `@layer theme`, below `@layer base`, `components`, `utilities`, and unlayered consumer CSS. Overriding a variable in `@layer base` or unlayered CSS takes precedence over both the package's `:root` and `.dark` declarations, so pair `:root` and `.dark` overrides when preserving Ink dark mode.
- `--shadow-card`, `--shadow-panel`, and `--shadow-focus` are runtime variables remapped by Ink. The `shadow-card`, `shadow-panel`, and `shadow-focus` utilities read them, so they follow the active mode.
- `--border-width-surface` and `--border-width-control` are foundation structure roles that map to `--border-width-thin` (`1px`).
- `--opacity-*` values are percentages, so they work with both `opacity-disabled` and color modifiers such as `bg-black/disabled`.
- Action states use `--accent-contrast`, `--accent-contrast-hover`, and `--accent-contrast-active` with their matching accent backgrounds.
- `focus-ring`, `focus-ring-inset`, and `focus-ring-on-accent` use a 3px outline without shadow under `prefers-contrast: more` and a system Highlight outline under forced colors; variants and `@apply` preserve these fallbacks.
- Scrollbar styling is strictly opt-in: `base.css` does not modify native browser scrollbars. `--scrollbar-thumb`, `--scrollbar-thumb-hover`, and `--scrollbar-track` are mode-aware runtime variables declared in `@layer theme`. `scrollbar-thin` applies standard `scrollbar-width: thin` and `scrollbar-color` first (preserving macOS overlay scrollbars without forcing a permanent gutter), provides a `::-webkit-scrollbar` fallback only under `@supports not (scrollbar-color: auto)`, switches the thumb to `--border-strong` under `prefers-contrast: more`, and resets `scrollbar-color: auto` under `forced-colors: active`. `scrollbar-none` hides the bar while preserving scrolling. Consumers who want page-wide semantic scrollbar colors can opt in with `html { scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track); }`.
- Neutral and accent surfaces have separate focus roles (`focus-ring` / `focus-ring-inset` vs `focus-ring-on-accent`). Status treatments expose foreground, background, and border roles while preserving the legacy status aliases. The legacy aliases (`--status-success`, `--status-warning`, …) are not contrast-checked against surfaces; use `-fg` for text and `-border` for standalone icons or outlines.
- `--text-accent` is the standalone indicator role for checked checkboxes/radios, switch tracks, progress fills, and selected-tab underlines: it keeps at least 3:1 on canvas, panel, elevated, and subtle surfaces in both Paper and Ink. `--accent-primary` is a surface fill (about 1.7:1 on the Paper canvas) and should carry `--accent-contrast` content.
- `--text-accent-hover` is the mode-aware hover color for accent links and inline text (`--color-lavender-800` in Paper, `--color-lavender-200` in Ink), reused by `--reading-link-hover`. It keeps at least 4.5:1 on canvas, panel, elevated, and subtle surfaces. `base.css` does not declare a global `a:hover` rule; apply `--text-accent-hover` in consumer styles.
- `--scrim` is the mode-aware translucent backdrop for modals and drawers (`rgb(22 22 21 / 0.36)` in Paper, `rgb(10 10 14 / 0.64)` in Ink), without `backdrop-filter` and independent of `--opacity-overlay`. The package does not style `::backdrop` directly: for native `<dialog>::backdrop`, use `var(--scrim, rgb(22 22 21 / 0.36))` as a fallback for older browsers where `::backdrop` does not inherit `:root` custom properties, and keep `--border-default` on Ink dialogs so panel edges remain clear against the dark scrim.
- `--border-strong` is the control-boundary role: it keeps at least 3:1 against canvas, panel, elevated, subtle, and muted surfaces in Paper and Ink. Use it for text inputs and other controls identified by their border.
- `--color-syntax-*` code-highlighting colors respond to Paper and Ink, and meet 4.5:1 on the canvas and on `--reading-code-bg`.
- Long-form reading variables such as `--reading-measure`, `--reading-line-height`, and `--reading-link` live in the semantic layer and inherit light/dark runtime variables.
- `--container-reading` / `--layout-prose-width` are layout width tokens. `--reading-measure` is the font-relative measure for long-form body copy.
- The theme adds only `--container-reading`, `--container-content`, and `--container-wide`; size steps such as `max-w-md` and `@md` keep Tailwind's default container scale.
- V0 does not publish component primitives or framework adapters.
- The public exports are `.`, `./index.css`, `./fonts.css`, and `./fonts/*`.
