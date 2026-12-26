# lotwt Design System · v1.0 Spec

- 起草人：@UX · 2026-05-06
- 项目：`@ayingott/theme` V0 design system + V0.1 additive reading layer
- 状态：v1.4 update（Paper & Ink theme；spec 与当前 `packages/theme/src/**/*.css` 1:1 对齐 source of truth）
- Source of truth：**当前已实施的 `packages/theme/src/**/*.css` + `package.json#exports`**
- 锁定输入：DS-D-01~04 / DS-D-11 / RFC 0001 v0.3 final / RFC 0002 reading token layer
- 配套：`docs/spec/paper-ink-theme.md` + `docs/spec/paper-ink-theme-contract.json` + `docs/spec/paper-ink-motion.md`

> **重要约定**：本 spec 是 V0 契约与 V0.1 additive reading layer 的设计意图文档。token 值 / semantic 命名 / utility 实现 / 公共 exports **与当前 source of truth 1:1 对齐**；任何 UX 关于后续演进的想法移到 §A 标为 future / non-contract。

---

## §0 · 范围 + 与 RFC 0001 关系

- **本文 v1.0 spec** = 已发布 V0 token 的设计意图、视觉应用规则、暗色映射、字体应用、a11y 验收口径
- **TL `docs/rfc/0001-theme-v0.md`** = 包结构 / CSS 分层 / smoke gate / pack gate（实现契约）
- 两文 **1:1 对齐**，本 spec 不引入 V0 没有的 token 或 utility；所有未 ship 的 UX 想法标 `[FUTURE]` 或集中到 §A

---

## §1 · Foundation Tokens（V0 已 ship）

所有 foundation token 在 `packages/theme/src/foundation/*.css` 通过 `@theme static` 暴露，强制输出完整 token CSS variables。Tailwind 只为其 core utilities 读取的命名空间生成 utilities（如 `bg-surface-0` / `text-lavender-700` / `text-base` / `p-4` / `size-icon-md` / `border-surface` 等）。`--z-*` / `--duration-*` / `--transition-*` / `--grid-gap-*` / `--grid-columns-*` / `--border-style-*` 只输出变量：`z-modal` / `duration-fast` 这类 class 不生成任何规则，consumer 应写 `var(...)` 或 `z-(--z-modal)` 这类 arbitrary value。

