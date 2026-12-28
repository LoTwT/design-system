---
title: Semantic tokens
description: Mode-aware runtime CSS variables across Paper (:root) and Ink (.dark).
section: Tokens
---

# Semantic tokens

Mode-aware runtime CSS variables declared inside `@layer theme` across Paper (`:root`) and Ink (`.dark`). Components bind to semantic roles rather than static foundation ramps. Toggle the appearance button in the header to inspect how every surface, accent, border, status, and scrollbar role adapts live.

## Surfaces & scrim

::semantic-role-grid{section="surfaces-scrim"}
::

## Accent & contrast pairing

::semantic-role-grid{section="accent-pairing"}
::

## Additional semantic groups

::semantic-role-grid{section="additional-groups"}
::

## Usage guidance

Use `--text-muted` for active muted UI copy such as helper text and metadata; disabled controls are a separate case. A physical color utility such as `text-neutral-600` can still serve decorative or explicitly fixed-color work, but it is not the default for semantic copy.

Names such as `--surface-subtle`, `--surface-muted`, and `--accent-soft` express mode-relative intent. They do not promise the same alpha, literal color, or visual weight across Paper and Ink.

For native `<dialog>::backdrop`, provide a literal fallback such as `background: var(--scrim, rgb(22 22 21 / 0.36));` for older browsers that do not inherit custom properties into `::backdrop`.

## Reading layer reference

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
