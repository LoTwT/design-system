<script setup lang="ts">
import { useData } from "vitepress"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"

interface VerticalRow {
  index: string
  token: string
  role: string
}

interface HorizontalCard {
  name: string
  category: string
  usage: string
}

const verticalRows: VerticalRow[] = [
  { index: "01", token: "--surface-canvas", role: "Primary page background" },
  { index: "02", token: "--surface-panel", role: "Sidebar and secondary panels" },
  { index: "03", token: "--surface-elevated", role: "Cards and floating layers" },
  { index: "04", token: "--surface-subtle", role: "Code blocks and recessed wells" },
  { index: "05", token: "--surface-muted", role: "Disabled surface fill" },
  { index: "06", token: "--text-primary", role: "Headings and primary body copy" },
  { index: "07", token: "--text-secondary", role: "Supporting prose and captions" },
  { index: "08", token: "--text-muted", role: "Metadata and helper text" },
  { index: "09", token: "--text-accent", role: "Links and standalone indicators" },
  { index: "10", token: "--border-subtle", role: "Hairline dividers and row rules" },
  { index: "11", token: "--border-default", role: "Card and container outlines" },
  { index: "12", token: "--border-strong", role: "Control boundaries (≥ 3:1)" },
  { index: "13", token: "--scrollbar-thumb", role: "Opt-in thin scrollbar thumb" },
  { index: "14", token: "--scrollbar-track", role: "Transparent scrollbar track" },
]

const horizontalCards: HorizontalCard[] = [
  { name: "--scrollbar-thumb", category: "Scrollbar", usage: "Thumb color in standard and fallback tracks" },
  { name: "--scrollbar-thumb-hover", category: "Scrollbar", usage: "Hover thumb color in WebKit fallback" },
  { name: "--scrollbar-track", category: "Scrollbar", usage: "Transparent track keeps layout calm" },
  { name: "--border-strong", category: "Contrast", usage: "Substituted under prefers-contrast: more" },
  { name: "--radius-full", category: "Geometry", usage: "Pill thumb radius in WebKit fallback" },
  { name: "--focus-ring-color", category: "Focus", usage: "Keyboard scroll focus outline" },
]

const filterTags = [
  "All",
  "Surface",
  "Text",
  "Border",
  "Accent",
  "Focus",
  "Status",
  "Reading",
  "Scrollbar",
] as const

const activeTag = ref<(typeof filterTags)[number]>("All")
const { isDark } = useData()
const domDark = ref(false)
const probeEl = ref<HTMLSpanElement | null>(null)
const resolvedTokens = ref<Record<string, string>>({
  "scrollbar-thumb": "rgb(22 22 21 / 22%)",
  "scrollbar-thumb-hover": "rgb(22 22 21 / 36%)",
  "scrollbar-track": "transparent",
})

const activeModeLabel = computed(() => (domDark.value ? "Ink (Dark)" : "Paper (Light)"))

let observer: MutationObserver | undefined

