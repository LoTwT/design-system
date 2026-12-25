# Effects

Effects cover radius, shadow, and border-width tokens. Motion durations, semantic roles, easing curves, and component recipes live on the dedicated [Motion](/tokens/motion) page.

## Radius

Radius steps follow integer multiples of `4px` (`--radius-sm` `4px`, `--radius-md` / `--radius-control` `8px`, `--radius-lg` / `--radius-card` `12px`, `--radius-xl` `16px`, `--radius-2xl` `24px`), with `--radius-xs` (`2px`) reserved for micro-elements. Keep nested elements close to an outer edge concentric (`outer ≈ inner + padding`).

<TokenPreview source="radius" prefix="radius-" preview="radius" layout="grid" />

## Shadow

`--shadow-card`, `--shadow-panel`, and `--shadow-focus` are mode-remapped runtime variables with matching `shadow-card`, `shadow-panel`, and `shadow-focus` utilities. In Ink (`.dark`), `--shadow-card` and `--shadow-panel` flatten to `--shadow-none` so dark elevation relies on surface steps and borders.

<TokenPreview source="shadow" prefix="shadow-" preview="shadow" layout="grid" />

## Border width

<TokenPreview source="border" prefix="border-width-" preview="border" layout="grid" />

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

<div class="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-card border border-[var(--border-subtle)] bg-[var(--surface-panel)] p-4">
  <div class="min-w-0">
    <p class="m-0 font-display text-sm font-semibold text-[var(--text-primary)]">Looking for motion durations, roles, and easing curves?</p>
    <p class="mt-1 mb-0 text-xs text-[var(--text-secondary)]">Physical durations, semantic duration roles, bezier curves, composite transitions, and component patterns are documented on the Motion page.</p>
  </div>
  <a
    class="inline-flex min-h-[var(--touch-target-min)] items-center justify-center rounded-control border border-[var(--border-default)] bg-[var(--surface-elevated)] px-4 text-sm font-semibold text-[var(--text-primary)] no-underline hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]"
    href="/tokens/motion"
  >
    Explore Motion →
  </a>
</div>
