<script setup lang="ts">
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "@lucide/vue"
import {
  createToaster,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastRegion,
  ToastTitle,
  type ToastDismissDetails,
} from "@ui-sdk/vue/toast"
import { onBeforeUnmount, ref } from "vue"

const toaster = createToaster({ duration: 5000 })
const lastEvent = ref("None")

// Keep swipe dismissal off unless swipe-transform CSS is paired with it; F6 + Escape stays enabled.
function preventUntrackedSwipe(details: ToastDismissDetails) {
  if (details.reason === "swipe")
    details.cancel()
}

function showSuccess() {
  lastEvent.value = "Queued success toast"
  toaster.success({
    title: "Theme contract verified",
    description: "All semantic pairs cleared WCAG AA in Paper and Ink.",
    onDismiss: preventUntrackedSwipe,
    action: {
      label: "Undo",
      onAction() {
        lastEvent.value = "Action clicked: Undo"
      },
    },
  })
}

function showWarning() {
  lastEvent.value = "Queued warning toast"
  toaster.warning({
    title: "Opt-in fonts not loaded",
    description: "Import @ayingott/theme/fonts.css if you want bundled faces.",
    onDismiss: preventUntrackedSwipe,
  })
}

function showError() {
  lastEvent.value = "Queued error toast"
  toaster.error({
    title: "Contrast gate failed",
    description: "Custom accent override dropped below 4.5:1 on canvas.",
    onDismiss: preventUntrackedSwipe,
  })
}

function dismissAll() {
  toaster.dismiss()
  lastEvent.value = "Dismissed all toasts"
}

onBeforeUnmount(() => {
  toaster.dismiss()
})
</script>

<template>
  <div class="pi-toast-demo">
    <div class="pi-toast-controls">
      <button type="button" class="pi-toast-btn pi-toast-btn--primary touch-target focus-ring-on-accent" @click="showSuccess">
        Success toast
      </button>
      <button type="button" class="pi-toast-btn pi-toast-btn--secondary touch-target focus-ring" @click="showWarning">
        Warning toast
      </button>
      <button type="button" class="pi-toast-btn pi-toast-btn--danger-soft touch-target focus-ring" @click="showError">
        Error toast
      </button>
      <button type="button" class="pi-toast-btn pi-toast-btn--ghost touch-target focus-ring" @click="dismissAll">
        Dismiss all
      </button>
    </div>

    <p class="pi-toast-note" aria-live="polite">Last event: {{ lastEvent }}</p>

    <ToastRegion
      :toaster="toaster"
      side="bottom"
      align="end"
      :max-visible="3"
      class="pi-toast-region"
      aria-label="Design system notifications"
    >
      <template #default="{ toast }">
        <Toast class="pi-toast-item focus-ring">
          <span class="pi-toast-icon" aria-hidden="true">
            <CheckCircle2 v-if="toast.type === 'success'" :size="16" />
            <AlertTriangle v-else-if="toast.type === 'warning'" :size="16" />
            <XCircle v-else-if="toast.type === 'error'" :size="16" />
            <Info v-else :size="16" />
          </span>

          <div class="pi-toast-body">
            <ToastTitle class="pi-toast-title" />
            <ToastDescription class="pi-toast-desc" />
          </div>

          <div class="pi-toast-actions">
            <ToastAction class="pi-toast-action touch-target focus-ring" />
            <ToastClose class="pi-toast-close touch-target focus-ring" aria-label="Dismiss notification">
              <X :size="15" aria-hidden="true" />
            </ToastClose>
          </div>
        </Toast>
      </template>
    </ToastRegion>
  </div>
</template>

<style>
.pi-toast-demo {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
}

.pi-toast-controls {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-3);
}