Foundation / public utility 的准入遵循 [Paper & Ink dependency policy](./paper-ink-theme.md#ink-dependency-policy)：只有可脱离特定 mode、供 consumer 直接组合或生成 utility 的稳定物理 token 才进入 `@theme static`。仅服务 mode-local semantic mapping 的值继续由 semantic contract 以 direct literal 持有。

### 1.1 Color · Surface（6 阶，命名为 `--color-surface-0` ~ `-5`）

```css
--color-surface-0: #f8f8f7;   /* Paper 主底（page bg）*/
--color-surface-1: #f3f2f1;
--color-surface-2: #fdfcfb;   /* 卡片底色 */
--color-surface-3: #eeeeed;   /* code block / quote / 装饰二级背景 */
--color-surface-4: #e2e1e0;   /* 弱化 / disabled 背景（--surface-muted 映射）*/
--color-surface-5: #d2d1d0;   /* 最深纸面阶（供 foundation 组合使用）*/
```

设计意图：近中性纸白（极低彩度暖向，不发黄、不冷灰）；panel 略暗于 canvas，elevated 接近但不是纯白；6 阶让 surface 之间有细腻层级。

### 1.2 Color · Lavender（Primary Accent，11 阶）

```css
--color-lavender-50:  #f7f4ff
--color-lavender-100: #eee8ff
--color-lavender-200: #ded4ff
--color-lavender-300: #c7b6f5   /* ⭐ Paper primary action fill */
--color-lavender-400: #afa1e8
--color-lavender-500: #9687d4
--color-lavender-600: #7f70bf
--color-lavender-700: #66569d   /* 链接 / 强调 */
--color-lavender-800: #51457c
--color-lavender-900: #3d345d
--color-lavender-950: #251f3a
```

### 1.3 Color · Neutral（11 阶，近中性暖灰）

```css
--color-neutral-50:  #f9f8f6
--color-neutral-100: #efeeec
--color-neutral-200: #dedddb
--color-neutral-300: #c4c2c0
--color-neutral-400: #9f9e9c
--color-neutral-500: #81807e
--color-neutral-600: #6c6b69   /* public neutral ramp */
--color-neutral-700: #4e4d4b   /* text-secondary */
--color-neutral-800: #353433
--color-neutral-900: #222120
--color-neutral-950: #161615   /* ⭐ text-primary */
```

设计意图：与近中性 surface 协调的极低彩度暖灰，去掉卡其黄，比纯灰更"自然"；text-primary 用 `neutral-950` 在 surface-0 上对比度极强。

### 1.4 Color · Decorative Hue Palettes（V0 ship 5 个 hue × 11 阶）

每 hue 完整 11 阶（50-950），与语义解耦，可用于装饰 / chip / 数据可视化：

- `--color-mint-*` 50-950（薄荷绿 / 柔和成功色）
- `--color-sky-*` 50-950（天空蓝 / 信息色）
- `--color-amber-*` 50-950（暖琥珀 / 警告色）
- `--color-rose-*` 50-950（玫瑰粉 / 危险色）
- `--color-ink-*` 50-950（青墨灰 / 中性次色）

完整 hex 见 `packages/theme/src/foundation/colors.css`。

> [FUTURE]：UX baseline 曾提议 7 hue（含 purple / teal / orange / slate）；V0 仅 ship 5 个。新增 hue 走 v1.x 单独决策。

### 1.5 Color · Status（每个 4 阶：50/500/700/950）

```css
--color-success-50/500/700/950   /* 绿 */
--color-warning-50/500/700/950   /* 琥珀 */
--color-danger-50/500/700/950    /* 玫瑰 */
--color-info-50/500/700/950      /* 天空 */
```

### 1.6 Color · Syntax Highlight（V0 ship 6 个 token）

```css
/* Paper（:root） */
--color-syntax-keyword:   #554199
--color-syntax-string:    #136246
--color-syntax-function:  #1763bd
--color-syntax-number:    #994808
--color-syntax-comment:   #676663
--color-syntax-operator:  #4e4d4b

/* Ink（.dark） */
--color-syntax-keyword:   #d6c2ff
--color-syntax-string:    #6ee2b8
--color-syntax-function:  #6eb5ff
--color-syntax-number:    #ffc94a
--color-syntax-comment:   #a4a3ac
--color-syntax-operator:  #d6d6dc
```

Syntax token 随明暗模式切换；Paper 与 Ink 下均在 canvas 与 `--reading-code-bg` 上达到 4.5:1，由 `paper-ink-theme-contract.json` 的 legal pairs 校验。

> [FUTURE]：UX baseline 曾提议 14 syntax token（含 boolean / class-name / tag / attr-* / punct / bg / line-num 等）；V0 仅 6 个。后续按真实代码高亮库需要扩。

### 1.7 Typography · Family（V0.1 已 ship 4 family）

```css
--font-display: "Bricolage Grotesque", "LXGW WenKai Opt-In", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
--font-sans:    "LXGW WenKai Opt-In", system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
--font-mono:    "Space Mono", "LXGW WenKai Opt-In", ui-monospace, SFMono-Regular, "Cascadia Mono", Consolas, monospace;
--font-reading: "Literata", "LXGW WenKai Opt-In", Georgia, "Songti SC", "Noto Serif CJK SC", serif;
```

`--font-reading` 是 V0.1 additive long-form token。Literata 与未修改的上游霞鹜文楷（LXGW WenKai）原版通过 `fonts.css` opt-in 加载，分别用于拉丁文与中文；其中 `"LXGW WenKai Opt-In"` 仅是 `fonts.css` 注册的 opt-in CSS `@font-face` 作用域别名，用于在不 import `fonts.css` 时避免本机已安装的 `"LXGW WenKai"` 抢占拉丁正文或等宽代码字形，未引入时浏览器按 fallback chain 使用本地 / 系统字体。

### 1.8 Typography · Size Scale（13 阶，各带配套 line-height）

V0 暴露 paired tokens（`--text-{size}` + `--text-{size}--line-height`）：

```css
--text-2xs / --text-xs / --text-sm / --text-base / --text-md
--text-lg / --text-xl / --text-2xl / --text-3xl / --text-4xl
--text-5xl / --text-6xl / --text-7xl
```

每个含对应 line-height token（如 `--text-base--line-height: 1.5rem`）。完整值见 `foundation/typography.css`。所有可读正文与辅助元数据不得低于 `--text-xs`（`12px`）；`--text-2xs`（`10px`）受限保留，不得用于常规 UI 文本。表格、指标、计时器等动态或列对齐数字使用 `font-variant-numeric: tabular-nums`。

### 1.9 Typography · Weight / Leading / Tracking

```css
--font-weight-light / regular / medium / semibold / bold     (5 阶)
--leading-none / tight / snug / normal / relaxed / loose / reading      (7 阶)
--tracking-tighter / tight / normal / wide / wider / widest   (6 阶)
```

`--leading-reading: 1.7` 是 V0.1 long-form body rhythm。

> [FUTURE]：UX baseline 曾提议 17 个语义 type-role tokens（`--type-h1`, `--type-meta`, `--type-code-block` 等组合 token）；V0 不 ship type-role token，consumer 自己组合 `font-display + text-3xl + font-bold` 即可。后续若发现重复使用模式可抽 type-role。

### 1.10 Spacing（19 阶 / 4px base）

V0 token：`--spacing-px / -0 / -0-5 / -1 / -1-5 / -2 / -2-5 / -3 / -3-5 / -4 / -5 / -6 / -8 / -10 / -12 / -16 / -20 / -24 / -32`。

注意命名用连字符（`spacing-0-5` 而非 `spacing-0.5`）以避免 CSS 解析问题。日常布局优先采用 `4px` 整步递进（`1 / 2 / 3 / 4 / 6 / 8 / 12 / 16+`），避免随意混用半步。完整值见 `foundation/spacing.css`。

### 1.11 Sizing（icon 5 / control 5 / avatar 4）

```css
--size-icon-xs/sm/md/lg/xl                  (5 阶 icon: 0.75rem ~ 2rem)
--size-control-xs/sm/md/lg/xl               (5 阶 control: 1.75rem ~ 3.5rem)
--size-avatar-sm/md/lg/xl                   (4 阶 avatar: 2rem ~ 6rem)
```

注意：`--size-control-md`（`40px`）叠加 `touch-target`（`44px`）时会被 `min-height` 撑高至 `44px`。

> [FUTURE]：UX baseline 曾提议 6 阶 icon（含 `2xl` 3rem）+ 6 阶 avatar（含 xs/2xl）；V0 收窄到实际 V0 范围用得到的。后续按需扩。

### 1.12 Radius（10 个，含语义 radius，4px 倍数阶梯）

```css
--radius-none / -xs / -sm / -md / -lg / -xl / -2xl / -full   (0 / 2 / 4 / 8 / 12 / 16 / 24px / 9999px)
--radius-card:    0.75rem               /* 12px，card / panel 默认 */
--radius-control: 0.5rem                /* 8px，button / input 默认 */
```

除微元素保留 `--radius-xs`（`2px`，用于复选框、微徽章、行内代码）外，全部圆角落在 `4px` 整数倍；近边缘嵌套元素保持同心几何（`outer ≈ inner + padding`）。

> [FUTURE]：UX baseline 曾提议 9 阶含 `3xl: 24px`；V0 已将 `--radius-2xl` 对齐至 `24px`。

### 1.13 Shadow（8 size + 3 semantic）

```css
--shadow-none / -2xs / -xs / -sm / -md / -lg / -xl / -2xl   (8 size，-2xs / -2xl 以暖色覆盖 Tailwind 默认黑色阴影)
--shadow-card:  var(--shadow-sm)
--shadow-panel: var(--shadow-md)
--shadow-focus: var(--focus-ring-shadow)
```

设计意图：multi-layer 阴影（每个含 2 层）提质感；语义阴影 (`--shadow-card`, `--shadow-panel`, `--shadow-focus`) 让 consumer 不直接绑 size。三者均在 `@layer theme { :root }` 中声明为 runtime 变量而非 `@theme` token：Tailwind 会把 `@theme` 中的 shadow 值内联进 utility，导致 `.dark` 的重映射失效；`shadow-card` / `shadow-panel` / `shadow-focus` utility 由显式 `@utility` 提供，分别输出 `box-shadow: var(--shadow-card)` / `var(--shadow-panel)` / `var(--shadow-focus)`。

### 1.14 Border（5 width + 3 style）

```css
--border-width-hairline / -thin / -medium / -thick / -heavy   (5 width: 0.5px ~ 3px)
--border-style-solid / -dashed / -dotted                       (3 style)
--border-width-surface / -control                              (2 structure roles → thin)
```

`--border-width-surface` / `--border-width-control` 是默认入口的 foundation structure roles，默认映射 `--border-width-thin`，consumer 直接引用即可，无需 `var()` fallback。

### 1.15 Motion（6 duration + 4 ease + 2 named animation + 2 keyframes）

```css
--duration-instant / -fast / -normal / -slow / -relaxed / -slower  (6: 0 / 120 / 180 / 260 / 340 / 420ms)
--ease-standard / -emphasized / -out-soft / -in-soft               (4，无弹跳)
--animate-fade-in / -pop-in                                        (2)
@keyframes ayingott-fade-in / ayingott-pop-in                      (2)
```

`--duration-relaxed`（`340ms`）位于 `slow` 与 `slower` 之间，使非零相邻档位比例保持在 `1.24×–1.5×`。`--animate-pop-in` 有意引用 layers 层的 `var(--motion-duration-enter)`（默认 `340ms`）+ `var(--ease-emphasized)`，使 `:root` 覆写 `enter` 时同步生效。V0 keyframes 命名带 `ayingott-` 前缀避免与 consumer 自有 keyframes 冲突。详细节奏分工、覆写规则与护栏见 [`paper-ink-motion.md`](./paper-ink-motion.md)。

> [FUTURE]：UX baseline 曾提议 `--ease-back-out` / `--ease-spring` + `float-gentle` / `pulse-soft` / `slide-up` keyframes；V0 不 ship。装饰 float 动画在 §5 由 consumer 自行实施（参考 §5.3.3）。

---

## §2 · Layer Tokens（V0 已 ship）

### 2.1 Aspect Ratio（5 阶）
```css
--aspect-portrait / -landscape / -wide / -ultrawide / -square
```

### 2.2 Breakpoint（6 阶 mobile-first）
```css
--breakpoint-xs / -sm / -md / -lg / -xl / -2xl
```

### 2.3 Container（按用途 3 个）
```css
--container-reading: 42rem                           (blog detail 推荐宽度)
--container-content: 64rem                           (page 内容默认宽度)
--container-wide:    80rem                           (full-width layout)
```

尺寸阶 `max-w-*` / `@container` 变体沿用 Tailwind 默认 container scale；主题不覆盖 `--container-xs` … `--container-7xl`，避免与默认 `3xl`–`7xl` 混合后出现非单调顺序。

### 2.4 Grid（4 个语义 gap + columns）
```css
--grid-gap-page / -gap-section / -gap-cluster
--grid-columns-page: 12
```

### 2.5 Layout（responsive clamp values，`@layer theme { :root }` 而非 `@theme`）
```css
--layout-page-gutter:  clamp(1rem, 4vw, 3rem)
--layout-section-gap:  clamp(3rem, 8vw, 7rem)
--layout-stack-gap:    var(--spacing-6)
--layout-inline-gap:   var(--spacing-3)
--layout-prose-width:  var(--container-reading)
```

`--container-reading` / `--layout-prose-width` 是 layout 容器宽度。`--reading-measure` 是 V0.1 新增的 font-relative 正文 measure，长文 body 应使用 `max-inline-size: min(100%, var(--reading-measure))`；外层 shell 继续使用 `--layout-prose-width`。

### 2.6 Opacity（5 语义阶）
```css
--opacity-disabled: 45%
--opacity-muted:    62%
--opacity-subtle:   72%
--opacity-overlay:  76%
--opacity-emphasis: 88%
```

V0 用语义命名而非数值阶 — consumer 用语义而非"50% / 60%"思考。值使用百分比，`opacity-disabled` 与颜色修饰符 `bg-black/disabled` 都可用（`color-mix()` 只接受百分比）。

### 2.7 Transition（5 个语义时长角色 + 3 个语义 transition group）

`packages/theme/src/layers/transitions.css` 在 `@layer theme { :root }` 中定义 5 个 Paper & Ink 共享语义时长角色，并在 `@theme static` 中组合 3 组复合过渡变量：

```css
/* @layer theme { :root } 运行时语义时长角色（不内联，支持 :root 覆写） */
--motion-duration-feedback: var(--duration-fast);    /* 120ms */
--motion-duration-exit:     var(--duration-fast);    /* 120ms；大型 Modal/抽屉退场用 --duration-normal (180ms) */
--motion-duration-surface:  var(--duration-slow);    /* 260ms */
--motion-duration-enter:    var(--duration-relaxed); /* 340ms */
--motion-duration-layout:   var(--duration-slower);  /* 420ms */

/* @theme static 复合过渡 */
--transition-interactive  /* color / bg / border / shadow / transform，使用 --motion-duration-feedback (120ms) + standard */
--transition-surface      /* bg / border / shadow，使用 --motion-duration-surface (260ms) + standard */
--transition-motion       /* opacity (--motion-duration-surface + standard) / transform (--motion-duration-enter + out-soft) */
```

`--transition-motion` 仅用于入场与状态变化；退场必须在关闭态单独覆盖 `transition-duration: var(--motion-duration-exit)`（大型 Modal/抽屉用 `var(--duration-normal)`）。局部子树覆写 `--motion-duration-*` 时需同步重声明依赖它的复合变量，详见 [`paper-ink-motion.md`](./paper-ink-motion.md)。

### 2.8 Touch Target（`@layer theme { :root }` 命名空间）
```css
--touch-target-min: 2.75rem   /* 44px，product acceptance（不是 WCAG AA universal 强制）*/
--touch-target-gap: 0.5rem
```

### 2.9 Z-index（9 阶 stacking）
```css
--z-base 0 / -raised 10 / -sticky 100 / -header 200 / -overlay 800 / -modal 900 / -popover 1000 / -tooltip 1100 / -toast 1200
```

popover 与 tooltip 位于 modal 之上：对话框内打开、渲染到 body 下的下拉菜单与提示不会被对话框遮住。

> [FUTURE]：UX baseline 曾提议 13 阶（含 dropdown / fixed / menu / debug）；V0 收窄到 9 阶。consumer 需要更多层级时单独扩。

---

## §3 · Semantic Vars（V0 已 ship，CSS-only，不生成 Tailwind utility）

### 3.1 设计契约

V0 semantic vars **不**承诺生成 `bg-surface-canvas` / `text-primary` 等 Tailwind utility。它们是在 `@layer theme` 内声明的 runtime CSS variables（层级低于 `@layer base`、`components`、`utilities` 以及未分层消费方 CSS），consumer 通过 `var()` 直接引用：

```css
.my-component { background: var(--surface-canvas); color: var(--text-primary); }
```

`@apply` **不可直接用于 semantic vars**（因为没有对应 utility）。如果 consumer 想要 utility 形式，必须按 §6 Consumer-side Recipe 在自己 app 里加 `@theme inline` 提升。

### 3.2 Paper mode 映射（默认 `@layer theme { :root }`，`packages/theme/src/semantic/light.css`）

```css
@layer theme {
  :root {
    color-scheme: light;

    /* Surface */
    --surface-canvas:    var(--color-surface-0);
    --surface-panel:     var(--color-surface-1);
    --surface-elevated:  var(--color-surface-2);
    --surface-subtle:    var(--color-surface-3);
    --surface-muted:     var(--color-surface-4);

    /* Text */
    --text-primary:      var(--color-neutral-950);
    --text-secondary:    var(--color-neutral-700);
    --text-muted:        #646361;
    --text-inverse:      var(--color-surface-2);
    --text-accent:       var(--color-lavender-700);
    --text-accent-hover: var(--color-lavender-800);

    /* Border (rgb + alpha 派生 Paper text-primary) */
    --border-subtle:     rgb(22 22 21 / 0.1);
    --border-default:    rgb(22 22 21 / 0.16);
    --border-strong:     #7a7874;  /* 控件边界：五种表面上 ≥3:1 */

    /* Accent */
    --accent-primary:        var(--color-lavender-300);
    --accent-primary-hover:  var(--color-lavender-400);
    --accent-primary-active: var(--color-lavender-500);
    --accent-soft:           var(--color-lavender-100);
    --accent-contrast:       var(--color-lavender-900);
    --accent-contrast-hover: var(--color-lavender-950);
    --accent-contrast-active: var(--color-lavender-950);

    /* Focus ring */
    --focus-ring-color:  var(--color-lavender-700);
    --focus-ring-shadow: 0 0 0 4px rgb(102 86 157 / 0.18);
    --focus-ring-on-accent-color: var(--color-lavender-950);
    --focus-ring-on-accent-shadow: 0 0 0 4px rgb(37 31 58 / 0.18);

    /* Status */
    --status-success:    var(--color-success-500);
    --status-success-fg: var(--color-success-700);
    --status-success-bg: var(--color-success-50);
    --status-success-border: var(--color-success-700);
    --status-warning:    var(--color-warning-500);
    --status-warning-fg: var(--color-warning-700);
    --status-warning-bg: var(--color-warning-50);
    --status-warning-border: var(--color-warning-700);
    --status-danger:     var(--color-danger-500);
    --status-danger-fg: var(--color-danger-700);
    --status-danger-bg: var(--color-danger-50);
    --status-danger-border: var(--color-danger-700);
    --status-info:       var(--color-info-500);
    --status-info-fg: var(--color-info-700);
    --status-info-bg: var(--color-info-50);
    --status-info-border: var(--color-info-700);

    /* Scrollbar (opt-in) */
    --scrollbar-thumb:       rgb(22 22 21 / 0.22);
    --scrollbar-thumb-hover: rgb(22 22 21 / 0.36);
    --scrollbar-track:       transparent;

    /* Scrim (modal / drawer backdrop, no backdrop-filter) */
    --scrim:                 rgb(22 22 21 / 0.36);
  }
}
```

### 3.3 Ink mode 映射（`@layer theme { .dark }`，`packages/theme/src/semantic/dark.css`）

```css
@custom-variant dark (&:where(.dark, .dark *));

@layer theme {
  .dark {
    color-scheme: dark;

    --surface-canvas:    #131318;
    --surface-panel:     #1a191f;
    --surface-elevated:  #222127;
    --surface-subtle:    #2b2a30;
    --surface-muted:     #36363d;

    --text-primary:      #e8e7ec;
    --text-secondary:    #cacad0;
    --text-muted:        #a4a3ac;
    --text-inverse:      var(--color-neutral-950);
    --text-accent:       var(--color-lavender-300);
    --text-accent-hover: var(--color-lavender-200);

    --border-subtle:     rgb(232 231 236 / 0.1);
    --border-default:    rgb(232 231 236 / 0.22);
    --border-strong:     #8a8790;  /* 控件边界：五种表面上 ≥3:1 */

    --accent-primary:        var(--color-lavender-700);
    --accent-primary-hover:  #7262ad;
    --accent-primary-active: #57498c;
    --accent-soft:           #2c2644;  /* 不透明选中底：与 surface-muted 靠色相区分 */
    --accent-contrast:       #ffffff;
    --accent-contrast-hover: var(--accent-contrast);
    --accent-contrast-active: var(--accent-contrast);

    --focus-ring-color:  var(--color-lavender-300);
    --focus-ring-shadow: 0 0 0 4px rgb(199 182 245 / 0.22), 0 0 0 1px rgb(232 231 236 / 0.18);
    --focus-ring-on-accent-color: var(--accent-contrast);
    --focus-ring-on-accent-shadow: 0 0 0 4px rgb(199 182 245 / 0.22);

    --status-success:    #84dfbd;
    --status-success-fg: #84dfbd;
    --status-success-bg: var(--color-success-950);
    --status-success-border: var(--color-success-500);
    --status-warning:    #ffdc7a;
    --status-warning-fg: #ffdc7a;
    --status-warning-bg: var(--color-warning-950);
    --status-warning-border: var(--color-warning-500);
    --status-danger:     #ff9ab6;
    --status-danger-fg: #ff9ab6;
    --status-danger-bg: var(--color-danger-950);
    --status-danger-border: var(--color-danger-500);
    --status-info:       #8dc5ff;
    --status-info-fg: #8dc5ff;
    --status-info-bg: var(--color-info-950);
    --status-info-border: var(--color-info-500);

    --scrollbar-thumb:       rgb(232 231 236 / 0.24);
    --scrollbar-thumb-hover: rgb(232 231 236 / 0.38);
    --scrollbar-track:       transparent;

    --scrim:                 rgb(10 10 14 / 0.64);

    --shadow-card: var(--shadow-none);
    --shadow-panel: var(--shadow-none);

    --color-syntax-keyword:  #d6c2ff;
    --color-syntax-string:   #6ee2b8;
    --color-syntax-function: #6eb5ff;
    --color-syntax-number:   #ffc94a;
    --color-syntax-comment:  #a4a3ac;
    --color-syntax-operator: #d6d6dc;
  }
}
```

### 3.4 Ink mode 实施细则

1. **选择子与层级**：`@custom-variant dark (&:where(.dark, .dark *))` 配 `.dark` class 触发（与 Tailwind v4 / shadcn 主流一致），语义变量位于 `@layer theme` 内；消费方在 `@layer base` 或未分层 CSS 中覆写 `:root` 时需成对提供 `.dark` 以保留 Ink 模式
2. **不简单反相**：dark surface 用低彩度紫黑（`#131318` 系列）而非纯黑；text 用与底同色相的冷白 `#e8e7ec`，亮度略低于纯白，避免冷暖对冲造成的荧光感
3. **主操作填充收敛**：Paper 用浅填充 `lavender-300` + 深紫字，Ink 用实心 `lavender-700` + 白字，两种模式的按钮分量接近，且都不使用近黑文字（参考 §3.3 `--accent-primary` 映射）；链接等文字强调仍用 `--text-accent`（Ink 为 `lavender-300`），悬停使用 `--text-accent-hover`（Paper `lavender-800`，Ink `lavender-200`）
4. **focus ring 双层**：dark 下 outer ring 用更亮的 lavender + inner thin ring 用 text-primary alpha（参考 §3.3 `--focus-ring-shadow` 实测值）
5. **status 使用成组角色**：foreground/background/border 组合均通过 contract contrast gate；状态文本不得只靠颜色表达
6. **depth 收平与遮罩**：Ink 将 `--shadow-card` / `--shadow-panel` 映射为 `--shadow-none`，保持 Paper/Ink anatomy 一致但降低暗色深度噪音；`--scrim` 提供纯半透明模态/抽屉遮罩（禁用 `backdrop-filter`），不与 `--opacity-overlay` 挂钩，Ink 下对话框仍保留 `--border-default` 维持边界可读

> [FUTURE]：UX baseline 曾提议 `--text-tertiary` / `--text-disabled` / `--text-link` / `--bg-accent-soft` / `--bg-accent` / `--bg-accent-strong` / `--text-on-accent` 等 token，V0 不 ship。consumer 当前用 V0 提供的 `--text-muted` / `--text-accent` / `--text-accent-hover` / `--accent-primary` / `--accent-soft` 等组合。

### 3.5 Reading semantic layer（V0.1 `packages/theme/src/semantic/reading.css`）

V0.1 新增 long-form reading 语义层，供 miru 文档阅读、ayingott.me blog 正文和 docs 长文复用。该层纯 additive，在 `@layer theme { :root }` 内继承 Paper/Ink 语义变量，不再单独声明 `.dark` 覆写块。

```css
@layer theme {
  :root {
    --reading-font-body: var(--font-reading);
    --reading-font-heading: var(--font-reading);
    --reading-font-mono: var(--font-mono);
    --reading-measure: 65ch;
    --reading-font-size: var(--text-lg);
    --reading-line-height: var(--leading-reading);
    --reading-letter-spacing: var(--tracking-normal);
    --reading-paragraph-gap: 1.2em;
    --reading-fg: var(--text-primary);
    --reading-bg: var(--surface-canvas);
    --reading-fg-muted: var(--text-secondary);
    --reading-link: var(--text-accent);
    --reading-link-hover: var(--text-accent-hover);
    --reading-accent: var(--accent-primary);
    --reading-code-fg: var(--text-primary);
    --reading-code-bg: var(--surface-subtle);
    --reading-code-font-size: 0.9375em;
    --reading-rule: var(--border-subtle);
    --reading-focus: var(--focus-ring-color);
    --reading-focus-shadow: var(--focus-ring-shadow);
    --reading-scale-h1: var(--text-3xl);
    --reading-scale-h2: var(--text-2xl);
    --reading-scale-h3: var(--text-xl);
    --reading-scale-h4: var(--text-lg);
  }
}
```

`--reading-code-font-size` 设为 `0.9375em`（`15/16`），在 `18px` `--reading-font-size` 下约 `16.875px`，用于平衡 Space Mono 相对 Literata 与霞鹜文楷的二维光学面积；父级字号低至 `13px` 时计算结果仍不低于 `12px`。

`--reading-link` 必须使用 `--text-accent`。不要绑定 `--accent-primary`；light 模式下当前 `--accent-primary` 在 `--surface-canvas` 上只有约 1.7:1，不满足正文链接 AA。V0.1 smoke gate 会验证 reading fg / muted / link / code foreground 在 light 和 dark 下均达到 4.5:1。

Active muted UI copy 默认使用 semantic `--text-muted`；physical color utility 仍可用于 decorative 或显式 fixed-color 场景。`subtle` / `muted` / `soft` 表示 active mode 内的 relative intent，不承诺跨 Paper 与 Ink 相同 alpha、literal 或视觉重量。

---

## §4 · Theme Utilities（10 个）

### 4.1 `focus-ring` / `focus-ring-inset` / `focus-ring-on-accent`

V0 `packages/theme/src/utilities/focus.css` 提供三枚焦点工具类：
- `focus-ring` 标准外层焦点（外侧 2px outline + halo shadow）— 适合中性表面上的 button / link / tab 等独立交互元素
- `focus-ring-inset` 内嵌焦点（内偏移 outline + inner ring）— 适合 input / textarea / 卡片内可点击区域
- `focus-ring-on-accent` 强调面焦点（`-4px` 内嵌 `--focus-ring-on-accent-color` 描边 + `--focus-ring-on-accent-shadow` 外环）— 适合主操作按钮
- light/dark 切换通过 semantic vars cascade，不重定义 utility；在 `prefers-contrast: more` 下描边加粗至 `3px` 并移除 shadow，在 `forced-colors: active` 下改用系统 `Highlight`。

应用规则：所有交互元素必须 `:focus-visible` 状态使用 `focus-ring`、`focus-ring-inset` 或 `focus-ring-on-accent` 之一。

### 4.2 `touch-target` / `touch-target-inline`

V0 `packages/theme/src/utilities/touch-target.css`：

```css
@utility touch-target {
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
}

@utility touch-target-inline {
  min-height: var(--touch-target-min);
  padding-inline: max(var(--spacing-3), var(--touch-target-gap));
}
```

设计意图：
- `touch-target` 用于独立可点击区域（button / icon-only button），约束 width + height ≥ 44px
- `touch-target-inline` 用于行内链接 / inline button，仅约束 height + 适当 padding-inline 提供横向命中扩展

应用规则：所有 button / link / icon-button / theme-toggle 必须用 `touch-target` 或 `touch-target-inline` 之一。

最小尺寸生效的前提是 consumer 使用 `inline-flex`、`block`、grid item 等支持 min-size 的布局；普通 `display: inline` 链接不受这些最小尺寸约束。

> [FUTURE]：UX baseline 曾在 utility 内置 `display: inline-flex; align-items / justify-content`；V0 不 ship 这些（避免 utility 越界做 layout，consumer 自决）。

### 4.3 `scrollbar-thin` / `scrollbar-none`（opt-in）

`packages/theme/src/utilities/scrollbar.css` 提供两枚 opt-in 滚动条工具类；`base.css` 不修改原生滚动条：

- `scrollbar-thin`：标准 CSS 优先（`scrollbar-width: thin` + `scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)`），保留 macOS 悬浮滚动条而不强制占位；仅在 `@supports not (scrollbar-color: auto)` 内提供 `6px × 6px`、`--radius-full`、`--scrollbar-thumb` / `--scrollbar-thumb-hover` / `--scrollbar-track` 的 `::-webkit-scrollbar` 降级。`prefers-contrast: more` 下切换为 `var(--border-strong)`，`forced-colors: active` 下回退 `scrollbar-color: auto`。
- `scrollbar-none`：设置 `scrollbar-width: none` 并隐藏 `&::-webkit-scrollbar`，保留滚轮、触摸与键盘滚动；仅在已有明显溢出线索（如边缘裁切或显式控件）时使用。
- 如消费方希望全局启用主题色滚动条，可在应用 CSS 中显式 opt-in：`html { scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track); }`。

### 4.4 V0 Base CSS（`packages/theme/src/base.css`）

V0 在 `@layer base` 提供：
- `*, ::before, ::after { box-sizing: border-box }`
- `html / body { background: var(--surface-canvas); color: var(--text-primary); font-family: var(--font-sans); }`
- 字体渲染优化（`text-rendering: optimizeLegibility` + `-webkit-font-smoothing` 等）
- `::selection { background: var(--accent-soft); color: var(--text-primary) }`
- `a { color: var(--text-accent); ... }`（不声明全局 `a:hover`，悬停色由消费方按需引用 `--text-accent-hover`）
- 全局 `:focus-visible { outline: 2px solid var(--focus-ring-color); outline-offset: 2px; }` 兜底
- `@media (forced-colors: active)` 兜底：`::selection` 切至 `HighlightText` / `Highlight`，`a` 切至 `LinkText`，`:focus-visible` 切至 `outline-color: Highlight; box-shadow: none;`
- `@media (prefers-contrast: more)` 兜底：`a` 下划线加粗至 `0.12em`，`:focus-visible` 描边加粗至 `3px` 并移除 `box-shadow`

consumer 不 import `@ayingott/theme` 主入口时不会拿到这些 base 样式；想用 base 必须 `@import "@ayingott/theme"`（`./index.css` 默认入口）。

---

## §5 · 视觉语言应用规则（UX 独有）

这一节是 v1.0 spec 的 UX 独特价值，指导消费方在 V0 已发布 token 基础上正确组合应用。所有 token 引用都对齐 §1-§4 V0 实际 ship 的命名。

### 5.1 何时用 lavender accent / 何时只用 neutral

| 场景 | V0 token 组合 |
|---|---|
| Primary CTA 按钮 | `bg: var(--accent-primary)` / `color: var(--accent-contrast)`；同一视图或操作组只保留一个主操作；hover / active 同步使用对应 accent background + contrast foreground |
| Secondary 按钮 | `bg: var(--surface-elevated)` / `color: var(--text-primary)` / `border: var(--border-width-control) solid var(--border-default)` |
| Outline accent button | `bg: transparent` / `color: var(--text-accent)` / `border: var(--border-width-control) solid var(--text-accent)`（或 `var(--border-strong)`，禁用低对比 `var(--accent-primary)`） |
| 链接（inline）| `color: var(--text-accent)` + 强制下划线（SC 1.4.1，Paper 与 Ink 链接与正文亮度差均 < 3:1） |
| 装饰几何元素 | `stroke/bg: var(--accent-primary)` 或 neutral-300（细线、空心圆环、微旋小方块；禁止装饰圆点，实心圆点仅留给真实在线/运行/告警状态） |
| Tag chip 默认 | `bg: var(--accent-soft)` / `color: var(--text-primary)`（选中行配 `--text-accent` 指示条或边框） |
| Card border | 优先用表面阶梯与留白分层、禁止盒子套盒子；需要卡片框时用 `border: var(--border-width-surface) solid var(--border-default)` / `var(--border-strong)` focus |
| Card hover | `box-shadow: var(--shadow-md)` |
| Heading（H1-H6）| `color: var(--text-primary)` |
| Body text | `color: var(--text-primary)` 默认 / `var(--text-secondary)` 次级 / `var(--text-muted)` meta |

设计原则：lavender 是 brand 信号；neutral 承担文本主体内容。

### 5.2 Hover / Focus 视觉 pattern

```css
.interactive {
  transition: var(--transition-interactive);
}

.interactive:hover {
  /* 抬升 + 阴影增强 */
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.interactive:focus-visible {
  /* V0 utility */
  @apply focus-ring;
}

.interactive:active {
  transform: translateY(0);
  box-shadow: var(--shadow-sm);
}
```

### 5.3 装饰几何元素布置规则

ayingott.me 的 "点线面" 视觉特征通过散布的几何 SVG 装饰实现。

#### 5.3.1 装饰元素类型（consumer 自实施，V0 theme 不 ship 装饰组件）

```yaml
decoration-line:           40px width × 1.5px height / bg=var(--accent-primary)
decoration-circle-outline: 24px / border=1.5px var(--accent-primary) / radius-full
decoration-square:         16px / border=1.5px var(--accent-primary) / radius-xs / rotate(-5deg)
```

禁止在标题、眉标、列表项或控件旁放置装饰性实心圆点；圆点严格保留给真实实时状态（在线、运行中、告警）。

#### 5.3.2 布置位置（consumer 决定）

| 页面 | 推荐位置 | 数量 | rotation |
|---|---|---|---|
| Home | 右上角 + 左下角 | 2-3 个 | -5° / +7° |
| About | 右下角 | 1-2 个 | -3° |
| Blog list | 仅空状态时 | 1 个大图 | 0° |
| Blog detail | 不放装饰 | 0 | — |
| 404 | 中心组合 | 3-5 个 | 散乱 |

#### 5.3.3 动画规则（consumer 自实施）

V0 theme 不 ship `float-gentle` keyframes（参考 §1.15 [FUTURE]）。consumer 想要装饰浮动动画时，自己定义：

```css
@keyframes float-gentle {
  0%, 100% { transform: translateY(0) rotate(var(--decoration-rotation, 0)); }
  50%      { transform: translateY(-4px) rotate(var(--decoration-rotation, 0)); }
}

.decoration-floating {
  animation: float-gentle 6s var(--ease-out-soft) infinite;
  pointer-events: none;
  opacity: 0.5;
}

@media (prefers-reduced-motion: reduce) {
  .decoration-floating {
    animation: none;
  }
}
```

设计原则：装饰是"加分项"，不是结构元素，`pointer-events: none` 避免误触。

### 5.4 暗色模式视觉应用

暗色模式不只是颜色反转，还包括：

1. **主操作填充**：light 用 `--accent-primary` (lavender-300)，dark 自动变成 lavender-700（V0 已映射，consumer 写 `var(--accent-primary)` 即可）
2. **阴影注意**：V0 shadow token 在 dark 视觉效果会自动变弱（rgb 阴影 + 暗底）；consumer 如需 dark 加强，可在自己 .dark 段覆盖 `--shadow-md` 等
3. **focus ring 双层**：V0 dark `--focus-ring-shadow` 已含 outer + inner 双层（参考 §3.3）
4. **装饰元素降低饱和**：dark mode 若需要较亮的装饰线条可用 `var(--color-lavender-300)`（与 `--text-accent` 一致）；`--accent-primary` 在 dark 为实心 700 填充
5. **Code highlight 暗色**：V0 `--color-syntax-*` 在 light 已偏深，dark mode 显示对比足够；如需进一步提亮，consumer 在 `.dark` 段覆盖

---

## §6 · Consumer-side Recipe（教程，不进 V0 契约）

如果 consumer 想要 `bg-surface-canvas` / `text-text-primary` 等 Tailwind utility 形式（而非 `var()`），可在自己 app CSS 中加：

```css
/* consumer-app.css */
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";   /* opt-in 字体 */
@import "@ayingott/theme";              /* tokens + semantic + utilities + base */

/* 自己生成 Tailwind utilities（non-V0 contract，consumer 决定）*/
@theme inline {
  --color-surface-canvas:   var(--surface-canvas);
  --color-surface-panel:    var(--surface-panel);
  --color-surface-elevated: var(--surface-elevated);
  --color-surface-subtle:   var(--surface-subtle);
  --color-surface-muted:    var(--surface-muted);

  --color-text-primary:     var(--text-primary);
  --color-text-secondary:   var(--text-secondary);
  --color-text-muted:       var(--text-muted);
  --color-text-inverse:     var(--text-inverse);
  --color-text-accent:      var(--text-accent);

  --color-border-subtle:    var(--border-subtle);
  --color-border-default:   var(--border-default);
  --color-border-strong:    var(--border-strong);

  --color-accent-primary:   var(--accent-primary);
  --color-accent-soft:      var(--accent-soft);
  --color-accent-contrast:  var(--accent-contrast);
}
```

这样 consumer 即可使用：`bg-surface-canvas` / `text-text-primary` / `border-border-default` / `bg-accent-soft` / `text-text-accent` 等 utility class。Tailwind 将 `--color-` 后的完整名称作为颜色名称，再添加 `text-`、`border-` 等 utility 前缀。

注意：
- 这是 **consumer 决定**，不是 theme 包契约
- 未来 theme 包要内置这些 utility（v1+）需要单独 RFC 决议

---

## §7 · 字体应用规则

### 7.1 字体加载（opt-in）

V0 `packages/theme/src/fonts.css` 提供 `@font-face`：

```css
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";   /* opt-in: 加载 Bricolage Grotesque + Space Mono + Literata + LXGW WenKai */
@import "@ayingott/theme";              /* tokens + semantic + utilities + base */
```

不加载 `fonts.css` 时：token 仍生效，浏览器 fallback 到系统字体。

V0 实际打包字体文件（在 `packages/theme/src/fonts/`）：
- `bricolage-grotesque-latin-opsz-wght-normal.woff2`（latin subset，variable opsz 12-96 + wght 200-800）
- `bricolage-grotesque-latin-ext-opsz-wght-normal.woff2`（latin-ext subset，variable opsz 12-96 + wght 200-800）
- `space-mono-latin-400-normal.woff2`（regular）
- `space-mono-latin-700-normal.woff2`（bold）
- `literata-latin-opsz-wght-normal.woff2`（latin subset，variable opsz 7-72 + wght 200-900）
- `literata-latin-ext-opsz-wght-normal.woff2`（latin-ext subset，variable opsz 7-72 + wght 200-900）

- `lxgw-wenkai-400-normal.woff2`（原版 v1.522 Regular，完整字形）
- `lxgw-wenkai-500-normal.woff2`（原版 v1.522 Medium，完整字形）

文楷仅做 WOFF2 压缩，未裁剪字形。`unicode-range` 将使用范围限定为汉字、CJK 标点和相关中文区段，保留各角色原有拉丁字体；每个被请求的字重仍需下载完整文件。全部字体使用 `font-display: swap`。中文正文默认 `400`，偏粗可用 `font-medium` / `500`；`300`、`600`、`700` 不对应额外的已打包文楷字重。Chrome 中 `600` 及以上的中文由 Medium 合成加粗，semibold / bold / 更粗的效果相同；中文强调最高使用 `font-medium`。

License：SIL OFL 1.1（详见 `packages/theme/THIRD_PARTY_NOTICES.md`）。

### 7.2 何时用哪个 family token

| 场景 | Token | 备注 |
|---|---|---|
| 大标题（H1 / page title）| `--font-display` | Bricolage Grotesque Latin + 文楷中文 |
| 二级 / 小标题（H2-H6）| `--font-display` | 一致性 |
| Body 默认 | `--font-sans` | system-ui Latin + 文楷中文 |
| Body 长文 | `--font-reading` / `--reading-font-body` | Literata Latin + 文楷中文，opt-in |
| Tagline / hero text | `--font-display` | brand |
| Date / reading time / meta | `--font-mono` | Latin 等宽，中文文楷 |
| Tag chip label | `--font-mono` | "标签"感 |
| Code block / inline code | `--font-mono` | Latin 等宽；中文不保证两个 Space Mono 字格宽 |
| Footer copyright | `--font-mono` | meta 风 |

> [FUTURE]：UX baseline 曾提议 17 个 type-role tokens（如 `--type-h1` / `--type-meta` / `--type-overline` 等组合 token）。V0 不 ship；consumer 当前组合 `var(--font-display)` + `var(--text-3xl)` + `var(--font-weight-bold)` 即可。

### 7.3 何时不需要打包字体

```css
/* consumer 仅 import theme 不 import fonts */
@import "tailwindcss";
@import "@ayingott/theme";
```

适合：
- 内部工具 / 后台不需要 brand
- 已有 CDN 加载相同字体的 consumer
- 极端性能敏感场景（节省 ~70KB gzipped）

不影响功能，仅视觉 fallback 到系统字体。

---

## §8 · A11y 验收清单（QA 用）

### 8.1 对比度（WCAG AA）

实际值按当前 Paper 实施 hex 值计算（surface-0 `#f8f8f7`，neutral-950 `#161615`，lavender 标准阶）。任何 hex 值修改后必须通过 `docs/spec/paper-ink-theme-contract.json` 的 fail-closed contrast gate，并用浏览器 a11y 检查复核。普通 active `--text-muted` 保留 WCAG `minimum: 4.5`，另设不四舍五入的内部发布 `target: 5.0`；两者不得合并。

| 文本类型 | 最小比 | 实测比（V0 hex）| 适用范围 |
|---|---|---|---|
| `--text-primary` (#161615) on `--surface-canvas` (#f8f8f7) | ≥ 4.5:1 | **17.04:1** ✅ | 所有正文 / heading / body |
| `--text-secondary` (neutral-700 #4e4d4b) on canvas | ≥ 4.5:1 | **7.95:1** ✅ | 二级文本 / meta（达 AA 普通文本）|
| Paper `--text-muted` (#646361) on canvas / panel / elevated | minimum ≥ 4.5:1；target ≥ 5:1 | **5.65 / 5.37 / 5.86:1** ✅ | normal-size meta / caption / placeholder |
| Ink `--text-muted` (#a4a3ac) on canvas / panel / elevated | minimum ≥ 4.5:1；target ≥ 5:1 | **7.42 / 6.99 / 6.40:1** ✅ | normal-size meta / caption / placeholder |
| `--text-accent` (lavender-700 #66569d) on canvas | ≥ 4.5:1 | **~5.8:1** ✅ | 内联链接 |
| `--text-accent` on `--accent-soft` (lavender-100 #eee8ff) | ≥ 4.5:1 普通 / 3:1 大字 | **~5.2:1** ✅ | chip 上文字（接近 AA 阈值）|

应用约束：
- **Chip / Tag 上文字优先 `--text-primary`**（在 accent-soft 上 ~15:1 ✅ 远超）；用 `--text-accent` 时确认对比度仍达 AA 普通文本
- **任何 hex 值变更后**重算并更新本表
- `surface-subtle` 当前不是 active muted legal pair；新增真实用法前必须先扩 contract 并通过 minimum + target
- `--text-muted` on `--surface-muted` 仅用于 native disabled mapping，继续保留 inactive-component exemption，不得冒充 active pair
- reading 的 `--reading-fg-muted` 映射 `--text-secondary`，不与本 target 合并
- **dark mode 全部 token** 同样需达 AA，QA 用 `axe` 实测；表中实测值随 V0 evolution 补充

### 8.2 焦点可见

- 所有交互元素 `:focus-visible` 必须使用 `focus-ring`、`focus-ring-inset` 或 `focus-ring-on-accent` utility（V0 已 ship）
- light/dark 切换通过 `--focus-ring-color` cascade，不需要在每个交互元素重写

### 8.3 暗色模式 contrast 不退化

每个 light AA 通过的 token 在 dark 同样需达 AA。critical 验证项：
- `--text-primary` on `--surface-canvas` (dark)
- `--text-accent` on `--surface-canvas` (dark) — V0 用 lavender-300 而非 700
- `focus-ring` shadow on dark canvas — V0 含 outer alpha + inner thin ring

QA 用 `axe` 实测 + light/dark 切换 visual diff。

### 8.4 触屏热区 ≥ 44×44

所有 button / link / icon-button / theme-toggle 必须使用 `touch-target` 或 `touch-target-inline` utility 之一（V0 已 ship）。装饰 SVG `pointer-events: none`，不计入触屏目标。

> **注**：44×44 是 V0 design system 的 **product acceptance 标准**（与 AY-D-19 + iOS HIG 对齐），不是 WCAG AA universal 强制（WCAG 2.5.5 AAA 才要求 44；WCAG 2.5.8 AA 仅要求 24）。consumer 项目可按自己 a11y 等级调整 `--touch-target-min`。

### 8.5 Reduced motion 处理

默认 `@ayingott/theme` entry **不**包含任何 `prefers-reduced-motion` media query。它仅暴露 motion token（`--animate-fade-in` / `--animate-pop-in` / `--duration-*` / `--motion-duration-*` / `--ease-*` / `--transition-*`），**不做全局动画禁用注入**（避免越界影响 consumer app 动画）。

V0 a11y 验收范围（QA 用）：
- ✅ V0 theme motion token 命名清晰（consumer 引用时能识别用途）
- ❌ NOT in default gate：其他 reduced-motion 处理仍由 consumer app 层负责；**consumer 使用 `--animate-*`、`--transition-motion` 或自定义动画时必须在组件级实施 `prefers-reduced-motion`**

Consumer-side recipe（**必需**，组件级降级：移除位移与缩放，退化为 `fast (120ms)` 纯透明渐变；不再推荐全局 `* { 0.01ms !important }` 覆盖）：

```css
/* CONSUMER-SIDE — 不在 V0 theme 契约内，在组件级实施 */
@media (prefers-reduced-motion: reduce) {
  .panel {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
    transform: none;
  }

  .panel-pop {
    animation: ayingott-fade-in var(--duration-fast) var(--ease-standard);
  }

  .decoration-floating {
    animation: none;
  }
}
```

完整降级口径与护栏见 [`paper-ink-motion.md`](./paper-ink-motion.md)。

---

## §9 · 版本管理

### 9.1 Semver
- **major (1.x → 2.0)**：删除 / 重命名 token / 大幅重构
- **minor (1.0 → 1.1)**：新增 token / 新增 hue / 新增 utility
- **patch (1.0.0 → 1.0.1)**：hex 微调 / 阴影数值 / 修 bug / 文档修订

未来新增 public foundation token / hue / utility 必须遵循 [Paper & Ink dependency policy](./paper-ink-theme.md#ink-dependency-policy)，作为 additive minor 发布，并同时提供 CHANGELOG 与显式 migration note（即使 consumer 无需操作也要说明）。不得静默重释现有 decorative `--color-ink-*` 的名字、值或 utility 语义。

### 9.2 视觉回归 token 清单（QA 用）

每次发版必须验证以下 token 视觉**无回归**：

```yaml
# Critical surface & scrim
--surface-canvas, --surface-panel, --surface-elevated, --surface-subtle, --scrim

# Critical text
--text-primary, --text-secondary, --text-muted, --text-accent, --text-accent-hover

# Critical accent
--color-lavender-300, --color-lavender-700, --accent-primary, --accent-soft

# Critical interactive, scrollbar & motion
--shadow-md, focus-ring outline + box-shadow, touch-target output
--scrollbar-thumb, --scrollbar-thumb-hover, --scrollbar-track, scrollbar-thin, scrollbar-none
--duration-relaxed, --motion-duration-feedback/exit/surface/enter/layout
--transition-interactive, --transition-surface, --transition-motion, --animate-pop-in

# Dark mode all above
```

### 9.3 CHANGELOG

每版必须有 CHANGELOG entry：版本号 / 日期 / Added / Changed / Deprecated / Removed / Fixed / Security / Migration guide / Visual diff screenshot（如果有视觉变化）。

---

## §10 · 跨项目移植

### 10.1 第二个项目消费 checklist

```bash
pnpm add @ayingott/theme
```

```css
@import "tailwindcss";
@import "@ayingott/theme/fonts.css";   /* 视项目需要 */
@import "@ayingott/theme";
```

设置 dark mode：在 HTML root 加 `.dark` class（手动 toggle 或 framework 提供）。

想要 Tailwind utility：consumer-side recipe（§6）。

想要不同 accent：在 consumer app 覆盖 `--accent-primary` / `--accent-primary-hover` / `--accent-primary-active` 及对应 `--accent-contrast*`，以及 `--text-accent`（Paper 主操作派生自 lavender-300/400/500，Ink 默认派生自 lavender-700 且 hover/active 使用直接字面值 `#7262ad` / `#57498c`，只覆盖某一个 `--color-lavender-*` 阶不会完整替换 accent）。

### 10.2 分叉 / 派生设计系统

如果未来某项目需要完全不同 visual identity：
- **轻派生**：consumer 在自己 app 覆盖 token（如换 accent 为 sky-500）— 复用大部分 V0
- **重派生**：fork `@ayingott/theme` 为新包 — 仅当 visual identity 完全不同时才考虑

---

## §11 · 与 ayingott.me design-v0.1.md 的关系

- **本文 (`docs/spec/design-system-v1.0.md`)**：design system V0 契约文档（与 `packages/theme/src/**/*.css` 1:1 对齐）
- **`projects/ayingott-me/ux-design-v0.1.md`**：ayingott.me 站点级 UX spec（IA / 5 页 wireframe / Claude Design prompt 包 / PDF 脱敏 checklist）
- 关系：站点级 v0.1 引用本文 V0 token + 视觉应用规则；不重复定义

---

## §12 · 状态

- 活文档契约：随 `packages/theme/src/**/*.css` 与 `docs/spec/paper-ink-theme-contract.json` 同步维护，由 `pnpm check` 校验。

---

## §13 · 与 RFC 0001 v0.3 + V0 实施对应表

| RFC v0.3 锁定 | V0 实施 | 本文 v1.0 spec 对应 |
|---|---|---|
| Theme-only V0 | `packages/theme/` 唯一包 | §0 + §A |
| Tailwind v4 CSS-first `@theme static` | 静态物理 token 用 `@theme static`；运行时/模式重映射变量（`shadow-*` 角色、`layout`、`touch-target`、`--motion-duration-*` 与 `semantic/*`）位于 `@layer theme` | §1 + §2 + §3 |
| 独立仓 `LoTwT/design-system` | repo 已 bootstrap | §10.1 npm package 消费 |
| Semantic vars CSS-only | `semantic/light.css` + `dark.css` + `reading.css` 在 `@layer theme` 内声明 `:root` / `.dark` | §3 全部 |
| Public exports minimal | `.` / `./index.css` / `./fonts.css` / `./fonts/*` (4 项)| §10.1 + §7.1 |
| Surface 命名 | V0 用 `--color-surface-0` ~ `-5` (numbered) | §1.1 |
| Semantic vars 命名 | V0 用 `--text-muted` / `--text-accent` / `--text-accent-hover` / `--scrim` / `--accent-primary` 等 | §3.2 + §3.3 |
| Font: Bricolage Grotesque + Space Mono + Literata + LXGW WenKai | fonts/ 8 个 woff2，文楷 400 / 500 | §7 |
| `THIRD_PARTY_NOTICES.md` 包内 | `packages/theme/THIRD_PARTY_NOTICES.md` | §7.1 |
| 框架无关 (DS-D-04) | 仅 CSS variables，无 framework 绑定 | §10 |
| `focus-ring` / `focus-ring-inset` / `focus-ring-on-accent` / `touch-target` / `touch-target-inline` / `scrollbar-thin` / `scrollbar-none` / runtime `shadow-*` | utilities/ + foundation/shadow.css 实现 | §4.1 + §4.2 + §4.3 |

---

## §A · Future / Non-contract（UX 设计意图但 V0 未 ship）

以下 UX 设计意图在 V0 未实施。consumer **不可**视作 V0 已 ship；如需启用，走 v1.x 单独决策 + 实施 PR。

### A.1 Color
- 7 hue palettes（V0 ship 5：mint/sky/amber/rose/ink；未 ship purple/teal/orange/slate）
- 14 syntax highlight tokens（V0 ship 6；未 ship boolean / class-name / tag / attr-* / punct / bg / line-num 等）
- `--text-tertiary` / `--text-disabled` / `--text-link` / `--text-on-accent`（V0 用 `--text-muted` / `--text-accent` / `--text-accent-hover` 等代替）
- `--bg-accent-soft` / `--bg-accent` / `--bg-accent-strong`（V0 用 `--accent-primary` / `--accent-soft` 等代替）

### A.2 Typography
- 17 个语义 type-role tokens（`--type-h1` / `--type-display` / `--type-meta` 等）— V0 不 ship，consumer 自组合

### A.3 Spacing / Sizing / Radius
- spacing 进一步阶（如 `--spacing-40` / `-48` / `-64`）— V0 收窄到 19 阶
- icon `2xl` / avatar `xs` `2xl`（V0 收窄到 5+5+4 阶）
- radius `3xl`（`24px` 已由 `--radius-2xl` 承接，V0 收窄到 8 阶）

### A.4 Shadow / Border
- 更大尺寸物理 shadow 扩展（V0 已 ship 8 档至 `--shadow-2xl`）
- 命名 border style 扩展（`double`，V0 ship 3 种）

### A.5 Motion
- `--ease-back-out` / `--ease-spring`（V0 ship 6 duration + 4 ease，保持无弹跳）
- `float-gentle` / `pulse-soft` / `slide-up` / `slide-down` / `scale-in` keyframes（V0 ship `fade-in` + `pop-in`）
- `--motion-scale` 全局缩放倍率变量（当前不暴露，见 [`paper-ink-motion.md`](./paper-ink-motion.md) 重新评估条件）

### A.6 Layer
- z-index `dropdown` / `fixed` / `menu` / `debug`（V0 ship 9 阶）

### A.7 Composed Tokens
- type-role 17 个（headers / body / caption / overline / meta / code-block / code-inline / prose-serif）— consumer 自组合 token

### A.8 Semantic Utilities
- `bg-surface-canvas` / `text-primary` / `border-default` / `bg-accent-soft` 等 Tailwind utility class — V0 仅 CSS variables；consumer 走 §6 recipe 自生成

### A.9 触发原则

V0 → v1.x 任何升级：
- **consumer 主动 ask**（多个项目都需要某 token，不 V1.x backlog）
- **使用模式重复 ≥3 次**（说明该 token 值得抽象）
- **走 RFC 0002+ 单独决议** — 不在 v1.0 spec 内追加

---

# End of v1.0 spec
