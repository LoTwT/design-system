<script setup lang="ts">
import { useData } from "vitepress"
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import ThemeInteractionStates from "./ThemeInteractionStates.vue"
import ThemeReadingSpecimen from "./ThemeReadingSpecimen.vue"

const { isDark } = useData()
const activeMode = ref<"paper" | "ink">("paper")
let observer: MutationObserver | undefined

function syncActiveMode() {
  if (typeof document === "undefined")
    return
  activeMode.value = document.documentElement.classList.contains("dark") ? "ink" : "paper"
}

watch(isDark, (dark) => {
  if (typeof document !== "undefined") {
    syncActiveMode()
  }
  else {
    activeMode.value = dark ? "ink" : "paper"
  }
})

onMounted(() => {
  syncActiveMode()
  observer = new MutationObserver(() => {
    syncActiveMode()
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
  <div class="theme-showcase">
    <section class="theme-section theme-section--about" aria-labelledby="about-semantic-tokens">
      <div class="theme-section__heading">
        <h2 id="about-semantic-tokens">About semantic tokens</h2>
      </div>
      <div class="theme-prose">
        <p>Semantic tokens are named values that describe intent, not appearance. They map to CSS custom properties that can be consumed directly in any project, without JavaScript or a framework adapter.</p>
        <p>Paper and Ink give long-form reading, documentation, and tools a calm, high-contrast surface across light and dark modes on the same semantic anatomy.</p>
      </div>

      <div class="mode-status" aria-label="Active theme mode status">
        <div class="mode-status__grid">
          <div
            class="mode-status__card"
            :class="{ 'is-active': activeMode === 'paper' }"
            data-mode-card="paper"
            :data-active="String(activeMode === 'paper')"
          >
            <div class="mode-status__body">
              <div class="mode-status__title-row">
                <strong class="mode-status__title">Paper</strong>
                <span v-if="activeMode === 'paper'" class="mode-status__badge">Active</span>
              </div>
              <p class="mode-status__desc">Light default — warm neutral surfaces and soft ink shadows.</p>
            </div>
            <code class="mode-status__chip" translate="no">:root</code>
          </div>

          <div
            class="mode-status__card"
            :class="{ 'is-active': activeMode === 'ink' }"
            data-mode-card="ink"
            :data-active="String(activeMode === 'ink')"
          >
            <div class="mode-status__body">
              <div class="mode-status__title-row">
                <strong class="mode-status__title">Ink</strong>
                <span v-if="activeMode === 'ink'" class="mode-status__badge">Active</span>
              </div>
              <p class="mode-status__desc">Dark companion — graphite surfaces and flattened card depth.</p>
            </div>
            <code class="mode-status__chip" translate="no">.dark</code>
          </div>
        </div>
        <p class="mode-status__hint">
          Read-only indicator. Use the appearance switch in the top navigation bar to toggle between Paper and Ink.
        </p>
      </div>
    </section>

    <ThemeReadingSpecimen class="theme-section--reading" />
    <ThemeInteractionStates />

    <section class="theme-section theme-section--source" data-index="§ 4.0" aria-labelledby="token-source">
      <div class="theme-section__heading">
        <h2 id="token-source">Token source</h2>
      </div>
      <div class="theme-token-source" translate="no">
        <code>@import "tailwindcss";</code>
        <code>@import "@ayingott/theme";</code>
        <span><code>:root</code> activates Paper · <code>.dark</code> activates Ink</span>
      </div>
    </section>

    <section class="theme-field-states" aria-label="Field states">
      <div class="theme-form-row">
        <label class="theme-field">
          <span>Input</span>
          <input class="theme-input" type="text" value="Paper &amp; Ink">
        </label>
        <label class="theme-choice">
          <input type="radio" name="theme-example" checked>
          <span>Selected semantic mode</span>
        </label>
        <button class="theme-action theme-action--primary theme-focus-on-accent" type="button">Accent focus</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.mode-status {
  display: grid;
  gap: var(--spacing-3);
  margin-top: var(--spacing-3);
}

.mode-status__grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-3);
}

.mode-status__card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-3);
  min-width: 0;
  padding: var(--spacing-3) var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  color: var(--text-primary);
}

.mode-status__card.is-active {
  border-color: var(--text-accent);
  background: var(--accent-soft);
}

.mode-status__body {
  display: grid;
  gap: var(--spacing-1);
  min-width: 0;
}

.mode-status__title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2);
}

.mode-status__title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-bold);
  color: var(--text-primary);
}

.mode-status__badge {
  display: inline-flex;
  align-items: center;
  padding: 0 var(--spacing-2);
  border-radius: var(--radius-sm);
  background: var(--surface-elevated);
  border: var(--border-width-surface) solid var(--border-default);
  color: var(--text-accent);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
}

.mode-status__desc {
  margin: 0;
  color: var(--text-secondary);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

.mode-status__chip {
  flex: none;
  padding: 0.125rem var(--spacing-2);
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-sm);
  background: var(--surface-panel);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

.mode-status__card.is-active .mode-status__chip {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.mode-status__hint {
  margin: 0;
  color: var(--text-muted);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
}

@media (max-width: 639px) {
  .mode-status__grid {
    grid-template-columns: 1fr;
  }
}
</style>
