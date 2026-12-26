<script setup lang="ts">
import { onBeforeUnmount, ref } from "vue"

const props = defineProps<{
  id: string
  recipe: string
  label?: string
}>()

const expanded = ref(false)
const copyState = ref<"idle" | "copied" | "failed">("idle")
let resetTimer: ReturnType<typeof setTimeout> | undefined

function toggleExpanded() {
  expanded.value = !expanded.value
}

async function copyRecipe() {
  let succeeded = false
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(props.recipe)
      succeeded = true
    }
  }
  catch {
    succeeded = false
  }

  if (!succeeded && typeof document !== "undefined") {
    try {
      const textarea = document.createElement("textarea")
      textarea.value = props.recipe
      textarea.setAttribute("readonly", "")
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      textarea.style.pointerEvents = "none"
      document.body.append(textarea)
      textarea.select()
      succeeded = document.execCommand("copy")
      textarea.remove()
    }
    catch {
      succeeded = false
    }
  }

  copyState.value = succeeded ? "copied" : "failed"
  if (resetTimer !== undefined)
    clearTimeout(resetTimer)
  resetTimer = setTimeout(() => {
    resetTimer = undefined
    copyState.value = "idle"
  }, 1800)
}

onBeforeUnmount(() => {
  if (resetTimer !== undefined)
    clearTimeout(resetTimer)
})
</script>

<template>
  <div class="mrd-wrap" :data-recipe-id="id">
    <div class="mrd-bar">
      <button
        type="button"
        class="mrd-btn"
        :aria-expanded="expanded"
        :aria-controls="`recipe-panel-${id}`"
        :data-recipe-toggle="id"
        @click="toggleExpanded"
      >
        <svg
          class="mrd-chevron"
          :class="{ 'is-open': expanded }"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 6l4 4 4-4"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ expanded ? "Hide CSS" : (label ?? "CSS recipe") }}</span>
      </button>

      <button
        type="button"
        class="mrd-btn mrd-btn--copy"
        :class="{ 'is-copied': copyState === 'copied' }"
        :data-recipe-copy="id"
        @click="copyRecipe"
      >
        <span aria-live="polite">
          {{ copyState === "copied" ? "Copied CSS" : copyState === "failed" ? "Copy unavailable" : "Copy CSS" }}
        </span>
      </button>
    </div>

    <div
      :id="`recipe-panel-${id}`"
      class="mrd-panel"
      :data-open="expanded ? 'true' : 'false'"
      :aria-hidden="!expanded"
    >
      <div class="mrd-panel__inner">
        <pre class="mrd-pre" :tabindex="expanded ? 0 : -1"><code class="mrd-code" translate="no">{{ recipe }}</code></pre>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mrd-wrap {
  display: grid;
  gap: 0;
  min-width: 0;
  margin-top: auto;
  border-top: var(--border-width-surface) solid var(--border-subtle);
  padding-top: var(--spacing-2);
}

.mrd-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-1);
}

.mrd-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-3);
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
  color: var(--text-secondary);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  touch-action: manipulation;
  transition-property: color, background-color, border-color;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

@media (hover: hover) {
  .mrd-btn:hover {
    border-color: var(--border-strong);
    background: var(--surface-subtle);
    color: var(--text-primary);
  }
}

.mrd-btn--copy.is-copied {
  border-color: var(--status-success-border);
  background: var(--status-success-bg);
  color: var(--status-success-fg);
}

.mrd-btn:focus-visible,
.mrd-pre:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

.mrd-chevron {
  flex: none;
  transition-property: transform;
  transition-duration: calc(var(--motion-duration-feedback) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-standard);
}

.mrd-chevron.is-open {
  transform: rotate(180deg);
}

.mrd-panel {
  display: grid;
  grid-template-rows: 0fr;
  min-width: 0;
  transition-property: grid-template-rows, margin-top;
  transition-duration: calc(var(--duration-normal) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-in-soft);
  margin-top: 0;
}

.mrd-panel[data-open="true"] {
  grid-template-rows: 1fr;
  margin-top: var(--spacing-3);
  transition-duration: calc(var(--motion-duration-enter) * var(--mp-scale, 1));
  transition-timing-function: var(--ease-out-soft);
}

.mrd-panel__inner {
  overflow: hidden;
  min-width: 0;
}

.mrd-pre {
  margin: 0;
  padding: var(--spacing-3);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-control);
  background: var(--surface-canvas);
  color: var(--text-primary);
  overflow-x: auto;
  max-width: 100%;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--leading-relaxed);
}

.mrd-code {
  display: block;
  padding: 0;
  background: transparent;
  color: inherit;
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
  white-space: pre;
}

@media (prefers-reduced-motion: reduce) {
  .mrd-btn,
  .mrd-chevron,
  .mrd-panel,
  .mrd-panel[data-open="true"] {
    transition-duration: 0s !important;
  }

  .mrd-chevron.is-open {
    transform: rotate(180deg);
  }
}
</style>
