<template>
  <div class="badge-stack">
    <div class="badge-row" role="group" aria-label="Semantic status badges">
      <span class="badge badge--neutral">Neutral</span>
      <span class="badge badge--accent">Accent soft</span>
      <span class="badge badge--success">Verified</span>
      <span class="badge badge--warning">Beta API</span>
      <span class="badge badge--danger">Deprecated</span>
      <span class="badge badge--info">@layer theme</span>
    </div>
    <div class="badge-row" role="group" aria-label="Keyboard shortcut caps">
      <kbd class="kbd-cap">⌘K</kbd>
      <kbd class="kbd-cap">Esc</kbd>
      <kbd class="kbd-cap">Shift + ⌘ + P</kbd>
    </div>
  </div>
</template>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-1) var(--spacing-2-5);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  font-weight: var(--font-weight-medium);
}

.badge--neutral {
  background: var(--surface-subtle);
  color: var(--text-secondary);
}

.badge--accent {
  background: var(--accent-soft);
  color: var(--text-accent);
}

.badge--success {
  background: var(--status-success-bg);
  color: var(--status-success-fg);
}

.badge--warning {
  background: var(--status-warning-bg);
  color: var(--status-warning-fg);
}

.badge--danger {
  background: var(--status-danger-bg);
  color: var(--status-danger-fg);
}

.badge--info {
  background: var(--status-info-bg);
  color: var(--status-info-fg);
}

.kbd-cap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: var(--spacing-1) var(--spacing-2);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid var(--border-default);
  background: var(--surface-elevated);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  line-height: var(--text-xs--line-height);
  color: var(--text-secondary);
}

.badge-stack {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-4);
}

.badge-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-2-5);
}
</style>
