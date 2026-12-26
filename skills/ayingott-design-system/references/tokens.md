# Tokens reference

This file enumerates the variables `@ayingott/theme` ships in V0 so you do not have to read the source to look up a name. When in doubt, the source files in `packages/theme/src/` are authoritative.

## How the layers map

```
foundation/  → raw palette and scales        (--color-*, --spacing-*, --text-*, …)
layers/      → structural primitives         (--z-*, --breakpoint-*, --container-*, …)
semantic/    → consumer-facing API           (--surface-*, --text-*, --border-*, …)
utilities/   → focus + touch-target + scrollbar (.focus-ring, .touch-target, .scrollbar-thin, …)
base.css     → minimal element resets
```

Consumers should reach for **semantic vars** first.

## Semantic variables (Paper + Ink)

Paper is the default `:root` mapping. Ink overrides the same names under `.dark`.

### Surfaces

| Variable | Light source | Dark value |
| --- | --- | --- |
| `--surface-canvas` | `var(--color-surface-0)` `#f8f8f7` | `#131318` |
| `--surface-panel` | `var(--color-surface-1)` `#f3f2f1` | `#1a191f` |
| `--surface-elevated` | `var(--color-surface-2)` `#fdfcfb` | `#222127` |
| `--surface-subtle` | `var(--color-surface-3)` `#eeeeed` | `#2b2a30` |
| `--surface-muted` | `var(--color-surface-4)` `#e2e1e0` | `#36363d` |

### Text

| Variable | Light | Dark |
| --- | --- | --- |
| `--text-primary` | `--color-neutral-950` `#161615` | `#e8e7ec` |
| `--text-secondary` | `--color-neutral-700` `#4e4d4b` | `#cacad0` |
| `--text-muted` | semantic literal `#646361` | `#a4a3ac` |
| `--text-inverse` | `--color-surface-2` `#fdfcfb` | `--color-neutral-950` `#161615` |
| `--text-accent` | `--color-lavender-700` `#66569d` | `--color-lavender-300` `#c7b6f5` |
| `--text-accent-hover` | `--color-lavender-800` `#51457c` | `--color-lavender-200` `#ded4ff` |

### Borders

| Variable | Light | Dark |
| --- | --- | --- |
| `--border-subtle` | `rgb(22 22 21 / 0.10)` | `rgb(232 231 236 / 0.10)` |
| `--border-default` | `rgb(22 22 21 / 0.16)` | `rgb(232 231 236 / 0.22)` |
| `--border-strong` | `#7a7874` | `#8a8790` |

`--border-strong` is a solid color so it can be contract-checked: it keeps at least 3:1 against canvas, panel, elevated, subtle, and muted surfaces. Use it wherever the border alone identifies a control.

### Accent (lavender brand)

| Variable | Light | Dark |
| --- | --- | --- |
| `--accent-primary` | `--color-lavender-300` `#c7b6f5` | `--color-lavender-700` `#66569d` |
| `--accent-primary-hover` | `--color-lavender-400` `#afa1e8` | `#7262ad` |
| `--accent-primary-active` | `--color-lavender-500` `#9687d4` | `#57498c` |
| `--accent-soft` | `--color-lavender-100` `#eee8ff` | semantic literal `#2c2644` |
| `--accent-contrast` | `--color-lavender-900` `#3d345d` | `#ffffff` |
| `--accent-contrast-hover` | `--color-lavender-950` `#251f3a` | `--accent-contrast` `#ffffff` |
| `--accent-contrast-active` | `--color-lavender-950` `#251f3a` | `--accent-contrast` `#ffffff` |

### Focus

| Variable | Light | Dark |
| --- | --- | --- |
| `--focus-ring-color` | `--color-lavender-700` `#66569d` | `--color-lavender-300` `#c7b6f5` |
| `--focus-ring-shadow` | `0 0 0 4px rgb(102 86 157 / 0.18)` | `0 0 0 4px rgb(199 182 245 / 0.22), 0 0 0 1px rgb(232 231 236 / 0.18)` |
| `--focus-ring-on-accent-color` | `--color-lavender-950` `#251f3a` | `--accent-contrast` `#ffffff` |
| `--focus-ring-on-accent-shadow` | `0 0 0 4px rgb(37 31 58 / 0.18)` | `0 0 0 4px rgb(199 182 245 / 0.22)` |

