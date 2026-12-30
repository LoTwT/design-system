<script setup lang="ts">
import { computed, ref } from "vue"
import { copyTextToClipboard } from "~/utils/clipboard"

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
const headerLabel = computed(() => props.filename || props.language || "code")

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
    <div class="code-head">
      <span class="code-label" translate="no">{{ headerLabel }}</span>
      <button
        type="button"
        class="code-copy"
        :aria-label="copyState === 'copied' ? 'Code copied' : copyState === 'unavailable' ? 'Copy unavailable' : 'Copy code'"
        @click="copyCode"
      >
        {{ copyState === "copied" ? "Copied" : copyState === "unavailable" ? "Unavailable" : "Copy" }}
      </button>
    </div>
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
  margin: 16px 0 22px;
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-subtle);
  overflow: hidden;
}

.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 6px 8px 6px 16px;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--surface-panel);
}

.code-label {
  min-width: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
  overflow-wrap: anywhere;
}

.code-copy {
  flex: none;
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
  touch-action: manipulation;
  transition: color var(--duration-fast) var(--ease-standard), border-color var(--duration-fast) var(--ease-standard);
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
  padding: 18px 22px;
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

@media (prefers-reduced-motion: reduce) {
  .code-copy {
    transition-duration: 0s;
  }
}
</style>
