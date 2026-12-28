---
title: Package contract
description: Public CSS exports, consumer requirements, and V0 scope boundaries for @ayingott/theme.
section: Guide
---

# Package contract

`@ayingott/theme` exposes four public entries:

```json
{
  ".": "./src/index.css",
  "./index.css": "./src/index.css",
  "./fonts.css": "./src/fonts.css",
  "./fonts/*": "./src/fonts/*"
}
```

## Consumer requirements

- Tailwind CSS `^4.0.0` is a required peer dependency.
- The default `@ayingott/theme` entry does not load bundled fonts; consumers opt in through `@ayingott/theme/fonts.css`.

## In scope

- Foundation tokens through Tailwind CSS v4 `@theme static`.
- Runtime semantic variables through `:root` (Paper) and `.dark` (Ink), including the V0.1 long-form `--reading-*` layer.
- Base styles.
- Focus, touch target, and opt-in scrollbar utilities.
- Optional self-hosted font assets for Bricolage Grotesque, Space Mono, Literata, and original LXGW WenKai (`400` / `500` for Chinese text).

The semantic roles and the `--border-width-surface` / `--border-width-control` structure roles are consumer-facing.

## Out of scope

- Component primitives.
- Vue or Nuxt adapters.
- Reka UI or other UI framework integration.
- Playground, live editor, and visual regression tooling.
- ayingott.me adoption.

The long-form source-of-truth documents remain in `/docs`: RFCs, decision records, and the V1 spec.