### Status

| Variable | Light | Dark |
| --- | --- | --- |
| `--status-success` | `--color-success-500` `#20a66b` | `#84dfbd` |
| `--status-warning` | `--color-warning-500` `#e29a13` | `#ffdc7a` |
| `--status-danger` | `--color-danger-500` `#df3d63` | `#ff9ab6` |
| `--status-info` | `--color-info-500` `#2f82df` | `#8dc5ff` |

Each status also exposes `-fg`, `-bg`, and `-border` roles. Paper uses the `700` foreground/border on the `50` background; Ink uses the bright foreground on the `950` background with the `500` border.

### Scrollbar (opt-in)

| Variable | Light | Dark |
| --- | --- | --- |
| `--scrollbar-thumb` | `rgb(22 22 21 / 0.22)` | `rgb(232 231 236 / 0.24)` |
| `--scrollbar-thumb-hover` | `rgb(22 22 21 / 0.36)` | `rgb(232 231 236 / 0.38)` |
| `--scrollbar-track` | `transparent` | `transparent` |

`base.css` does not modify native scrollbars. These variables are opt-in for `scrollbar-thin` or consumer CSS such as `html { scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track); }`.

### Scrim

| Variable | Light | Dark |
| --- | --- | --- |
| `--scrim` | `rgb(22 22 21 / 0.36)` | `rgb(10 10 14 / 0.64)` |

Pure translucent backdrop for modals and drawers without `backdrop-filter`, decoupled from `--opacity-overlay`. For native `<dialog>::backdrop`, use `var(--scrim, rgb(22 22 21 / 0.36))` as a fallback for older browsers.

### Reading

| Variable | Value / source |
| --- | --- |
| `--reading-font-body` | `var(--font-reading)` |
| `--reading-font-heading` | `var(--font-reading)` |
| `--reading-font-mono` | `var(--font-mono)` |
| `--reading-measure` | `65ch` |
| `--reading-font-size` | `var(--text-lg)` |
| `--reading-line-height` | `var(--leading-reading)` |
| `--reading-letter-spacing` | `var(--tracking-normal)` |
| `--reading-paragraph-gap` | `1.2em` |
| `--reading-fg` | `var(--text-primary)` |
| `--reading-bg` | `var(--surface-canvas)` |
| `--reading-fg-muted` | `var(--text-secondary)` |
| `--reading-link` | `var(--text-accent)` |
| `--reading-link-hover` | `var(--text-accent-hover)` |
| `--reading-accent` | `var(--accent-primary)` |
| `--reading-code-fg` | `var(--text-primary)` |
| `--reading-code-bg` | `var(--surface-subtle)` |
| `--reading-code-font-size` | `0.9375em` |
| `--reading-rule` | `var(--border-subtle)` |
| `--reading-focus` | `var(--focus-ring-color)` |
| `--reading-focus-shadow` | `var(--focus-ring-shadow)` |
| `--reading-scale-h1` | `var(--text-3xl)` |
| `--reading-scale-h2` | `var(--text-2xl)` |
| `--reading-scale-h3` | `var(--text-xl)` |
| `--reading-scale-h4` | `var(--text-lg)` |

`--reading-link` intentionally uses `--text-accent` rather than `--accent-primary`, so normal-size links pass AA on the light canvas.

## Foundation palettes (use only when semantic vars do not fit)

