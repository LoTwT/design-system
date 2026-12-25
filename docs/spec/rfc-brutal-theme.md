# RFC: Neo-Brutalism theme family

| Field | Value |
| --- | --- |
| Status | Accepted (temporarily frozen for Neo-specific changes) |
| Type | Additive minor; opt-in public CSS entry |
| Accepted | 2026-07-18 |
| Depends on | Paper & Ink paired theme, Ink dependency policy, muted headroom |
| Executable contract | `docs/spec/brutal-theme-contract.json` |

## 1. Decision

Neo-Brutalism is an opt-in visual family on the existing semantic anatomy. It does not become a third value of the Paper/Ink scheme axis.

| `.brutal` | `.dark` | Effective theme |
| --- | --- | --- |
| Absent | Absent | Paper |
| Absent | Present | Ink |
| Present | Absent | Neo-Brutal Light |
| Present | Present | Neo-Brutal Dark |

Consumers keep the default entry and add the family entry after it:

```css
@import "tailwindcss";
@import "@ayingott/theme";
@import "@ayingott/theme/brutal.css";
```

```html
<html class="brutal dark">
```

`.dark` remains the scheme axis. `.brutal` is only the family axis. `.dark` without `.brutal` is valid Ink. Removing `.brutal` or removing the extra import returns to Paper/Ink without changing the consumer's scheme mechanism.

V0 defines these four states with the family and scheme classes co-located on one theme root. Arbitrary mixed nested theme islands are unsupported. Splitting `.brutal` and `.dark` across nested scopes can combine selectors through the cascade into an uncontracted hybrid; subtree isolation requires a separate runtime and contract decision.

## 2. Accepted corrections to the draft

### 2.1 Default compiled CSS is the compatibility boundary

The default `@ayingott/theme` compiled output remains the compatibility boundary. Hard-shadow tokens, the family selector, the pressable utility, and its local reduced-motion policy live only in `brutal.css` and its import chain. The default foundation adds only the two cross-family border structure roles described below, and the executable contract pins the resulting compiled baseline.

### 2.2 The complete semantic declaration set is owned

Neo Light and Neo Dark declare equivalent key sets. Every current public surface, text, border, accent, focus, status, reading, radius, and depth role is either explicitly remapped or explicitly retained through the contract. A partial palette override is not conforming.

The `--brutal-*` variables exist to implement and verify those mappings. They are contract-owned implementation palette values, not a consumer direct-use API. Consumers use semantic roles, the two structure roles, and the entry-global hard-shadow physical tokens instead.

### 2.3 Structure changes through role aliases

The family remaps existing `--radius-card`, `--radius-control`, `--shadow-card`, and `--shadow-panel` roles, plus two foundation structure roles:

- `--border-width-surface`
- `--border-width-control`

Both default to `--border-width-thin` in the default entry and remap to the existing `--border-width-heavy` physical token inside the family, so the structure role set stays identical across families. Existing physical radius, border, and soft-shadow scales remain unchanged. Cross-family declarations reference `var(--border-width-surface)` or `var(--border-width-control)` directly.

### 2.4 Invariants have a narrow verification boundary

Zero radius, minimum border width, and zero-blur shadow checks apply to the family structure roles and the Neo showcase adoption. `50%` remains a documented exception for complete circles. The no-gradient gate scans the opt-in family sources and the Neo showcase. It does not claim to constrain arbitrary consumer CSS.

### 2.5 Pressable owns its local accessibility fallback

`pressable` is scoped to `.brutal`. It uses `--duration-fast` and the existing easing token, excludes disabled states from hover/active movement, and composes with `focus-ring` and `touch-target`. It includes local `prefers-reduced-motion` and forced-colors fallbacks. The default entry still injects no global reduced-motion policy.

### 2.6 Freeze status

Neo-Brutalism (`brutal.css`, `semantic/brutal.css`, and `utilities/pressable.css`) is temporarily frozen: follow-up work does not introduce Neo-specific changes. Updates to shared `:root` motion tokens (`--duration-relaxed`, `--motion-duration-*`, `--transition-*`, `--animate-pop-in`) cascade under `.brutal` as usual; `brutal.css` does not hardcode legacy motion values, and `pressable` keeps its existing `120ms` (`--duration-fast`) contract.

## 3. Package structure

```text
packages/theme/src/
├── brutal.css
├── semantic/
│   └── brutal.css
└── utilities/
    └── pressable.css
```

`brutal.css` imports the semantic and utility sources, then declares the opt-in hard-shadow variables at `:root` and their three matching utilities. The hard-shadow physical tokens are therefore entry-global after import, while the foundation surface/control width roles are remapped inside `.brutal`. It does not import `index.css`; the consumer must import the default entry first.

The fifth public export is:

```json
{
  "./brutal.css": "./src/brutal.css"
}
```

## 4. Visual roles

The family uses flat sticker colors and direct literals held by its own contract:

| Role | Value | Text binding |
| --- | --- | --- |
| Canvas, light | `#fcf6ea` | `#111111` |
| Canvas, dark | `#191918` | `#e8e6df` |
| Yellow | `#ffd02f` | `#111111` |
| Amber (warning) | `#ffb020` | `#111111` |
| Pink | `#ff7ab8` | `#111111` |
| Blue | `#2542e8` | `#ffffff` |
| Green | `#3ddc84` | `#111111` |
| Purple | `#c3a6ff` | `#111111` |
| Orange | `#ff6b4a` | `#111111` |
| Red | `#ff3b3b` | `#111111` |
| Sky | `#5fa8ff` | `#111111` |

