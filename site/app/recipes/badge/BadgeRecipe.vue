<template>
  <div class="badge-group" role="list" aria-label="Semantic badges and keyboard caps">
    <span role="listitem" class="badge badge--neutral">Neutral</span>
    <span role="listitem" class="badge badge--accent">Accent soft</span>
    <span role="listitem" class="badge badge--success">Verified</span>
    <span role="listitem" class="badge badge--warning">Beta API</span>
    <span role="listitem" class="badge badge--danger">Deprecated</span>
    <span role="listitem" class="badge badge--info">@layer theme</span>
    <kbd class="kbd-cap">⌘K</kbd>
    <kbd class="kbd-cap">Esc</kbd>
  </div>
</template>

<style scoped>
.badge-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--spacing-3);
}

.badge {
  display: inline-flex;
  align-items: center;
  padding: var(--spacing-1) var(--spacing-2-5);
  border-radius: var(--radius-sm);
  border: var(--border-width-surface) solid transparent;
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
  border-color: var(--status-success-border);
}

.badge--warning {
  background: var(--status-warning-bg);
  color: var(--status-warning-fg);
  border-color: var(--status-warning-border);
}

.badge--danger {
  background: var(--status-danger-bg);
  color: var(--status-danger-fg);
  border-color: var(--status-danger-border);
}

.badge--info {
  background: var(--status-info-bg);
  color: var(--status-info-fg);
  border-color: var(--status-info-border);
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
</style>
