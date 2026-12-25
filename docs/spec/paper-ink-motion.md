# Paper & Ink 动效规范

状态：已实施核心契约与 6 类组件动效模式规范。

本文定义 Paper & Ink 主题族的动效节奏、物理时长、缓动曲线分工、语义时长角色、复合过渡用法、覆写规则、全局护栏与 6 类组件动效模式。Token 源定义见 `packages/theme/src/foundation/motion.css` 与 `packages/theme/src/layers/transitions.css`。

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

## 7. 组件动效模式与配方

本节定义 Paper & Ink 在 6 类常见交互组件上的动效模式与消费方参考配方。所有配方均建立在第 1–5 节的 6 档物理时长、4 条缓动曲线、5 个语义时长角色与全局护栏之上；`@ayingott/theme` 只提供底层 token，组件结构、状态机与交互延时由消费方或其选用的无头组件库自行实现。

| 模式 | 主时长角色 | 缓动曲线 | 位移 / 形态约束 | `prefers-reduced-motion: reduce` |
| --- | --- | --- | --- | --- |
| 7.1 加载态（骨架屏 / 顶部细进度线） | 持续循环约 `1.6s`（豁免 `≤ 520ms`）；确定进度 `enter (340ms)` | 持续态 `--ease-standard`；确定进度 `--ease-out-soft` | 无渐变；纯色呼吸；`2px` `--text-accent` `scaleX` | 停止循环呼吸/推进；骨架屏静态占位；确定进度瞬时更新，不确定进度改静态或文字态 |
| 7.2 悬停意图分级（Label / Card / Preview） | Label `feedback (120ms)` / `instant (0ms)`；Card `surface (260ms)` / `exit (120ms)`；Preview `enter (340ms)` / `exit (120–180ms)` | 入场 `--ease-out-soft`；退场 `--ease-in-soft` | Label `≤ 2px`；Card `4px`；Preview `6–8px`；禁用刻度外 `80ms` | 取消位移，退化为 `120ms` 纯透明渐变（或 Label 瞬显/瞬隐） |
| 7.3 表单校验与内联错误反馈 | 边框 `feedback (120ms)`；错误展开 `enter (340ms)`；可选微晃 `surface (260ms)` | 边框 `--ease-standard`；展开 `--ease-emphasized` | 默认仅展开不晃；可选微晃 `±3px` 仅提交无效时触发一次且仅改 `transform` | 彻底禁用微晃；保留边框切色与静态/瞬显内联错误文案 |
| 7.4 列表单项平滑增删 | 新增 `surface (260ms)` 行高与淡入重叠（总 `≤ 520ms`）；删除 `exit (120ms)` + `surface (260ms)`（`380ms`） | 新增 `--ease-out-soft`；删除淡出 `--ease-in-soft`、收起 `--ease-standard` | 内容位移 `≤ 4px`；禁止 `260 + 340 = 600ms` 串联超限 | 取消位移与渐进撑开，直接切换行高并退化为 `120ms` 淡入/淡出或即时增删 |
| 7.5 视图 / 内容区切换 | 入场 `surface (260ms)`；旧视图退场 `exit (120ms)` | 入场 `--ease-out-soft`；退场 `--ease-in-soft` | 入场锁定 `6px` 轻纵移；旧视图零位移；禁止直接套用 `--transition-motion` | 取消 `6px` 纵移，统一降级为 `120ms` 纯透明渐变 |
| 7.6 拖拽排序 | 拖动中 `transform` 无 transition；落位与相邻让位 `surface (260ms)` | `--ease-out-soft` | 拾起 `scale(1.018)` + Paper `--shadow-lg` / Ink `--border-strong`；相邻项禁 keyframes | 取消放大抬升，相邻项与落位直接到位不做滑移 |

### 7.1 加载态：纯色骨架屏与顶部细进度线

#### 纸墨纯色骨架屏呼吸

