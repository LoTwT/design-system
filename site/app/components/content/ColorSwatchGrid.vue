<script setup lang="ts">
import { computed, ref } from "vue"
import { copyTextToClipboard } from "~/utils/clipboard"
import colorsCss from "../../../../packages/theme/src/foundation/colors.css?raw"
import darkCss from "../../../../packages/theme/src/semantic/dark.css?raw"
import lightCss from "../../../../packages/theme/src/semantic/light.css?raw"
import { byPrefix, parseTokens } from "./token-utils"

const props = withDefaults(defineProps<{
  title?: string
  prefix: string
  source?: "foundation" | "semantic-light" | "semantic-dark"
  columns?: "4" | "6"
}>(), {
  title: undefined,
  source: "foundation",
  columns: "6",
})

const copiedName = ref<string | null>(null)
const copyStatus = ref<"idle" | "copied" | "unavailable">("idle")
let resetTimer: ReturnType<typeof setTimeout> | undefined

const tokens = computed(() => {
  const css = props.source === "semantic-dark"
    ? darkCss
    : props.source === "semantic-light"
      ? lightCss
      : colorsCss
  return byPrefix(parseTokens(css), props.prefix)
})

function shortLabel(name: string): string {
  return name.startsWith(props.prefix) ? name.slice(props.prefix.length) : name
}

async function copyToken(name: string) {
  const ok = await copyTextToClipboard(`var(--${name})`)
  copiedName.value = name
  copyStatus.value = ok ? "copied" : "unavailable"
  if (resetTimer)
    clearTimeout(resetTimer)
  resetTimer = setTimeout(() => {
    copiedName.value = null
    copyStatus.value = "idle"
  }, 1100)
}
</script>

<template>
  <section class="ramp-block">
    <div v-if="title" class="ramp-head">
      <span class="ramp-label">{{ title }}</span>
      <span class="ramp-token" translate="no">--{{ prefix }}*</span>
    </div>
    <span class="sr-only" aria-live="polite">
      {{ copiedName ? (copyStatus === "copied" ? `Copied var(--${copiedName})` : "Copy unavailable") : "" }}
    </span>
    <div class="chip-grid" :class="columns === '4' ? 'chip-grid--4' : 'chip-grid--6'">
      <button
        v-for="token in tokens"
        :key="token.name"
        type="button"
        class="chip"
        :title="`Copy var(--${token.name})`"
        :aria-label="copiedName === token.name && copyStatus === 'copied' ? `Copied var(--${token.name})` : `Copy var(--${token.name}), ${token.value}`"
        @click="copyToken(token.name)"
      >
        <span class="chip__well" :style="{ background: token.value }" />
        <span class="chip__name" translate="no">
          {{ copiedName === token.name ? (copyStatus === "copied" ? "Copied" : "Failed") : shortLabel(token.name) }}
        </span>
        <span class="chip__hex" translate="no">{{ token.value }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.ramp-block {
  margin: 0 0 24px;
}

.ramp-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.ramp-label {
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.ramp-token {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.chip-grid {
  display: grid;
  gap: 12px;
}

.chip-grid--6 {
  grid-template-columns: repeat(6, minmax(0, 1fr));
}

.chip-grid--4 {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.chip {
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
  padding: 0;
  background: transparent;
  border: 0;
  cursor: pointer;
  min-width: 0;
}

.chip:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
  border-radius: var(--radius-control);
}

.chip__well {
  display: block;
  width: 100%;
  height: 44px;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  transition: transform var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard);
}

.chip:hover .chip__well {
  border-color: var(--border-strong);
  transform: translateY(-1px);
}

.chip__name {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.chip__hex {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}

@media (max-width: 899px) {
  .chip-grid--6 {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 639px) {
  .chip-grid--6,
  .chip-grid--4 {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .chip__well {
    transition-duration: 0s;
  }

  .chip:hover .chip__well {
    transform: none;
  }
}
</style>
