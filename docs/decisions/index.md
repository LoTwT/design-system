# Design System 决策记录

> Owner：Product (@Product)
> 用途：每条决策独立编号、可逆性标注、来源可追溯
> 引用方式：在 RFC / spec / 实现 PR 中以 `DS-D-XX` 形式引用

---

## DS-D-01 V0 范围 = `@ayingott/theme` 唯一包

**决策**：design-system V0 仅交付一个 npm 包 `@ayingott/theme`，作为 Tailwind CSS-first theme 包（tokens / semantic vars / base / 少量通用 utilities）。

**V0 不包含**：

- 自研 component primitives 与组件 spec
- `@ayingott/vue` 或任何 Vue 组件包
- Reka UI / Nuxt UI / shadcn-vue 集成层
- adapter 包 / playground app / fixtures 目录
- VitePress 文档站（后由 DS-D-05 加入仓库级 `site/` 展示站，不属于包契约）
- ayingott.me 站点迁移

**可逆性**：中（V1.x 视真实消费方需求扩展，但范围扩展属于新决策）

**来源**：

- lo-user 2026-05-05 23:59 在 #design-system："component primitives 不考虑，后续用开源的 UI 框架"
- lo-user 2026-05-06 00:05 拍板 "1. 是" 接受 V0 = `@ayingott/theme` only

---

## DS-D-02 Engine = Tailwind CSS v4

**决策**：`@ayingott/theme` 基于 Tailwind CSS v4 CSS-first 模型实现。tokens 通过 `@theme static` directive 输出完整 token CSS variables 并生成 Tailwind utilities；semantic aliases 走 `:root` / `.dark` runtime CSS variables。

**不选 UnoCSS 的理由**：

- V0 范围 = 可发布、可复用的 CSS-first theme 包；Tailwind v4 `@theme` 原生支持把 token 直接转 utility
- 直接发布 CSS 源文件时，Tailwind v4 比 UnoCSS preset 更贴合包形态
- 未来 ayingott.me 接入开源 UI 框架时（Nuxt UI / shadcn-vue 等），Tailwind v4 是 happy path

**可逆性**：低（迁移成本高，但 V0 不阻断未来扩 UnoCSS preset 输出）

**来源**：

- lo-user 2026-05-06 00:05 拍板 "2. tailwindcss"
- TL RFC 1（Tailwind v4 vs UnoCSS）+ RFC 2（Vue + atomic CSS UI 框架对比）调研支撑

**ayingott.me 影响**：当前 ayingott.me 仍使用 UnoCSS。AY-D-05 errata 已在 ayingott.me 仓 PR #3 起草并 hold（lo-user 2026-05-06 00:20 决定等 `@ayingott/theme` V0 ship 后批量发：errata + UnoCSS → Tailwind v4 迁移 PR）。

---

## DS-D-03 仓库形态 = 独立仓 `LoTwT/design-system`

**决策**：design-system 独立仓（pnpm workspace 形态）：<https://github.com/LoTwT/design-system>。`@ayingott/theme` 作为该仓内的 `packages/theme/` 实施。

**理由**：

- V0 范围收窄为 theme-only 后，独立仓阻力大幅降低（无 30+ 组件维护）
- 独立仓可作为未来多消费方（ayingott.me + 第二个项目）的 npm 分发源
- 不内嵌 ayingott.me 避免设计决策与单消费方耦合

**可逆性**：中（合并到主项目仓需要重新 publish + 引用）

**来源**：

- lo-user 2026-05-06 00:05 拍板 "3. 独立仓库"
- lo-user 2026-05-06 00:07 提供 URL：<https://github.com/LoTwT/design-system>

---

## DS-D-04 V0 框架无关，组件 UI 框架选型推迟到消费方集成时

**决策**：DS V0 不预设组件 UI 框架（不绑定 Reka UI / Nuxt UI / shadcn-vue）。`@ayingott/theme` 仅提供 CSS theme，框架选择留给具体消费方在集成时决定。

