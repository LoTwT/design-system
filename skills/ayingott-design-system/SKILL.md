---
name: ayingott-design-system
description: Use this skill whenever you are building, mocking, or prototyping any UI surface — pages, components, slides, marketing one-pagers, blog layouts, settings screens, dashboards — that consumes `@ayingott/theme` or follows the Ayingott design language. Trigger this skill any time the user mentions @ayingott/theme, ayingott design, ayingott.me, the default Paper/Ink family, the opt-in Neo-Brutalism family, or asks for an interface that should match the Ayingott brand voice. The skill captures the theme-only contract, scheme and family selectors, font opt-in, and voice rules so output stays consistent across consumers.
---

# Ayingott Design System

`@ayingott/theme` is a CSS-first, Tailwind v4, framework-agnostic design token package. V0 ships **theme tokens only** — no components, no icons, no framework adapters, no imagery.

This skill exists so any AI agent that helps a user consume `@ayingott/theme` produces output aligned with the V0 contract instead of guessing at token names, inventing new ones, or drifting in voice.

If the user gives you their own conflicting instruction (e.g. "use a blue accent here"), follow the user. The rules below are the defaults when the user has not said otherwise.

## When to use this skill

Trigger this skill when the user:

- Is integrating `@ayingott/theme` into a new project, or scaffolding a page in ayingott.me itself.
- Is asking you to write CSS, JSX, Vue templates, or HTML mocks that should "look like ayingott".
- Mentions tokens like `--surface-canvas`, `--text-primary`, `--accent-primary`, or the lavender brand color.
- Asks for slides, marketing pages, blog post layouts, or any visual artifact in the Ayingott style.

Do not trigger this skill for:

- Generic CSS/Tailwind questions unrelated to Ayingott.
- Requests that explicitly ask for a different design language (Material, Apple HIG, Bootstrap, …).

## V0 contract — what the package guarantees

Public CSS exports:

| Path | What it is |
| --- | --- |
| `@ayingott/theme` (or `@ayingott/theme/index.css`) | All foundation tokens, layer tokens, semantic vars (`:root` + `.dark`), focus and touch-target utilities, and base styles. Does **not** auto-import fonts. |
| `@ayingott/theme/brutal.css` | Opt-in Neo-Brutal Light/Dark semantic mappings, zero-blur hard shadows, structure roles, and the scoped `pressable` utility. Import after the default entry. |
| `@ayingott/theme/fonts.css` | `@font-face` declarations for Bricolage Grotesque (variable opsz/wght, latin + latin-ext), Space Mono (400/700), Literata (variable opsz/wght, latin + latin-ext), and original LXGW WenKai (400/500, CJK use). Opt-in. |
| `@ayingott/theme/fonts/<file>.woff2` | The woff2 files referenced by `fonts.css`. |

Anything not in this list is **not** part of the contract. Do not assume `@ayingott/theme/components`, `@ayingott/theme/icons`, or any other path exists.

Package contract details live in `packages/theme/README.md` and `docs/architecture.md`. Read those if a task requires touching the package itself.

## Token layers

The theme is layered intentionally. Use the right layer for the right job.

### Foundation tokens (raw palette)

Defined in `packages/theme/src/foundation/`. Names like `--color-lavender-500`, `--color-mint-300`, `--spacing-4`, `--text-base`, `--shadow-md`, `--radius-card`, `--duration-normal`. Use these directly only when a specific hue or scale value is required regardless of theme — typically charts, decorative elements, or one-off graphics.

### Layer tokens (system primitives)

Defined in `packages/theme/src/layers/`. Names like `--z-header`, `--breakpoint-md`, `--container-reading`, `--grid-columns-page`, `--grid-gap-page`, `--touch-target-min`, `--opacity-overlay`, `--motion-duration-enter`, `--transition-interactive`. Use these directly when laying out structural concerns or timing transitions.

### Semantic CSS variables (the primary API)

Defined in `packages/theme/src/semantic/`. These are the variables you should reach for in 90% of consumer code. `.dark` changes the scheme; the optional `.brutal` class changes the family.

