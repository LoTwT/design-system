<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import lightCss from "../../../../packages/theme/src/semantic/light.css?raw"
import { byPrefix, parseTokens } from "./token-utils"

const props = defineProps<{
  prefix: "surface-" | "text-" | "border-" | "accent-" | "focus-ring-" | "status-" | "scrollbar-" | "scrim"
  layout?: "surface" | "table" | "focus" | "status"
}>()

const roleDescriptions: Record<string, string> = {
  "surface-canvas": "Page canvas",
  "surface-panel": "Sidebar & panels",
  "surface-elevated": "Cards & popovers",
  "surface-subtle": "Code & recessed wells",
  "surface-muted": "Disabled control fill",
  "text-primary": "Headings and primary body copy",
  "text-secondary": "Secondary prose and descriptions",
  "text-muted": "Active muted metadata (5:1 target)",
  "text-inverse": "Text on inverted neutral surfaces",
  "text-accent": "Links, active states, and standalone indicators (≥ 3:1)",
  "text-accent-hover": "Hover state for accent links and inline text (≥ 4.5:1)",
  "border-subtle": "Hairline dividers and low-emphasis separators",
  "border-default": "Card, table, and container outlines",
  "border-strong": "Control boundaries (≥ 3:1 across all surfaces)",
  "accent-primary": "Primary CTA fill",
  "accent-primary-hover": "Primary CTA hover fill",
  "accent-primary-active": "Primary CTA pressed fill",
  "accent-soft": "Selected chips, active nav, and quiet callouts",
  "accent-contrast": "Primary CTA foreground text",
  "accent-contrast-hover": "Primary CTA hover foreground text",
  "accent-contrast-active": "Primary CTA pressed foreground text",
  "focus-ring-color": "Outline color on neutral surfaces (≥ 3:1)",
  "focus-ring-shadow": "Outer halo on neutral surfaces",
  "focus-ring-on-accent-color": "Outline color on primary accent controls",
  "focus-ring-on-accent-shadow": "Outer halo on primary accent controls",
  "scrollbar-thumb": "Thumb color for opt-in scrollbar-thin",
  "scrollbar-thumb-hover": "Hover thumb color for legacy WebKit fallback",
  "scrollbar-track": "Track background (transparent by default)",
  "scrim": "Translucent backdrop behind modals and drawers (no backdrop-filter)",
}

const statusFamilies = [
  { key: "success", label: "Success", sample: "Verified" },
  { key: "warning", label: "Warning", sample: "Pending" },
  { key: "danger", label: "Danger", sample: "Invalid" },
  { key: "info", label: "Info", sample: "Updated" },
] as const

const tokens = computed(() => byPrefix(parseTokens(lightCss), props.prefix))

const effectiveLayout = computed(() => {
  if (props.layout)
    return props.layout
  if (props.prefix === "surface-")
    return "surface"
  if (props.prefix === "focus-ring-")
    return "focus"
  if (props.prefix === "status-")
    return "status"
  return "table"
})

const statusGroups = computed(() => {
  const byName = new Map(tokens.value.map(token => [token.name, token]))
  return statusFamilies.map(family => ({
    ...family,
    base: byName.get(`status-${family.key}`),
    bg: byName.get(`status-${family.key}-bg`),
    fg: byName.get(`status-${family.key}-fg`),
    border: byName.get(`status-${family.key}-border`),
  }))
})

const { isDark } = useAppearance()
const probeEl = ref<HTMLSpanElement | null>(null)
const resolvedValues = ref<Record<string, string>>({})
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

function measureTokens() {
  const probe = probeEl.value
  if (!probe || typeof window === "undefined")
    return

  const next: Record<string, string> = {}
  for (const token of tokens.value) {
    if (token.name.endsWith("-shadow")) {
      probe.style.color = ""
      probe.style.boxShadow = `var(--${token.name})`
      const computedShadow = window.getComputedStyle(probe).boxShadow
      next[token.name] = computedShadow && computedShadow !== "none" ? computedShadow : token.value
    }
    else {
      probe.style.boxShadow = ""
      probe.style.color = `var(--${token.name})`
      next[token.name] = formatComputedColor(window.getComputedStyle(probe).color)
    }
  }
  probe.style.color = ""
  probe.style.boxShadow = ""
  resolvedValues.value = next
}

function displayValue(name: string): string {
  return resolvedValues.value[name] ?? "—"
}

watch(isDark, async () => {
  await nextTick()
  measureTokens()
})

watch(() => props.prefix, async () => {
  await nextTick()
  measureTokens()
})

