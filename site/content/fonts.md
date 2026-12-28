---
title: Bundled fonts
description: Opt-in self-hosted Bricolage Grotesque, Space Mono, Literata, and LXGW WenKai font assets.
section: Guide
---

# Bundled fonts

Webfonts are opt-in via `@ayingott/theme/fonts.css`. Six Latin WOFF2 files total ~341 KB (~215 KiB without `latin-ext`); CJK glyphs stay behind `unicode-range` so English routes trigger zero CJK downloads.

## Font roles & bundled faces

<div class="font-grid">
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-display</span><span class="font-card__meta">opsz 12..96 · wght 200..800</span></div>
    <div class="font-card__sample" style="font-family: var(--font-display); font-weight: 600; letter-spacing: -0.025em;">Bricolage Grotesque</div>
    <p class="font-card__desc">Variable display face for page titles and section headings.</p>
  </div>
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-reading</span><span class="font-card__meta">opsz 7..72 · wght 200..900</span></div>
    <div class="font-card__sample" style="font-family: var(--font-reading); font-weight: 500;">Literata Optical Serif</div>
    <p class="font-card__desc">Variable serif face tuned for long-form essays and prose at 65ch measure.</p>
  </div>
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-mono</span><span class="font-card__meta">400 / 700 · WOFF2</span></div>
    <div class="font-card__sample" style="font-family: var(--font-mono); font-size: 20px;">Space Mono 0123456789</div>
    <p class="font-card__desc">Monospace face for tokens, hex values, code blocks, and 0.9375em reading inline code.</p>
  </div>
  <div class="font-card">
    <div class="font-card__top"><span class="font-card__role">--font-sans &amp; CJK</span><span class="font-card__meta">400 (7.65 MiB) / 500 (8.54 MiB)</span></div>
    <div class="font-card__sample" style="font-family: var(--font-sans); font-size: 20px; font-weight: 500;">System UI + LXGW WenKai Opt-In</div>
    <p class="font-card__desc">UI sans uses system-ui for Latin and falls back to unicode-ranged LXGW WenKai Opt-In (400/500 with font-synthesis: none) on CJK routes.</p>
  </div>
</div>

## Chinese · 霞鹜文楷

Original **LXGW WenKai v1.522** supplies Chinese glyphs across display, body, reading, and mono roles. Latin text keeps each role's existing font. These are two real, static weights; the samples below disable synthetic weight and style.

<div class="token-card p-5">
  <p class="font-mono text-xs" style="color: var(--text-secondary); margin: 0 0 var(--spacing-3);">Regular · 400</p>
  <p data-wenkai-weight="400" lang="zh-CN" style="font-family: var(--font-sans); font-weight: 400; font-synthesis: none; font-size: var(--text-xl); line-height: var(--leading-reading); margin: 0; max-inline-size: none; color: var(--text-primary);">
    <span data-wenkai-glyphs>风吹竹影，月照书窗。霞鹜文楷，让文字有温度。</span>
  </p>
</div>

<div class="token-card p-5 mt-4 mb-6">
  <p class="font-mono text-xs" style="color: var(--text-secondary); margin: 0 0 var(--spacing-3);">Medium · 500</p>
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

- `bricolage-grotesque-latin-opsz-wght-normal.woff2`
- `bricolage-grotesque-latin-ext-opsz-wght-normal.woff2`
- `space-mono-latin-400-normal.woff2`
- `space-mono-latin-700-normal.woff2`
- `literata-latin-opsz-wght-normal.woff2`
- `literata-latin-ext-opsz-wght-normal.woff2`
- `lxgw-wenkai-400-normal.woff2`
- `lxgw-wenkai-500-normal.woff2`