**对应原则**："现在完成的是 design system 本身，不过度设计涉及任何后续内容"。

**可逆性**：高（任何消费方可独立选 UI 框架，DS 不约束）

**来源**：

- lo-user 2026-05-06 00:05 拍板 "4. 现在完成的是 design system 本身，不过度设计涉及任何后续内容"

**未来 ayingott.me 集成时**：建议由 ayingott.me 自身决策（候选 = Nuxt UI / shadcn-vue / Reka UI），不影响 DS V0。

---

## DS-D-05 Showcase site = `site/` 独立 VitePress 展示站（演进见 DS-D-12）

**决策**：启用独立 `site/` VitePress showcase，纯展示 design-system token / 视觉规则 / 字体 / utilities，不复用 `docs/` 作为站点根。

**不包含**：

- playground / live editor
- 组件库或 Vue component demos
- VRT / package contract gate / 真实 consumer smoke

**部署**：Cloudflare Workers Static Assets，Worker name `design-system`，custom domain `design.ayingott.me`。

**可逆性**：高（站点是展示层，可迁移或重构，不改变 package API）

**来源**：

- lo-user 2026-05-06 11:04 拍板：不要复用 `docs` 文件夹，使用 `site` 文件夹，仅做设计系统各部分展示，不兼容测试
- PR #5 VitePress showcase site
- PR #6 / #7 Workers Static Assets deployment

---

## DS-D-06 Theme tokens use `@theme static`

**决策**：foundation / layer token files 使用 Tailwind CSS v4 `@theme static`，强制输出所有 token CSS variables，而不是只输出被 utility 引用到的变量。

**理由**：

- `@ayingott/theme` 是共享 token package，token 本身就是 CSS variable contract
- showcase site 和未来 consumer 都可能直接用 `var(--token)` 消费 token，而不是只通过 utility class
- Tailwind v4 默认裁剪未使用的 `@theme` variables，会导致 token reference 页面和 consumer 直接取值失效
- 体积增量很小，优先保证契约稳定性

**可逆性**：中（可回退到裁剪模式，但需要另设 docs-only var 注入或限制 consumer 不直接使用未引用 token）

**来源**：

- lo-user 2026-05-06 16:47 线上部署后发现多个 token 展示未生效
- QA 线上 smoke 发现构建 CSS 缺失大量 raw token variables
- TL 根因确认：Tailwind v4 默认 only generates used CSS variables；共享 theme package 需要 `@theme static`

---

## DS-D-08 Repo-level AI agent skill

**决策**：design-system 仓库提供 repo-level AI agent skill：`skills/ayingott-design-system/SKILL.md`。该 skill 面向 Claude / Codex / Cursor 等 AI 工具，说明如何在消费方项目中正确使用 `@ayingott/theme` 的 token、semantic variables、dark mode、font opt-in、voice/tone 和 V0 边界。

**边界**：

- skill 是仓库文档，不是 `@ayingott/theme` npm package 内容
- 不新增 package exports / runtime dependency / icon library recommendation
- 不包含 logo / wordmark / Claude Design zip assets
- 不发明新 token；当 skill 与 spec 冲突时，以 `docs/spec/design-system-v1.0.md` 为准

**理由**：

- AI agent 是 design system 的实际消费方之一；提供单一入口可以减少跨项目使用时的 token/path 猜测和视觉漂移
- skill 让 ayingott.me 和未来项目复用 design language 时能稳定遵守 V0 contract
- repo-level 文档形式保持工具中立，不绑定 Claude 私有格式，也不污染 npm payload

**可逆性**：高（可删除或重写该 skill，不影响 package API 或 consumer runtime）

**来源**：

- lo-user 2026-05-06 明确：Claude Design zip 带来的改动全部不参考，只让 UX 用 `skill-creator` 为当前项目写 skill，并由 TL/QA review
- UX skill-creator 草稿 + TL/QA P0/P1 review

---

## DS-D-09 Release workflow = bumpp + tag-triggered CI + npm OIDC

