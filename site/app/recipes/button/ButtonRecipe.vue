<script setup lang="ts">
import { Button } from "@ui-sdk/vue/button"
import { ref } from "vue"

const statusMessage = ref("Ready")

async function publishRelease() {
  statusMessage.value = "Publishing..."
  await new Promise(resolve => setTimeout(resolve, 650))
  statusMessage.value = "Published"
}
</script>

<template>
  <div class="pi-btn-demo">
    <div class="pi-btn-row">
      <Button
        class="pi-btn pi-btn--primary touch-target focus-ring-on-accent"
        pending-announcement="Publishing release"
        @click="publishRelease"
      >
        Publish release
      </Button>
      <Button
        class="pi-btn pi-btn--secondary touch-target focus-ring"
        @click="statusMessage = 'Draft saved'"
      >
        Save draft
      </Button>
      <Button
        class="pi-btn pi-btn--ghost touch-target focus-ring"
        @click="statusMessage = 'Ready'"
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
    <p class="pi-btn-status" aria-live="polite">Status: {{ statusMessage }}</p>
  </div>
</template>

<style>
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

.pi-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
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

.pi-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

.pi-btn--primary:hover:not([data-disabled]):not([data-pending]) {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  color: var(--accent-contrast-hover);
}

.pi-btn--primary:active:not([data-disabled]) {
  background: var(--accent-primary-active);
  border-color: var(--accent-primary-active);
  color: var(--accent-contrast-active);
}

.pi-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.pi-btn--secondary:hover:not([data-disabled]) {
  background: var(--surface-subtle);
}

.pi-btn--ghost {
  background: transparent;
  color: var(--text-primary);
}

.pi-btn--ghost:hover:not([data-disabled]) {
  background: var(--surface-subtle);
}

.pi-btn[data-pending] {
  opacity: var(--opacity-muted);
  cursor: progress;
}

.pi-btn[data-disabled] {
  background: var(--surface-muted);
  border-color: var(--border-subtle);
  color: var(--text-muted);
  cursor: not-allowed;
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
}
</style>
