<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"

const { isDark } = useAppearance()
const probeEl = ref<HTMLSpanElement | null>(null)
const isMounted = ref(false)
const resolvedTokens = ref<Record<string, string>>({
  "scrollbar-thumb": "rgb(22 22 21 / 22%)",
  "scrollbar-thumb-hover": "rgb(22 22 21 / 36%)",
  "scrollbar-track": "transparent",
})

const tokenMeta = [
  { name: "scrollbar-thumb", desc: "Resting thumb opacity", paper: "rgb(22 22 21 / 22%)", ink: "rgb(232 231 236 / 24%)" },
  { name: "scrollbar-thumb-hover", desc: "Hover state contrast", paper: "rgb(22 22 21 / 36%)", ink: "rgb(232 231 236 / 38%)" },
  { name: "scrollbar-track", desc: "Transparent by default", paper: "transparent", ink: "transparent" },
] as const

let observer: MutationObserver | undefined

function formatComputedColor(raw: string): string {
  const trimmed = raw.trim()
  const commaMatch = trimmed.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i)
  const spaceMatch = trimmed.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)(?:\s*\/\s*(\d*\.?\d+%?))?\s*\)$/i)
  const match = commaMatch ?? spaceMatch
  if (!match)
    return trimmed || "-"

  const r = Math.round(Number(match[1]))
  const g = Math.round(Number(match[2]))
  const b = Math.round(Number(match[3]))
  const rawAlpha = match[4]
  let alpha = 1
  if (rawAlpha !== undefined) {
    alpha = rawAlpha.endsWith("%")
      ? Number.parseFloat(rawAlpha) / 100
      : Number.parseFloat(rawAlpha)
  }

  if (Number.isFinite(alpha) && alpha === 0 && r === 0 && g === 0 && b === 0)
    return "transparent"

  if (Number.isFinite(alpha) && alpha < 0.999) {
    const pct = Math.round(alpha * 100)
    return `rgb(${r} ${g} ${b} / ${pct}%)`
  }

  return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, "0")).join("")}`
}

function measureScrollbarTokens() {
  if (typeof window === "undefined")
    return
  const probe = probeEl.value
  if (!probe)
    return

  const next: Record<string, string> = {}
  for (const item of tokenMeta) {
    probe.style.color = `var(--${item.name})`
    next[item.name] = formatComputedColor(window.getComputedStyle(probe).color)
  }
  probe.style.color = ""
  resolvedTokens.value = next
}

watch(isDark, async () => {
  await nextTick()
  measureScrollbarTokens()
})

onMounted(() => {
  measureScrollbarTokens()
  isMounted.value = true
  observer = new MutationObserver(() => {
    measureScrollbarTokens()
  })
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  })
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<template>
  <div class="sbd-root" data-scrollbar-demo>
    <span ref="probeEl" class="sbd-probe" aria-hidden="true" />

    <div class="sb-grid">
      <article class="sb-card">
        <div class="sb-card__head" translate="no">.scrollbar-thin</div>
        <div
          class="sb-pane scrollbar-thin focus-ring-inset"
          data-scrollbar-pane="thin"
          tabindex="0"
          role="region"
          aria-label="scrollbar-thin scroll pane"
        >
          <p>Thin calibrated thumb for sidebars, drawers, and compact code panels.</p>
          <p>Paper thumb: <code class="inline-code">rgb(22 22 21 / 0.22)</code>. Ink thumb: <code class="inline-code">rgb(232 231 236 / 0.24)</code>.</p>
          <p>Keeps native platform scrolling physics intact while reducing visual noise on quiet surfaces.</p>
          <p>Hover increases thumb contrast via <code class="inline-code">--scrollbar-thumb-hover</code> for clear drag feedback.</p>
          <p>Under <code class="inline-code">prefers-contrast: more</code>, the thumb switches to <code class="inline-code">--border-strong</code>.</p>
        </div>
      </article>

      <article class="sb-card">
        <div class="sb-card__head">Native default (CSS recipe)</div>
        <div
          class="sb-pane focus-ring-inset"
          data-scrollbar-pane="native"
          tabindex="0"
          role="region"
          aria-label="Native default scroll pane"
        >
          <p>Baseline control with untouched native browser and operating-system scrollbar defaults.</p>
          <p>Apply globally in consumer CSS with <code class="inline-code">scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)</code> if desired.</p>
          <p>Preserves full operating-system scrollbar width for long documents and primary viewports.</p>
          <p>Automatically yields to system colors whenever <code class="inline-code">forced-colors: active</code> is enabled.</p>
          <p>Keyboard scrolling and screen-reader navigation remain completely unaffected.</p>
        </div>
      </article>

      <article class="sb-card">
        <div class="sb-card__head" translate="no">.scrollbar-none</div>
        <div
          class="sb-pane scrollbar-none focus-ring-inset"
          data-scrollbar-pane="none"
          tabindex="0"
          role="region"
          aria-label="scrollbar-none scroll pane"
        >
          <p>Hides visual scrollbar chrome while preserving wheel, trackpad, and touch scrolling.</p>
          <p>WebKit fallback is isolated inside <code class="inline-code">@supports not (scrollbar-width: none)</code> so modern browsers obey standard CSS.</p>
          <p>Reserve for horizontal tab strips or compact carousels where scroll affordance is visible via edge fade or clipping.</p>
          <p>Avoid hiding scrollbars on primary reading panes without another explicit overflow cue.</p>
          <p>Keyboard scrolling and screen-reader navigation remain unaffected.</p>
        </div>
      </article>
    </div>

    <div class="tok-head">
      <h3 class="tok-title">Semantic scrollbar tokens</h3>
      <span class="tok-sub" translate="no">@layer theme</span>
    </div>

    <div class="tok-row">
      <div
        v-for="item in tokenMeta"
        :key="item.name"
        class="tok-pill"
        :data-scrollbar-token="item.name"
      >
        <div class="tok-pill__top">
          <span class="tok-dot" :style="{ background: `var(--${item.name})` }" aria-hidden="true" />
          <code translate="no">--{{ item.name }}</code>
        </div>
        <span class="tok-pill__desc">{{ item.desc }}</span>
        <span v-if="isMounted" class="tok-pill__val" data-scrollbar-value translate="no">{{ resolvedTokens[item.name] }}</span>
        <span v-else class="tok-pill__val" data-scrollbar-value translate="no">
          <span class="only-paper">{{ item.paper }}</span>
          <span class="only-ink">{{ item.ink }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sbd-root {
  position: relative;
  margin-block: 16px 28px;
}

.sbd-probe {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  pointer-events: none;
}

.sb-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.sb-card {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.sb-card__head {
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
  background: var(--surface-elevated);
}

.sb-pane {
  height: 180px;
  overflow-y: auto;
  padding: 16px;
  font-size: 13px;
  line-height: 1.65;
  color: var(--text-secondary);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.sb-pane p {
  margin: 0 !important;
  max-inline-size: none !important;
  font-size: 13px !important;
  line-height: 1.65 !important;
  color: var(--text-secondary) !important;
}

.tok-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin: 28px 0 14px;
}

.tok-title {
  margin: 0 !important;
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.tok-sub {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.tok-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.tok-pill {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.tok-pill__top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tok-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid var(--border-default);
  flex: none;
}

.tok-pill code {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-primary);
  background: transparent !important;
  padding: 0 !important;
}

.tok-pill__desc {
  font-size: var(--text-xs);
  color: var(--text-secondary);
}

.tok-pill__val {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 899px) {
  .sb-grid,
  .tok-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
