# Semantic variables

Semantic variables are runtime CSS variables rendered live in the active theme. Paper is the default `:root` mapping and Ink activates under `.dark` — toggle the appearance switch in the navigation bar to inspect how every surface, text, border, accent, focus, and status role adapts. Ink also flattens semantic card and panel depth via `--shadow-none`; see [Effects](/tokens/effects) for shadow role details.

## Surfaces

<SemanticRoleGrid prefix="surface-" layout="surface" />

## Text

<SemanticRoleGrid prefix="text-" layout="table" />

## Borders

`--border-strong` keeps at least 3:1 against every surface in both Paper and Ink, so use it when the border alone identifies a control such as a text input.

<SemanticRoleGrid prefix="border-" layout="table" />

## Accent

<SemanticRoleGrid prefix="accent-" layout="table" />

## Focus

Focus tokens pair a high-contrast outline color with a mode-aware outer halo for neutral and primary accent surfaces.

<SemanticRoleGrid prefix="focus-ring-" layout="focus" />

## Status

Status text and banners should use the verified foreground (`-fg`), background (`-bg`), and border (`-border`) roles together. The four base `--status-*` tokens remain as compatibility aliases without standalone contrast guarantees.

<SemanticRoleGrid prefix="status-" layout="status" />

## Usage guidance

Use `--text-muted` for active muted UI copy such as helper text and metadata; disabled controls are a separate case. A physical color utility such as `text-neutral-600` can still serve decorative or explicitly fixed-color work, but it is not the default for semantic copy.

Names such as `--surface-subtle`, `--surface-muted`, and `--accent-soft` express mode-relative intent. They do not promise the same alpha, literal color, or visual weight across Paper and Ink.

## Interaction and status roles

| Intent | Variables |
| --- | --- |
| Primary action foreground | `--accent-contrast`, `--accent-contrast-hover`, `--accent-contrast-active` |
| Standalone indicator (checkbox, switch, progress, selected tab) | `--text-accent` (at least 3:1 on canvas, panel, elevated, and subtle surfaces; `--accent-primary` is about 1.7:1 in Paper) |
| Neutral focus | `--focus-ring-color`, `--focus-ring-shadow` |
| Accent focus | `--focus-ring-on-accent-color`, `--focus-ring-on-accent-shadow` |
| Success | `--status-success-fg`, `--status-success-bg`, `--status-success-border` |
| Warning | `--status-warning-fg`, `--status-warning-bg`, `--status-warning-border` |
| Danger | `--status-danger-fg`, `--status-danger-bg`, `--status-danger-border` |
| Info | `--status-info-fg`, `--status-info-bg`, `--status-info-border` |

## Reading

The reading layer is for long-form prose. It inherits light and dark semantic
colors and adds a font-relative measure for body copy.

| Variable | Value / source |
| --- | --- |
| `--reading-font-body` | `var(--font-reading)` |
| `--reading-font-heading` | `var(--font-reading)` |
| `--reading-measure` | `65ch` |
| `--reading-font-size` | `var(--text-lg)` |
| `--reading-line-height` | `var(--leading-reading)` |
| `--reading-letter-spacing` | `var(--tracking-normal)` |
| `--reading-paragraph-gap` | `1.2em` |
| `--reading-fg` | `var(--text-primary)` |
| `--reading-bg` | `var(--surface-canvas)` |
| `--reading-fg-muted` | `var(--text-secondary)` |
| `--reading-link` | `var(--text-accent)` |
| `--reading-code-bg` | `var(--surface-subtle)` |
| `--reading-focus` | `var(--focus-ring-color)` |
| `--reading-focus-shadow` | `var(--focus-ring-shadow)` |

Use `--reading-measure` for the body text column. Use
`--container-reading` or `--layout-prose-width` for the outer layout shell.
