<script setup lang="ts">
import { Check, ChevronDown, Copy, Download, RefreshCw, Trash2 } from "@lucide/vue"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuSeparator,
  MenuShortcut,
  MenuTrigger,
} from "@ui-sdk/vue/menu"
import { ref } from "vue"

const lastAction = ref("None")
const showContrast = ref(true)

function runAction(label: string) {
  lastAction.value = label
}
</script>

<template>
  <div class="pi-menu-demo">
    <Menu>
      <MenuTrigger class="pi-menu-trigger touch-target focus-ring">
        <span>Token actions</span>
        <ChevronDown :size="16" class="pi-menu-chevron" aria-hidden="true" />
      </MenuTrigger>

      <MenuContent side="bottom" align="start" :side-offset="6" class="pi-menu-content">
        <MenuGroup>
          <MenuGroupLabel class="pi-menu-group-label">Export</MenuGroupLabel>
          <MenuItem value="copy-vars" aria-keyshortcuts="Shift+C" class="pi-menu-item" @select="runAction('Copied CSS variables')">
            <MenuItemIcon class="pi-menu-icon">
              <Copy :size="15" aria-hidden="true" />
            </MenuItemIcon>
            <span class="pi-menu-item-label">Copy CSS variables</span>
            <MenuShortcut class="pi-menu-shortcut">Shift+C</MenuShortcut>
          </MenuItem>
          <MenuItem value="export-json" aria-keyshortcuts="Shift+E" class="pi-menu-item" @select="runAction('Exported JSON contract')">
            <MenuItemIcon class="pi-menu-icon">
              <Download :size="15" aria-hidden="true" />
            </MenuItemIcon>
            <span class="pi-menu-item-label">Export JSON contract</span>
            <MenuShortcut class="pi-menu-shortcut">Shift+E</MenuShortcut>
          </MenuItem>
        </MenuGroup>

        <MenuSeparator class="pi-menu-sep" />

        <MenuGroup>
          <MenuGroupLabel class="pi-menu-group-label">Inspector</MenuGroupLabel>
          <MenuCheckboxItem
            v-model="showContrast"
            value="show-contrast"
            :close-on-select="false"
            class="pi-menu-item"
          >
            <span class="pi-menu-check-slot" aria-hidden="true">
              <MenuItemIndicator class="pi-menu-indicator">
                <Check :size="14" aria-hidden="true" />
              </MenuItemIndicator>
            </span>
            <span class="pi-menu-item-label">Show WCAG contrast ratios</span>
          </MenuCheckboxItem>
          <MenuItem value="sync-remote" disabled class="pi-menu-item">
            <MenuItemIcon class="pi-menu-icon">
              <RefreshCw :size="15" aria-hidden="true" />
            </MenuItemIcon>
            <span class="pi-menu-item-label">Sync remote registry</span>
          </MenuItem>
        </MenuGroup>

        <MenuSeparator class="pi-menu-sep" />

        <MenuItem
          value="reset"
          destructive
          aria-keyshortcuts="Delete"
          class="pi-menu-item"
          @select="runAction('Reset local overrides')"
        >
          <MenuItemIcon class="pi-menu-icon">
            <Trash2 :size="15" aria-hidden="true" />
          </MenuItemIcon>
          <span class="pi-menu-item-label">Reset overrides</span>
          <MenuShortcut class="pi-menu-shortcut">Del</MenuShortcut>
        </MenuItem>
      </MenuContent>
    </Menu>

    <p class="pi-menu-note" aria-live="polite">
      Last action: {{ lastAction }} · Contrast ratios: {{ showContrast ? "on" : "off" }}
    </p>
  </div>
</template>

<style>
.pi-menu-demo {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--spacing-3);
}

.pi-menu-trigger {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--spacing-2);
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-4);
  border-radius: var(--radius-control);
  border: var(--border-width-control) solid var(--border-strong);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

@media (hover: hover) {
  .pi-menu-trigger:hover {
    background: var(--surface-subtle);
  }
}

.pi-menu-chevron {
  color: var(--text-muted);
  transition: transform var(--motion-duration-feedback) var(--ease-standard);
}

.pi-menu-trigger[aria-expanded="true"] .pi-menu-chevron {
  transform: rotate(180deg);
}

.pi-menu-content {
  z-index: var(--z-popover);
  min-width: 16rem;
  max-width: min(20rem, calc(100vw - 2rem));
  margin: 0;
  padding: var(--spacing-1-5);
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

.pi-menu-content:is([data-starting-style], [data-ending-style]) {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

.pi-menu-content[data-ending-style] {
  transition-duration: var(--motion-duration-exit);
  transition-timing-function: var(--ease-in-soft);
}

.pi-menu-group-label {
  padding: var(--spacing-1-5) var(--spacing-2-5);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  letter-spacing: var(--tracking-wide);
  color: var(--text-muted);
}

.pi-menu-sep {
  height: 1px;
  margin: var(--spacing-1-5) 0;
  background: var(--border-subtle);
}

.pi-menu-item {
  display: flex;
  align-items: center;
  gap: var(--spacing-2-5);
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-2-5);
  border-radius: var(--radius-control);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  color: var(--text-primary);
  cursor: pointer;
  outline: none;
  user-select: none;
  transition:
    background-color var(--motion-duration-feedback) var(--ease-standard),
    color var(--motion-duration-feedback) var(--ease-standard);
}

.pi-menu-item[data-highlighted] {
  background: var(--surface-subtle);
}

.pi-menu-item[data-destructive] {
  color: var(--status-danger-fg);
}

.pi-menu-item[data-destructive] .pi-menu-icon {
  color: var(--status-danger-fg);
}

.pi-menu-item[data-destructive][data-highlighted] {
  background: var(--status-danger-bg);
  color: var(--status-danger-fg);
}

.pi-menu-item[data-disabled] {
  color: var(--text-muted);
  cursor: not-allowed;
}

.pi-menu-item[data-disabled] .pi-menu-icon {
  color: var(--text-muted);
}

.pi-menu-icon,
.pi-menu-check-slot {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  flex-shrink: 0;
  color: var(--text-secondary);
}

.pi-menu-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--text-accent);
}

.pi-menu-item-label {
  flex: 1 1 auto;
  min-width: 0;
}

.pi-menu-shortcut {
  margin-left: auto;
  padding: var(--spacing-0-5) var(--spacing-1-5);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-muted);
}

.pi-menu-item[data-destructive] .pi-menu-shortcut {
  border-color: var(--status-danger-border);
  background: transparent;
  color: var(--status-danger-fg);
}

.pi-menu-note {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-muted);
}

@media (prefers-reduced-motion: reduce) {
  .pi-menu-content,
  .pi-menu-content[data-ending-style] {
    transition-property: opacity;
    transition-duration: var(--duration-fast);
    transition-timing-function: var(--ease-standard);
  }

  .pi-menu-content:is([data-starting-style], [data-ending-style]) {
    transform: none;
  }

  .pi-menu-trigger,
  .pi-menu-chevron,
  .pi-menu-item {
    transition-duration: 0s;
  }
}
</style>