| Variable | Use for |
| --- | --- |
| `--surface-canvas` | The page background. Near-neutral paper white in light, softly purple-tinged near-black in dark. |
| `--surface-panel` | Sidebars, secondary panels. |
| `--surface-elevated` | Cards. The lightest surface (near white, not pure white, in light mode). |
| `--surface-subtle` | Inset chips, hover backgrounds, code block panels. The exact alpha and visual weight are family-relative. |
| `--surface-muted` | Borders or backgrounds that need slightly more contrast than `subtle`. |
| `--text-primary` | All body and heading text. |
| `--text-secondary` | Captions, supporting prose. |
| `--text-muted` | De-emphasized labels, helper text. |
| `--text-inverse` | Inverse text on a contrasting surface; check the foreground/background pair. |
| `--text-accent` | Hyperlinks and inline emphasis. Lavender-700 in light, lavender-300 in dark. Also the standalone indicator color for checked checkboxes/radios, switch tracks, progress fills, and selected-tab underlines: at least 3:1 on canvas, panel, elevated, and subtle surfaces in every family. |
| `--border-subtle` | Default divider weight. Alpha of the text color in both modes. |
| `--border-default` | Card outlines. |
| `--border-strong` | Essential control boundaries such as text inputs (at least 3:1 on canvas, panel, elevated, subtle, and muted surfaces), outline buttons, and hover emphasis. |
| `--accent-primary` | Primary brand surfaces (CTA backgrounds, brand decoration). Not a standalone indicator: Paper's light lavender fill is about 1.7:1 on the canvas. Pair it with `--accent-contrast` content or use `--text-accent` for indicators. |
| `--accent-primary-hover` / `-active` | Primary surface state changes. |
| `--accent-soft` | Tinted-lavender backgrounds (selection highlight, soft callouts). |
| `--accent-contrast` / `-hover` / `-active` | Text or icons on the matching `--accent-primary` / `-hover` / `-active` backgrounds. |
| `--focus-ring-color` / `--focus-ring-shadow` | Focus indicator. |
| `--status-success` / `-warning` / `-danger` / `-info` | Legacy status accents (deprecated for direct foreground/indicator use), related to the mint / amber / rose / sky hues (`info-500/700/950` match `sky-500/700/950`). Not contrast-checked against surfaces: use `-fg` on `-bg` for text, and `-border` for standalone icons or outlines. |

Full list: see `references/tokens.md`.

Use `--text-muted` for active muted UI copy such as metadata and helper text. Physical color utilities remain available for decorative or explicitly fixed-color work, but do not substitute them for semantic copy by default. Names such as `subtle`, `muted`, and `soft` express intent within the active family; they do not guarantee equal alpha, literal color, or visual weight across families.

### Reading semantic variables

V0.1 adds a long-form reading layer in `packages/theme/src/semantic/reading.css`.
Use it for article, documentation, and MIRU-style reading surfaces:

| Variable | Use for |
| --- | --- |
| `--reading-font-body` / `--reading-font-heading` | Long-form serif body and heading family. |
| `--reading-measure` | Font-relative body measure (`65ch`). Use `max-inline-size: min(100%, var(--reading-measure))` for mobile safety. |
| `--reading-font-size` / `--reading-line-height` / `--reading-paragraph-gap` | Long-form type rhythm. |
| `--reading-fg` / `--reading-bg` / `--reading-fg-muted` | Reading text and background colors. |
| `--reading-link` / `--reading-link-hover` | Reading links. `--reading-link` uses `--text-accent`, not `--accent-primary`, to pass AA on the light canvas. |
| `--reading-code-fg` / `--reading-code-bg` / `--reading-rule` | Inline code, code panels, and rules inside reading surfaces. |

`--container-reading` and `--layout-prose-width` are layout-width tokens. `--reading-measure` is the body-text measure. Do not substitute one for the other.

## Token usage rules

Always reach for semantic vars first. Drop down to foundation tokens only when there is no semantic variable that fits.

```css
/* Right */
.card {
  background: var(--surface-elevated);
  color: var(--text-primary);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}

/* Wrong: hardcoded hex bypasses the dark-mode flip */
.card {
  background: #ffffff;
  color: #161615;
  border: 1px solid rgb(22 22 21 / 0.1);
}
```

Never invent new tokens to fill a gap. If you find that no existing token expresses the intent, raise it as a spec question instead of declaring a local variable that will drift.

Never use bare hex from the lavender / mint / sky / amber / rose / ink families inside component styles. The decorative palettes exist for charts and ornamental marks; semantic vars cover the rest.

## Dark mode

The theme defines a custom variant:

```css
@custom-variant dark (&:where(.dark, .dark *));
```

Theme switching is driven by the `.dark` class on `<html>`. The package does **not** subscribe to `prefers-color-scheme`. Consumers own the toggle UX.

Minimal toggle:

```js
document.documentElement.classList.toggle("dark");
```

If the consumer wants to honor system preference, write that wiring on the consumer side. Do not modify the package.

When you write component styles, you almost never need a `.dark` block of your own. Semantic vars flip automatically. Only write a `.dark` override when a specific property cannot use a semantic var (rare).

## Neo-Brutalism family (opt-in)

Import the family after the default theme:

