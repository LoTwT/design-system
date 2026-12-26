<script setup lang="ts">
import { computed } from "vue"
import typographyCss from "../../../../packages/theme/src/foundation/typography.css?raw"
import { parseTokens } from "./token-utils"

const displaySteps = new Set([
  "text-2xl",
  "text-3xl",
  "text-4xl",
  "text-5xl",
  "text-6xl",
  "text-7xl",
])

const textTokens = computed(() => {
  const tokens = parseTokens(typographyCss)
  const lineHeights = new Map(
    tokens
      .filter((token) => token.name.endsWith("--line-height"))
      .map((token) => [token.name.replace("--line-height", ""), token.value]),
  )

  return tokens
    .filter((token) => token.name.startsWith("text-") && !token.name.endsWith("--line-height"))
    .map((token) => ({
      ...token,
      lineHeight: lineHeights.get(token.name) ?? "normal",
      isDisplay: displaySteps.has(token.name),
    }))
})
</script>

<template>
  <section class="token-section">
    <div class="ts-table">
      <div class="ts-head" aria-hidden="true">
        <span>Token</span>
        <span>Size / Line-height</span>
        <span>Specimen</span>
      </div>
      <article
        v-for="token in textTokens"
        :key="token.name"
        class="token-card min-w-0 ts-row"
      >
        <div class="token-label ts-tok" translate="no">--{{ token.name }}</div>
        <div class="token-value min-w-0 ts-spec" translate="no">{{ token.value }} / {{ token.lineHeight }}</div>
        <p
          class="m-0 min-w-0 break-words font-display ts-sample"
          :class="{ 'ts-sample--display': token.isDisplay }"
          :style="{ fontSize: `var(--${token.name})`, lineHeight: token.lineHeight }"
        >
          <template v-if="token.isDisplay">
            <span class="ts-sample-latin">Paper &amp; Ink</span>
            {{ " " }}<span class="ts-cjk-group"><span class="ts-sep" aria-hidden="true">·</span> <span class="ts-sample-cjk">纸墨</span></span>
          </template>
          <template v-else>
            <span>Ayingott</span>
            {{ " " }}<span class="ts-sample-cjk">设计系统展示</span>
          </template>
        </p>
      </article>
    </div>
  </section>
</template>

<style scoped>
.ts-table {
  display: grid;
  border: var(--border-width-surface) solid var(--border-default);
  border-radius: var(--radius-card);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.ts-head {
  display: grid;
  grid-template-columns: 7.5rem 8.5rem minmax(0, 1fr);
  align-items: center;
  gap: var(--spacing-3);
  padding: var(--spacing-2) var(--spacing-4);
  background: var(--surface-panel);
  border-bottom: 1px solid var(--border-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-muted);
}

.ts-row {
  display: grid;
  grid-template-columns: 7.5rem 8.5rem minmax(0, 1fr);
  align-items: baseline;
  gap: var(--spacing-3);
  padding: var(--spacing-3) var(--spacing-4);
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}

.ts-row + .ts-row {
  border-top: 1px solid var(--border-subtle);
}

.ts-tok {
  color: var(--text-accent);
  font-weight: var(--font-weight-semibold);
}

.ts-sample {
  margin: 0;
  color: var(--text-primary);
  font-weight: var(--font-weight-regular);
}

.ts-sample--display .ts-sample-latin {
  font-weight: var(--font-weight-bold);
}

.ts-cjk-group {
  display: inline-block;
}

.ts-sep {
  color: var(--text-muted);
}

.ts-sample-cjk {
  font-weight: var(--font-weight-medium);
  font-synthesis: none;
}

@media (max-width: 639px) {
  .ts-head {
    display: none;
  }

  .ts-row {
    grid-template-columns: 1fr;
    gap: var(--spacing-1);
    padding: var(--spacing-3);
  }
}
</style>