- **严守无渐变契约**：Paper & Ink 不使用渐变、发光或扫光效果（见 [`paper-ink-theme.md`](paper-ink-theme.md)），禁止传统 `linear-gradient` shimmer 扫光。
- **低幅度纯色呼吸**：占位块在 `var(--surface-subtle)` 与 `var(--surface-muted)` 之间以约 `1.6s`、`var(--ease-standard)` 做缓慢循环呼吸。
- **编排上限豁免**：循环类持续加载状态用于表达进行中的等待过程，**不受第 5 节单次离散编排 `≤ 520ms` 总时长上限约束**。
- **减弱动效降级**：在 `prefers-reduced-motion: reduce` 下停止呼吸动画，保持 `var(--surface-subtle)` 静态浅底占位。

#### 顶部细进度线

- **视觉形态**：`2px` 高度实色 `var(--text-accent)` 细线（Paper 与 Ink 下对底面均满足独立指示器 `≥ 3:1` 对比度），贴容器顶部边缘呈现，不加渐变、光晕或阴影。
- **确定进度（determinate）**：锚定左端（`transform-origin: left center`），仅通过 `transform: scaleX(...)` 跟随真实进度值，过渡采用 `transform var(--motion-duration-enter) var(--ease-out-soft)`（`340ms`）；不动画 `width`。
- **不确定进度（indeterminate）**：在浅色或透明轨道上用单条实色 `--text-accent` 线段做克制循环推进（纯 `transform: translateX(...) scaleX(...)`，周期约 `1.6s`，`var(--ease-standard)`，无渐变拖尾）；同样属于持续加载态，豁免于 `≤ 520ms` 编排上限。
- **减弱动效降级**：确定进度将过渡时长归零为 `var(--duration-instant)`（`0ms`）以直接映射进度；不确定进度停止循环位移，改用静态实色指示条或语义文字状态（如 `aria-live="polite"` 加载提示）。

```css
/* 消费方参考配方：纯色骨架屏与顶部 2px 进度线 */
@keyframes skeleton-breathe {
  0%, 100% {
    background-color: var(--surface-subtle);
  }
  50% {
    background-color: var(--surface-muted);
  }
}

.skeleton {
  background-color: var(--surface-subtle);
  border-radius: var(--radius-sm);
  animation: skeleton-breathe 1.6s var(--ease-standard) infinite;
}

.top-progress {
  position: relative;
  height: 2px;
  overflow: hidden;
  background-color: var(--surface-subtle);
}

.top-progress-bar {
  height: 100%;
  background-color: var(--text-accent);
  transform-origin: left center;
  transition: transform var(--motion-duration-enter) var(--ease-out-soft);
}

@keyframes progress-indeterminate {
  0% {
    transform: translateX(-35%) scaleX(0.35);
  }
  50% {
    transform: translateX(30%) scaleX(0.45);
  }
  100% {
    transform: translateX(100%) scaleX(0.25);
  }
}

.top-progress-bar[data-state="indeterminate"] {
  transition: none;
  animation: progress-indeterminate 1.6s var(--ease-standard) infinite;
}

@media (prefers-reduced-motion: reduce) {
  .skeleton {
    animation: none;
  }

  .top-progress-bar {
    transition-duration: var(--duration-instant);
  }

  .top-progress-bar[data-state="indeterminate"] {
    animation: none;
    transform: scaleX(0.35);
  }
}
```

### 7.2 悬停意图分级（精简原则 + 开源库参数参考表）

#### 边界与职责分工

悬停意图延时、热态跳过延迟与指针安全走廊属于消费方交互层或开源无头组件库的运行时行为；`@ayingott/theme` 仅承载进出视觉过渡与层级 token。设计系统不自研交互组件，也不为不存在的内置组件定义 JavaScript 指针速度算法合约。

#### 三层体量分级与时长映射