function formatComputedColor(raw: string): string {
  const trimmed = raw.trim()
  const commaMatch = trimmed.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d*\.?\d+))?\s*\)$/i)
  const spaceMatch = trimmed.match(/^rgba?\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)(?:\s*\/\s*(\d*\.?\d+%?))?\s*\)$/i)
  const match = commaMatch ?? spaceMatch
  if (!match)
    return trimmed || "—"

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
  domDark.value = document.documentElement.classList.contains("dark")
  const probe = probeEl.value
  if (!probe)
    return

  const next: Record<string, string> = {}
  for (const name of ["scrollbar-thumb", "scrollbar-thumb-hover", "scrollbar-track"]) {
    probe.style.color = `var(--${name})`
    next[name] = formatComputedColor(window.getComputedStyle(probe).color)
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

    <!-- Live semantic readout synced with Paper / Ink appearance switch -->
    <section class="sbd-status-bar" aria-label="Active scrollbar semantic tokens">
      <div class="sbd-mode-meta">
        <span class="sbd-mode-kicker">Active mode</span>
        <span class="sbd-mode-name" data-scrollbar-mode>{{ activeModeLabel }}</span>
      </div>
      <div class="sbd-token-strip">
        <div
          v-for="name in ['scrollbar-thumb', 'scrollbar-thumb-hover', 'scrollbar-track']"
          :key="name"
          class="sbd-token-pill"
          :data-scrollbar-token="name"
        >
          <span class="sbd-swatch-frame">
            <span class="sbd-swatch" :style="{ background: `var(--${name})` }" />
          </span>
          <span class="sbd-token-key" translate="no">--{{ name }}</span>
          <span class="sbd-token-val" data-scrollbar-value translate="no">{{ resolvedTokens[name] }}</span>
        </div>
      </div>
    </section>

    <!-- Vertical scroll comparison -->
    <section class="sbd-section" aria-labelledby="sbd-vertical-heading">
      <div class="sbd-section-head">
        <h3 id="sbd-vertical-heading" class="sbd-heading">Vertical scroll containers</h3>
        <p class="sbd-lead">
          Scroll each pane with wheel, touch, or keyboard (<code class="sbd-code">Tab</code> then arrow keys). Switch between Paper and Ink in the navigation bar to see <code class="sbd-code">--scrollbar-thumb</code> adapt live.
        </p>
      </div>

      <div class="sbd-v-grid">
        <article class="sbd-card">
          <header class="sbd-card-head">
            <span class="sbd-card-title" translate="no">Native default</span>
            <span class="sbd-card-tag">no class</span>
          </header>
          <div
            class="sbd-v-pane focus-ring-inset"
            data-scrollbar-pane="native"
            tabindex="0"
            role="region"
            aria-label="Native default vertical scroll list"
          >
            <ul class="sbd-list">
              <li v-for="row in verticalRows" :key="`native-${row.index}`" class="sbd-row">
                <span class="sbd-row-idx" translate="no">{{ row.index }}</span>
                <span class="sbd-row-body">
                  <span class="sbd-row-tok" translate="no">{{ row.token }}</span>
                  <span class="sbd-row-role">{{ row.role }}</span>
                </span>
              </li>
            </ul>
          </div>
          <p class="sbd-card-note">
            Untouched by <code class="sbd-code">@ayingott/theme</code>. Keeps browser and OS defaults.
          </p>
        </article>

        <article class="sbd-card">
          <header class="sbd-card-head">
            <span class="sbd-card-title" translate="no">scrollbar-thin</span>
            <span class="sbd-card-tag">opt-in</span>
          </header>
          <div
            class="sbd-v-pane focus-ring-inset scrollbar-thin"
            data-scrollbar-pane="thin"
            tabindex="0"
            role="region"
            aria-label="scrollbar-thin vertical scroll list"
          >
            <ul class="sbd-list">
              <li v-for="row in verticalRows" :key="`thin-${row.index}`" class="sbd-row">
                <span class="sbd-row-idx" translate="no">{{ row.index }}</span>
                <span class="sbd-row-body">
                  <span class="sbd-row-tok" translate="no">{{ row.token }}</span>
                  <span class="sbd-row-role">{{ row.role }}</span>
                </span>
              </li>
            </ul>
          </div>
          <p class="sbd-card-note">
            Applies <code class="sbd-code">scrollbar-width: thin</code> and <code class="sbd-code">scrollbar-color</code>; preserves macOS overlay behavior.
          </p>
        </article>

        <article class="sbd-card">
          <header class="sbd-card-head">
            <span class="sbd-card-title" translate="no">scrollbar-none</span>
            <span class="sbd-card-tag">hidden bar</span>
          </header>
          <div
            class="sbd-v-pane focus-ring-inset scrollbar-none"
            data-scrollbar-pane="none"
            tabindex="0"
            role="region"
            aria-label="scrollbar-none vertical scroll list"
          >
            <ul class="sbd-list">
              <li v-for="row in verticalRows" :key="`none-${row.index}`" class="sbd-row">
                <span class="sbd-row-idx" translate="no">{{ row.index }}</span>
                <span class="sbd-row-body">
                  <span class="sbd-row-tok" translate="no">{{ row.token }}</span>
                  <span class="sbd-row-role">{{ row.role }}</span>
                </span>
              </li>
            </ul>
          </div>
          <p class="sbd-card-note">
            Bar hidden; wheel, touch, and keyboard scroll remain active. Avoid on primary reading panes without another overflow cue.
          </p>
        </article>
      </div>
    </section>

    <!-- Horizontal scroll tracks -->
    <section class="sbd-section" aria-labelledby="sbd-horizontal-heading">
      <div class="sbd-section-head">
        <h3 id="sbd-horizontal-heading" class="sbd-heading">Horizontal scroll tracks</h3>
        <p class="sbd-lead">
          Use <code class="sbd-code">scrollbar-thin</code> when users benefit from a visible position indicator, and <code class="sbd-code">scrollbar-none</code> for compact rails where edge clipping already signals overflow.
        </p>
      </div>

      <div class="sbd-h-grid">
        <article class="sbd-card">
          <header class="sbd-card-head">
            <span class="sbd-card-title" translate="no">scrollbar-thin</span>
            <span class="sbd-card-tag">card strip</span>
          </header>
          <div
            class="sbd-h-cards focus-ring-inset scrollbar-thin"
            data-scrollbar-track="thin"
            tabindex="0"
            role="region"
            aria-label="Horizontal card strip with scrollbar-thin"
          >
            <div v-for="card in horizontalCards" :key="card.name" class="sbd-mini-card">
              <span class="sbd-mini-cat">{{ card.category }}</span>
              <span class="sbd-mini-name" translate="no">{{ card.name }}</span>
              <span class="sbd-mini-usage">{{ card.usage }}</span>
            </div>
          </div>
          <p class="sbd-card-note">
            Thin horizontal track suited for code rows, wide tables, and card shelves.
          </p>
        </article>

        <article class="sbd-card">
          <header class="sbd-card-head">
            <span class="sbd-card-title" translate="no">scrollbar-none</span>
            <span class="sbd-card-tag">filter rail</span>
          </header>
          <div
            class="sbd-h-chips focus-ring-inset scrollbar-none"
            data-scrollbar-track="none"
            tabindex="0"
            role="region"
            aria-label="Horizontal filter bar with scrollbar-none"
          >
            <button
              v-for="tag in filterTags"
              :key="tag"
              type="button"
              class="sbd-chip focus-ring"
              :aria-pressed="activeTag === tag"
              :data-active="activeTag === tag ? 'true' : 'false'"
              @click="activeTag = tag"
            >
              {{ tag }}
            </button>
          </div>
          <p class="sbd-card-note">
            Active filter: <code class="sbd-code">{{ activeTag }}</code>. Edge-clipped buttons remain reachable by horizontal scroll and <code class="sbd-code">Tab</code>.
          </p>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.sbd-root {
  display: grid;
  gap: var(--spacing-6);
  min-width: 0;
  max-width: 100%;
  margin-block: var(--spacing-4) var(--spacing-6);
}

.sbd-probe {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
}

.sbd-status-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-3) var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.sbd-mode-meta {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-2);
  min-width: 0;
}

