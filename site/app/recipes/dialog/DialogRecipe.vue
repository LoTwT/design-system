<script setup lang="ts">
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/vue/alert-dialog"
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/vue/dialog"
import { ref } from "vue"

const lastAction = ref("None")
</script>

<template>
  <div class="pi-dialog-demo">
    <div class="pi-trigger-row">
      <Dialog>
        <DialogTrigger class="pi-dlg-btn pi-dlg-btn--primary touch-target focus-ring-on-accent">
          Open modal dialog
        </DialogTrigger>
        <DialogBackdrop class="pi-dialog-backdrop" />
        <DialogContent class="pi-dialog-panel">
          <DialogTitle class="pi-dialog-title">Share design tokens</DialogTitle>
          <DialogDescription class="pi-dialog-desc">
            Every semantic role resolves inside <code>@layer theme</code> so consumer stylesheets
            stay predictable across Paper and Ink modes.
          </DialogDescription>
          <div class="pi-dialog-actions">
            <DialogClose class="pi-dlg-btn pi-dlg-btn--secondary touch-target focus-ring" @click="lastAction = 'Dialog cancelled'">
              Cancel
            </DialogClose>
            <DialogClose class="pi-dlg-btn pi-dlg-btn--primary touch-target focus-ring-on-accent" @click="lastAction = 'Link copied'">
              Done
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger class="pi-dlg-btn pi-dlg-btn--danger-soft touch-target focus-ring">
          Revoke deploy token
        </AlertDialogTrigger>
        <AlertDialogBackdrop class="pi-dialog-backdrop" />
        <AlertDialogContent class="pi-dialog-panel">
          <AlertDialogTitle class="pi-dialog-title">Revoke deploy token?</AlertDialogTitle>
          <AlertDialogDescription class="pi-dialog-desc">
            Active CI pipelines using <code>tok_prod_07</code> will fail on the next publish until
            a replacement token is issued.
          </AlertDialogDescription>
          <div class="pi-dialog-actions">
            <AlertDialogClose class="pi-dlg-btn pi-dlg-btn--secondary touch-target focus-ring" @click="lastAction = 'Revoke cancelled'">
              Keep token
            </AlertDialogClose>
            <AlertDialogClose class="pi-dlg-btn pi-dlg-btn--danger-soft touch-target focus-ring" @click="lastAction = 'Token revoked'">
              Revoke token
            </AlertDialogClose>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>

    <p class="pi-dialog-note" aria-live="polite">Last action: {{ lastAction }}</p>
  </div>
</template>

<style>
.pi-dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  width: auto;
  height: auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--scrim);
  transition: opacity var(--motion-duration-enter) var(--ease-standard);
}

.pi-dialog-backdrop:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
}

.pi-dialog-backdrop[data-ending-style] {
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}

.pi-dialog-panel {
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
  width: min(28rem, calc(100vw - 2rem));
  height: fit-content;
  max-height: calc(100dvh - 2rem);
  margin: auto;
  padding: var(--spacing-6);
  overflow-y: auto;
  overscroll-behavior: contain;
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

.pi-dialog-panel:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}

.pi-dialog-panel[data-ending-style] {
  transform: translateY(4px) scale(0.98);
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}

.pi-dialog-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-lg);
  line-height: var(--text-lg--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.pi-dialog-desc {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.6;
  color: var(--text-secondary);
}

.pi-dialog-desc code {
  font-family: var(--font-mono);
  font-size: max(12px, 0.875em);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
}

.pi-dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--spacing-3);
  margin-top: var(--spacing-2);
}

.pi-dlg-btn {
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

.pi-dlg-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

.pi-dlg-btn--primary:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  color: var(--accent-contrast-hover);
}

.pi-dlg-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.pi-dlg-btn--secondary:hover {
  background: var(--surface-subtle);
}

.pi-dlg-btn--danger-soft {
  background: var(--status-danger-bg);
  border-color: var(--status-danger-border);
  color: var(--status-danger-fg);
}

.pi-dialog-demo {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.pi-trigger-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-3);
}

.pi-dialog-note {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

@media (max-width: 479px) {
  .pi-dialog-actions {
    flex-direction: column;
  }

  .pi-dialog-actions .pi-dlg-btn {
    width: 100%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .pi-dialog-backdrop,
  .pi-dialog-backdrop[data-ending-style],
  .pi-dialog-panel,
  .pi-dialog-panel[data-ending-style] {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .pi-dialog-panel:is([data-starting-style], [data-ending-style]) {
    transform: none;
  }

  .pi-dlg-btn {
    transition-duration: 0s;
  }
}
</style>
