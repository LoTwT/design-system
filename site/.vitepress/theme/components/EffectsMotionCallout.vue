<script setup lang="ts">
import { withBase } from "vitepress"
</script>

<template>
  <aside class="emc-callout" aria-label="Motion documentation">
    <div class="emc-copy">
      <p class="emc-title">Looking for motion durations, roles, and easing curves?</p>
      <p class="emc-desc">
        Physical durations, semantic duration roles, bezier curves, composite transitions, and component patterns are documented on the Motion page.
      </p>
    </div>
    <a class="emc-link" :href="withBase('/tokens/motion')">
      Explore Motion →
    </a>
  </aside>
</template>

<style scoped>
.emc-callout {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-4);
  margin-top: var(--spacing-4);
  padding: var(--spacing-4);
  border: var(--border-width-surface) solid var(--border-subtle);
  border-radius: var(--radius-card);
  background: var(--surface-panel);
}

.emc-copy {
  min-width: 0;
  flex: 1 1 16rem;
}

.emc-title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.emc-desc {
  margin: var(--spacing-1) 0 0;
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.emc-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--touch-target-min);
  min-height: var(--touch-target-min);
  padding-inline: var(--spacing-4);
  border: var(--border-width-control) solid var(--border-default);
  border-radius: var(--radius-control);
  background: var(--surface-elevated);
  color: var(--text-primary);
  font-size: var(--text-sm);
  line-height: var(--text-sm--line-height);
  font-weight: var(--font-weight-semibold);
  text-decoration: none;
  touch-action: manipulation;
  transition: var(--transition-interactive);
}

.emc-link:hover {
  border-color: var(--border-strong);
  background: var(--surface-subtle);
  color: var(--text-primary);
  text-decoration: none;
}

.emc-link:focus-visible {
  outline: 2px solid var(--focus-ring-color);
  outline-offset: 2px;
  box-shadow: var(--focus-ring-shadow);
}

@media (prefers-reduced-motion: reduce) {
  .emc-link {
    transition-duration: 0s;
  }
}
</style>