```css
@import "tailwindcss";
@import "@ayingott/theme";
@import "@ayingott/theme/brutal.css";
```

The selector matrix is orthogonal:

| Family | Scheme | Effective theme |
| --- | --- | --- |
| default | light | Paper |
| default | `.dark` | Ink |
| `.brutal` | light | Neo Light |
| `.brutal` | `.dark` | Neo Dark |

Place the family and scheme classes together on the same theme root:

```html
<html class="brutal dark">
```

V0 supports these four co-located root states. Arbitrary mixed nested theme islands are unsupported because splitting `.brutal` and `.dark` across nested scopes can produce an uncontracted hybrid mapping.

The family keeps the semantic API and component anatomy. It maps card/control radius to zero, card/panel depth to zero-blur hard shadows, and remaps `--border-width-surface` / `--border-width-control` to `--border-width-heavy`:

```css
.card {
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}
```

Importing `brutal.css` defines `--shadow-hard-color` and the `--shadow-hard-sm` / `md` / `lg` size tokens at `:root`. Those physical tokens and the three size utilities are entry-global after import and default to `currentColor` in every family. Neo card/panel shadows and `pressable` feedback use a separate family depth color. The surface/control width roles are foundation roles that resolve in every family; `.brutal` only remaps them to heavy widths.

Do not consume the family-local `--brutal-*` palette variables directly. They are contract-owned implementation details used to map the public semantic roles.

Neo Dark separates ivory text, default/strong borders, dark high-chroma status badges, and dark hard shadows on warm charcoal surfaces. Use `--border-default` or `--border-strong` for essential control boundaries; reserve `--border-subtle` for decoration. Use `--accent-soft` for selected surfaces, keeping them distinct from `--surface-muted`. In Neo Light, deepened `--text-accent` (`#2542e8`) passes on `--accent-soft` (`#e8dbff`) at `5.29:1`; pair selected rows with a `--text-accent` indicator bar or border so selection does not rely on tint alone. Keep body links underlined in all four modes (link-to-body contrast is below 3:1 across Paper, Ink, Neo Light, and Neo Dark). The internal `--brutal-shadow` depth color is not a consumer API; keep using the semantic shadow roles and `pressable` in every state.

Use `pressable` only with the opt-in entry and compose accessibility utilities:

```html
<button class="pressable focus-ring touch-target">Action</button>
```

`pressable` excludes disabled movement and owns a local reduced-motion and forced-colors fallback. These fallbacks travel with Tailwind variants and `@apply pressable`. Consumers still own family persistence and initial class placement. Removing `.brutal` is the clean fallback to Paper or Ink.

Neo-Brutalism (`brutal.css`) is temporarily frozen: do not add Neo-specific styling or motion overrides. Shared `:root` motion tokens (`--duration-relaxed`, `--motion-duration-*`, `--transition-*`, `--animate-pop-in`) cascade under `.brutal` as usual, and `pressable` keeps its `120ms` (`--duration-fast`) timing.

## Fonts (opt-in)

Font files ship inside the npm package, but `@ayingott/theme` does not load `fonts.css` automatically. Webfonts are not loaded by default. To enable Bricolage Grotesque, Space Mono, Literata, and LXGW WenKai in a consumer project, import `fonts.css` explicitly:

```css
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";
@import "@ayingott/theme";
```

Without that `fonts.css` import, all four family tokens keep their full fallback chains. The browser does not download the bundled webfonts; it uses available local/system fonts from those chains.

With `fonts.css`, original LXGW WenKai v1.522 supplies Chinese glyphs in all four roles. Its CSS `unicode-range` excludes Latin: body text keeps `system-ui`, display keeps Bricolage Grotesque, mono keeps Space Mono, and reading keeps Literata for Latin. Body/display retain system-ui / PingFang SC / Hiragino Sans GB / Microsoft YaHei fallbacks; reading and mono retain their role-specific system stacks.

Long-form reading text uses `--font-reading` through `--reading-font-body`: Literata for Latin and WenKai for Chinese. WenKai ships real static Regular `400` and Medium `500`; use `font-medium` for slightly heavier Chinese text. The default body weight remains `400`. Do not promise additional real WenKai weights for `300`, `600`, or `700`. In Chrome, Chinese text at `600` or heavier is synthesized from the Medium face, so semibold, bold, and heavier look identical; use `font-medium` as the strongest Chinese emphasis. Chinese glyph widths are not guaranteed to equal two Space Mono cells.

WenKai's two WOFF2 files retain all upstream glyphs. CSS ranges prevent Latin-only text from requesting them and exclude emoji/text presentation selectors (`FE0E` / `FE0F`), but each requested weight downloads a full file. All bundled faces use `font-display: swap`; preserve the packaged font notices. See the showcase Fonts page for the 400/500 comparison.