**决策**：`bumpp@11.1.0` 控制共享版本，`pnpm release:bump` 创建 `chore: release vX.Y.Z` commit 与 `vX.Y.Z` tag；tag push 触发 `.github/workflows/release.yml`，经 unprivileged validation、OIDC Trusted Publishing、GitHub Release 与 registry install smoke 发布 `@ayingott/theme`。已发布版本不依赖 unpublish，走 deprecate + 下一个 patch。

当前发布步骤、workflow 机制与已接受的风险见 [`docs/release.md`](../release.md)。

**来源**：lo-user 2026-05-07 / 2026-05-08 在 #design-system 要求用 bumpp 控制版本并调研 CI/OIDC 发布；2026-05-12 锁定 LoTwT/ai canonical runbook。

---

## DS-D-10 Tag-protection 替代 environment reviewer

**决策**：`npm-publish` environment 不设 required reviewer；fail-safe 上移到 `Protect release tags` ruleset（`v*.*.*` 仅 repository admin 可创建 / 更新 / 删除）。registry install smoke 带 retry-with-backoff，发布全程无需人工干预。新的 minor / major 版本线不再需要单独 decision。

**来源**：lo-user 2026-05-10 完成 reviewer 删除与 tag ruleset 配置；2026-07-12 / 2026-07-13 确认该 exception 适用于 V0.1.x；2026-11-03 起不再按版本线另立 decision。

---

## DS-D-11 Reading token layer = design-system V0.1 additive layer

**决策**：新增 long-form reading token layer 到 `@ayingott/theme`，作为 V0.1 minor additive release。该层服务 MIRU V0 阅读体验，并可被 ayingott.me blog 正文和 docs 站长文复用。

**新增范围**：

- `foundation/typography.css` 增加 `--font-reading` 和 `--leading-reading`
- 新增 `semantic/reading.css`，提供 `--reading-*` runtime variables
- `fonts.css` opt-in 增加 Newsreader Latin / Latin Extended `opsz` variable normal woff2（后由 #46 替换为 Literata，2026-12 统一为 Source Sans 3 以对齐霞鹜文楷混排）
- `THIRD_PARTY_NOTICES.md`、smoke、pack-dry、contrast gate 同步更新

**边界**：

- 不改现有 token 值，纯 additive
- 不新增 public export；仍通过 `@ayingott/theme` 聚合导入
- `@ayingott/theme` 仍不自动 import `fonts.css`
- 不 bundle CJK serif 字体，CJK 只保留 fallback names
- `--container-reading` / `--layout-prose-width` 继续表示 layout 宽度；`--reading-measure` 表示正文排版 measure

**可逆性**：中（新增 token 可废弃或调整，但 npm release 后不能覆盖已发布版本）

**来源**：

- lo-user 2026-05-20 在 V3 org migration 后锁定 MIRU OQ-miru-1：reading tokens 归 design-system
- UX-Sunna RFC task #54：MIRU first consumer，未来 ayingott.me / docs 复用
- TL-Anby + QA-Dialyn cross-review：`--reading-link` 不得用 `--accent-primary`，需走 `--text-accent` 以满足正文小字号 AA

---

## DS-D-12 Showcase site 重构为 Nuxt 4 私有 workspace，并在 `/recipes/*` 引入 `@ui-sdk/vue` 参考集成

**决策**：将 `site/` 拆分为仓库内独立的私有 pnpm workspace 包（`@ayingott/site`，`"private": true`、无 `version` 字段、不参与 `bumpp` 版本同步），并由 VitePress 分阶段重构为 Nuxt 4 + `@nuxt/content` v3 静态展示站；同时允许 `site/` 在 `/recipes/*` 页面中引入 `@ui-sdk/vue` 作为 headless 行为层的复制即用参考实现。

**迁离 VitePress 的直接收益**：

