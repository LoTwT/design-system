---
title: Motion
description: Six physical durations, five semantic duration roles, four easing curves, and six component motion patterns.
section: Tokens
---

# Motion

Paper & Ink motion uses six physical durations, five `:root` semantic duration roles, and four spring-free easing curves governed by an explicit `≤ 520ms` choreography cap. Tokens come from `packages/theme/src/foundation/motion.css` and `packages/theme/src/layers/transitions.css`. Use the sticky bar below to switch views and compare shipped `1×` timing against a brisk `0.75×` site-only preview or non-persistent `2×` / `4×` debug slow-motion; `@ayingott/theme` does not ship a global scale multiplier, so consumers tune tempo by remapping semantic duration roles to other physical duration steps.

::motion-playground{section="controls"}
::

:::motion-tab-panel{tab="tokens"}

## Physical durations

`--duration-*` tokens are variable-only (they do not generate Tailwind `duration-*` utilities); reference them via `var(--duration-*)` or semantic duration roles.

::motion-playground{section="durations"}
::

## Semantic duration roles

Paper & Ink defines five `:root` semantic duration roles in `layers/transitions.css` so `:root` overrides cascade into `--transition-*` and `--animate-pop-in`. Overriding a semantic duration role inside a local subtree requires redeclaring any dependent composite variables (`--transition-*`, `--animate-pop-in`) on that subtree.

::motion-playground{section="roles"}
::

## Easing curves

All four curves avoid spring overshoot and bounce, with explicit role separation between state shifts, entry settle, exit collapse, and emphasized reveals.

::motion-playground{section="curves"}
::

## Composite transitions & named animations

`--transition-motion` targets entry and state changes; closing states must override `transition-duration: var(--motion-duration-exit)` (or `var(--duration-normal)` for large modals and drawers) with `var(--ease-in-soft)`.

::motion-playground{section="composites"}
::

## Guardrails & reduced motion

- **Choreography cap (`≤ 520ms`)**: Any single discrete UI choreography (stagger delay plus entry duration) must stay within `520ms`. Continuous loading indicators (such as skeleton breathing or indeterminate progress) are exempt from this discrete cap.
- **Asymmetric entry & exit**: Entries settle calmly (`--motion-duration-enter` `340ms`); exits clear quickly (`--motion-duration-exit` `120ms`, or `--duration-normal` `180ms` for large modals/drawers) with opacity-first dismissal.
- **Consumer `prefers-reduced-motion` ownership**: `@ayingott/theme` intentionally does not inject a global `prefers-reduced-motion` override. Consumers degrade displacement and scale to `var(--duration-fast)` (`120ms`) opacity fades and stop infinite loops at the component level — see the [Reduced motion recipe](/guide/getting-started#reduced-motion).

:::

:::motion-tab-panel{tab="micro"}

## Micro-interactions & overlays

Interactive Paper & Ink recipes for tactile buttons, sliding segmented tabs, morphing switches, SVG checkmarks, surface elevation, accordion disclosure, floating overlays, and stacked notifications. Every specimen responds to the playback scale bar above and ships a copyable pure CSS recipe built strictly from `@ayingott/theme` tokens.

::motion-micro-demos
::

:::

:::motion-tab-panel{tab="patterns"}

## Component motion patterns

Interactive demonstrations and copyable CSS recipes for the six component motion patterns defined in `docs/spec/paper-ink-motion.md` (`@ayingott/theme` ships the underlying CSS tokens; consumers or headless libraries own component state machines and hover intent timers).

::motion-pattern-demos
::

:::
