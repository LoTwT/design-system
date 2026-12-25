# Paper & Ink 动效规范

状态：已实施核心契约（PR-1）；6 类扩展组件的详细动效配方留待后续 PR 补充。

本文定义 Paper & Ink 主题族的动效节奏、物理时长、缓动曲线分工、语义时长角色、复合过渡用法、覆写规则与全局护栏。Token 源定义见 `packages/theme/src/foundation/motion.css` 与 `packages/theme/src/layers/transitions.css`。

## 1. 物理时长阶梯（6 档）

`packages/theme/src/foundation/motion.css` 保留既有 5 档物理时长不变，在 `--duration-slow` 与 `--duration-slower` 之间新增 `--duration-relaxed`（`340ms`），使非零相邻档位比例保持在 `1.24×–1.5×`：

| Token | 值 | 与上一非零档比例 | 典型用途 |
| --- | --- | --- | --- |
| `--duration-instant` | `0ms` | — | 无过渡、焦点即时响应或降级归零 |
| `--duration-fast` | `120ms` | — | 微交互反馈、常规元素退场 |
| `--duration-normal` | `180ms` | `1.50×` | 轻量淡入、大型 Modal / 抽屉退场 |
| `--duration-slow` | `260ms` | `1.44×` | 表面底色、边框、阴影与透明度过渡 |
| `--duration-relaxed` | `340ms` | `1.31×` | 面板、弹层、卡片等常规入场落定 |
| `--duration-slower` | `420ms` | `1.24×` | 容器高度展开与受控布局重排 |

`--duration-*` 仅输出 CSS 变量，不生成 Tailwind `duration-*` utility class；消费方应通过 `var(--duration-*)` 或语义时长变量引用。

## 2. 缓动曲线分工（4 条，无弹跳）

全体系坚持无弹跳（no bounce）、无弹簧过冲（no spring overshoot），4 条既有曲线原值保持不变并按职责分工：

| Token | 曲线 | 分工 |
| --- | --- | --- |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | 颜色、边框、阴影与常规状态切换 |
| `--ease-out-soft` | `cubic-bezier(0.16, 1, 0.3, 1)` | 入场位移与落定 |
| `--ease-in-soft` | `cubic-bezier(0.7, 0, 0.84, 0)` | 退场与收起 |
| `--ease-emphasized` | `cubic-bezier(0.05, 0.7, 0.1, 1)` | pop 弹出与大面积容器呈现 |

## 3. 共享语义时长角色（5 档）

`packages/theme/src/layers/transitions.css` 在 `:root` 中定义 5 个 Paper & Ink 共享语义角色变量，保持为运行时 CSS 变量而不被 Tailwind 内联：

| 语义角色 | 映射物理档位 | 解析时长 | 使用场景 |
| --- | --- | --- | --- |
| `--motion-duration-feedback` | `var(--duration-fast)` | `120ms` | 点击、切换、微交互反馈与可选焦点过渡 |
| `--motion-duration-exit` | `var(--duration-fast)` | `120ms` | 常规弹层、气泡、通知与元素退场（大型 Modal / 抽屉退场改用 `var(--duration-normal)` `180ms`） |
| `--motion-duration-surface` | `var(--duration-slow)` | `260ms` | 卡片/面板悬停表面底色、边框、阴影与入场透明度过渡 |
| `--motion-duration-enter` | `var(--duration-relaxed)` | `340ms` | 弹层、卡片、面板等常规入场位移与呈现 |
| `--motion-duration-layout` | `var(--duration-slower)` | `420ms` | 高度展开、折叠面板等受控容器布局变化 |

### 3.1 `:root` 覆写与局部子树覆写规则

在 `:root` 上覆写语义角色变量时，所有在 `:root` 中引用该角色的复合变量（`--transition-*`、`--animate-pop-in`）会同步更新：

```css
/* 站点级节奏微调：:root 覆写自动级联到复合变量 */
:root {
  --motion-duration-surface: var(--duration-normal);
  --motion-duration-enter: var(--duration-slow);
}
```

CSS 自定义属性的 `var()` 引用在其声明所在元素（`:root`）处求值，因此仅在局部子树覆写 `--motion-duration-*` 不会重新计算继承自 `:root` 的复合变量。需要在局部容器单独调速时，必须在该子树选择器内同步重声明依赖它的复合变量：

```css
/* 局部子树覆写：必须同步重声明所用的复合变量 */
.dense-workspace {
  --motion-duration-surface: var(--duration-normal);
  --motion-duration-enter: var(--duration-slow);
  --transition-surface: background-color var(--motion-duration-surface) var(--ease-standard), border-color var(--motion-duration-surface) var(--ease-standard), box-shadow var(--motion-duration-surface) var(--ease-standard);
  --transition-motion: opacity var(--motion-duration-surface) var(--ease-standard), transform var(--motion-duration-enter) var(--ease-out-soft);
  --animate-pop-in: ayingott-pop-in var(--motion-duration-enter) var(--ease-emphasized);
}
```

### 3.2 不暴露 `--motion-scale`

当前不暴露全局乘法倍率变量（例如 `--motion-scale`）：直接映射 5 个语义角色可保持每档时长落在明确节奏区间内，避免统一缩放导致极短反馈过慢、大型容器突破总时长上限或破坏不同曲线的体感平衡。

