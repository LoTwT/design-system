<script setup lang="ts">
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/vue/tabs"
</script>

<template>
  <Tabs default-value="tokens" class="pi-tabs-root">
    <TabsList class="pi-tabs-list" aria-label="Theme layers">
      <TabsTab value="tokens" class="pi-tabs-trigger focus-ring-inset">
        Semantic tokens
      </TabsTab>
      <TabsTab value="reading" class="pi-tabs-trigger focus-ring-inset">
        Reading layer
      </TabsTab>
      <TabsTab value="motion" class="pi-tabs-trigger focus-ring-inset">
        Motion roles
      </TabsTab>
    </TabsList>

    <TabsPanel value="tokens" class="pi-tabs-panel">
      <p>
        Semantic variables in <code>@layer theme</code> flip cleanly between Paper
        (<code>:root</code>) and Ink (<code>.dark</code>) without component-level dark overrides.
      </p>
    </TabsPanel>
    <TabsPanel value="reading" class="pi-tabs-panel">
      <p>
        Long-form prose pairs Source Sans 3 and WenKai at <code>65ch</code> with <code>1.7</code> line height and
        <code>0.9375em</code> inline monospace scaling.
      </p>
    </TabsPanel>
    <TabsPanel value="motion" class="pi-tabs-panel">
      <p>
        Five semantic duration roles cap choreography at <code>520ms</code> and degrade spatial
        travel to a <code>120ms</code> opacity fade under reduced motion.
      </p>
    </TabsPanel>
  </Tabs>
</template>

<style>
.pi-tabs-trigger {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: var(--touch-target-min);
  padding: 0 var(--spacing-3);
  border: 0;
  background: transparent;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-medium);
  color: var(--text-muted);
  cursor: pointer;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.pi-tabs-trigger:hover {
  color: var(--text-primary);
}

.pi-tabs-trigger[data-selected],
.pi-tabs-trigger[aria-selected="true"] {
  color: var(--text-primary);
  font-weight: var(--font-weight-semibold);
}

.pi-tabs-trigger[data-selected]::after,
.pi-tabs-trigger[aria-selected="true"]::after {
  content: "";
  position: absolute;
  inset-inline: 0;
  bottom: -1px;
  height: 2px;
  background: var(--text-accent);
}

/* View switch entrance locked to 260ms + 6px vertical settle */
@keyframes pi-tab-panel-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pi-tab-panel-fade {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.pi-tabs-panel {
  padding-top: var(--spacing-4);
  font-size: var(--text-sm);
  line-height: 1.65;
  color: var(--text-secondary);
}

.pi-tabs-panel:not([hidden]) {
  animation: pi-tab-panel-in var(--motion-duration-surface) var(--ease-out-soft) both;
}

.pi-tabs-root {
  display: flex;
  flex-direction: column;
}

.pi-tabs-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-1);
  border-bottom: 1px solid var(--border-subtle);
}

.pi-tabs-panel p {
  margin: 0;
}

.pi-tabs-panel code {
  font-family: var(--font-mono);
  font-size: max(12px, 0.875em);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
}

@media (prefers-reduced-motion: reduce) {
  .pi-tabs-trigger {
    transition-duration: 0s;
  }

  .pi-tabs-panel:not([hidden]) {
    animation-name: pi-tab-panel-fade;
    animation-duration: var(--duration-fast);
    animation-timing-function: var(--ease-standard);
  }
}
</style>