## Voice and tone

Match the contractual register the rest of the repo uses. The brand asserts itself through restraint, not adjectives.

- Plain and contractual. State a fact and stop.
- Sentence case for headings ("Getting started", not "Getting Started").
- Third person and imperative. "V0 uses a `.dark` class." Avoid "we".
- No emoji. Anywhere.
- No exclamation points.
- No marketing words: avoid "delightful", "powerful", "beautiful", "seamless", "magical".
- No hedging. If something is intentionally narrow, say so once and move on.
- Bilingual is acceptable. Long-form spec is mostly Chinese; package docs are English. Keep the same flat tone in either language.
- Code spans for tokens and paths in prose: `--surface-canvas`, `packages/theme/src/`.

If output reads like product marketing copy, rewrite it.

## Visual rules

When producing visual artifacts (mockups, slides, prototype HTML), follow these defaults. They mirror what the V0 deployment at https://design.ayingott.me demonstrates.

- **Page background is near-neutral paper white**, not yellow cream, not pure white. Use `var(--surface-canvas)`. Note that `--color-surface-0..5` is indexed by semantic role (`surface-2` is lightest), not monotonic lightness.
- **No nested containers or redundant borders**: Avoid cards inside cards or framing every internal block with borders. In Paper and Ink, build hierarchy first with typography, generous whitespace, and subtle surface shifts (`--surface-canvas`, `--surface-panel`, `--surface-elevated`). When a card container is needed, sit it on `var(--surface-elevated)` with `border: var(--border-width-surface) solid var(--border-default)`, `border-radius: var(--radius-card)`, and `box-shadow: var(--shadow-card)`.
- **Single primary action**: Reserve `--accent-primary` for the single most important action in each view or group; keep competing actions secondary.
- **Primary buttons** use `background: var(--accent-primary)` + `color: var(--accent-contrast)`, `border-radius: var(--radius-control)` (`0.5rem` in Paper/Ink, `0` in Neo), font family `var(--font-display)` weight 500, min-height `var(--touch-target-min)` (44px), `transition: var(--transition-interactive)`. Pair hover and active backgrounds with `--accent-contrast-hover` and `--accent-contrast-active` respectively. Note that composing `--size-control-md` (`40px`) with `touch-target` (`44px`) expands height to `44px`.
- **Paper/Ink hover** may lift by `translateY(-1px)` with `var(--shadow-md)` when the consumer owns that interaction. Do not use `filter: brightness()` on Ink hover; share `--transition-surface` across Paper and Ink and convey hover with `--border-strong` and semantic lightness steps.
- **Motion pacing and roles**: Use the six physical durations (`--duration-instant` `0ms`, `--duration-fast` `120ms`, `--duration-normal` `180ms`, `--duration-slow` `260ms`, `--duration-relaxed` `340ms`, `--duration-slower` `420ms`) through the five `:root` semantic roles (`--motion-duration-feedback` `120ms`, `--motion-duration-exit` `120ms`, `--motion-duration-surface` `260ms`, `--motion-duration-enter` `340ms`, `--motion-duration-layout` `420ms`). Use `--duration-normal` (`180ms`) for large modal or drawer exits. Pair easings by role with no bounces or springs: `--ease-standard` for color and regular state changes, `--ease-out-soft` for entry and settling, `--ease-in-soft` for exit, and `--ease-emphasized` for pop-in and large surface reveals.
- **Composite transitions and overrides**: `--transition-motion` is for entry and state changes; override `transition-duration: var(--motion-duration-exit)` (or `var(--duration-normal)` for large modals/drawers) on closing states. Overriding `--motion-duration-*` on `:root` updates `--transition-*` and `--animate-pop-in` together; overriding a role inside a local subtree requires redeclaring any dependent composite variable (`--transition-*`, `--animate-pop-in`) on that subtree.
- **Component-level `prefers-reduced-motion`**: The default package entry injects no global reduced-motion rule. Handle `prefers-reduced-motion: reduce` at the component level by removing translation/scale and fading opacity over `var(--duration-fast)` (`120ms`), instead of a global `0.01ms` wildcard override. Keep total discrete choreography at or under `520ms`, keep Paper/Ink theme switches instant by default, and keep focus rings instant or `var(--duration-fast)` with zero delay.
- **Neo press feedback** uses the shipped `pressable` utility; do not reproduce its movement locally.
- **Focus** is always visible. Use `focus-ring` for neutral controls, `focus-ring-inset` for inputs, and `focus-ring-on-accent` for primary accent buttons. Under increased contrast, outlines thicken to `3px` (Neo Dark retains its 2px dark inner ring on `focus-ring` and `focus-ring-inset` for dual-contrast visibility); under forced colors, outlines use system `Highlight`. Never strip the outline.
- **Paper/Ink borders** are alpha derivatives at the default 1px (`thin`) thickness. **Neo borders** use the remapped structure width roles and semantic ink color.
- **Type scale and legibility floor**: The scale has 13 steps from `--text-2xs` to `--text-7xl`; always use the paired `--text-{size}--line-height`, not a freehand number. Never render readable body or metadata below `--text-xs` (`12px`); `--text-2xs` (`10px`) is restricted and must not be used for UI text. Default section/component headings to `--text-lg` (`18px`) weight `600`/`700` (Latin) or `500` (Chinese); keep body text at `--text-base` (`16px`) or `--text-sm` (`14px`).
- **Numerals, links, icons, and headings**: Use `font-variant-numeric: tabular-nums` for dynamic or column-aligned numbers (tables, metrics, timers, token readouts). Align mixed-size numbers with their units on the text baseline, and vertically center icons with single-line text. Keep body links underlined in all four modes (SC 1.4.1). Avoid decorative italicized foreign words inside headings.
- **4px spacing grid and radius geometry**: Prefer integer multiples of `4px` (`--spacing-1`, `-2`, `-3`, `-4`, `-6`, `-8`, `-12`, `-16`+) over half-steps (`-0-5`, `-1-5`, `-2-5`, `-3-5`), keeping intra-group spacing tighter than inter-group spacing. Radii follow 4px multiples (`--radius-sm` `4px`, `--radius-control` / `--radius-md` `8px`, `--radius-card` / `--radius-lg` `12px`, `--radius-xl` `16px`, `--radius-2xl` `24px`) with `--radius-xs` (`2px`) reserved for tiny elements such as checkboxes, micro-badges, or inline code; keep nested elements close to an outer edge concentric (`outer ≈ inner + padding`).
- **Long-form reading** uses the `--reading-*` semantic layer. Constrain body copy with `max-inline-size: min(100%, var(--reading-measure))`; use `--container-reading` / `--layout-prose-width` for the outer shell.
- **Display headlines** (Bricolage Grotesque) lean tight: `letter-spacing` `tight` to `tighter`. **Mono labels** (Space Mono) lean wide: `letter-spacing` `wide` to `widest`.
- **Backgrounds** are flat near-neutral surfaces. No gradients, no images, no patterns, no textures.
- **Geometric motifs (no decorative dots)**: Reserve solid dots strictly for live states (online, running, alert). Use lines, outlined circles, and rotated squares in `var(--accent-primary)` sparingly at background corners or section breaks; never next to headings, labels, or controls, and never as pattern fills.
- **Consumer-owned interaction patterns**: Keep secondary region actions hidden at rest and reveal them on hover, focus, or active interaction. For desktop multi-level menus, pair open/close delays with a safe-triangle pointer corridor.

