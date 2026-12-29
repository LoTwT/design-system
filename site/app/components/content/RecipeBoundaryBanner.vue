<script lang="ts">
declare const __UI_SDK_VERSION__: string
</script>

<script setup lang="ts">
const uiSdkVersion = __UI_SDK_VERSION__
</script>

<template>
  <aside class="recipe-boundary" data-recipe-boundary aria-label="Package scope boundary">
    <strong>Package boundary:</strong>
    <code class="inline-code">@ayingott/theme</code> ships CSS tokens only (zero runtime JS).
    Interactive behavior in these copy-paste Vue recipes comes from
    <code class="inline-code">@ui-sdk/vue@{{ uiSdkVersion }}</code>
    (beta API, may change).
  </aside>
</template>

<style scoped>
.recipe-boundary {
  margin: 0 0 28px;
  padding: 16px 20px;
  border-radius: var(--radius-card);
  border: var(--border-width-surface) solid var(--border-subtle);
  background: var(--surface-panel);
  font-size: var(--text-sm);
  line-height: 1.6;
  color: var(--text-secondary);
}

.recipe-boundary strong {
  color: var(--text-primary);
  font-weight: var(--font-weight-semibold);
}
</style>
