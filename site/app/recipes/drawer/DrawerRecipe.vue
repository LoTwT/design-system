<script setup lang="ts">
import { X } from "@lucide/vue"
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerTitle,
  DrawerTrigger,
} from "@ui-sdk/vue/drawer"

const checklist = [
  { role: "--scrim", note: "Translucent backdrop calibrated for Paper and Ink" },
  { role: "--surface-elevated", note: "Primary sheet background" },
  { role: "--border-default", note: "Edge boundary required when Ink drops shadows" },
  { role: "scrollbar-thin", note: "Opt-in standard-first thin scrollbar on overflow body" },
  { role: "--motion-duration-enter", note: "340ms enter, 180ms exit, 120ms fade on reduced motion" },
]
</script>

<template>
  <Drawer side="right">
    <DrawerTrigger class="pi-drw-btn pi-drw-btn--secondary touch-target focus-ring">
      Open side drawer
    </DrawerTrigger>
    <DrawerBackdrop class="pi-drawer-backdrop" />
    <DrawerContent class="pi-drawer-panel">
      <div class="pi-drawer-head">
        <div>
          <DrawerTitle class="pi-drawer-title">Token inspector</DrawerTitle>
          <DrawerDescription class="pi-drawer-desc">
            Side sheet anchored to the right edge. Press Esc to close.
          </DrawerDescription>
        </div>
        <DrawerClose class="pi-drawer-close touch-target focus-ring" aria-label="Close drawer">
          <X :size="18" aria-hidden="true" />
        </DrawerClose>
      </div>

      <div class="pi-drawer-body scrollbar-thin">
        <div v-for="item in checklist" :key="item.role" class="pi-drawer-row">
          <code class="pi-drawer-token">{{ item.role }}</code>
          <p class="pi-drawer-note">{{ item.note }}</p>
        </div>
      </div>

      <div class="pi-drawer-foot">
        <DrawerClose class="pi-drw-btn pi-drw-btn--secondary touch-target focus-ring">
          Done
        </DrawerClose>
      </div>
    </DrawerContent>
  </Drawer>
</template>

<style>
.pi-drawer-backdrop {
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

.pi-drawer-backdrop:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
}

.pi-drawer-backdrop[data-ending-style] {
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}

.pi-drawer-backdrop[data-hidden] {
  display: none;
}

.pi-drawer-panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(24rem, 90vw);
  height: 100dvh;
  max-height: 100dvh;
  margin: 0 0 0 auto;
  border: 0;
  border-left: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  color: var(--text-primary);
  outline: none;
  transition:
    opacity var(--motion-duration-enter) var(--ease-standard),
    transform var(--motion-duration-enter) var(--ease-emphasized);
}

.pi-drawer-panel:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: translateX(16px);
}

.pi-drawer-panel[data-ending-style] {
  transform: translateX(4px);
  transition-duration: var(--duration-normal);
  transition-timing-function: var(--ease-in-soft);
}

.pi-drawer-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--touch-target-min);
  height: var(--touch-target-min);
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
  flex: none;
}

.pi-drawer-close:hover {
  background: var(--surface-subtle);
  color: var(--text-primary);
}

.pi-drw-btn {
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

.pi-drw-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

.pi-drw-btn--primary:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  color: var(--accent-contrast-hover);
}

.pi-drw-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.pi-drw-btn--secondary:hover {
  background: var(--surface-subtle);
}

[data-slot="drawer-viewport"][data-side="right"] {
  display: flex;
  flex-direction: row;
  justify-content: flex-end;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.pi-drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--spacing-3);
  padding: var(--spacing-5) var(--spacing-5) var(--spacing-4);
  border-bottom: 1px solid var(--border-subtle);
}

.pi-drawer-title {
  margin: 0 0 var(--spacing-1);
  font-family: var(--font-display);
  font-size: var(--text-lg);
  line-height: var(--text-lg--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.pi-drawer-desc {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.55;
  color: var(--text-secondary);
}

.pi-drawer-body {
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--spacing-2) var(--spacing-5);
  display: flex;
  flex-direction: column;
}

.pi-drawer-row {
  padding: var(--spacing-3) 0;
  border-bottom: 1px solid var(--border-subtle);
}

.pi-drawer-row:last-child {
  border-bottom: 0;
}

.pi-drawer-token {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-accent);
}

.pi-drawer-note {
  margin: var(--spacing-1) 0 0;
  font-size: var(--text-sm);
  line-height: 1.5;
  color: var(--text-secondary);
}

.pi-drawer-foot {
  display: flex;
  justify-content: flex-end;
  padding: var(--spacing-4) var(--spacing-5);
  border-top: 1px solid var(--border-subtle);
}

@media (prefers-reduced-motion: reduce) {
  .pi-drawer-backdrop,
  .pi-drawer-backdrop[data-ending-style],
  .pi-drawer-panel,
  .pi-drawer-panel[data-ending-style] {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .pi-drawer-panel:is([data-starting-style], [data-ending-style]) {
    transform: none;
  }

  .pi-drw-btn {
    transition-duration: 0s;
  }
}
</style>