| 分级 | 典型形态 | 意图打开延时 | 移出缓冲 / 切换行为 | 入场动效 | 退场动效 | 退出交互 |
| --- | --- | --- | --- | --- | --- | --- |
| **Label** | Tooltip 轻提示（无点击项） | 首次静止 `500ms` | 离组即隐并保留 `400ms` 热态跳过延迟；同组共享实例 `0ms` 原地滑移换字不闪断；按压触发器即隐直至指针移出 | `var(--motion-duration-feedback)`（`120ms`）`var(--ease-out-soft)`，纯淡入或 `≤ 2px` 轻移 | `var(--motion-duration-feedback)`（`120ms`）`var(--ease-in-soft)`，或 `var(--duration-instant)`（`0ms`）；**禁止使用不在 6 档刻度内的 `80ms`** | 离焦、移出、按压触发器或 `Esc` 即隐 |
| **Card** | HoverCard 资料卡（含可点击项） | `700ms` | `300ms` 移出缓冲，并在触发器与浮层缝隙设置透明桥接区 | `var(--motion-duration-surface)`（`260ms`）`var(--ease-out-soft)` + `4px` 轻移 | `var(--motion-duration-exit)`（`120ms`）`var(--ease-in-soft)` | `Esc` 或外部点击即关 |
| **Preview** | 大面积预览卡 | `900ms` | `400ms` 移出缓冲；斜向移入防误切可配合 Floating UI `safePolygon()` | `var(--motion-duration-enter)`（`340ms`）`var(--ease-out-soft)` + `6–8px` 位移 | `var(--motion-duration-exit)`（`120ms`）或大面积预览用 `var(--duration-normal)`（`180ms`），`var(--ease-in-soft)` | `Esc` 或外部点击即关 |

#### Click-only 边界

当浮层的主任务是执行操作、需要用户输入，或承担选择功能（例如菜单、下拉选择器、确认气泡、编辑弹层）时，一律使用 Click 触发，不得改为 Hover 触发。

#### 开源无头库参数参考表

| 库与原语 | 适用分级 | 推荐参数映射 |
| --- | --- | --- |
| Radix UI / Reka UI `TooltipProvider` | Label | `delayDuration: 500`、`skipDelayDuration: 400` |
| Radix UI / Reka UI `HoverCard` | Card | `openDelay: 700`、`closeDelay: 300` |
| Radix UI / Reka UI `HoverCard`（大面积预览配置） | Preview | `openDelay: 900`、`closeDelay: 400` |
| Floating UI `useHover` + `useDelayGroup` | Label | `delay: { open: 500, close: 0 }`，配合 `useDelayGroup` 提供 `400ms` 组内热态跳过延迟 |
| Floating UI `useHover` + `safePolygon()` | Card / Preview | Card：`delay: { open: 700, close: 300 }`；Preview：`delay: { open: 900, close: 400 }`，均配合 `handleClose: safePolygon()` |

#### 无障碍与触屏护栏

- **触屏隔离**：所有纯悬停视觉变化必须包在 `@media (hover: hover)` 内，防止触屏设备点击后残留悬停态。
- **键盘聚焦**：聚焦触发器（`:focus-visible`）时即时显示 Label（`0ms` 延迟，不等待悬停计时）并通过 `aria-describedby` 关联文本。
- **焦点还原**：按 `Esc` 立即关闭 Card 或 Preview，并在焦点曾进入浮层时将焦点还原至触发器。
- **减弱动效**：在 `prefers-reduced-motion: reduce` 下取消位移，将浮层显隐降级为 `var(--duration-fast)`（`120ms`）纯透明渐变（Label 也可退化为瞬显/瞬隐）。

```css
/* 消费方参考配方：悬停浮层进出过渡（意图延时由无头库管理） */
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
  .hover-trigger:hover {
    border-color: var(--border-strong);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hover-label,
  .hover-label[data-state="open"],
  .hover-card,
  .hover-card[data-state="open"],
  .hover-preview,
  .hover-preview[data-state="open"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}
```

