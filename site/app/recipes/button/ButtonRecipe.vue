<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button"
import { onBeforeUnmount, ref } from "vue"

const phase = ref<"idle" | "pending" | "saved">("idle")
const statusMessage = ref("Ready")
let resetTimer: ReturnType<typeof setTimeout> | undefined

async function publishRelease() {
  if (resetTimer)
    clearTimeout(resetTimer)
  phase.value = "pending"
  statusMessage.value = "Publishing…"
  await new Promise(resolve => setTimeout(resolve, 650))
  phase.value = "saved"
  statusMessage.value = "Published"
  resetTimer = setTimeout(() => {
    phase.value = "idle"
  }, 1600)
}

function resetState() {
  if (resetTimer)
    clearTimeout(resetTimer)
  phase.value = "idle"
  statusMessage.value = "Ready"
}

onBeforeUnmount(() => {
  if (resetTimer)
    clearTimeout(resetTimer)
})
</script>

<template>
  <div class="pi-btn-demo">
    <div class="pi-btn-row">
      <Button
        class="pi-btn pi-btn--primary touch-target focus-ring-on-accent"
        :data-state="phase"
        pending-announcement="Publishing release"
        @click="publishRelease"
      >
        <span v-if="phase === 'pending'" class="pi-btn__spinner" aria-hidden="true" />
        <svg
          v-else-if="phase === 'saved'"
          class="pi-btn__check"
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          aria-hidden="true"
        >
          <path d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
        <span>{{ phase === "pending" ? "Publishing…" : phase === "saved" ? "Published" : "Publish release" }}</span>
      </Button>
      <Button
        class="pi-btn pi-btn--secondary touch-target focus-ring"
        @click="statusMessage = 'Draft saved'"
      >
        Save draft
      </Button>
      <Button
        class="pi-btn pi-btn--ghost touch-target focus-ring"
        @click="resetState"
      >
        Reset
      </Button>
      <Button
        class="pi-btn pi-btn--secondary touch-target focus-ring"
        disabled
        focusable-when-disabled
      >
        Disabled
      </Button>
    </div>
    <p class="pi-btn-status" aria-live="polite">{{ statusMessage }}</p>
  </div>
</template>

<style>
.pi-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-4);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid transparent;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.pi-btn:active:not([data-disabled]):not([data-pending]) {
  transform: translateY(0.5px) scale(0.985);
}

.pi-btn--primary {
  min-width: 9.25rem;
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

@media (hover: hover) {
  .pi-btn--primary:hover:not([data-disabled]):not([data-pending]) {
    background: var(--accent-primary-hover);
    border-color: var(--accent-primary-hover);
    color: var(--accent-contrast-hover);
    transform: translateY(-1px);
  }
}

.pi-btn--primary:active:not([data-disabled]):not([data-pending]) {
  background: var(--accent-primary-active);
  border-color: var(--accent-primary-active);
  color: var(--accent-contrast-active);
}

.pi-btn--primary[data-state="saved"] {
  background: var(--status-success-bg);
  border-color: var(--status-success-border);
  color: var(--status-success-fg);
}

.pi-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

@media (hover: hover) {
  .pi-btn--secondary:hover:not([data-disabled]) {
    background: var(--surface-subtle);
    transform: translateY(-1px);
  }
}

.pi-btn--ghost {
  background: transparent;
  color: var(--text-primary);
}

@media (hover: hover) {
  .pi-btn--ghost:hover:not([data-disabled]) {
    background: var(--surface-subtle);
  }
}

.pi-btn[data-pending] {
  background: var(--accent-soft);
  border-color: var(--accent-soft);
  color: var(--text-accent);
  cursor: progress;
}

.pi-btn[data-disabled] {
  background: var(--surface-muted);
  border-color: var(--border-subtle);
  color: var(--text-muted);
  cursor: not-allowed;
}

@keyframes pi-btn-spin {
  to {
    transform: rotate(360deg);
  }
}

.pi-btn__spinner {
  width: 0.875rem;
  height: 0.875rem;
  border-radius: var(--radius-full);
  border: 2px solid currentColor;
  border-right-color: transparent;
  animation: pi-btn-spin 680ms linear infinite;
}

.pi-btn-demo {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.pi-btn-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-3);
}

.pi-btn-status {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .pi-btn {
    transition-duration: 0s;
  }

  .pi-btn:is(:hover, :active),
  .pi-btn--primary:is(:hover, :active):not([data-disabled]):not([data-pending]),
  .pi-btn--secondary:hover:not([data-disabled]) {
    transform: none;
  }

  .pi-btn__spinner {
    animation: none;
  }
}
</style>
