<script setup lang="ts">
import { computed, ref } from "vue"

const props = withDefaults(defineProps<{
  code?: string
  language?: string | null
  filename?: string | null
  highlights?: number[]
  meta?: string | null
  class?: string | null
}>(), {
  code: "",
  language: null,
  filename: null,
  highlights: () => [],
  meta: null,
  class: null,
})

function hashString(input: string): string {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(36)
}

const cacheKey = computed(() => `shiki-${props.language || "text"}-${hashString(props.code)}`)

const { data: highlightedHtml } = await useAsyncData(
  cacheKey,
  async () => {
    if (import.meta.server && props.code) {
      const { highlightCode } = await import("~/utils/shiki")
      return highlightCode(props.code, props.language ?? undefined)
    }
    return ""
  },
)

import { copyTextToClipboard } from "~/utils/clipboard"

const copyState = ref<"idle" | "copied" | "unavailable">("idle")
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function copyCode() {
  if (!props.code)
    return
  const ok = await copyTextToClipboard(props.code.replace(/\n$/, ""))
  copyState.value = ok ? "copied" : "unavailable"
  if (resetTimer)
    clearTimeout(resetTimer)
  resetTimer = setTimeout(() => {
    copyState.value = "idle"
  }, 1500)
}
</script>

<template>
  <div class="code-surface">
    <div v-if="filename" class="code-surface__file" translate="no">{{ filename }}</div>
    <button
      type="button"
      class="code-copy"
      :aria-label="copyState === 'copied' ? 'Code copied' : copyState === 'unavailable' ? 'Copy unavailable' : 'Copy code'"
      @click="copyCode"
    >
      {{ copyState === "copied" ? "Copied" : copyState === "unavailable" ? "Unavailable" : "Copy" }}
    </button>
    <span class="sr-only" aria-live="polite">
      {{ copyState === "copied" ? "Copied to clipboard" : copyState === "unavailable" ? "Copy unavailable" : "" }}
    </span>
    <div
      v-if="highlightedHtml"
      class="code-shiki"
      translate="no"
      v-html="highlightedHtml"
    />
    <pre v-else class="code-pre" :class="props.class" translate="no"><code><slot /></code></pre>
  </div>
</template>

<style scoped>
.code-surface {
  position: relative;
  margin: 16px 0 22px;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-subtle);
  overflow: hidden;
}

.code-surface__file {
  padding: 8px 16px;
  border-bottom: 1px solid var(--border-subtle);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.code-copy {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding: 0 12px;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  cursor: pointer;
  opacity: 0;
  touch-action: manipulation;
  transition: opacity var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

.code-surface:hover .code-copy,
.code-surface:focus-within .code-copy,
.code-copy:focus-visible {
  opacity: 1;
}

.code-copy:hover {
  color: var(--text-primary);
  border-color: var(--border-strong);
}

.code-copy:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.code-pre,
.code-shiki :deep(pre) {
  margin: 0;
  padding: 18px 76px 18px 22px;
  overflow-x: auto;
  background: transparent !important;
  font-family: var(--font-mono);
  font-size: 13px;
  line-height: 1.7;
  color: var(--reading-code-fg);
}

.code-shiki :deep(code) {
  padding: 0;
  background: transparent;
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}

@media (hover: none) {
  .code-copy {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .code-copy {
    transition-duration: 0s;
  }
}
</style>