### 7.3 表单校验与内联错误反馈（双态主次明确）

#### 默认方式：纯展开（首选）

- **输入框边界反馈**：进入错误态时将输入框边框切换为 `var(--status-danger-border)`，使用 `border-color var(--motion-duration-feedback) var(--ease-standard)`（`120ms`）；错误说明文本使用 `var(--status-danger-fg)`，并配合 `aria-invalid="true"` 与 `aria-describedby`。
- **内联错误平滑展开**：沿用第 5 节的受控高度例外，外层通过 `grid-template-rows: 0fr → 1fr` 展开（`var(--motion-duration-enter)` `340ms` · `var(--ease-emphasized)`），内部包裹节点设置 `overflow: hidden` 同步淡入，避免下方字段与提交按钮因错误出现而瞬间下跳。错误消除时，内容先淡出并平滑收起。

#### 可选增强：克制微晃（`±3px`）

- **严格触发条件**：水平微晃仅作为默认纯展开之上的可选增强，且**仅在用户提交表单后仍存在校验无效项时触发一次**；在**失焦（`blur`）与输入（`input`）过程中严禁触发**。
- **克制参数与边界**：总时长使用 `var(--motion-duration-surface)`（`260ms`），单次小幅水平往返 `±3px`（无缩放、无弹跳）；仅作用于 `transform`，不用于驱动颜色变化。
- **非唯一提示原则**：微晃不得作为唯一错误指示，必须始终与 `--status-danger-border` 边框及清晰可读的内联文字说明并存。
- **减弱动效降级**：在 `prefers-reduced-motion: reduce` 下**彻底禁用微晃**（`animation: none`），同时取消展开过渡动画，保留边框切色与静态/瞬显内联错误文案。

```css
/* 消费方参考配方：默认纯展开 + 可选提交时单次 ±3px 微晃 */
.field-input {
  border: var(--border-width-control) solid var(--border-strong);
  transition: border-color var(--motion-duration-feedback) var(--ease-standard);
}

.field-input[aria-invalid="true"] {
  border-color: var(--status-danger-border);
}

.field-error-region {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows var(--motion-duration-enter) var(--ease-emphasized);
}

.field-error-region[data-open="true"] {
  grid-template-rows: 1fr;
}

.field-error-inner {
  overflow: hidden;
  opacity: 0;
  color: var(--status-danger-fg);
  transition: opacity var(--motion-duration-exit) var(--ease-in-soft);
}

.field-error-region[data-open="true"] .field-error-inner {
  opacity: 1;
  transition: opacity var(--motion-duration-surface) var(--ease-standard);
}

/* 可选增强：仅提交后仍无效时由消费方触发一次 */
@keyframes field-nudge {
  0%, 100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-3px);
  }
  55% {
    transform: translateX(3px);
  }
  80% {
    transform: translateX(-1.5px);
  }
}

.field-input[data-submit-error="true"] {
  animation: field-nudge var(--motion-duration-surface) var(--ease-standard) 1;
}

@media (prefers-reduced-motion: reduce) {
  .field-error-region,
  .field-error-inner,
  .field-error-region[data-open="true"] .field-error-inner {
    transition-duration: var(--duration-instant);
  }

  .field-input[data-submit-error="true"] {
    animation: none;
  }
}
```

### 7.4 列表单项平滑增删（总时长严格 `≤ 520ms`）

#### 新增项

