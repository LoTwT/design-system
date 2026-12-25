# Effects

Effects include radius, shadow, border, and motion tokens.

## Radius

Radius steps follow integer multiples of `4px` (`--radius-sm` `4px`, `--radius-md` / `--radius-control` `8px`, `--radius-lg` / `--radius-card` `12px`, `--radius-xl` `16px`, `--radius-2xl` `24px`), with `--radius-xs` (`2px`) reserved for micro-elements. Keep nested elements close to an outer edge concentric (`outer ≈ inner + padding`).

<TokenPreview source="radius" prefix="radius-" preview="radius" />

## Shadow

`--shadow-card`, `--shadow-panel`, and `--shadow-focus` are mode-remapped runtime variables with matching `shadow-card`, `shadow-panel`, and `shadow-focus` utilities.

<TokenPreview source="shadow" prefix="shadow-" preview="shadow" />

## Border width

<TokenPreview source="border" prefix="border-width-" preview="border" />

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

## Motion duration

<TokenPreview source="motion" prefix="duration-" preview="motion" />

## Motion duration roles

Paper & Ink defines five `:root` semantic duration roles in `layers/transitions.css` so `:root` overrides cascade into `--transition-*` and `--animate-pop-in`:

| Semantic role | Physical token | Resolved duration | Typical use |
| --- | --- | --- | --- |
| `--motion-duration-feedback` | `--duration-fast` | `120ms` | Click, toggle, and micro-interaction feedback |
| `--motion-duration-exit` | `--duration-fast` | `120ms` | Regular exits (use `--duration-normal` `180ms` for large modals and drawers) |
| `--motion-duration-surface` | `--duration-slow` | `260ms` | Surface fill, border, shadow, and entry opacity transitions |
| `--motion-duration-enter` | `--duration-relaxed` | `340ms` | Panel, overlay, and card entry reveals |
| `--motion-duration-layout` | `--duration-slower` | `420ms` | Controlled height expansion and layout shifts |

Overriding a semantic duration role inside a local subtree requires redeclaring any dependent composite variables (`--transition-*`, `--animate-pop-in`) on that subtree.

<TokenPreview source="transitions" prefix="motion-duration-" preview="motion" />

## Transition groups

`--transition-motion` targets entry and state changes; closing states must override `transition-duration: var(--motion-duration-exit)` (or `var(--duration-normal)` for large modals and drawers).

<TokenPreview source="transitions" prefix="transition-" preview="plain" />