- **Surface** (near-neutral paper ramp): `--color-surface-0` `#f8f8f7` → `--color-surface-5` `#d2d1d0`. 6 steps.
- **Lavender** (brand): `--color-lavender-50` → `--color-lavender-950`. 11 steps.
- **Neutral** (near-neutral warm grey): `--color-neutral-50` → `--color-neutral-950`. 11 steps.
- **Decorative hues**, 5 families × 11 steps: `mint`, `sky`, `amber`, `rose`, `ink`.
- **Status families** (4 steps each): `success`, `warning`, `danger`, `info` at `50 / 500 / 700 / 950`.
- **Syntax** (code highlighting): 6 tokens — `--color-syntax-keyword`, `--color-syntax-string`, `--color-syntax-number`, `--color-syntax-function`, `--color-syntax-comment`, `--color-syntax-operator`. Mode-aware: `.dark` redeclares them, and both Paper and Ink meet 4.5:1 on the canvas and on `--reading-code-bg`.

## Type

- Families: `--font-display` (Bricolage Grotesque), `--font-sans` (system-ui for Latin), `--font-mono` (Space Mono), `--font-reading` (Literata + serif fallback chain). With `fonts.css`, all four roles use original LXGW WenKai for Chinese glyphs; real bundled weights are `400` / `500`.
- Scale: `--text-2xs` `10px` (restricted — readable UI metadata must start at `--text-xs` `12px`) → `--text-7xl` `72px`. 13 steps. Each pairs with `--text-{size}--line-height`.
- Reading leading: `--leading-reading 1.7`.
- Tracking: `--tracking-tighter` `-0.04em`, `--tracking-tight` `-0.02em`, `--tracking-normal` `0`, `--tracking-wide` `0.02em`, `--tracking-wider` `0.04em`, `--tracking-widest` `0.08em`.
- Font weights: `--font-weight-light 300`, `--font-weight-regular 400`, `--font-weight-medium 500`, `--font-weight-semibold 600`, `--font-weight-bold 700`. Chinese WenKai text has real `400` / `500` only; `600` and heavier render as identical synthetic bold.

## Spacing

- 4px base. 19 steps from `--spacing-0-5` (`0.125rem`) to `--spacing-32` (`8rem`). Prefer integer 4px progression (`1, 2, 3, 4, 6, 8, 12, 16+`) over half-steps (`0-5`, `1-5`, `2-5`, `3-5`).

## Sizing

- Icons: `--size-icon-xs` (`0.75rem`), `--size-icon-sm` (`1rem`), `--size-icon-md` (`1.25rem`), `--size-icon-lg` (`1.5rem`), `--size-icon-xl` (`2rem`).
- Controls: `--size-control-xs` (`1.75rem`), `--size-control-sm` (`2rem`), `--size-control-md` (`2.5rem`), `--size-control-lg` (`3rem`), `--size-control-xl` (`3.5rem`).
- Avatars: `--size-avatar-sm` (`2rem`), `--size-avatar-md` (`2.75rem`), `--size-avatar-lg` (`4rem`), `--size-avatar-xl` (`6rem`).

## Layout

- `--layout-page-gutter`: `clamp(1rem, 4vw, 3rem)`
- `--layout-section-gap`: `clamp(3rem, 8vw, 7rem)`
- `--layout-stack-gap`: `var(--spacing-6)`
- `--layout-inline-gap`: `var(--spacing-3)`
- `--layout-prose-width`: equals `--container-reading` (`42rem`)
- `--reading-measure`: font-relative long-form body measure (`65ch`), not a layout shell width.

## Radius

- 8 named steps on a 4px progression (`2px` reserved for micro-elements): `--radius-none` (`0`), `--radius-xs` (`2px`), `--radius-sm` (`4px`), `--radius-md` (`8px`), `--radius-lg` (`12px`), `--radius-xl` (`16px`), `--radius-2xl` (`24px`), `--radius-full` (`9999px`).
- Aliases: `--radius-card` = `0.75rem` (`12px`); `--radius-control` = `0.5rem` (`8px`). Keep nested elements close to an outer edge concentric (`outer ≈ inner + padding`).

## Shadow