- 行高通过受控高度例外 `grid-template-rows: 0fr → 1fr` 以 `var(--motion-duration-surface)`（`260ms` · `var(--ease-out-soft)`）撑开，内容淡入（`opacity: 0 → 1`，位移 `≤ 4px`）与行高撑开**重叠衔接**。
- **推荐重叠节奏**：行高 `0–260ms` 撑开，内容在撑开约一半（延迟 `var(--duration-fast)` `120ms`）时以 `var(--motion-duration-surface)`（`260ms`）淡入，整体总时长为 `120 + 260 = 380ms ≤ 520ms`；若改为紧邻衔接，两段均须控制在 `surface (260ms) + surface (260ms) = 520ms` 以内。
- **超限禁令**：禁止将 `surface (260ms)` 与 `enter (340ms)` 串联拼接（`260 + 340 = 600ms > 520ms`），这会突破第 5 节编排总时长硬上限。

#### 删除项

- 第一阶段：内容先以 `var(--motion-duration-exit)`（`120ms` · `var(--ease-in-soft)`）淡出，位移不超过 `4px`；
- 第二阶段：行高随后通过 `grid-template-rows: 1fr → 0fr` 以 `var(--motion-duration-surface)`（`260ms` · `var(--ease-standard)`）平滑收起；
- 两阶段总计 `120 + 260 = 380ms ≤ 520ms`。

#### 减弱动效降级

在 `prefers-reduced-motion: reduce` 下取消位移动效与行高渐进动画，直接完成行高切换并将内容退化为 `var(--duration-fast)`（`120ms`）纯透明渐变（或即时增删）。

```css
/* 消费方参考配方：列表单项增删（新增 380ms，删除 380ms，均 <= 520ms） */
.list-row {
  display: grid;
  grid-template-rows: 1fr;
  transition: grid-template-rows var(--motion-duration-surface) var(--ease-out-soft);
}

.list-row-content {
  overflow: hidden;
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-standard) var(--duration-fast),
    transform var(--motion-duration-surface) var(--ease-out-soft) var(--duration-fast);
}

/* 挂载前初始帧：由消费方在插入后下一帧移除 data-state="entering" */
.list-row[data-state="entering"] {
  grid-template-rows: 0fr;
}

.list-row[data-state="entering"] .list-row-content {
  opacity: 0;
  transform: translateY(-4px);
}

/* 删除态：先 120ms 淡出，再 260ms 收起行高（总计 380ms） */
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

@media (prefers-reduced-motion: reduce) {
  .list-row,
  .list-row[data-state="leaving"] {
    transition-duration: var(--duration-instant);
    transition-delay: var(--duration-instant);
  }

  .list-row-content,
  .list-row[data-state="entering"] .list-row-content,
  .list-row[data-state="leaving"] .list-row-content {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}
```

### 7.5 视图 / 内容区切换（锁定 `6px` 轻移）

- **新视图入场**：使用 `var(--motion-duration-surface)`（`260ms`）与 `var(--ease-out-soft)`，配合 `translateY(6px) → translateY(0)` 的 `6px` 轻纵移淡入。
- **不直接套用 `--transition-motion`**：`--transition-motion` 的 `transform` 时长为 `var(--motion-duration-enter)`（`340ms`），用于弹层与卡片落定，应用于频繁切换的标签页或内容区会显得拖沓；视图切换必须显式将 `opacity` 与 `transform` 均绑定至 `var(--motion-duration-surface)`（`260ms`）。
- **旧视图退场**：仅使用 `var(--motion-duration-exit)`（`120ms` · `var(--ease-in-soft)`）纯透明淡出，**不做位移**。
- **布局与桌面端克制**：桌面端避免大距离整页横滑（如整屏 `translateX` 推进）；长文与文档区切换不得引发容器高度或滚动条的布局跳动（切换期间保持外层尺寸稳定或在内容就绪后替换）。
- **减弱动效降级**：在 `prefers-reduced-motion: reduce` 下移除 `6px` 纵移，新旧视图统一降级为 `var(--duration-fast)`（`120ms` · `var(--ease-standard)`）纯透明渐变。