.sbd-mode-kicker {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.sbd-mode-name {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.sbd-token-strip {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-2);
  min-width: 0;
}

.sbd-token-pill {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
  max-width: 100%;
  padding: 0.25rem var(--spacing-2);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-canvas);
}

.sbd-swatch-frame {
  display: inline-flex;
  flex: none;
  padding: 1px;
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-xs);
  background: var(--surface-canvas);
}

.sbd-swatch {
  display: block;
  width: 0.75rem;
  height: 0.75rem;
  border-radius: var(--radius-xs);
}

.sbd-token-key {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.sbd-token-val {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.sbd-section {
  display: grid;
  gap: var(--spacing-3);
  min-width: 0;
}

.sbd-section-head {
  display: grid;
  gap: var(--spacing-1);
  min-width: 0;
}

.sbd-heading {
  margin: 0;
  padding: 0;
  border: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  line-height: var(--text-lg--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.sbd-lead {
  margin: 0;
  max-inline-size: min(100%, var(--reading-measure));
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-secondary);
}

.sbd-code {
  padding: 0.1rem 0.35rem;
  border-radius: var(--radius-xs);
  background: var(--surface-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
  transition: none;
}

.sbd-v-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--spacing-3);
  min-width: 0;
}

.sbd-h-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-3);
  min-width: 0;
}

.sbd-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.sbd-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  min-width: 0;
}

.sbd-card-title {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.sbd-card-tag {
  padding: 0.125rem var(--spacing-2);
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.sbd-v-pane {
  height: 15rem;
  overflow-y: auto;
  overscroll-behavior: contain;
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.sbd-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.sbd-row {
  display: flex;
  align-items: baseline;
  gap: var(--spacing-2);
  margin: 0;
  padding: var(--spacing-2) var(--spacing-3);
}

.sbd-row + .sbd-row {
  border-top: var(--border-width-surface) solid var(--border-subtle);
}

.sbd-row-idx {
  flex: none;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}

.sbd-row-body {
  display: grid;
  gap: 0.125rem;
  min-width: 0;
}

.sbd-row-tok {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.sbd-row-role {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.sbd-h-cards {
  display: flex;
  gap: var(--spacing-3);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.sbd-mini-card {
  display: flex;
  flex: 0 0 13.5rem;
  flex-direction: column;
  gap: var(--spacing-1);
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
}

.sbd-mini-cat {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.sbd-mini-name {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.sbd-mini-usage {
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.sbd-h-chips {
  display: flex;
  align-items: center;
  gap: var(--spacing-2);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
}

.sbd-chip {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-3);
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  cursor: pointer;
  transition: var(--transition-interactive);
}

.sbd-chip:hover {
  border-color: var(--border-strong);
  background: var(--surface-subtle);
}

.sbd-chip[data-active="true"] {
  border-color: var(--text-accent);
  background: var(--accent-soft);
  color: var(--text-primary);
}

.sbd-card-note {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

@media (max-width: 899px) {
  .sbd-v-grid,
  .sbd-h-grid {
    grid-template-columns: 1fr;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sbd-chip {
    transition-duration: var(--duration-instant);
  }
}
</style>
