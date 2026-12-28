---
title: Package contract
description: Public CSS exports, V0 scope boundary, and SemVer rules for @ayingott/theme.
section: Guide
---

# Package contract

`@ayingott/theme` is a CSS-only, framework-agnostic Tailwind CSS v4 theme package with four locked public exports and zero runtime JavaScript.

## Public npm exports (exact 4)

| Export key | Import path | Purpose |
| --- | --- | --- |
| `.` | `@ayingott/theme` | Primary entry: `@layer theme`, `@theme static`, base, semantic tokens, utilities. |
| `./index.css` | `@ayingott/theme/index.css` | Explicit CSS file alias for tooling requiring an extension. |
| `./fonts.css` | `@ayingott/theme/fonts.css` | Opt-in `@font-face` declarations; never imported by the main entry. |
| `./fonts/*` | `@ayingott/theme/fonts/*` | Direct access to bundled WOFF2 files for custom preload hints. |

## V0 scope boundary

| Scope | Area | Contract |
| --- | --- | --- |
| <span class="scope-pill scope-pill--in">Included</span> | **Colors & semantics** | 105 foundation colors plus mode-aware Paper & Ink semantic roles in `@layer theme`. |
| <span class="scope-pill scope-pill--in">Included</span> | **Typography & motion** | 13-step type scale, 4px spacing, sizing, radii, `--border-width-surface` / `--border-width-control`, shadows, z-index, motion, and `--reading-*`. |
| <span class="scope-pill scope-pill--in">Included</span> | **Opt-in utilities** | `focus-ring*`, `touch-target*`, `scrollbar-*`, and mode-aware `shadow-card` / `shadow-panel` / `shadow-focus`. |
| <span class="scope-pill scope-pill--out">Excluded</span> | **Runtime JS & primitives** | Zero JavaScript entrypoints, component primitives, or framework-specific adapters. |
| <span class="scope-pill scope-pill--out">Excluded</span> | **Auto webfonts** | Main entry never imports `fonts.css`; webfonts remain opt-in. |
| <span class="scope-pill scope-pill--out">Excluded</span> | **Showcase recipes** | Interactive showcase demos live in the private docs site, outside the npm tarball. |

## Cascade & SemVer rules

| Change type | SemVer | Guarantee |
| --- | --- | --- |
| Additive token or utility | `minor` | Non-breaking; existing consumer rules keep precedence. |
| Contrast or bug fix | `patch` | Preserves public token names and export specifiers. |
| Token rename or removal | `major` | Documented migration note required before release. |

Tailwind CSS `^4.0.0` is a required peer dependency. The long-form source-of-truth documents remain in `/docs`: RFCs, decision records, and the V1 spec.