```css
/* 消费方参考配方：视图 / 内容区切换（显式使用 260ms，不套用 --transition-motion） */
.view-pane[data-state="entering"] {
  opacity: 0;
  transform: translateY(6px);
}

.view-pane[data-state="active"] {
  opacity: 1;
  transform: translateY(0);
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}

.view-pane[data-state="leaving"] {
  opacity: 0;
  transform: none;
  transition: opacity var(--motion-duration-exit) var(--ease-in-soft);
}

@media (prefers-reduced-motion: reduce) {
  .view-pane[data-state="entering"],
  .view-pane[data-state="active"],
  .view-pane[data-state="leaving"] {
    transform: none;
    transition: opacity var(--duration-fast) var(--ease-standard);
  }
}
```

### 7.6 拖拽排序（拾起、实时挤开与落位）

- **被拖动元素（拾起与拖动中）**：
  - 拾起态应用轻微抬升 `transform: scale(1.018)`；Paper 模式下使用 `box-shadow: var(--shadow-lg)` 表达高度，Ink（`.dark`）模式下通过 `border-color: var(--border-strong)` 明确轮廓（不叠加发光、外光晕或 `filter` 滤镜）。
  - **拖动中严禁 `transform` transition**：拖动过程中必须保持被拖动元素与指针 `1:1` 实时跟手，绝不可给其挂载 `transform` 过渡，否则会产生拖尾滞后；仅可对阴影与边框变化保留 `var(--motion-duration-feedback)`（`120ms`）。
- **松手落位**：释放后恢复 `transform` 过渡，使用 `transform var(--motion-duration-surface) var(--ease-out-soft)`（`260ms`）沉稳归位，并同步收回拾起态阴影与边框强调。
- **相邻元素让位**：使用可中途打断的 `transition`（消费方 FLIP 位移或 `transform var(--motion-duration-surface) var(--ease-out-soft)`）实时挤开，**禁止使用 `@keyframes`**，确保指针快速来回穿越时相邻项能从当前帧即时反向平滑让位。
- **落点槽**：目标占位槽使用虚线边框（`var(--border-width-control) var(--border-style-dashed) var(--border-strong)`）与 `background-color: var(--accent-soft)` 标示可落入区域。
- **减弱动效降级**：在 `prefers-reduced-motion: reduce` 下取消被拖动元素的 `scale(1.018)` 放大抬升（仅保留阴影/边框状态区分），相邻项让位与松手落位将过渡时长归零为 `var(--duration-instant)`（`0ms`），直接到位不做滑移。

```css
/* 消费方参考配方：拖拽排序（拾起、实时跟手、可打断让位与落位） */
.sortable-item {
  border: var(--border-width-surface) solid var(--border-default);
  background-color: var(--surface-elevated);
  /* 相邻项让位与松手归位：可中途打断的 transition，禁止 keyframes */
  transition:
    transform var(--motion-duration-surface) var(--ease-out-soft),
    box-shadow var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}

.sortable-item[data-dragging="true"] {
  z-index: var(--z-popover);
  box-shadow: var(--shadow-lg);
  /* 拖动过程中严禁 transform transition，确保 1:1 跟手无拖尾 */
  transition:
    box-shadow var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}

.dark .sortable-item[data-dragging="true"] {
  border-color: var(--border-strong);
}

/* 内层承载轻微拾起抬升，避免干扰外层 1:1 指针位移 */
.sortable-item-body {
  transition: transform var(--motion-duration-feedback) var(--ease-out-soft);
}

.sortable-item[data-dragging="true"] .sortable-item-body {
  transform: scale(1.018);
}

.sortable-drop-slot {
  background-color: var(--accent-soft);
  border: var(--border-width-control) var(--border-style-dashed) var(--border-strong);
  border-radius: var(--radius-card);
}

@media (prefers-reduced-motion: reduce) {
  .sortable-item,
  .sortable-item[data-dragging="true"],
  .sortable-item-body {
    transition-duration: var(--duration-instant);
  }

  .sortable-item[data-dragging="true"] .sortable-item-body {
    transform: none;
  }
}
```