.pi-toast-btn {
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

.pi-toast-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

.pi-toast-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.pi-toast-btn--danger-soft {
  background: var(--status-danger-bg);
  border-color: var(--status-danger-border);
  color: var(--status-danger-fg);
}

.pi-toast-btn--ghost {
  background: transparent;
  border-color: var(--border-subtle);
  color: var(--text-secondary);
}

@media (hover: hover) {
  .pi-toast-btn--primary:hover {
    background: var(--accent-primary-hover);
    border-color: var(--accent-primary-hover);
    color: var(--accent-contrast-hover);
  }

  .pi-toast-btn--secondary:hover {
    background: var(--surface-subtle);
  }

  .pi-toast-btn--danger-soft:hover {
    border-color: var(--status-danger-fg);
  }

  .pi-toast-btn--ghost:hover {
    background: var(--surface-subtle);
    color: var(--text-primary);
  }
}

.pi-toast-note {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

.pi-toast-region {
  position: fixed;
  bottom: 0;
  inset-inline-end: 0;
  z-index: var(--z-toast);
  width: min(24rem, 100vw);
  padding: var(--spacing-4);
  pointer-events: none;
}

.pi-toast-region [data-slot="toast-list"] {
  display: flex;
  flex-direction: column-reverse;
  gap: var(--spacing-2-5);
  margin: 0;
  padding: 0;
  list-style: none;
}

.pi-toast-item {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: var(--spacing-3);
  padding: var(--spacing-3-5) var(--spacing-4);
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  color: var(--text-primary);
  outline: none;
  transition:
    opacity var(--motion-duration-enter) var(--ease-standard),
    transform var(--motion-duration-enter) var(--ease-emphasized);
}

.pi-toast-item:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}

.pi-toast-item[data-ending-style] {
  transform: translateY(4px) scale(0.98);
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}

.pi-toast-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  flex-shrink: 0;
  border-radius: var(--radius-control);
  background: var(--status-info-bg);
  color: var(--status-info-fg);
}

.pi-toast-item[data-type="success"] {
  border-color: var(--status-success-border);
}

.pi-toast-item[data-type="success"] .pi-toast-icon {
  background: var(--status-success-bg);
  color: var(--status-success-fg);
}

.pi-toast-item[data-type="warning"] {
  border-color: var(--status-warning-border);
}

.pi-toast-item[data-type="warning"] .pi-toast-icon {
  background: var(--status-warning-bg);
  color: var(--status-warning-fg);
}

.pi-toast-item[data-type="error"] {
  border-color: var(--status-danger-border);
}

.pi-toast-item[data-type="error"] .pi-toast-icon {
  background: var(--status-danger-bg);
  color: var(--status-danger-fg);
}

.pi-toast-body {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-1);
  flex: 1 1 auto;
  min-width: 0;
}

.pi-toast-title {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.pi-toast-desc {
  font-size: var(--text-xs);
  line-height: 1.55;
  color: var(--text-secondary);
}

.pi-toast-actions {
  display: inline-flex;
  align-items: center;
  gap: var(--spacing-1);
  flex-shrink: 0;
  margin: calc(var(--spacing-1) * -1) calc(var(--spacing-2) * -1) 0 0;
}

.pi-toast-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-2-5);
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--text-accent);
  font-family: var(--font-display);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  cursor: pointer;
  transition:
    background-color var(--motion-duration-feedback) var(--ease-standard),
    color var(--motion-duration-feedback) var(--ease-standard);
}

.pi-toast-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--touch-target-min);
  height: var(--touch-target-min);
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  transition:
    background-color var(--motion-duration-feedback) var(--ease-standard),
    color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .pi-toast-action:hover {
    background: var(--surface-subtle);
    color: var(--text-accent-hover);
  }

  .pi-toast-close:hover {
    background: var(--surface-subtle);
    color: var(--text-primary);
  }
}

@media (prefers-reduced-motion: reduce) {
  .pi-toast-item,
  .pi-toast-item[data-ending-style] {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .pi-toast-item:is([data-starting-style], [data-ending-style]) {
    transform: none;
  }

  .pi-toast-btn,
  .pi-toast-action,
  .pi-toast-close {
    transition-duration: 0s;
  }
}
</style>