- Levels: `--shadow-none / -2xs / -xs / -sm / -md / -lg / -xl / -2xl`. Near-neutral shadows; base alpha-color is `--color-neutral-900`. `-2xs` and `-2xl` replace Tailwind's black defaults with the same tint.
- Aliases: `--shadow-card` = `--shadow-sm`; `--shadow-panel` = `--shadow-md`; `--shadow-focus` = `var(--focus-ring-shadow)`. All three are mode-remapped runtime variables; the `shadow-card`, `shadow-panel`, and `shadow-focus` utilities read them, so they follow Paper and Ink.
- No inset shadows in V0.

## Border weights and styles

- 5 widths: `--border-width-hairline 0.5px`, `--border-width-thin 1px` (default), `--border-width-medium 1.5px`, `--border-width-thick 2px`, `--border-width-heavy 3px`.
- 3 styles (variable-only): `--border-style-solid`, `--border-style-dashed`, `--border-style-dotted`.
- Structure roles: `--border-width-surface` and `--border-width-control` map to `--border-width-thin` (`1px`).

## Motion

- Physical durations (6 steps, 1.24×–1.5× non-zero progression): `--duration-instant` `0ms`, `--duration-fast` `120ms`, `--duration-normal` `180ms`, `--duration-slow` `260ms`, `--duration-relaxed` `340ms`, `--duration-slower` `420ms`.
- Semantic duration roles (`:root` runtime variables in `layers/transitions.css`):
  - `--motion-duration-feedback`: `var(--duration-fast)` (`120ms`) — micro-interaction feedback.
  - `--motion-duration-exit`: `var(--duration-fast)` (`120ms`) — regular exits (use `var(--duration-normal)` `180ms` for large modals and drawers).
  - `--motion-duration-surface`: `var(--duration-slow)` (`260ms`) — surface color, border, shadow, and entry opacity transitions.
  - `--motion-duration-enter`: `var(--duration-relaxed)` (`340ms`) — entry reveals and settling.
  - `--motion-duration-layout`: `var(--duration-slower)` (`420ms`) — controlled height expansion and layout shifts.
- Easings (4 curves, no bounces, no springs): `--ease-standard` `cubic-bezier(0.2, 0, 0, 1)` (color and regular states), `--ease-out-soft` `cubic-bezier(0.16, 1, 0.3, 1)` (entry and settling), `--ease-in-soft` `cubic-bezier(0.7, 0, 0.84, 0)` (exit), `--ease-emphasized` `cubic-bezier(0.05, 0.7, 0.1, 1)` (pop-in and large reveals).
- Transitions (grouped):
  - `--transition-interactive`: `var(--motion-duration-feedback)` (`120ms`) + `var(--ease-standard)`.
  - `--transition-surface`: `var(--motion-duration-surface)` (`260ms`) + `var(--ease-standard)`.
  - `--transition-motion`: `opacity var(--motion-duration-surface) var(--ease-standard), transform var(--motion-duration-enter) var(--ease-out-soft)` — entry and state changes only; override `transition-duration: var(--motion-duration-exit)` (or `var(--duration-normal)` for large modals/drawers) on closing states.
- Named animations and keyframes: `--animate-fade-in` (`var(--duration-normal)` + `var(--ease-standard)`), `--animate-pop-in` (`var(--motion-duration-enter)` + `var(--ease-emphasized)`), keyframes `ayingott-fade-in` and `ayingott-pop-in` (prefixed to avoid consumer collision).
- Overrides and reduced motion: `:root` overrides of `--motion-duration-*` cascade to `--transition-*` and `--animate-pop-in`. Local subtree overrides must redeclare dependent composite variables (`--transition-*`, `--animate-pop-in`) in the same subtree. Handle `prefers-reduced-motion: reduce` per component by replacing translation/scale with a `var(--duration-fast)` (`120ms`) opacity fade; the default package entry injects no global reduced-motion rule.
- Component motion patterns (Paper & Ink): continuous `1.6s` solid-color loading loops (`--surface-subtle` to `--surface-muted`, no gradient shimmer) and `2px` `--text-accent` top progress bars are exempt from the `520ms` discrete choreography cap; hover tiers map to Label (`feedback` `120ms` / `instant` `0ms`, no `80ms`), Card (`surface` `260ms` / `exit` `120ms`), and Preview (`enter` `340ms` / `exit` `120ms` or `--duration-normal` `180ms`) with delays owned by consumer headless libraries; form errors default to `--status-danger-border` (`feedback` `120ms`) plus `grid-template-rows` expansion (`enter` `340ms` `--ease-emphasized`) with optional submit-only `±3px` nudge (`surface` `260ms`); list insert/delete stays within `520ms` (`surface` `260ms` overlapped or `exit` `120ms` + `surface` `260ms`); view switches use explicit `surface` (`260ms`) + `6px` lift (not `--transition-motion`) with `exit` (`120ms`) opacity fade; drag-and-drop disables `transform` transitions while dragging (`scale(1.018)`, Paper `--shadow-lg` / Ink `--border-strong`) and uses interruptible `surface` (`260ms`) transitions for sibling displacement and drop settling. See `docs/spec/paper-ink-motion.md` for full recipes and headless-library parameter tables.

