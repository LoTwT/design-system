---
title: Bundled fonts
description: Opt-in self-hosted Source Sans 3, Paper Mono, and LXGW WenKai font assets.
section: Guide
---

# Bundled fonts

Webfonts are opt-in via `@ayingott/theme/fonts.css`. Four Latin WOFF2 files total ~136 KiB (~51 KiB without `latin-ext` / `extra`); CJK glyphs stay behind `unicode-range` so English routes trigger zero CJK downloads.

## Font roles & bundled faces

<div class="font-grid">
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-display</span><span class="font-card__meta">wght 200..900 · WOFF2</span></div>
    <div class="font-card__sample" style="font-family: var(--font-display); font-weight: 600; letter-spacing: -0.02em;">Source Sans 3</div>
    <p class="font-card__desc">Humanist variable sans for page titles and section headings, paired with LXGW WenKai Opt-In for Chinese.</p>
  </div>
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-sans</span><span class="font-card__meta">wght 200..900 · WOFF2</span></div>
    <div class="font-card__sample" style="font-family: var(--font-sans); font-size: 20px; font-weight: 500;">Source Sans 3 + LXGW WenKai Opt-In</div>
    <p class="font-card__desc">Default UI and body stack whose moderate x-height (0.478) aligns naturally with LXGW WenKai (0.468).</p>
  </div>
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-reading</span><span class="font-card__meta">wght 200..900 · 65ch · 1.7</span></div>
    <div class="font-card__sample" style="font-family: var(--font-reading); font-weight: 500;">Source Sans 3 Reading</div>
    <p class="font-card__desc">Long-form prose shares Source Sans 3 for Latin and LXGW WenKai Opt-In for Chinese at 65ch measure.</p>
  </div>
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-mono</span><span class="font-card__meta">wght 100..800 · WOFF2</span></div>
    <div class="font-card__sample" style="font-family: var(--font-mono); font-size: 20px;">Paper Mono 0123456789</div>
    <p class="font-card__desc">Variable monospace face for tokens, hex values, code blocks, and 0.9375em reading inline code.</p>
  </div>
</div>

## Chinese · 霞鹜文楷

Original **LXGW WenKai v1.522** supplies Chinese glyphs across display, body, reading, and mono roles. Latin text keeps each role's bundled font (`Source Sans 3` or `Paper Mono`). These are two real, static weights; the samples below disable synthetic weight and style.

<div class="token-card p-5">
  <p class="font-mono text-xs" style="color: var(--text-secondary); margin: 0 0 var(--spacing-3);">Regular · 400 (7.65 MiB)</p>
  <p data-wenkai-weight="400" lang="zh-CN" style="font-family: var(--font-sans); font-weight: 400; font-synthesis: none; font-size: var(--text-xl); line-height: var(--leading-reading); margin: 0; max-inline-size: none; color: var(--text-primary);">
    <span data-wenkai-glyphs>风吹竹影，月照书窗。霞鹜文楷，让文字有温度。</span>
  </p>
</div>

<div class="token-card p-5 mt-4 mb-6">
  <p class="font-mono text-xs" style="color: var(--text-secondary); margin: 0 0 var(--spacing-3);">Medium · 500 (8.54 MiB)</p>
  <p data-wenkai-weight="500" lang="zh-CN" style="font-family: var(--font-sans); font-weight: 500; font-synthesis: none; font-size: var(--text-xl); line-height: var(--leading-reading); margin: 0; max-inline-size: none; color: var(--text-primary);">
    <span data-wenkai-glyphs>风吹竹影，月照书窗。霞鹜文楷，让文字有温度。</span>
  </p>
</div>

## Scoped family alias & CJK budget

<div class="doc-callout">
  <strong>Why "LXGW WenKai Opt-In":</strong> Without <code>fonts.css</code>, referencing the upstream name <code>"LXGW WenKai"</code> lets a locally installed font hijack ASCII Latin and monospace code. Scoping the opt-in <code>@font-face</code> to <code>"LXGW WenKai Opt-In"</code> with CJK <code>unicode-range</code> prevents local hijacking.
</div>

<div class="doc-callout">
  <strong>Isolated Hanzi guardrail:</strong> On English-only pages, wrap isolated CJK labels (such as a language switcher) in a system sans stack (<code>system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif</code>) or an inline SVG so a single Han character never triggers a 7.65 MiB webfont download. Emoji presentation selectors (<code>FE0E</code> / <code>FE0F</code>) are excluded.
</div>

## Bundled files

- `source-sans-3-latin-wght-normal.woff2`
- `source-sans-3-latin-ext-wght-normal.woff2`
- `paper-mono-latin-wght-normal.woff2`
- `paper-mono-extra-wght-normal.woff2`
- `lxgw-wenkai-400-normal.woff2`
- `lxgw-wenkai-500-normal.woff2`
