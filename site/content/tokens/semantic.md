---
title: Semantic tokens
description: Mode-aware runtime CSS variables across Paper (:root) and Ink (.dark).
section: Tokens
---

# Semantic tokens

Semantic variables are runtime CSS variables rendered live in the active theme. Paper is the default `:root` mapping and Ink activates under `.dark` — toggle the appearance switch in the navigation bar to inspect how every surface, text, border, accent, focus, and status role adapts. Ink also flattens semantic card and panel depth via `--shadow-none`; see [Effects](/tokens/effects) for shadow role details.

## Surfaces

::semantic-role-grid{prefix="surface-" layout="surface"}
::

## Text

::semantic-role-grid{prefix="text-" layout="table"}
::

## Borders

`--border-strong` keeps at least 3:1 against every surface in both Paper and Ink, so use it when the border alone identifies a control such as a text input.

::semantic-role-grid{prefix="border-" layout="table"}
::

## Accent

::semantic-role-grid{prefix="accent-" layout="table"}
::

## Focus

Focus tokens pair a high-contrast outline color with a mode-aware outer halo for neutral and primary accent surfaces.

::semantic-role-grid{prefix="focus-ring-" layout="focus"}
::

## Status

Status text and banners should use the verified foreground (`-fg`), background (`-bg`), and border (`-border`) roles together. The four base `--status-*` tokens remain as compatibility aliases without standalone contrast guarantees.

::semantic-role-grid{prefix="status-" layout="status"}
::

## Scrollbar

Scrollbar variables are opt-in runtime tokens used by `scrollbar-thin` or direct consumer CSS; `base.css` leaves native scrollbars untouched. See [Scrollbar](/utilities/scrollbar) for interactive previews.

::semantic-role-grid{prefix="scrollbar-" layout="table"}
::

## Scrim

`--scrim` provides a pure translucent backdrop for modals and drawers without `backdrop-filter`. For native `<dialog>::backdrop`, provide a literal fallback such as `background: var(--scrim, rgb(22 22 21 / 0.36));` for older browsers that do not inherit custom properties into `::backdrop`.

::semantic-role-grid{prefix="scrim" layout="table"}
::

## Usage guidance

Use `--text-muted` for active muted UI copy such as helper text and metadata; disabled controls are a separate case. A physical color utility such as `text-neutral-600` can still serve decorative or explicitly fixed-color work, but it is not the default for semantic copy.

Names such as `--surface-subtle`, `--surface-muted`, and `--accent-soft` express mode-relative intent. They do not promise the same alpha, literal color, or visual weight across Paper and Ink.

Use `--text-accent` for standalone indicators (checkboxes, switches, progress lines, and selected tabs): it holds at least `3:1` against canvas, panel, elevated, and subtle surfaces in both Paper and Ink, whereas `--accent-primary` is about `1.7:1` on Paper canvas and should stay paired with `--accent-contrast` foregrounds.

## Reading

The reading layer is for long-form prose. It inherits light and dark semantic colors and adds a font-relative measure for body copy.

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

Use `--reading-measure` for the body text column. Use `--container-reading` or `--layout-prose-width` for the outer layout shell.