## Layer tokens

- `--aspect-*`: 5 ratios — `--aspect-portrait` (`4 / 5`), `--aspect-landscape` (`4 / 3`), `--aspect-wide` (`16 / 9`), `--aspect-ultrawide` (`21 / 9`), `--aspect-square` (`1 / 1`).
- `--grid-*` (variable-only): `--grid-gap-page` (`var(--spacing-6)`), `--grid-gap-section` (`var(--spacing-8)`), `--grid-gap-cluster` (`var(--spacing-4)`), `--grid-columns-page` (`12`).
- `--z-*`: 9 steps from `--z-base 0` to `--z-toast 1200`. Header sits at `--z-header 200`. Order: overlay 800 < modal 900 < popover 1000 < tooltip 1100 < toast 1200, so menus and tooltips opened from a dialog stay above it.
- `--breakpoint-*`: 6 steps (xs, sm, md, lg, xl, 2xl).
- `--container-*`: the theme adds only `--container-reading 42rem`, `--container-content 64rem`, and `--container-wide 80rem`. Size steps (`max-w-md`, `@md`, …) keep Tailwind's default container scale.
- `--touch-target-min: 2.75rem` (`44px`, used by the `touch-target` utility) and `--touch-target-gap: 0.5rem`.
- `--opacity-disabled 45%`, `-muted 62%`, `-subtle 72%`, `-overlay 76%`, `-emphasis 88%`. Percentages work for both `opacity-disabled` and color modifiers such as `bg-black/disabled`.

## Utilities

`@ayingott/theme` ships four utility families (10 static `@utility` classes). They are static utility classes, not Tailwind variants.

- `.focus-ring` / `.focus-ring-inset` / `.focus-ring-on-accent` — applies `--focus-ring-color` / `--focus-ring-on-accent-color` outline + matching halo. Use `inset` on inputs, `on-accent` on primary accent buttons, and plain `focus-ring` on neutral controls.
- `.touch-target` — sets `min-width` and `min-height` to `--touch-target-min` (44px). `.touch-target-inline` sets only the minimum height plus horizontal padding. Consumers choose a layout such as `inline-flex` that honors minimum sizes; ordinary inline links ignore them. Note that composing `--size-control-md` (`40px`) with `touch-target` expands height to `44px`.
- `.scrollbar-thin` / `.scrollbar-none` — opt-in scrollbar utilities. `.scrollbar-thin` sets standard `scrollbar-width: thin` and `scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)` (preserving macOS overlay scrollbars), adds a `::-webkit-scrollbar` fallback only under `@supports not (scrollbar-color: auto)`, switches the thumb to `--border-strong` under `prefers-contrast: more`, and resets `scrollbar-color: auto` under `forced-colors: active`. `.scrollbar-none` hides the bar while preserving scrollability.
- `.shadow-card` / `.shadow-panel` / `.shadow-focus` — runtime shadow utilities that follow the active mode.

Anything else you want — color utilities, spacing utilities, layout utilities — comes from Tailwind v4 reading the `@theme` block, not from a file in this package.