## Paper & Ink component motion patterns

`@ayingott/theme` ships motion tokens only; consumers own component markup, state machines, and headless interaction delays. Use these six Paper & Ink patterns when building consumer components. Full specification and headless-library delay tables (Radix UI / Reka UI and Floating UI) live in `docs/spec/paper-ink-motion.md`.

1. **Loading states (solid-color skeleton and top hairline progress)**
   - **Skeleton**: Never use gradient shimmer sweeps (Paper & Ink allows no gradients). Breathe flat color between `--surface-subtle` and `--surface-muted` over `1.6s` with `--ease-standard`. Continuous loading loops are exempt from the `520ms` discrete choreography cap. Under `prefers-reduced-motion: reduce`, stop the animation and keep a static `--surface-subtle` placeholder.
   - **Top hairline progress**: Use a `2px` solid `--text-accent` bar. For determinate progress, animate `transform: scaleX(...)` from `transform-origin: left center` with `var(--motion-duration-enter)` (`340ms`) and `var(--ease-out-soft)` (never animate `width`). For indeterminate progress, loop a restrained solid `--text-accent` bar with `transform` only (no gradient tail; exempt from the `520ms` cap). Under `prefers-reduced-motion: reduce`, set determinate duration to `var(--duration-instant)` and replace indeterminate motion with a static bar or status text.
