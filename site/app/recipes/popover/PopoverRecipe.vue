<script setup lang="ts">
import { Info } from "@lucide/vue"
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/vue/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@ui-sdk/vue/tooltip"
</script>

<template>
  <div class="pi-floating-row">
    <Popover>
      <PopoverTrigger class="pi-pop-btn pi-pop-btn--secondary touch-target focus-ring">
        Inspect cascade
      </PopoverTrigger>
      <PopoverContent align="start" :side-offset="8" class="pi-popover-panel">
        <PopoverTitle class="pi-popover-title">Cascade layer order</PopoverTitle>
        <PopoverDescription class="pi-popover-desc">
          Runtime variables live inside <code>@layer theme</code>, so consumer rules in
          <code>@layer base</code> or unlayered CSS win predictably.
        </PopoverDescription>
        <div class="pi-popover-foot">
          <PopoverClose class="pi-pop-btn pi-pop-btn--primary touch-target focus-ring-on-accent">
            Got it
          </PopoverClose>
        </div>
      </PopoverContent>
    </Popover>

    <Tooltip :delay="500">
      <TooltipTrigger class="pi-icon-trigger touch-target focus-ring" aria-label="Font budget note">
        <Info :size="18" aria-hidden="true" />
      </TooltipTrigger>
      <TooltipContent :side-offset="6" class="pi-tooltip-panel">
        Fonts load only when opted in.
      </TooltipContent>
    </Tooltip>
  </div>
</template>

<style>
.pi-popover-panel {
  z-index: var(--z-popover);
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  width: min(20rem, calc(100vw - 2rem));
  margin: 0;
  padding: var(--spacing-4);
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-panel);
  color: var(--text-primary);
  outline: none;
  transition:
    opacity var(--motion-duration-surface) var(--ease-out-soft),
    transform var(--motion-duration-surface) var(--ease-out-soft);
}

.pi-popover-panel:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

.pi-popover-panel[data-ending-style] {
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}

.pi-tooltip-panel {
  z-index: var(--z-tooltip);
  max-width: 18rem;
  margin: 0;
  padding: var(--spacing-1-5) var(--spacing-2-5);
  border-radius: var(--radius-control);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  box-shadow: var(--shadow-card);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-primary);
  transition:
    opacity var(--duration-fast) var(--ease-standard),
    transform var(--duration-fast) var(--ease-out-soft);
}

.pi-tooltip-panel:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: scale(0.96);
}

.pi-icon-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--touch-target-min);
  height: var(--touch-target-min);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-default);
  background: var(--surface-elevated);
  color: var(--text-secondary);
  cursor: pointer;
}

.pi-icon-trigger:hover {
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.pi-pop-btn {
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

.pi-pop-btn--primary {
  background: var(--accent-primary);
  border-color: var(--accent-primary);
  color: var(--accent-contrast);
}

.pi-pop-btn--primary:hover {
  background: var(--accent-primary-hover);
  border-color: var(--accent-primary-hover);
  color: var(--accent-contrast-hover);
}

.pi-pop-btn--secondary {
  background: var(--surface-elevated);
  border-color: var(--border-strong);
  color: var(--text-primary);
}

.pi-pop-btn--secondary:hover {
  background: var(--surface-subtle);
}

.pi-floating-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-4);
}

.pi-popover-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.pi-popover-desc {
  margin: 0;
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--text-secondary);
}

.pi-popover-desc code {
  font-family: var(--font-mono);
  padding: 1px 5px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
}

.pi-popover-foot {
  display: flex;
  justify-content: flex-end;
}

@media (prefers-reduced-motion: reduce) {
  .pi-popover-panel,
  .pi-popover-panel[data-ending-style],
  .pi-tooltip-panel {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .pi-popover-panel:is([data-starting-style], [data-ending-style]),
  .pi-tooltip-panel:is([data-starting-style], [data-ending-style]) {
    transform: none;
  }

  .pi-pop-btn,
  .pi-icon-trigger {
    transition-duration: 0s;
  }
}
</style>
