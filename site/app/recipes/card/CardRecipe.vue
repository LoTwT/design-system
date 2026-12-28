<template>
  <div class="card-grid">
    <article class="card card--elevated">
      <h3 class="card__title">Elevated card</h3>
      <p class="card__body">
        Uses <code>--surface-elevated</code>, <code>--border-default</code>, and
        <code>--shadow-card</code> (auto-flattens to none in Ink mode).
      </p>
    </article>

    <article class="card card--panel">
      <h3 class="card__title">Quiet panel</h3>
      <p class="card__body">
        Uses <code>--surface-panel</code> and <code>--border-subtle</code> for callouts,
        sidebars, and recessed reading sheets.
      </p>
    </article>
  </div>
</template>

<style scoped>
.card-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--spacing-5);
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-3);
  padding: var(--spacing-6);
  border-radius: var(--radius-card);
  border-width: var(--border-width-surface);
  border-style: var(--border-style-solid);
}

.card--elevated {
  background: var(--surface-elevated);
  border-color: var(--border-default);
  box-shadow: var(--shadow-card);
}

.card--panel {
  background: var(--surface-panel);
  border-color: var(--border-subtle);
}

.card__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: var(--text-base);
  line-height: var(--text-base--line-height);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.card__body {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.6;
  color: var(--text-secondary);
}

.card__body code {
  font-family: var(--font-mono);
  font-size: max(12px, 0.875em);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  background: var(--surface-subtle);
  color: var(--text-primary);
}

@media (max-width: 639px) {
  .card-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