2. **Hover intent tiers (Label, Card, Preview)**
   - **Division of labor**: Open/close intent delays, warm skip-delay windows, and pointer safe polygons belong to the consumer interaction layer or headless library, not `@ayingott/theme` CSS. Never use hover when the primary task is an action, text input, or selection menu (click-only boundary).
   - **Label (tooltip, non-interactive)**: Open after `500ms` stationary hover; close on group leave with a `400ms` warm skip-delay; switch between triggers in the same group at `0ms` without flashing; hide on trigger press until pointer leave. Animate entry with `var(--motion-duration-feedback)` (`120ms`) and exit with `var(--motion-duration-feedback)` (`120ms`) or `var(--duration-instant)` (`0ms`) — never use an off-scale `80ms` duration.
   - **Card (hover card with clickable items)**: Open at `700ms`, close with a `300ms` buffer plus a transparent hit bridge across the gap. Enter with `var(--motion-duration-surface)` (`260ms`) + `4px` translation; exit with `var(--motion-duration-exit)` (`120ms`). Dismiss on `Esc` or outside click.
   - **Preview (large preview card)**: Open at `900ms`, close with a `400ms` buffer and a diagonal safe-polygon corridor. Enter with `var(--motion-duration-enter)` (`340ms`) + `6–8px` translation; exit with `var(--motion-duration-exit)` (`120ms`) or `var(--duration-normal)` (`180ms`). Dismiss on `Esc` or outside click.
   - **Accessibility and touch**: Wrap `:hover` rules in `@media (hover: hover)`. Show Label immediately on keyboard focus with `aria-describedby`. Restore focus on `Esc` for Card and Preview. Remove translation under `prefers-reduced-motion: reduce`.
3. **Form validation and inline errors**
   - **Default (expansion only)**: Switch input border to `var(--status-danger-border)` over `var(--motion-duration-feedback)` (`120ms`) with `var(--ease-standard)`. Reveal the inline message using the controlled height exception `grid-template-rows: 0fr` to `1fr` over `var(--motion-duration-enter)` (`340ms`) with `var(--ease-emphasized)` so controls below do not jump abruptly.
   - **Optional enhancement (restrained `±3px` nudge)**: Trigger a single horizontal `±3px` nudge over `var(--motion-duration-surface)` (`260ms`) **only** when a submit attempt still fails validation — never on `blur` or `input`. Never rely on motion alone (always pair border color and inline text), animate `transform` only, and disable it completely under `prefers-reduced-motion: reduce`.
4. **Single-item list insert and delete (strictly `≤ 520ms` total)**
   - **Insert**: Expand row height (`grid-template-rows: 0fr` to `1fr`, `var(--motion-duration-surface)` `260ms`) and overlap content fade-in (for example, start a `260ms` fade after `var(--duration-fast)` `120ms`, totaling `380ms`; or sequential `260ms` + `260ms` = `520ms` max). Never chain `surface` (`260ms`) + `enter` (`340ms`) = `600ms`.
   - **Delete**: Fade content out over `var(--motion-duration-exit)` (`120ms`, translation `≤ 4px`), then collapse row height over `var(--motion-duration-surface)` (`260ms`) — `380ms` total.
   - **Reduced motion**: Drop height expansion/collapse animation and translation; fade opacity over `var(--duration-fast)` (`120ms`) or update immediately.
5. **View and content-area switches (locked `6px` shift)**
   - **Entering view**: Fade and lift `6px` over `var(--motion-duration-surface)` (`260ms`) with `var(--ease-out-soft)`. **Do not apply `--transition-motion` directly**, because its `transform` runs at `340ms` (`--motion-duration-enter`).
   - **Leaving view**: Fade opacity only over `var(--motion-duration-exit)` (`120ms`) with `var(--ease-in-soft)` and zero translation.
   - **Layout stability**: Avoid large full-page horizontal slides on desktop and prevent container height jumps during long-form switches. Under `prefers-reduced-motion: reduce`, remove the `6px` shift and fade opacity over `var(--duration-fast)` (`120ms`).
6. **Drag-and-drop reorder**
   - **Dragged item**: On pickup, apply `scale(1.018)` with `var(--shadow-lg)` in Paper and `var(--border-strong)` in Ink (no glow, no `filter`). **Never attach a `transform` transition while dragging** so pointer tracking stays 1:1 without lag. On drop, settle over `var(--motion-duration-surface)` (`260ms`) with `var(--ease-out-soft)`.
   - **Sibling displacement**: Move siblings with an interruptible `transition` (FLIP or `transform var(--motion-duration-surface) var(--ease-out-soft)`, never `@keyframes`) and highlight the drop slot with a dashed border (`var(--border-width-control) var(--border-style-dashed) var(--border-strong)`) and `var(--accent-soft)` fill.
   - **Reduced motion**: Remove the `scale(1.018)` lift and snap siblings and drop placement immediately (`var(--duration-instant)`).

Minimal consumer CSS recipes (using only shipped `@ayingott/theme` tokens and literal values):