onMounted(() => {
  measureTokens()
  observer = new MutationObserver(() => {
    measureTokens()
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
  <section class="srg-section" :data-semantic-prefix="prefix">
    <span ref="probeEl" class="srg-probe" aria-hidden="true" />

    <!-- Surfaces compact strip -->
    <div v-if="effectiveLayout === 'surface'" class="srg-surface-grid">
      <article
        v-for="token in tokens"
        :key="token.name"
        class="srg-surface-card"
        :data-semantic-token="token.name"
      >
        <div
          class="srg-surface-well"
          data-semantic-swatch
          :style="{ background: `var(--${token.name})` }"
        />
        <div class="srg-surface-meta">
          <div class="srg-tok-name" translate="no">--{{ token.name }}</div>
          <div class="srg-tok-val" data-semantic-value translate="no">{{ displayValue(token.name) }}</div>
        </div>
        <p class="srg-surface-role">{{ roleDescriptions[token.name] ?? token.value }}</p>
      </article>
    </div>

    <!-- Focus live specimens -->
    <div v-else-if="effectiveLayout === 'focus'" class="srg-focus-grid">
      <article class="srg-focus-card" data-semantic-token="focus-ring-color">
        <div class="srg-focus-stage srg-focus-stage--neutral">
          <span class="srg-focus-pill srg-focus-pill--neutral" data-semantic-swatch>Focused control</span>
        </div>
        <div class="srg-focus-rows">
          <div class="srg-focus-row" data-semantic-token="focus-ring-color">
            <span class="srg-tok-name" translate="no">--focus-ring-color</span>
            <span class="srg-val-chip">
              <span class="srg-dot-wrap"><span class="srg-dot" style="background: var(--focus-ring-color)" /></span>
              <span class="srg-tok-val" data-semantic-value translate="no">{{ displayValue("focus-ring-color") }}</span>
            </span>
          </div>
          <div class="srg-focus-row srg-focus-row--shadow" data-semantic-token="focus-ring-shadow">
            <span class="srg-tok-name" translate="no">--focus-ring-shadow</span>
            <span class="srg-tok-note">Live halo rendered above (mode-aware box-shadow)</span>
          </div>
        </div>
      </article>

      <article class="srg-focus-card" data-semantic-token="focus-ring-on-accent-color">
        <div class="srg-focus-stage srg-focus-stage--accent">
          <span class="srg-focus-pill srg-focus-pill--accent" data-semantic-swatch>Accent focus</span>
        </div>
        <div class="srg-focus-rows">
          <div class="srg-focus-row" data-semantic-token="focus-ring-on-accent-color">
            <span class="srg-tok-name" translate="no">--focus-ring-on-accent-color</span>
            <span class="srg-val-chip">
              <span class="srg-dot-wrap"><span class="srg-dot" style="background: var(--focus-ring-on-accent-color)" /></span>
              <span class="srg-tok-val" data-semantic-value translate="no">{{ displayValue("focus-ring-on-accent-color") }}</span>
            </span>
          </div>
          <div class="srg-focus-row srg-focus-row--shadow" data-semantic-token="focus-ring-on-accent-shadow">
            <span class="srg-tok-name" translate="no">--focus-ring-on-accent-shadow</span>
            <span class="srg-tok-note">Live on-accent halo rendered above</span>
          </div>
        </div>
      </article>
    </div>

    <!-- Status 4-family cards (all 16 status-* tokens) -->
    <div v-else-if="effectiveLayout === 'status'" class="srg-status-grid">
      <article
        v-for="group in statusGroups"
        :key="group.key"
        class="srg-status-card"
      >
        <div class="srg-tok-name" translate="no">--status-{{ group.key }}-*</div>
        <div
          class="srg-status-sample"
          :style="{
            background: `var(--status-${group.key}-bg)`,
            color: `var(--status-${group.key}-fg)`,
            borderColor: `var(--status-${group.key}-border)`,
          }"
        >
          <span>{{ group.label }}</span>
          <span>{{ group.sample }}</span>
        </div>
        <div class="srg-status-rows">
          <div
            v-for="item in [
              { label: '-bg', token: group.bg },
              { label: '-fg', token: group.fg },
              { label: '-border', token: group.border },
              { label: 'base', token: group.base },
            ]"
            :key="item.label"
            class="srg-status-row"
            :data-semantic-token="item.token?.name"
            :title="item.token ? `--${item.token.name}` : undefined"
          >
            <span class="srg-status-key" translate="no">{{ item.label }}</span>
            <span v-if="item.token" class="srg-status-val-pair">
              <span class="srg-dot-wrap">
                <span
                  class="srg-dot"
                  data-semantic-swatch
                  :style="{ background: `var(--${item.token.name})` }"
                />
              </span>
              <span class="srg-tok-val" data-semantic-value translate="no">{{ displayValue(item.token.name) }}</span>
            </span>
          </div>
        </div>
      </article>
    </div>

    <!-- Compact single-theme live table (Text / Border / Accent) -->
    <div v-else class="srg-table">
      <div class="srg-table__head" aria-hidden="true">
        <span>Token</span>
        <span>Active value</span>
        <span>Role</span>
      </div>
      <div
        v-for="token in tokens"
        :key="token.name"
        class="srg-table__row"
        :data-semantic-token="token.name"
      >
        <span class="srg-tok-name srg-tok-name--with-dot" translate="no">
          <span
            class="srg-inline-dot"
            data-semantic-swatch
            :style="{ background: `var(--${token.name})` }"
            aria-hidden="true"
          />
          <span>--{{ token.name }}</span>
        </span>
        <span class="srg-tok-val" data-semantic-value translate="no">{{ displayValue(token.name) }}</span>
        <span class="srg-tok-note">{{ roleDescriptions[token.name] ?? token.value }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped>
.srg-section {
  margin-block: var(--spacing-4) var(--spacing-6);
}

.srg-probe {
  position: absolute;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
  opacity: 0;
  pointer-events: none;
}

.srg-surface-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--spacing-3);
}

.srg-surface-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.srg-surface-well {
  height: 2.75rem;
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid var(--border-default);
}

.srg-surface-meta {
  display: grid;
  gap: 0.125rem;
  min-width: 0;
}

.srg-surface-role {
  margin: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.srg-table {
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.srg-table__head,
.srg-table__row {
  display: grid;
  grid-template-columns: minmax(11rem, 1.15fr) minmax(9.5rem, 0.95fr) minmax(0, 1.15fr);
  align-items: center;
  gap: var(--spacing-3);
  padding: var(--spacing-3) var(--spacing-4);
}

.srg-table__head {
  background: var(--surface-panel);
  border-bottom: 1px solid var(--border-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-muted);
}

.srg-table__row + .srg-table__row {
  border-top: 1px solid var(--border-subtle);
}

.srg-tok-name {
  min-width: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.srg-tok-name--with-dot {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.srg-inline-dot {
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
  border: var(--border-width-surface) solid var(--border-default);
  flex-shrink: 0;
}

.srg-val-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-2);
  width: fit-content;
  max-width: 100%;
  padding: 0.25rem var(--spacing-2);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-sm);
  background: var(--surface-canvas);
}

.srg-dot-wrap {
  display: inline-flex;
  flex: none;
  padding: 1px;
  border-radius: var(--radius-full);
  background: var(--surface-canvas);
  border: var(--border-width-surface) solid var(--border-default);
}

.srg-dot {
  display: block;
  width: 10px;
  height: 10px;
  border-radius: var(--radius-full);
}

.srg-tok-val {
  min-width: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-variant-numeric: tabular-nums;
  color: var(--text-secondary);
  overflow-wrap: anywhere;
}

.srg-tok-note {
  min-width: 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.srg-focus-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-3);
}

.srg-focus-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.srg-focus-stage {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 4.5rem;
  padding: var(--spacing-4);
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
}

.srg-focus-stage--neutral {
  background: var(--surface-canvas);
}

.srg-focus-stage--accent {
  background: var(--surface-panel);
}

.srg-focus-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-2) var(--spacing-4);
  border-radius: var(--radius-control);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
}