- 消除 VitePress 默认 `.vp-doc` / `--vp-*` 覆写层，让 `site/` 以真实第一方消费方身份直接消费 `@ayingott/theme`，不再与文档壳层样式对抗；
- 支持按 `ui-baseline` / `ui-typography` 从零设计的无侧栏开放编辑态首页与统一侧栏文档壳；
- 构建期生成静态 JSON 搜索索引驱动 `⌘K`（零客户端 WASM SQLite，且空态与英文结果态零 CJK 字体下载），并将 Shiki 代码高亮统一映射到 `--color-syntax-*` 语义变量；
- 站点依赖完全隔离在 `site/package.json` 内，不再污染根仓库工具链或 `@ayingott/theme` 的依赖图。

**严格边界（维持 DS-D-01 与 DS-D-04）**：

- `@ayingott/theme` 仍严格保持 V0 theme-only、框架无关、Tailwind CSS v4 CSS-first、仅四个公开导出（`.`、`./index.css`、`./fonts.css`、`./fonts/*`）、零运行时 JS、零 component primitives、零 Vue 或 `@ui-sdk/vue` 依赖；
- `@ui-sdk/vue`（beta 期间锁定精确版本）仅属于 `site/` 的参考集成依赖，不进入 `@ayingott/theme` 包契约、`packages/theme/README.md`、`skills/ayingott-design-system/`、首页及公共导航壳；
- 每个 recipe 页面需明确标示 `@ayingott/theme` 只交付 CSS tokens，交互行为来自 `@ui-sdk/vue`（并注明 beta API 风险）；同时提供框架中立指南页 `/recipes/other-frameworks`（React / Solid / Svelte / Vanilla HTML）；
- 复制源码通过独立目录（`site/app/recipes/`）隔离并单独类型检查，不混入 Nuxt 自动导入或站点私有样式。

**可逆性与退出条件**：高。`@ui-sdk/vue` 从未进入 `@ayingott/theme` 公共 API 或消费方依赖；若后续需要替换或移除 headless 行为库，只需替换 `site/app/recipes/` 下的参考页面与 `site/package.json` 依赖，对已发布的 `@ayingott/theme` 消费方零破坏。

**来源**：

- lo-user 2026-12-26 拍板确认 Nuxt 4 重构方向与 `/recipes/*` 参考实现策略，并于 2026-12-28 签收 Stage 0 全站 Artideck 设计稿，批准按 Phase 1（架构决策 + 测试拆迁瘦身 + `site/` workspace 拆分 + release CI 锚定）→ Phase 2（Nuxt 4 迁移）→ Phase 3（Recipes 落地）分阶段推进。

---

## 字体配置（实施细节，记录但不单独编号）

当前打包（2026-07 #46 曾将 Space Grotesk / Newsreader 替换为 Bricolage Grotesque / Literata；2026-09 #56 新增 LXGW WenKai；2026-12 围绕霞鹜文楷中英混排统一替换为 Source Sans 3 + Paper Mono）：

- **Source Sans 3 Variable**（SIL OFL 1.1）— `--font-display`、`--font-sans`、`--font-reading`，latin / latin-ext，weight 200-900（x-height `0.478` 自然贴近文楷 `0.468`）
- **Paper Mono Variable**（SIL OFL 1.1）— `--font-mono`，latin / extra，weight 100-800
- **LXGW WenKai Regular + Medium**（SIL OFL 1.1）— 以未修改上游原版字库文件通过 opt-in CSS `@font-face` 家族别名 `LXGW WenKai Opt-In` 注册，作为所有字体栈的中文回退（`#63` 曾使用 `Ayingott WenKai` 隔离本机全字库）

Fallback chain（CSS 引用，不打包）：

- macOS: PingFang SC / Hiragino Sans GB
- Windows: Microsoft YaHei
- 通用: system-ui / -apple-system / sans-serif / ui-monospace / monospace

License notice：`packages/theme/THIRD_PARTY_NOTICES.md`（含 source / version / sha256 / weight 范围）。

加载方式：opt-in，consumer 显式 `@import "@ayingott/theme/fonts.css"`；只用 token 不加载字体文件。

**来源**：

- lo-user 2026-05-06 00:17 拍板 "先按原计划吧"
- UX baseline + TL RFC 0001 v0.3 final