```css
/* 1. Loading: solid-color skeleton + 2px top progress */
@keyframes skeleton-breathe {
  0%, 100% { background-color: var(--surface-subtle); }
  50% { background-color: var(--surface-muted); }
}
.skeleton {
  background-color: var(--surface-subtle);
  animation: skeleton-breathe 1.6s var(--ease-standard) infinite;
}
.top-progress-bar {
  height: 2px;
  background-color: var(--text-accent);
  transform-origin: left center;
  transition: transform var(--motion-duration-enter) var(--ease-out-soft);
}

/* 2. Hover overlays (open/close delays owned by consumer or headless library) */
.hover-label {
  z-index: var(--z-tooltip);
  opacity: 0;
  transform: translateY(2px);
  transition:
    opacity var(--motion-duration-feedback) var(--ease-in-soft),
    transform var(--motion-duration-feedback) var(--ease-in-soft);
}
.hover-label[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-feedback) var(--ease-out-soft),
    transform var(--motion-duration-feedback) var(--ease-out-soft);
}
.hover-card {
  z-index: var(--z-popover);
  opacity: 0;
  transform: translateY(4px);
  transition:
    opacity var(--motion-duration-exit) var(--ease-in-soft),
    transform var(--motion-duration-exit) var(--ease-in-soft);
}
.hover-card[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}
.hover-preview {
  z-index: var(--z-popover);
  opacity: 0;
  transform: translateY(6px);
  transition:
    opacity var(--duration-normal) var(--ease-in-soft),
    transform var(--duration-normal) var(--ease-in-soft);
}
.hover-preview[data-state="open"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard),
    transform var(--motion-duration-enter) var(--ease-out-soft);
}
@media (hover: hover) {
  .hover-trigger:hover { border-color: var(--border-strong); }
}

/* 3. Form validation: default expansion + optional submit-only nudge */
.field-input {
  border: var(--border-width-control) solid var(--border-strong);
  transition: border-color var(--motion-duration-feedback) var(--ease-standard);
}
.field-input[aria-invalid="true"] { border-color: var(--status-danger-border); }
.field-error-region {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-enter) var(--ease-emphasized);
}
.field-error-region[data-open="true"] { grid-template-rows: 1fr; }
.field-error-inner { overflow: hidden; color: var(--status-danger-fg); }

@keyframes field-nudge {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  55% { transform: translateX(3px); }
  80% { transform: translateX(-1.5px); }
}
.field-input[data-submit-error="true"] {
  animation: field-nudge var(--motion-duration-surface) var(--ease-standard) 1;
}

/* 4. List insert/delete (380ms <= 520ms) */
.list-row {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--motion-duration-surface) var(--ease-out-soft);
}
.list-row-content {
  overflow: hidden;
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard) var(--duration-fast),
    transform var(--motion-duration-surface) var(--ease-out-soft) var(--duration-fast);
}
.list-row[data-state="entering"] { grid-template-rows: 0fr; }
.list-row[data-state="entering"] .list-row-content { opacity: 0; transform: translateY(-4px); }
.list-row[data-state="leaving"] {
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-surface) var(--ease-standard) var(--motion-duration-exit);
}
.list-row[data-state="leaving"] .list-row-content {
  opacity: 0;
  transform: translateY(-4px);
  transition:
    opacity var(--motion-duration-exit) var(--ease-in-soft),
    transform var(--motion-duration-exit) var(--ease-in-soft);
}

/* 5. View switch (explicit 260ms, not --transition-motion) */
.view-pane[data-state="entering"] { opacity: 0; transform: translateY(6px); }
.view-pane[data-state="active"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}
.view-pane[data-state="leaving"] {
  opacity: 0;
  transition: opacity var(--motion-duration-exit) var(--ease-in-soft);
}

/* 6. Drag-and-drop reorder (no transform transition while dragging) */
.sortable-item {
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    box-shadow var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}
.sortable-item[data-dragging="true"] {
  box-shadow: var(--shadow-lg);
  transition:
    box-shadow var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}
.dark .sortable-item[data-dragging="true"] { border-color: var(--border-strong); }
.sortable-item[data-dragging="true"] .sortable-item-body { transform: scale(1.018); }
.sortable-drop-slot {
  background-color: var(--accent-soft);
  border: var(--border-width-control) var(--border-style-dashed) var(--border-strong);
  border-radius: var(--radius-card);
}

@media (prefers-reduced-motion: reduce) {
  .skeleton,
  .field-input[data-submit-error="true"] { animation: none; }
  .top-progress-bar,
  .field-error-region,
  .list-row,
  .list-row[data-state="leaving"],
  .sortable-item,
  .sortable-item[data-dragging="true"],
  .sortable-item-body { transition-duration: var(--duration-instant); transition-delay: var(--duration-instant); }
  .hover-label,
  .hover-label[data-state="open"],
  .hover-card,
  .hover-card[data-state="open"],
  .hover-preview,
  .hover-preview[data-state="open"],
  .list-row-content,
  .list-row[data-state="entering"] .list-row-content,
  .list-row[data-state="leaving"] .list-row-content,
  .view-pane[data-state="entering"],
  .view-pane[data-state="active"],
  .view-pane[data-state="leaving"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
  .sortable-item[data-dragging="true"] .sortable-item-body { transform: none; }
}
```