.srg-focus-pill--neutral {
  background: var(--surface-elevated);
  color: var(--text-primary);
  border: var(--border-width-control) solid var(--border-default);
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.srg-focus-pill--accent {
  background: var(--accent-primary);
  color: var(--accent-contrast);
  border: var(--border-width-control) solid var(--accent-primary);
  outline: 2px solid var(--focus-ring-on-accent-color);
  outline-offset: -4px;
  box-shadow: var(--focus-ring-on-accent-shadow);
}

.srg-focus-rows {
  display: grid;
  gap: var(--spacing-2);
}

.srg-focus-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  min-width: 0;
}

.srg-focus-row--shadow {
  flex-direction: column;
  align-items: flex-start;
  padding-top: var(--spacing-2);
  border-top: 1px solid var(--border-subtle);
}

.srg-status-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--spacing-3);
}

.srg-status-card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
  min-width: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
}

.srg-status-sample {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  padding: var(--spacing-2) var(--spacing-3);
  border: var(--border-width-control) solid transparent;
  border-radius: var(--radius-control);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
}

.srg-status-rows {
  display: grid;
  gap: var(--spacing-1);
}

.srg-status-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-2);
  min-width: 0;
}

.srg-status-key {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.srg-status-val-pair {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-2);
}

@media (max-width: 767px) {
  .srg-surface-grid,
  .srg-status-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .srg-table__head {
    display: none;
  }

  .srg-table__row {
    grid-template-columns: 1fr;
    gap: var(--spacing-2);
  }

  .srg-focus-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 479px) {
  .srg-status-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 359px) {
  .srg-surface-grid {
    grid-template-columns: 1fr;
  }
}
</style>
