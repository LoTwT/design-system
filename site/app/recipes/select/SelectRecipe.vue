<script setup lang="ts">
import { Check, ChevronDown } from "@lucide/vue"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/vue/select"
import { ref } from "vue"

const surface = ref<string>("elevated")
</script>

<template>
  <div class="pi-select-demo">
    <Select v-model="surface">
      <div class="pi-select-field">
        <SelectLabel class="pi-select-label">Target surface</SelectLabel>
        <SelectTrigger class="pi-select-trigger touch-target focus-ring">
          <SelectValue placeholder="Choose a surface role" class="pi-select-value" />
          <ChevronDown :size="16" class="pi-select-chevron" aria-hidden="true" />
        </SelectTrigger>
      </div>

      <SelectContent side="bottom" align="start" :side-offset="6" class="pi-select-content scrollbar-thin">
        <SelectGroup>
          <SelectGroupLabel class="pi-select-group-label">Primary surfaces</SelectGroupLabel>
          <SelectItem value="canvas" class="pi-select-item">
            <SelectItemText class="pi-select-item-text">Canvas - Page backdrop</SelectItemText>
            <SelectItemIndicator class="pi-select-indicator">
              <Check :size="15" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
          <SelectItem value="panel" class="pi-select-item">
            <SelectItemText class="pi-select-item-text">Panel - Sidebar &amp; sheet</SelectItemText>
            <SelectItemIndicator class="pi-select-indicator">
              <Check :size="15" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
          <SelectItem value="elevated" class="pi-select-item">
            <SelectItemText class="pi-select-item-text">Elevated - Card &amp; popup</SelectItemText>
            <SelectItemIndicator class="pi-select-indicator">
              <Check :size="15" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectGroup>

        <SelectSeparator class="pi-select-sep" />

        <SelectGroup>
          <SelectGroupLabel class="pi-select-group-label">Supporting surfaces</SelectGroupLabel>
          <SelectItem value="subtle" class="pi-select-item">
            <SelectItemText class="pi-select-item-text">Subtle - Inset &amp; code block</SelectItemText>
            <SelectItemIndicator class="pi-select-indicator">
              <Check :size="15" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
          <SelectItem value="muted" class="pi-select-item">
            <SelectItemText class="pi-select-item-text">Muted - Disabled fill</SelectItemText>
            <SelectItemIndicator class="pi-select-indicator">
              <Check :size="15" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
          <SelectItem value="legacy" disabled class="pi-select-item">
            <SelectItemText class="pi-select-item-text">Brutalist (removed in v0.6)</SelectItemText>
            <SelectItemIndicator class="pi-select-indicator">
              <Check :size="15" aria-hidden="true" />
            </SelectItemIndicator>
          </SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>

    <p class="pi-select-note" aria-live="polite">Selected value: {{ surface }}</p>
  </div>
</template>

<style>
.pi-select-demo {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  max-width: 20rem;
}

.pi-select-field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-2);
}

.pi-select-label {
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-primary);
}

.pi-select-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  width: 100%;
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-3-5);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-canvas);
  color: var(--text-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  text-align: left;
  cursor: pointer;
  touch-action: manipulation;
  transition:
    background-color var(--motion-duration-feedback) var(--ease-standard),
    border-color var(--motion-duration-feedback) var(--ease-standard);
}

@media (hover: hover) {
  .pi-select-trigger:hover {
    background: var(--surface-panel);
  }
}

.pi-select-trigger[data-disabled] {
  background: var(--surface-muted);
  border-color: var(--border-subtle);
  color: var(--text-muted);
  cursor: not-allowed;
}

.pi-select-value {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pi-select-value[data-placeholder] {
  color: var(--text-muted);
}

.pi-select-chevron {
  flex-shrink: 0;
  color: var(--text-muted);
  transition: transform var(--motion-duration-feedback) var(--ease-standard);
}

.pi-select-trigger[aria-expanded="true"] .pi-select-chevron {
  transform: rotate(180deg);
}

.pi-select-content {
  z-index: var(--z-popover);
  width: min(20rem, calc(100vw - 2rem));
  max-height: 23rem;
  margin: 0;
  padding: var(--spacing-1-5);
  overflow-y: auto;
  overscroll-behavior: contain;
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

.pi-select-content:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

.pi-select-content[data-ending-style] {
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}

.pi-select-group-label {
  padding: var(--spacing-1-5) var(--spacing-2-5);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  letter-spacing: var(--tracking-wide);
  color: var(--text-muted);
}

.pi-select-sep {
  height: 1px;
  margin: var(--spacing-1-5) 0;
  background: var(--border-subtle);
}

.pi-select-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-3);
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-2-5);
  border-radius: var(--radius-control);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-secondary);
  cursor: pointer;
  outline: none;
  user-select: none;
  transition:
    background-color var(--motion-duration-feedback) var(--ease-standard),
    color var(--motion-duration-feedback) var(--ease-standard);
}

.pi-select-item[data-highlighted] {
  background: var(--surface-subtle);
  color: var(--text-primary);
}

.pi-select-item[data-selected] {
  color: var(--text-primary);
  font-weight: var(--font-weight-medium);
}

.pi-select-item[data-disabled] {
  color: var(--text-muted);
  cursor: not-allowed;
}

.pi-select-item-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.pi-select-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: var(--text-accent);
}

.pi-select-note {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .pi-select-content,
  .pi-select-content[data-ending-style] {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .pi-select-content:is([data-starting-style], [data-ending-style]) {
    transform: none;
  }

  .pi-select-trigger,
  .pi-select-chevron,
  .pi-select-item {
    transition-duration: 0s;
  }
}
</style>