Blue uses fixed pure white (`#ffffff` on `#2542e8` is `6.95:1`; on `#3d5afe` previously, `#fcf6ea` missed the internal `5:1` target).

Amber (`#ffb020`, `10.33:1` with `#111111`) separates warning treatments from the yellow primary action (`#ffd02f`). In Neo Light, status badges keep sticker fills with `#111111` text and border; in Neo Dark, status badges switch polarity to dark high-chroma surfaces (`#0c3824`, `#3b2a05`, `#420c14`, `#0f2747`) with bright foregrounds and borders (`5.81–9.86:1` against `#191918` canvas). In Neo Dark, danger (`#ff5c5c` border / `#420c14` dark fill) stays visually distinct from the solid orange pressed primary action (`#ff6b4a` fill / `#111111` ink) by polarity, framing, and status icons. Neo Dark neutral focus uses a dual-contrast C40 ring (2px `#111111` inner band + 2px `#e8e6df` outer outline) preserved under `prefers-contrast: more` and `focus-ring-inset`.

Hard shadows are opt-in physical tokens:

```css
--shadow-hard-color: currentcolor;
--shadow-hard-sm: 4px 4px 0 var(--shadow-hard-color);
--shadow-hard-md: 6px 6px 0 var(--shadow-hard-color);
--shadow-hard-lg: 8px 8px 0 var(--shadow-hard-color);
```

The family maps cards and panels to the 6px and 8px hard-shadow geometry with family ink, maps card/control radius to zero, and maps surface/control border width to `3px`. The physical `shadow-hard-*` utilities remain current-color utilities for direct consumer composition.

Family ink for shadows is the internal `--brutal-shadow` color (`#111111` in Neo Light, `#080808` in Neo Dark), separate from text and border colors. `--shadow-card`, `--shadow-panel`, and the `pressable` hover/active shadows all use it.

## 5. Pressable contract

The utility is used with the existing accessibility utilities:

```html
<button class="pressable focus-ring touch-target">Action</button>
```

| State | Transform | Shadow |
| --- | --- | --- |
| Rest | none | `--shadow-card` |
| Hover | `translate(-2px, -2px)` | 8px hard shadow in family ink |
| Active | `translate(6px, 6px)` | zero-offset hard shadow |
| Disabled | none | `--shadow-card` |
| Reduced motion hover/active | none | color/depth may still change immediately |

The transition duration resolves to `120ms`, inside the accepted `100–150ms` window. Disabled selectors cover native `:disabled`, `aria-disabled="true"`, and `[data-disabled]`.

## 6. Executable contract

`brutal-theme-contract.json` pins:

- the import order and selectors;
- the default source, compiled CSS, and Paper/Ink contract baselines;
- hard-shadow declarations;
- common and per-scheme semantic declarations;
- structure and interaction invariants;
- state mappings and legal contrast pairs;
- source-specific digests.

The verifier shares CSS parsing, declaration, contrast, digest, mutation, and state-mapping helpers with the Paper/Ink verifier. The Paper/Ink required IDs, digests, contrast semantics, mutation behavior, and JSON bytes remain unchanged.

Required negative fixtures fail closed for a missing role, wrong selector, unequal mode declaration sets, wrong value, blurred hard shadow, nonzero structural radius, `1px` structural border, gradient, motion outside the window, disabled movement, digest tampering, and paper-white text on blue.

## 7. Showcase and consumer boundary

The VitePress Theme Overview remains display-only. It documents the four-state selector matrix and renders Neo Light/Dark specimens that consume surface/control border width, radius, depth, pressable, focus, status, and reading roles. It is not a component library, playground, or family persistence implementation.

Consumers own:

- persistence and initial `.brutal` class placement;
- migration from fixed `1px` component borders or fallback-based structure-role references to the always-defined width roles;
- component anatomy and copy;
- any production family switcher.

Active muted UI copy uses the semantic `--text-muted` role by default; physical color utilities remain valid for decorative or explicitly fixed-color work. `subtle` and `muted` role names express family-relative intent and do not promise equal alpha, literal color, or visual weight across families.

The rollout proof uses the real tarball in two disposable consumers. No consumer repository change is part of this feature.

## 8. Acceptance gates

- intentional default compiled CSS baseline update for the two foundation structure roles;
- updated Paper/Ink contract baseline and unchanged contrast-verifier result;
- Neo Light/Dark declaration-set equality and all legal pairs;
- exact five-export package contract;
- real tarball install and Tailwind compilation;
- local reduced motion, forced colors, focus, touch target, and disabled-state checks;
- Paper, Ink, Neo Light, and Neo Dark at desktop and mobile;
- no FOUC, overflow, or hard-shadow clipping;
- `pnpm check`, `pnpm site:typecheck`, and `pnpm site:build`;
- clean scoped diff and recorded package hash.

## 9. Non-goals

This feature does not add Archivo Black, `fonts-brutal.css`, font assets, component primitives, framework adapters, different layouts or copy, a JavaScript theme runtime, consumer adoption, a version bump, a tag, a release, an npm publish, repository settings changes, merge authority, or branch deletion.

If Neo requires different component anatomy, layout, copy, or interaction structure, the shared-theme premise has failed and the work must move to a consumer/component project.