## Out of scope — do not invent these

V0 deliberately excludes the following. If the user asks for something here, surface the gap rather than fabricating a token, component, or asset.

- **Component library.** No `Button`, `Card`, `Modal`, `Nav`, etc. exported by the package. Build components on top of the tokens; the consumer owns components.
- **Icon library.** V0 ships zero icon assets and **does not recommend a specific library**. If the consumer needs icons, they pick. Do not write "use Lucide" or any other library as if the design system blessed it.
- **Logo / wordmark / brand mark.** Not part of the design system. ayingott personal branding lives in the ayingott.me project, not in `@ayingott/theme`.
- **Framework adapter.** No `@ayingott/theme/vue`, `/react`, `/svelte`. Consumers wire the CSS imports themselves.
- **Imagery, illustrations, gradients, patterns.** The visual rhythm is type + space + sparse geometry only.
- **Global `prefers-reduced-motion` injection at the base layer.** The default entry exposes motion tokens; the consumer handles its own animations. The scoped Neo `pressable` fallback is the only package-owned exception.
- **Component-level type-role tokens.** The theme ships family, scale, leading, and reading tokens. It does not ship `--type-h1`, `--type-meta`, or component-specific typography bundles.

When you find yourself wanting to add one of these inside `@ayingott/theme`, stop and check with the user. The right move is almost always "implement it in the consumer project, not in the theme".

## Quick start template

When the user asks for a fresh page mock or prototype, this is the minimum scaffold:

The order matters: import Tailwind first, then `fonts.css` if fonts are wanted, then the theme. This matches the official package README.

```css
/* main.css */
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";
@import "@ayingott/theme";
/* Optional family: @import "@ayingott/theme/brutal.css"; */

body { padding: var(--layout-page-gutter); }

.hero h1 {
  font-family: var(--font-display);
  font-size: var(--text-5xl);
  line-height: var(--text-5xl--line-height);
  letter-spacing: var(--tracking-tight);
  color: var(--text-primary);
}
```

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<link rel="stylesheet" href="./main.css" />
</head>
<body>
  <main class="hero">
    <h1>Ayingott design system</h1>
    <p style="color: var(--text-secondary); max-width: var(--container-reading);">
      A calm, geometric, paper-white-and-lavender design language.
    </p>
  </main>
  <script>
    // Optional dark-mode toggle
    document.documentElement.classList.toggle("dark");
  </script>
</body>
</html>
```

## Reference material in this skill

- `references/tokens.md` — every semantic var and the foundation tokens that back it. Read this when you need to look up an exact name or fallback chain.
- `references/voice-examples.md` — short before/after rewrites that demonstrate the voice rules. Read this when a draft feels off-tone.

## Authoritative sources outside the skill

These live in the design-system repository. Read them when the skill is not enough.

- `docs/index.md` — the documentation index; start here to find the right document.
- `docs/architecture.md` — repository scope and the package contract.
- `docs/spec/design-system-v1.0.md` — the V0 contract, including the §8 contrast table and §13 alignment notes.
- `docs/spec/paper-ink-motion.md` — the Paper & Ink motion system: durations, easing roles, semantic duration roles, override rules, global guardrails, and the six component motion patterns.
- `docs/rfc/0001-theme-v0.md` — the implementation RFC (its font list is historical).
- `docs/rfc/0002-reading-token-layer-v0.1.md` — the reading token layer RFC.
- `docs/spec/rfc-brutal-theme.md` — the accepted Neo-Brutalism family RFC.
- `docs/spec/brutal-theme-contract.json` — the executable family declarations, invariants, and legal pairs.
- `docs/decisions/index.md` — DS-D-01 through DS-D-11 design decisions.
- `packages/theme/README.md` — package consumer guide.
- `packages/theme/THIRD_PARTY_NOTICES.md` — font licensing.
- `AGENTS.md` — repository-level agent rules (`CLAUDE.md` imports it).
- Live showcase: https://design.ayingott.me

When the spec and this skill ever disagree, the spec wins. File a change to this skill.