重新评估条件：仅当多个消费方出现明确的全局倍速/主题级节奏缩放需求，且 `:root` 语义角色覆写无法满足时，再通过独立 RFC 评估是否引入。

## 4. 复合过渡与命名动画

### 4.1 复合 `--transition-*`

| Token | 定义 | 适用场景与约束 |
| --- | --- | --- |
| `--transition-interactive` | `color / background-color / border-color / box-shadow / transform`，时长 `var(--motion-duration-feedback)`（`120ms`），曲线 `var(--ease-standard)` | 按钮、开关、轻量交互控件的即时状态反馈 |
| `--transition-surface` | `background-color / border-color / box-shadow`，时长 `var(--motion-duration-surface)`（`260ms`），曲线 `var(--ease-standard)` | 卡片、面板与 Paper/Ink 表面层次过渡 |
| `--transition-motion` | `opacity var(--motion-duration-surface) var(--ease-standard), transform var(--motion-duration-enter) var(--ease-out-soft)` | 仅用于**入场与状态变化** |

`--transition-motion` 的默认时长面向舒缓入场（透明度 `260ms`、位移 `340ms`）。元素**退场**不得直接沿用入场时长，必须在关闭态单独覆盖 `transition-duration`（以及按需覆盖缓动曲线）：

```css
.panel {
  transition: var(--transition-motion);
}

.panel[data-state="closing"] {
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}

/* 大型 Modal 或抽屉退场改用 --duration-normal（180ms） */
.drawer[data-state="closing"] {
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}
```

### 4.2 命名动画与跨层引用

- `--animate-fade-in`: `ayingott-fade-in var(--duration-normal) var(--ease-standard)`（`180ms`）
- `--animate-pop-in`: `ayingott-pop-in var(--motion-duration-enter) var(--ease-emphasized)`（`340ms`）

`--animate-pop-in` 位于 `foundation/motion.css`，有意引用 `layers/transitions.css` 中定义的 `--motion-duration-enter`。这样当消费方在 `:root` 覆写 `--motion-duration-enter` 时，`--animate-pop-in` 与 `--transition-motion` 的入场时长同步生效。两个关键帧名称 `ayingott-fade-in` 与 `ayingott-pop-in` 保持不变，继续遵守无弹跳原则。

## 5. 全局护栏

1. **编排总时长硬上限 `≤ 520ms`**：单次离散界面编排（含错峰延迟与入场时长之和）不得超过 `520ms`。该上限属于编排预算护栏，不做成 `--duration-*` token；循环加载态等持续动画豁免。
2. **进出不对称**：入场舒缓落定（`--motion-duration-enter` `340ms` 配 `--ease-out-soft` / `--ease-emphasized`），退场干脆利落（`--motion-duration-exit` `120ms`，大型 Modal/抽屉 `var(--duration-normal)` `180ms`，配 `--ease-in-soft`）。退场以透明度变化为主，位移不超过 `4px`。
3. **列表错峰**：仅用于入场；每项步进 `35–40ms`；总延迟封顶 `≤ 180ms`，超出封顶的后续项齐平出现不再累加延迟；退场一律齐平淡出、不做错峰；长文正文不做滚动触发入场动画。
4. **Paper ↔ Ink 主题切换**：默认瞬时切换，不对全页表面与文本批量挂载颜色 `transition`；如消费方确需切换过渡，由消费方自行通过 View Transitions API 实现。
5. **焦点环**：即时呈现（`0ms`）或使用 `var(--duration-fast)`（`120ms`），且不得设置延迟（`transition-delay: 0ms`）。
6. **高度展开（受控例外）**：常规动效优先只动画 `opacity` 与 `transform`；手风琴、折叠区等高度展开作为受控例外，采用 `grid-template-rows: 0fr → 1fr`（时长使用 `var(--motion-duration-layout)` `420ms`）或渐进增强的 `interpolate-size`。
7. **Ink 悬停反馈**：禁止在 Ink（`.dark`）悬停态使用 `filter: brightness()`；Paper 与 Ink 共用 `--transition-surface`，通过 `--border-strong` 与语义色明度层级表达悬停状态。
8. **组件级 `prefers-reduced-motion` 降级**：默认包入口 `@ayingott/theme` 不注入全局 `@media (prefers-reduced-motion: reduce)` 覆盖。消费方应在组件级处理降级：将位移与缩放退化为 `var(--duration-fast)`（`120ms`）纯透明渐变，并停止装饰性循环动画：

```css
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
}
```

## 6. 与 Neo-Brutalism 的边界

Neo-Brutalism（`@ayingott/theme/brutal.css`）当前处于暂时冻结状态，不再做 Neo 专属改动。共享 `:root` motion token（`--duration-relaxed`、`--motion-duration-*`、`--transition-*`、`--animate-pop-in`）的更新在 `.brutal` 下照常通过级联生效，不在 `brutal.css` 内硬编码旧值；`pressable` 继续使用 `var(--duration-fast)`（`120ms`）及自身局部 reduced-motion 回退，详见 [`rfc-brutal-theme.md`](rfc-brutal-theme.md)。

## 7. 后续范围

6 类扩展组件的详细动效配方将在后续 PR 中补充到本文档与对应参考材料中，不在本次核心体系变更内。
