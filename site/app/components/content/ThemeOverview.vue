<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import ThemeInteractionStates from "../theme-overview/ThemeInteractionStates.vue"
import ThemeReadingSpecimen from "../theme-overview/ThemeReadingSpecimen.vue"

const { isDark } = useAppearance()
const activeMode = ref<"paper" | "ink" | null>(null)
let observer: MutationObserver | undefined

function syncActiveMode() {
  if (typeof document === "undefined")
    return
  activeMode.value = document.documentElement.classList.contains("dark") ? "ink" : "paper"
}

watch(isDark, (dark) => {
  if (typeof document !== "undefined")
    syncActiveMode()
  else
    activeMode.value = dark ? "ink" : "paper"
})

onMounted(() => {
  syncActiveMode()
  observer = new MutationObserver(syncActiveMode)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
})

onBeforeUnmount(() => {
  observer?.disconnect()
})

const surfaceSteps = [
  { token: "--surface-canvas", use: "Page ground" },
  { token: "--surface-panel", use: "Sidebar & sheets" },
  { token: "--surface-elevated", use: "Cards & dialogs" },
  { token: "--surface-subtle", use: "Inline code & hover" },
  { token: "--surface-muted", use: "Tracks & wells" },
] as const
</script>

<template>
  <div class="overview-root">
    <!-- Stage 0: Side-by-side live Paper & Ink plates -->
    <section class="ov-section">
      <div class="ov-head">
        <h2>Paper &amp; Ink side by side</h2>
        <span class="ov-sub" translate="no">:root vs .dark</span>
      </div>
      <div class="mode-pair">
        <div
          class="mode-plate"
          data-preview="paper"
          data-mode-card="paper"
          :data-active="activeMode === null ? undefined : String(activeMode === 'paper')"
        >
          <div class="mode-plate__head">
            <span class="mode-plate__name">Paper · Light</span>
            <span v-if="activeMode === null" class="mode-plate__tag" translate="no">
              <span class="only-paper">Active · #f8f8f7</span>
              <span class="only-ink">#f8f8f7 · warm neutral</span>
            </span>
            <span v-else class="mode-plate__tag" translate="no">
              {{ activeMode === "paper" ? "Active · #f8f8f7" : "#f8f8f7 · warm neutral" }}
            </span>
          </div>
          <div class="mode-plate__card">
            <p class="mode-plate__copy">
              Elevated cards lift softly with calibrated ambient shadows and hairline borders.
            </p>
            <div class="mode-plate__row">
              <span class="chip-soft" translate="no">--accent-soft</span>
              <button type="button" class="btn-primary">Primary action</button>
            </div>
          </div>
        </div>

        <div
          class="mode-plate dark"
          data-mode-card="ink"
          :data-active="activeMode === null ? undefined : String(activeMode === 'ink')"
        >
          <div class="mode-plate__head">
            <span class="mode-plate__name">Ink · Dark</span>
            <span v-if="activeMode === null" class="mode-plate__tag" translate="no">
              <span class="only-paper">#131318 · cool deep ink</span>
              <span class="only-ink">Active · #131318</span>
            </span>
            <span v-else class="mode-plate__tag" translate="no">
              {{ activeMode === "ink" ? "Active · #131318" : "#131318 · cool deep ink" }}
            </span>
          </div>
          <div class="mode-plate__card">
            <p class="mode-plate__copy">
              Card and panel shadows collapse to none; depth comes from surface luminance and borders.
            </p>
            <div class="mode-plate__row">
              <span class="chip-soft" translate="no">--accent-soft</span>
              <button type="button" class="btn-primary">Primary action</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Stage 0: Five semantic surface levels -->
    <section class="ov-section">
      <div class="ov-head">
        <h2>Five semantic surface levels</h2>
        <span class="ov-sub">Active mode preview</span>
      </div>
      <div class="ladder">
        <div
          v-for="step in surfaceSteps"
          :key="step.token"
          class="step"
          :style="{ background: `var(${step.token})` }"
        >
          <span class="step__name" translate="no">{{ step.token }}</span>
          <span class="step__use">{{ step.use }}</span>
        </div>
      </div>
    </section>

    <!-- Stage 0: Core principles -->
    <section class="ov-section">
      <div class="ov-head">
        <h2>Core principles</h2>
        <span class="ov-sub">Contract guarantees</span>
      </div>
      <div class="principles">
        <div class="prin">
          <h3>Single-class theme flip</h3>
          <p>Components bind only to semantic roles so manual <code class="inline-code">.dark</code> overrides stay rare.</p>
        </div>
        <div class="prin">
          <h3>WCAG AA contrast pairs</h3>
          <p>Every legal foreground/surface pair is verified in CI across both Paper and Ink modes.</p>
        </div>
        <div class="prin">
          <h3>Calm motion &amp; reduced motion</h3>
          <p>Transitions stay within <code class="inline-code">520ms</code> and drop spatial travel under reduced motion.</p>
        </div>
      </div>
    </section>

    <!-- Preserved interactive reading & control state specimens -->
    <ThemeReadingSpecimen class="theme-section--reading" />
    <ThemeInteractionStates />
  </div>
</template>

<style scoped>
.overview-root {
  display: grid;
}

.ov-section {
  margin-top: 48px;
}

.ov-section:first-child {
  margin-top: 0;
}

.ov-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.ov-head h2 {
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  font-family: var(--font-display);
  font-size: var(--text-xl);
  line-height: 26px;
  font-weight: var(--font-weight-semibold);
}

.ov-sub {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.mode-pair {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.mode-plate {
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-canvas);
  color: var(--text-primary);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.mode-plate[data-active="true"] {
  border-color: var(--text-accent);
}

:global(html:not(.dark)) .mode-plate:not([data-active])[data-mode-card="paper"],
:global(html.dark) .mode-plate:not([data-active])[data-mode-card="ink"] {
  border-color: var(--text-accent);
}

.mode-plate__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.mode-plate__name {
  font-family: var(--font-display);
  font-size: 17px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.mode-plate__tag {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.mode-plate__card {
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mode-plate__copy {
  margin: 0 !important;
  font-size: 13px !important;
  line-height: 1.6 !important;
  color: var(--text-secondary) !important;
}

.mode-plate__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.chip-soft {
  padding: 4px 10px;
  border-radius: var(--radius-sm);
  background: var(--accent-soft);
  color: var(--text-accent);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
}

.ladder {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 12px;
}

.step {
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  padding: 16px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-height: 108px;
}

.step__name {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  letter-spacing: -0.02em;
  color: var(--text-primary);
  overflow-wrap: anywhere;
}

.step__use {
  font-size: var(--text-xs);
  color: var(--text-muted);
  margin-top: 8px;
}

.principles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.prin h3 {
  margin: 0 0 8px !important;
  font-family: var(--font-display);
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.prin p {
  margin: 0 !important;
  font-size: var(--text-sm) !important;
  line-height: 1.6 !important;
  color: var(--text-secondary);
}

@media (max-width: 899px) {
  .mode-pair,
  .principles {
    grid-template-columns: minmax(0, 1fr);
  }

  .ladder {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
